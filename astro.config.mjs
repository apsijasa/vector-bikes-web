import node from "@astrojs/node";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

// Sitio informativo de Vector Bikes (decisión 15 de Llave 15; propio desde BG-DC4).
export default defineConfig({
  site: "https://vectorbikes.cl",
  output: "server",
  adapter: node({ mode: "standalone" }),
  integrations: [
    sitemap({
      // Lista blanca: solo la portada y privacidad entran al sitemap.
      filter: (page) =>
        ["/", "/privacidad"].includes(new URL(page).pathname.replace(/\/$/, "") || "/"),
    }),
  ],
  security: {
    checkOrigin: false,
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
