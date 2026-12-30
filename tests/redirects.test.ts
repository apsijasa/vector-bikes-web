import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkRedirects } from "../scripts/check-redirects.ts";

const SITE = "https://vectorbikes.cl";
const rules = readFileSync(new URL("../public/_redirects", import.meta.url), "utf8")
  .split("\n")
  .filter((line) => line.trim() !== "" && !line.startsWith("#"))
  .map((line) => line.trim().split(/\s+/) as [string, string, string]);

/** Imita al hosting: primera regla que calza, `:splat` y la consulta original. */
function redirect(path: string): { status: number; location: string } | null {
  const url = new URL(path, SITE);
  for (const [from, to, status] of rules) {
    const base = from.replace(/\/\*$/, "");
    const splat = from.endsWith("/*") && url.pathname.startsWith(`${base}/`);
    if (url.pathname !== from && !splat) continue;
    const target = to.replace(":splat", url.pathname.slice(base.length + 1));
    return { status: Number.parseInt(status, 10), location: `${target}${url.search}` };
  }
  return null;
}

describe("_redirects", () => {
  it("lleva las rutas del sistema a Llave 15 conservando ruta y consulta", () => {
    for (const path of [
      "/taller",
      "/taller/ordenes/1?a=b",
      "/admin",
      "/admin/login?next=%2Ftaller",
      "/seguimiento/abc?utm=x",
      "/informe/t",
      "/aprobacion/t",
      "/reservas/cancelar?token=t",
    ]) {
      expect(redirect(path), path).toEqual({ status: 301, location: `https://llave15.cl${path}` });
    }
  });

  it("deja en el sitio sus páginas y las rutas que solo se parecen", () => {
    for (const path of [
      "/",
      "/privacidad",
      "/servicios",
      "/sucursales",
      "/talleres",
      "/reservas",
      "/administracion",
      "/informes",
    ]) {
      expect(redirect(path), path).toBeNull();
    }
  });
});

describe("check-redirects", () => {
  it("acepta un sitio que redirige bien y marca uno que no", async () => {
    const good: typeof fetch = async (input) => {
      const url = new URL(String(input));
      if (["/", "/privacidad", "/servicios", "/sucursales"].includes(url.pathname))
        return new Response("", { status: 200 });
      const hit = redirect(`${url.pathname}${url.search}`);
      if (hit === null) return new Response("", { status: 404 });
      return new Response(null, { status: hit.status, headers: { location: hit.location } });
    };
    const checks = await checkRedirects(SITE, good);
    expect(checks.every((check) => check.ok)).toBe(true);
    const broken: typeof fetch = async () => new Response("", { status: 200 });
    expect((await checkRedirects(SITE, broken)).some((check) => !check.ok)).toBe(true);
  });
});
