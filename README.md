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
| Compuerta (chequeo, build, pruebas y redirecciones sobre el build) | `pnpm gate` |
| Redirecciones contra un dominio | `node scripts/check-redirects.ts https://vectorbikes.cl` (sale 0/1/2) |

Node 24 (`.nvmrc`), pnpm 12.4.2 (`corepack pnpm@12.4.2 …` en `.replit`). Sin base de datos ni
secretos: la única variable es `PUBLIC_WHATSAPP_NUMBER` (opcional, `.env.example`).

## Publicación

Replit Autoscale `vector-bikes-web`, conectado a este repositorio. Build y arranque en `.replit`:
`corepack pnpm@12.4.2 install --frozen-lockfile && corepack pnpm@12.4.2 build` y
`HOST=0.0.0.0 PORT=4321 node dist/server/entry.mjs`.

## Dónde vive cada cosa

- Contenido (servicios, precios, sucursales, horarios): `src/content/site.ts`.
- Redirecciones: `src/lib/redirects.ts` y `src/pages/[...path].ts`.
- Diseño: `src/styles/` (monocromo aprobado de Vector Bikes; los tokens en `site.css`).
