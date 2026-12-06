import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  BIKE_TYPES,
  BOOKING_URL,
  BRANCHES,
  VECTOR_BIKES_SITE,
  WHATSAPP_URL,
} from "../src/content/site.ts";
import { CATEGORIAS, SERVICIOS } from "../src/content/servicios.ts";
import {
  cambiaPorTipo,
  netosPorTipo,
  preciosServicios,
  precioTexto,
  preguntasServicios,
  priceAppliesTo,
  respuestaCuantoCuesta,
  serviciosDe,
} from "../src/lib/catalog.ts";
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
    // El catálogo se deriva de SERVICIOS, nunca se escribe a mano: si alguien lo
    // reemplaza por precios literales, se desincroniza de /servicios.
    expect(layout).toContain("SERVICIOS.flatMap(");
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
    expect(layout).toContain("appliesTo: priceAppliesTo(netosPorTipo(service))");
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
    // Con los datos reales: la mantención full tiene precio solo para estos tres tipos.
    const full = SERVICIOS.find((service) => service.id === "mantencion-full")!;
    expect(priceAppliesTo(netosPorTipo(full))).toBe("Precio para MTB, ruta y gravel.");
  });

  it("nunca importa código de la plataforma", () => {
    for (const path of sourceFiles("src")) {
      expect(read(path), path).not.toMatch(/from "(\.\.\/)+(\.\.\/)src\//);
    }
  });
});

describe("servicios y precios", () => {
  const page = () => read("src/pages/servicios.astro");

  it("lista las cinco categorías con los 23 servicios", () => {
    expect(CATEGORIAS.map((categoria) => categoria.key)).toEqual([
      "general",
      "suspension",
      "retractil",
      "ruedas",
      "otros",
    ]);
    expect(SERVICIOS).toHaveLength(23);
    expect(CATEGORIAS.map((categoria) => serviciosDe(categoria.key).length)).toEqual([6, 4, 2, 7, 4]);
    expect(new Set(SERVICIOS.map((servicio) => servicio.id)).size).toBe(SERVICIOS.length);
    expect(new Set(SERVICIOS.map((servicio) => servicio.nombre)).size).toBe(SERVICIOS.length);
    for (const servicio of SERVICIOS) {
      expect(servicio.resumen, servicio.id).toMatch(/\.$/);
      expect(servicio.incluye ?? servicio.nota, servicio.id).toBeTruthy();
    }
    // Tres tarjetas de nivel, y solo la Full destacada.
    const tarjetas = SERVICIOS.filter((servicio) => servicio.tarjeta);
    expect(tarjetas.map((servicio) => servicio.tarjeta!.titulo)).toEqual(["Básico", "Medio", "Full"]);
    expect(tarjetas.filter((servicio) => servicio.tarjeta!.destacada).map((s) => s.id)).toEqual([
      "mantencion-full",
    ]);
  });

  it("publica solo los cuatro precios vigentes, con IVA incluido", () => {
    const publicados = Object.fromEntries(
      SERVICIOS.filter((servicio) => servicio.id !== "full-rigida").flatMap((servicio) =>
        BIKE_TYPES.some((type) => precioTexto(servicio, type.key) !== "Consultar")
          ? [[servicio.id, BIKE_TYPES.map((type) => precioTexto(servicio, type.key))]]
          : [],
      ),
    );
    expect(publicados).toEqual({
      "mantencion-basica": ["$65.331", "$65.331", "$65.331", "$65.331", "Consultar"],
      "mantencion-full": ["$92.225", "$92.225", "$92.225", "Consultar", "Consultar"],
      "horquilla-basico": ["$41.650", "Consultar", "Consultar", "Consultar", "Consultar"],
      "relleno-tubeless": ["$17.850", "$11.900", "$11.900", "$11.900", "$17.850"],
    });
    // La Full rígida XC o ruta repite el precio de la Full; doble suspensión y triatlón se consultan.
    const rigida = SERVICIOS.find((servicio) => servicio.id === "full-rigida")!;
    expect(BIKE_TYPES.map((type) => precioTexto(rigida, type.key))).toEqual(publicados["mantencion-full"]);
    // Precios netos enteros y positivos.
    for (const servicio of SERVICIOS) {
      for (const neto of Object.values(netosPorTipo(servicio))) {
        expect(Number.isInteger(neto) && neto! > 0, servicio.id).toBe(true);
      }
    }
    // La tabla de todos los tipos no repite la variante con el mismo precio.
    expect(preciosServicios(SERVICIOS).map((fila) => fila.nombre)).toEqual([
      "Mantención básica",
      "Mantención full",
      "Horquilla · Servicio básico",
      "Relleno de líquido tubeless",
    ]);
  });

  it("deja que el selector cambie solo los precios que dependen de la bicicleta", () => {
    const cambian = SERVICIOS.filter(cambiaPorTipo).map((servicio) => servicio.id);
    expect(cambian).toEqual([
      "mantencion-basica",
      "mantencion-full",
      "full-rigida",
      "horquilla-basico",
      "relleno-tubeless",
    ]);
    expect(read("src/components/servicios/Price.astro")).toContain("data-precios={porTipo}");
    const picker = read("src/components/servicios/BikePicker.astro");
    expect(picker).toContain("aria-pressed");
    expect(picker).toContain('searchParams.set("bici", tipo)');
    // Sin JavaScript el selector se oculta y queda la tabla con todos los tipos.
    expect(picker).toContain("<noscript>");
    expect(page()).toContain('id="catalogo"');
    expect(page()).toContain("<span data-tipo-nombre>");
  });

  it("responde cuánto cuesta una mantención con precios del archivo de datos", () => {
    expect(respuestaCuantoCuesta()).toBe(
      "La mantención básica parte en $65.331 y la full en $92.225 para MTB, ruta y gravel, con IVA incluido. Para otros tipos de bicicleta, cuéntanos al reservar y te confirmamos el valor.",
    );
    const preguntas = preguntasServicios();
    expect(preguntas).toHaveLength(4);
    expect(preguntas[0]!.q).toBe("¿Cuánto cuesta una mantención de bicicleta?");
    // El FAQPage de /servicios sale de las mismas preguntas que se ven.
    expect(page()).toContain("faq={preguntas}");
    expect(read("src/layouts/SiteLayout.astro")).toContain('"@type": "FAQPage"');
    // Ningún precio escrito a mano en la página ni en sus componentes.
    expect(page()).not.toMatch(/\$\d/);
    for (const path of sourceFiles("src/components/servicios")) {
      expect(read(path), path).not.toMatch(/\$\d/);
    }
  });

  it("apunta el título a la keyword comercial", () => {
    expect(VECTOR_BIKES_SITE.services.title).toBe(
      "Precios de mantención de bicicletas | Vector Bikes, Vitacura",
    );
    expect(VECTOR_BIKES_SITE.services.title.length).toBeLessThanOrEqual(60);
    // Un solo h1; la categoría va en el h2 de cada sección.
    expect(page().match(/<h1/g)).toHaveLength(1);
    expect(page()).toContain("{categoria.numero} · {categoria.titulo}");
  });

  it("muestra los montos en pesos chilenos y Consultar donde no hay precio", () => {
    expect(formatClp(54900)).toBe("$54.900");
    expect(formatClp(15000)).toBe("$15.000");
    expect(formatClp(500)).toBe("$500");
    expect(page()).toContain("export const prerender = true;");
    expect(read("src/lib/catalog.ts")).toContain('export const CONSULTAR = "Consultar"');
    expect(page()).toContain("href={BOOKING_URL}");
    expect(page()).toContain("href={WHATSAPP_URL}");
    expect(WHATSAPP_URL).toBe("https://wa.me/56976234264");
  });

  it("suma el IVA a cada valor neto y lo dice en la página", () => {
    expect(grossOfNet(54900)).toBe(65331);
    expect(grossOfNet(33283)).toBe(39607);
    expect(grossOfNet(15000)).toBe(17850);
    expect(grossOfNet(77500)).toBe(92225);
    expect(read("src/lib/catalog.ts")).toContain("grossOfNet(neto)");
    expect(page()).toContain("IVA incluido");
  });

  it("enlaza la página desde el menú, el pie y la portada", () => {
    const layout = read("src/layouts/SiteLayout.astro");
    expect(layout.match(/href="\/servicios"/g)).toHaveLength(2);
    expect(layout).toContain('aria-current={current("/servicios")}');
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
