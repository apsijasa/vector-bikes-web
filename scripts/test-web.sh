#!/bin/sh
# Compuerta del sitio de Vector Bikes: chequeo, build y pruebas. Uso: pnpm gate
# Las redirecciones las aplica el hosting: se comprueban sobre el sitio publicado con
# `node scripts/check-redirects.ts <url>`.
set -eu
pnpm exec astro check
pnpm exec astro build
pnpm exec vitest run --config vitest.config.ts
echo "gate ok"
