#!/bin/sh
# Compuerta del sitio de Vector Bikes: chequeo, build, pruebas y redirecciones contra el servidor
# construido. Uso: pnpm gate (= sh scripts/test-web.sh)
set -eu
PORT="${WEB_PORT:-4398}"
BASE="http://127.0.0.1:$PORT"
pnpm exec astro check
pnpm exec astro build
pnpm exec vitest run --config vitest.config.ts
HOST=127.0.0.1 PORT="$PORT" node dist/server/entry.mjs >.web.log 2>&1 &
PID=$!
trap 'kill "$PID" 2>/dev/null || true' EXIT
i=0
until curl -s -o /dev/null "$BASE/"; do
  i=$((i + 1))
  if [ "$i" -ge 30 ]; then
    cat .web.log
    exit 1
  fi
  sleep 1
done
node scripts/check-redirects.ts "$BASE"
echo "gate ok"
