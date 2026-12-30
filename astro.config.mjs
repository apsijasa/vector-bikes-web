import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

/** Rutas de sistema fuera del sitemap; coinciden con los `Disallow` de robots.txt. */
const SITEMAP_EXCLUDE = ["/admin", "/taller", "/reservas/cancelar"];

// Sitio informativo de Vector Bikes (decisión 15 de Llave 15; propio desde BG-DC4).
export default defineConfig({
  site: "https://vectorbikes.cl",
  output: "static",
  // `/servicios.html` en vez de `/servicios/index.html`: el hosting sirve `/servicios` sin redirigir a
  // `/servicios/`, que es la URL canónica.
  build: { format: "file" },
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
      /** El sitemap debe declarar exactamente la URL canónica: `/servicios`, sin barra ni `.html`. */
      serialize: (item) => ({
        ...item,
        url: item.url.replace(/\.html$/, "").replace(/(?<!\/)\/$/, ""),
      }),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
