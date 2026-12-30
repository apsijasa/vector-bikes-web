#!/bin/sh
# Rebuilds public/animacion/transmision.html. Needs the Teardown kit (MIT): https://github.com/elvarofficial/teardown
set -eu
here=$(cd "$(dirname "$0")" && pwd)
kit=${TEARDOWN_SKILL:-$HOME/.claude/skills/teardown}
tmp=$(mktemp -d)
mkdir "$tmp/transmision"
cp "$here/main.js" "$here/style.css" "$tmp/transmision/"
TEARDOWN_OUT="$tmp/out" node "$kit/sims/build.mjs" "$tmp/transmision"
sed -e 's/<html lang="en">/<html lang="es-CL">/' \
    -e 's|<title>transmision</title>|<title>Transmisión en movimiento \| Vector Bikes</title><meta name="robots" content="noindex">|' \
    "$tmp/out/dist/transmision.html" > "$here/../public/animacion/transmision.html"
