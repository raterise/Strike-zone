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
  cp prototype/assets/szd-kestrel-v7.glb dist/viewmodel/
  cp prototype/assets/szd-sidearm-p9.glb dist/viewmodel/
  mkdir -p dist/viewmodel/loaders dist/viewmodel/utils
  # The static preview uses relative module paths instead of an npm-aware bundler.
  sed "s|} from 'three';|} from '../three.module.min.js';|" \
    node_modules/three/examples/jsm/loaders/GLTFLoader.js > dist/viewmodel/loaders/GLTFLoader.js
  sed "s|} from 'three';|} from '../three.module.min.js';|" \
    node_modules/three/examples/jsm/utils/BufferGeometryUtils.js > dist/viewmodel/utils/BufferGeometryUtils.js
  cp node_modules/three/build/three.module.min.js node_modules/three/build/three.core.min.js dist/viewmodel/
  cp node_modules/three/LICENSE dist/viewmodel/three-LICENSE.txt
fi
