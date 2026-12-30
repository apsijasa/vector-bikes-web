# Sitio de Vector Bikes

Sitio informativo de Vector Bikes (`vectorbikes.cl`): portada, servicios, sucursales y privacidad, con
redirecciones permanentes de las rutas antiguas del sistema (`/taller`, `/admin`, `/seguimiento`,
`/informe`, `/aprobacion`, `/reservas/cancelar`) a `https://llave15.cl`. Las reservas en línea viven en
Llave 15 (`https://llave15.cl/vector-bikes/reservar`). Nació dentro del repositorio `vector-bikes`
(`web/vector-bikes/`) y salió a este repo en la decomisión BG-DC4.

## Comandos

| Tarea | Comando |
|---|---|
| Instalar | `pnpm install --frozen-lockfile` |
| Dev | `pnpm dev` — http://localhost:4321 |
| Chequeo | `pnpm check` |
| Build | `pnpm build` |
| Pruebas | `pnpm test` |
| Compuerta (chequeo, build y pruebas) | `pnpm gate` |
| Redirecciones contra un dominio | `node scripts/check-redirects.ts https://vectorbikes.cl` (sale 0/1/2) |

Node 24 (`.nvmrc`), pnpm 12.4.2 (`packageManager` en `package.json`). Sin base de datos ni
secretos: la única variable es `PUBLIC_WHATSAPP_NUMBER` (opcional, `.env.example`).

## Publicación

Cloudflare Workers, como sitio estático (`wrangler.jsonc`). Workers Builds compila con `pnpm build` y
publica con `npx wrangler deploy` cada cambio en `main`; las demás ramas generan una vista previa.
El dominio y sus DNS están en Cloudflare; `netlify.toml` se conserva solo como respaldo.

## Dónde vive cada cosa

- Contenido (servicios, precios, sucursales, horarios): `src/content/site.ts`.
- Redirecciones: `public/_redirects` (las aplica Cloudflare; cabeceras en `public/_headers`).
- Diseño: `src/styles/` (monocromo aprobado de Vector Bikes; los tokens en `site.css`).

## Animación de la transmisión

La sección «Así trabaja por dentro» de la portada carga `public/animacion/transmision.html`, generado
desde `animation/` con `sh animation/build.sh` (requiere el kit Teardown, MIT). No editar el HTML a mano.
