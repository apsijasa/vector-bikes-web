import node from "@astrojs/node";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

/** Rutas de sistema fuera del sitemap; coinciden con los `Disallow` de robots.txt. */
const SITEMAP_EXCLUDE = ["/admin", "/taller", "/reservas/cancelar"];

// Sitio informativo de Vector Bikes (decisión 15 de Llave 15; propio desde BG-DC4).
export default defineConfig({
  site: "https://vectorbikes.cl",
  output: "server",
  adapter: node({ mode: "standalone" }),
  integrations: [
    sitemap({
      /**
       * Lista negra, no blanca: entra toda página nueva salvo las rutas de sistema.
       * La lista blanca anterior dejó `/servicios` y `/sucursales` fuera del sitemap
       * durante semanas sin que nada lo avisara.
       */
      filter: (page) => {
        const path = new URL(page).pathname.replace(/\/$/, "") || "/";
        return !SITEMAP_EXCLUDE.some((base) => path === base || path.startsWith(`${base}/`));
      },
      /**
       * El sitemap debe declarar exactamente la URL canónica. Astro prerenderiza a
       * `/servicios/index.html` y por eso emitiría `/servicios/`, mientras el canonical
       * del layout es `/servicios`. Sin esto, Google marca cada página como
       * "Alternate page with proper canonical tag". No cambia el routing: solo el sitemap.
       */
      serialize: (item) => ({
        ...item,
        url: item.url.replace(/(?<!\/)\/$/, ""),
      }),
    }),
  ],
  security: {
    checkOrigin: false,
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
