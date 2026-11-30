#!/bin/sh
# Package the existing static game and, on preview builds only, the optional renderer.
set -eu
cd "$(dirname "$0")"
sh build.sh --check
rm -rf dist
mkdir dist
cp index.html dist/
if [ "${VERCEL_ENV:-}" = preview ]; then
  mkdir -p dist/viewmodel
  cp prototype/three-viewmodel-probe.mjs dist/viewmodel/
  cp node_modules/three/build/three.module.min.js node_modules/three/build/three.core.min.js dist/viewmodel/
  cp node_modules/three/LICENSE dist/viewmodel/three-LICENSE.txt
fi
