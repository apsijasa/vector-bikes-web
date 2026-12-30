import { fileURLToPath } from "node:url";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BOOKING_URL } from "../src/content/site.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (path: string) => readFileSync(join(root, path), "utf8");

describe("animación de la transmisión", () => {
  const home = read("src/components/Home.astro");
  const page = read("public/animacion/transmision.html");

  it("no carga el iframe en el HTML inicial", () => {
    expect(home).not.toContain("<iframe");
    expect(home).toContain("prefers-reduced-motion: reduce");
  });

  it("reserva con el mismo enlace del sitio", () => {
    expect(home).toContain('<a id="animacion-reservar" href={BOOKING_URL}>');
    expect(page).toContain(BOOKING_URL);
  });

  it("no se indexa y conserva la licencia MIT", () => {
    expect(page).toContain('<meta name="robots" content="noindex">');
    expect(read("public/animacion/LICENSES.txt")).toContain("MIT License");
  });

  it("no publica un plazo para la mantención", () => {
    expect(read("animation/main.js")).not.toMatch(/\d+ horas/);
    expect(page).not.toContain("full en 2 horas");
  });

  it("tiene las imágenes de respaldo", () => {
    for (const file of ["portada.webp", "portada-movil.webp"]) {
      expect(existsSync(join(root, "public/animacion", file)), file).toBe(true);
    }
  });
});
