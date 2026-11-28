import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  BIKE_TYPES,
  BOOKING_URL,
  BRANCHES,
  SERVICE_FAMILIES,
  SERVICE_PRICES,
  VECTOR_BIKES_SITE,
} from "../src/content/site.ts";
import { familyPriceLines, priceAppliesTo } from "../src/lib/catalog.ts";
import { formatClp, grossOfNet } from "../src/lib/format.ts";

const root = new URL("..", import.meta.url).pathname;
const read = (path: string) => readFileSync(join(root, path), "utf8");

function sourceFiles(directory: string): string[] {
  return readdirSync(join(root, directory), { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? sourceFiles(path) : [path];
  });
}

describe("portada de Vector Bikes", () => {
  it("reserva en la página de Vector Bikes en Llave 15", () => {
    expect(BOOKING_URL).toBe("https://llave15.cl/vector-bikes/reservar");
    const home = read("src/components/Home.astro");
    expect(home).toContain('<a href={BOOKING_URL} class="btn">Reservar</a>');
  });

  it("da a cada página un title y una description únicos y dentro de rango", () => {
    const pages = [
      VECTOR_BIKES_SITE.home,
      VECTOR_BIKES_SITE.services,
      VECTOR_BIKES_SITE.branches,
      VECTOR_BIKES_SITE.privacy,
    ];
    for (const page of pages) {
      expect(page.title.length, page.title).toBeLessThanOrEqual(60);
      expect(page.description.length, page.description).toBeGreaterThanOrEqual(120);
      expect(page.description.length, page.description).toBeLessThanOrEqual(160);
      // Mismo separador en todo el sitio.
      expect(page.title, page.title).toContain(" | ");
    }
    expect(new Set(pages.map((page) => page.title)).size).toBe(pages.length);
    expect(new Set(pages.map((page) => page.description)).size).toBe(pages.length);
    // La keyword de cada página abre su description; las comerciales llevan llamada a reservar.
    expect(VECTOR_BIKES_SITE.home.description).toMatch(/^Taller de bicicletas en Vitacura/);
    expect(VECTOR_BIKES_SITE.home.description).toContain("mantención y reparación");
    expect(VECTOR_BIKES_SITE.services.description).toMatch(/^Precios de mantención de bicicletas/);
    expect(VECTOR_BIKES_SITE.services.description).toContain("IVA incluido");
    for (const page of [VECTOR_BIKES_SITE.home, VECTOR_BIKES_SITE.services, VECTOR_BIKES_SITE.branches]) {
      expect(page.description, page.title).toMatch(/Reserva/);
    }
  });

  it("describe la imagen de Open Graph", () => {
    expect(VECTOR_BIKES_SITE.logoAlt).toBe("Logo de Vector Bikes, taller de bicicletas en Vitacura");
    expect(read("src/layouts/SiteLayout.astro")).toContain(
      '<meta property="og:image:alt" content={VECTOR_BIKES_SITE.logoAlt} />',
    );
  });

  it("pone la keyword de cada sección en su heading, no en un label decorativo", () => {
    const home = read("src/components/Home.astro");
    // Retiro: las comunas salen de `pickupComunas`, no se escriben a mano.
    expect(home).toContain(
      '<h2 class="label">Retiro a domicilio en {shop.pickupComunas.join(" y ")}</h2>',
    );
    expect(VECTOR_BIKES_SITE.pickupComunas).toEqual(["Vitacura", "Las Condes"]);
    expect(home).toContain('<h2 class="label">Preguntas frecuentes</h2>');
    // Las frases de marca siguen visibles, pero ya no son headings.
    expect(home).not.toMatch(/<h2[^>]*>\s*Vamos a buscarla/);
    expect(home).not.toContain("<h2>Antes de reservar.</h2>");
    expect(home).toContain("Vamos a buscarla y te la devolvemos.");
    expect(home).toContain("Antes de reservar.");
    // Cada pregunta del FAQ es una H3 dentro de su <summary>.
    expect(home).toContain("<summary><h3>{q}</h3></summary>");
  });

  it("nombra la mantención y la reparación en la bajada del hero", () => {
    const home = read("src/components/Home.astro");
    expect(home).toContain(
      '<p class="lede">Mantención y reparación de bicicletas. Reserva tu hora: la dejas en el taller o te la vamos a buscar.</p>',
    );
  });

  it("no lleva la isla de reserva ni Turnstile", () => {
    for (const path of sourceFiles("src")) {
      const text = read(path);
      expect(text, path).not.toContain("BookingIsland");
      expect(text, path).not.toContain("challenges.cloudflare.com");
    }
  });

  it("conserva el título, la descripción y los datos estructurados de la portada", () => {
    expect(VECTOR_BIKES_SITE.home.title).toBe(
      "Taller de bicicletas en Vitacura | Mecánica Vector Bikes",
    );
    const layout = read("src/layouts/SiteLayout.astro");
    // `BicycleStore` es el tipo específico del rubro; reemplazó a `LocalBusiness` genérico.
    expect(layout).toContain('"@type": "BicycleStore"');
    expect(layout).toContain('"@type": "FAQPage"');
    // Una entidad por sucursal, con @id estable.
    expect(layout).toContain('"@id": new URL(`/sucursales#${branch.comuna.toLowerCase()}`');
    // Migas: el único schema que cambia cómo se ve el resultado en Google.
    expect(layout).toContain('"@type": "BreadcrumbList"');
    // El catálogo se deriva de SERVICE_PRICES, nunca se escribe a mano: si alguien lo
    // reemplaza por precios literales, se desincroniza de la tabla de /servicios.
    expect(layout).toContain("SERVICE_PRICES.flatMap(");
    expect(layout).not.toMatch(/"price": "\d+"/);
    expect(read("src/pages/index.astro")).toContain("export const prerender = true;");
  });

  it("declara el nombre del sitio, enlaza el catálogo y acota cada oferta", () => {
    const layout = read("src/layouts/SiteLayout.astro");
    // `WebSite` es la señal que Google usa para el nombre del sitio en los resultados.
    expect(layout).toContain('"@type": "WebSite"');
    expect(layout).toContain("alternateName:");
    // Sin buscador en el sitio, declarar un `SearchAction` sería afirmar algo que no existe.
    expect(layout).not.toContain("SearchAction");
    // El catálogo cuelga de la tienda y su `@id` resuelve a un elemento real de /servicios.
    expect(layout).toContain("hasOfferCatalog:");
    expect(layout).toContain('new URL("/servicios#catalogo", Astro.site)');
    expect(read("src/pages/servicios.astro")).toContain('id="catalogo"');
    // Cada oferta dice a qué bicicletas aplica su precio y que el IVA va incluido.
    expect(layout).toContain("appliesTo: priceAppliesTo(service.prices)");
    expect(layout).toContain("valueAddedTaxIncluded: true");
    // El retiro tiene identidad propia y apunta a su sección de la portada.
    expect(layout).toContain('new URL("/#retiro", Astro.site)');
    expect(read("src/components/Home.astro")).toContain('id="retiro"');
    expect(layout).toContain("logo: ogImage");
    // Destino final, sin pasar por el 301 de instagram.com.
    expect(VECTOR_BIKES_SITE.instagramUrl).toBe("https://www.instagram.com/vector.bikes");
  });

  it("describe a qué bicicletas aplica el precio de cada servicio", () => {
    expect(priceAppliesTo({ mtb: 35000 })).toBe("Precio para MTB.");
    expect(priceAppliesTo({ urbana: 10000 })).toBe("Precio para urbana.");
    expect(priceAppliesTo({ mtb: 1, ebike: 1 })).toBe("Precio para MTB y e-bike.");
    expect(priceAppliesTo({ mtb: 1, ruta: 1, gravel: 1 })).toBe("Precio para MTB, ruta y gravel.");
    // Sin precio no hay oferta que describir; con precio en todos los tipos no hace falta acotar.
    expect(priceAppliesTo({})).toBe("");
    expect(priceAppliesTo({ mtb: 1, ruta: 1, gravel: 1, urbana: 1, ebike: 1 })).toBe("");
    // Con los datos reales: la tabla muestra el servicio full solo para estos tres tipos.
    const full = SERVICE_PRICES.find((service) => service.name === "Servicio de mantención full")!;
    expect(priceAppliesTo(full.prices)).toBe("Precio para MTB, ruta y gravel.");
  });

  it("nunca importa código de la plataforma", () => {
    for (const path of sourceFiles("src")) {
      expect(read(path), path).not.toMatch(/from "(\.\.\/)+(\.\.\/)src\//);
    }
  });
});

describe("servicios y precios", () => {
  it("lista los siete servicios con precios enteros y positivos", () => {
    expect(SERVICE_PRICES).toHaveLength(7);
    const keys = new Set(BIKE_TYPES.map((type) => type.key));
    expect(keys).toEqual(new Set(["mtb", "ruta", "gravel", "urbana", "ebike"]));
    for (const service of SERVICE_PRICES) {
      for (const [key, price] of Object.entries(service.prices)) {
        expect(keys.has(key as never), `${service.name} ${key}`).toBe(true);
        expect(Number.isInteger(price) && price > 0, `${service.name} ${key}`).toBe(true);
      }
    }
    expect(new Set(SERVICE_PRICES.map((service) => service.name)).size).toBe(7);
    const names = SERVICE_PRICES.map((service) => service.name);
    expect(names).toContain("Servicio de mantención básico");
    expect(names).toContain("Servicio de mantención full");
    expect(names).not.toContain("Servicio de mantención básica");
  });

  it("apunta el título a la keyword comercial y agrupa el catálogo por familia", () => {
    // La keyword comercial al inicio; "taller de bicicletas" le pertenece a la portada.
    expect(VECTOR_BIKES_SITE.services.title).toBe(
      "Precios de mantención de bicicletas | Vector Bikes, Vitacura",
    );
    expect(VECTOR_BIKES_SITE.services.title.length).toBeLessThanOrEqual(60);
    // Cada servicio pertenece a una familia declarada, y ninguna familia queda vacía.
    const families = SERVICE_FAMILIES.map((family) => family.key);
    expect(SERVICE_FAMILIES.map((family) => family.title)).toEqual([
      "Mantención general",
      "Suspensión: horquilla y shock",
      "Ruedas y tubeless",
    ]);
    for (const service of SERVICE_PRICES) {
      expect(families, service.name).toContain(service.family);
    }
    for (const family of families) {
      expect(SERVICE_PRICES.some((service) => service.family === family), family).toBe(true);
    }
    const page = read("src/pages/servicios.astro");
    expect(page).toContain("SERVICE_FAMILIES.map(");
    expect(page).toContain("<h2");
  });

  it("responde cuánto cuesta una mantención con precios derivados del catálogo", () => {
    // Datos reales: las dos mantenciones generales, con IVA y los tipos de bicicleta que cubren.
    expect(familyPriceLines(SERVICE_PRICES, "general")).toEqual([
      {
        name: "Servicio de mantención básico",
        min: 65331,
        price: "$65.331",
        appliesTo: "MTB, ruta, gravel y urbana",
        allTypes: false,
      },
      {
        name: "Servicio de mantención full",
        min: 92225,
        price: "$92.225",
        appliesTo: "MTB, ruta y gravel",
        allTypes: false,
      },
    ]);
    // Un rango cuando el precio cambia por tipo; sin precio, el servicio no aparece.
    const sample = [
      { name: "A", family: "ruedas", prices: { mtb: 15000, ruta: 10000, gravel: 10000, urbana: 10000, ebike: 15000 } },
      { name: "B", family: "ruedas", prices: {} },
    ] as const;
    expect(familyPriceLines(sample, "ruedas")).toEqual([
      { name: "A", min: 11900, price: "$11.900 a $17.850", appliesTo: "todos los tipos de bicicleta", allTypes: true },
    ]);
    expect(familyPriceLines(sample, "general")).toEqual([]);

    const page = read("src/pages/servicios.astro");
    expect(page).toMatch(/<h2[^>]*>¿Cuánto cuesta una mantención de bicicleta\?<\/h2>/);
    expect(page).toContain('familyPriceLines(SERVICE_PRICES, "general")');
    expect(page).toContain("mantenimiento");
    // Ningún precio escrito a mano en la página: todos salen del catálogo.
    expect(page).not.toMatch(/\$\d/);
  });

  it("muestra los montos en pesos chilenos y Consultar donde no hay precio", () => {
    expect(formatClp(54900)).toBe("$54.900");
    expect(formatClp(15000)).toBe("$15.000");
    expect(formatClp(500)).toBe("$500");
    const page = read("src/pages/servicios.astro");
    expect(page).toContain("export const prerender = true;");
    expect(page).toContain("Consultar");
    expect(page).toContain("href={BOOKING_URL}");
  });

  it("suma el IVA a cada valor neto y lo dice en la página", () => {
    expect(grossOfNet(54900)).toBe(65331);
    expect(grossOfNet(33283)).toBe(39607);
    expect(grossOfNet(15000)).toBe(17850);
    expect(grossOfNet(77500)).toBe(92225);
    const page = read("src/pages/servicios.astro");
    expect(page).toContain("formatClp(grossOfNet(price))");
    expect(page.match(/IVA incluido/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it("enlaza la página desde el menú, el pie y la portada", () => {
    const layout = read("src/layouts/SiteLayout.astro");
    expect(layout.match(/href="\/servicios"/g)).toHaveLength(2);
    expect(read("src/components/Home.astro")).toContain('href="/servicios"');
  });
});

describe("sucursales", () => {
  it("muestra Vitacura y Santiago con dirección, teléfono y mapa", () => {
    expect(BRANCHES.map((branch) => branch.name)).toEqual(["Vitacura", "Santiago"]);
    const santiago = BRANCHES[1]!;
    expect(santiago).toMatchObject({
      streetAddress: "Chiloé 1927",
      comuna: "Santiago",
      phone: "+56976234264",
    });
    for (const branch of BRANCHES) {
      expect(branch.phone, branch.name).toMatch(/^\+569\d{8}$/);
      expect(branch.mapsUrl, branch.name).toMatch(/^https:\/\/www\.google\.com\/maps\//);
    }
    const page = read("src/pages/sucursales.astro");
    expect(page).toContain("export const prerender = true;");
    expect(page).toContain("href={BOOKING_URL}");
  });

  it("anuncia que Santiago abre en enero de 2027 y no la declara abierta en el schema", () => {
    expect(BRANCHES[0]!.opensIn).toBeUndefined();
    expect(BRANCHES[1]!.opensIn).toBe("enero de 2027");
    const page = read("src/pages/sucursales.astro");
    expect(page).toContain("Abre en {branch.opensIn}");
    expect(read("src/components/Home.astro")).toContain("`Desde ${santiago.opensIn} también estamos en Santiago`");
    expect(VECTOR_BIKES_SITE.branches.description).toContain("desde enero de 2027");
    // Un local sin abrir no se publica como `BicycleStore` con horario: Google lo daría por abierto.
    expect(read("src/layouts/SiteLayout.astro")).toContain("BRANCHES.filter((branch) => !branch.opensIn)");
  });

  it("orienta el título a lo navegacional para no competir con la portada", () => {
    expect(VECTOR_BIKES_SITE.branches.title).toBe(
      "Sucursales y horarios | Vector Bikes en Vitacura y Santiago",
    );
    expect(VECTOR_BIKES_SITE.branches.title.toLowerCase()).not.toContain("taller de bicicletas");
    expect(VECTOR_BIKES_SITE.home.title.toLowerCase()).toContain("taller de bicicletas en vitacura");
  });

  it("enlaza la página desde el menú, el pie y la portada", () => {
    const layout = read("src/layouts/SiteLayout.astro");
    expect(layout.match(/href="\/sucursales"/g)).toHaveLength(2);
    expect(read("src/components/Home.astro")).toContain('href="/sucursales"');
  });
});
