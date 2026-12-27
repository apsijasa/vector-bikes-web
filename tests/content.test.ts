import { fileURLToPath } from "node:url";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  BOOKING_URL,
  BRANCHES,
  VECTOR_BIKES_SITE,
  WHATSAPP_URL,
} from "../src/content/site.ts";
import { CATEGORIAS, SERVICIOS } from "../src/content/servicios.ts";
import {
  precioTexto,
  preguntasServicios,
  respuestaCuantoCuesta,
  resumenPrecios,
  serviciosConOferta,
  serviciosDe,
} from "../src/lib/catalog.ts";
import { formatClp, grossOfNet } from "../src/lib/format.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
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
      '<h2 class="label">Retiro a domicilio en {joinEs(shop.pickupComunas)}</h2>',
    );
    expect(VECTOR_BIKES_SITE.pickupComunas).toEqual(["Las Condes", "Vitacura", "Lo Barnechea"]);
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
    expect(layout).toContain("serviciosConOferta().flatMap(");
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
    // Cada oferta declara que el IVA va incluido.
    expect(layout).toContain("valueAddedTaxIncluded: true");
    // El retiro tiene identidad propia y apunta a su sección de la portada.
    expect(layout).toContain('new URL("/#retiro", Astro.site)');
    expect(read("src/components/Home.astro")).toContain('id="retiro"');
    expect(layout).toContain("logo: ogImage");
    // Destino final, sin pasar por el 301 de instagram.com.
    expect(VECTOR_BIKES_SITE.instagramUrl).toBe("https://www.instagram.com/vector.bikes");
  });

  it("da una oferta a cada servicio con monto fijo, sin repetir la Full", () => {
    const ids = serviciosConOferta().map((servicio) => servicio.id);
    expect(ids).toHaveLength(21);
    expect(ids).not.toContain("mantencion-full");
    expect(ids).not.toContain("reemplazo-rayo");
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

  it("publica el precio de cada servicio, con IVA incluido", () => {
    expect(Object.fromEntries(SERVICIOS.map((servicio) => [servicio.id, precioTexto(servicio)]))).toEqual({
      "mantencion-basica": "$38.675",
      "mantencion-media": "$65.331",
      "mantencion-full": "Desde $92.225",
      "full-rigida": "$92.225",
      "full-triatlon": "$126.735",
      "full-doble-suspension": "$126.735",
      "horquilla-basico": "$41.650",
      "horquilla-full": "$71.400",
      "shock-basica": "$53.550",
      "shock-full": "$71.400",
      "retractil-hidraulico": "$71.400",
      "retractil-mecanico": "$29.750",
      "relleno-tubeless": "$11.900",
      "armado-tubeless": "$41.650",
      "centrado-ruedas": "$23.800",
      "armado-ruedas": "$41.650",
      "reemplazo-rayo": "Variable",
      "cambio-neumatico": "$7.140",
      "rodamientos-mazas": "$17.850",
      "armado-bicicleta": "$35.700",
      "sangrado-frenos": "$23.800",
      "rodamientos-cuadro": "$41.650",
      "empacado": "$35.700",
    });
    // Precios netos enteros y positivos.
    for (const servicio of SERVICIOS) {
      if (servicio.precio === null) continue;
      expect(Number.isInteger(servicio.precio) && servicio.precio > 0, servicio.id).toBe(true);
    }
  });

  it("muestra el detalle de lo que incluye cada servicio", () => {
    for (const servicio of SERVICIOS) {
      expect(servicio.incluye.length, servicio.id).toBeGreaterThan(0);
      for (const item of servicio.incluye) expect(item, servicio.id).toMatch(/\.$/);
    }
    // Cada variante de la Full trae su lista completa, no "la lista de arriba".
    for (const id of ["full-rigida", "full-triatlon", "full-doble-suspension"]) {
      expect(SERVICIOS.find((servicio) => servicio.id === id)!.incluye.length, id).toBeGreaterThanOrEqual(13);
    }
    expect(read("src/components/servicios/ServiceRow.astro")).toContain("servicio.incluye.map(");
    expect(read("src/components/servicios/LevelCard.astro")).toContain("servicio.incluye");
  });

  it("resume todos los precios por categoría en el catálogo", () => {
    const resumen = resumenPrecios();
    expect(resumen.map((grupo) => grupo.titulo)).toEqual(CATEGORIAS.map((categoria) => categoria.titulo));
    // Todos los servicios salvo la tarjeta "desde" de la Full.
    expect(resumen.flatMap((grupo) => grupo.filas)).toHaveLength(SERVICIOS.length - 1);
    expect(page()).toContain('id="catalogo"');
    expect(page()).toContain("resumenPrecios()");
  });

  it("responde cuánto cuesta una mantención con precios del archivo de datos", () => {
    expect(respuestaCuantoCuesta()).toBe(
      "La mantención básica cuesta $38.675, la media $65.331 y la full va de $92.225 a $126.735 según tu bicicleta, con IVA incluido.",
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

  it("muestra los montos en pesos chilenos", () => {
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
    expect(grossOfNet(32500)).toBe(38675);
    expect(grossOfNet(106500)).toBe(126735);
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
    expect(VECTOR_BIKES_SITE.heroLabel).toContain("Dos sucursales · Vitacura y Santiago (desde enero de 2027)");
    const footer = read("src/layouts/SiteLayout.astro").split("<footer")[1]!.split("</footer>")[0]!;
    for (const section of [read("src/components/Home.astro"), footer]) {
      expect(section).toContain("BRANCHES.map");
      expect(section).toContain("{branch.streetAddress}, {branch.comuna}");
      expect(section).toContain("href={branch.mapsUrl}");
      expect(section).toContain("branch.opensIn");
    }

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
