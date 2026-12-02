#!/bin/sh
# Package the static game and the Kestrel renderer on Vercel builds.
set -eu
cd "$(dirname "$0")"
sh build.sh --check
rm -rf dist
mkdir dist
cp index.html dist/
case "${VERCEL_ENV:-}" in
preview|production)
  mkdir -p dist/viewmodel
  cp prototype/three-viewmodel-probe.mjs dist/viewmodel/
  cp prototype/roster-viewmodels.mjs dist/viewmodel/
  cp prototype/assets/szd-kestrel-v7.glb dist/viewmodel/
  if [ "${VERCEL_ENV:-}" = preview ]; then
    cp prototype/assets/szd-sidearm-p9.glb dist/viewmodel/
    cp prototype/assets/szd-hornet-smg.glb dist/viewmodel/
    cp prototype/assets/szd-breacher.glb dist/viewmodel/
    cp prototype/assets/szd-longshot-dmr.glb dist/viewmodel/
    cp prototype/assets/szd-vector-marksman.glb dist/viewmodel/
    cp prototype/assets/szd-halberd-50.glb dist/viewmodel/
    for model in prototype/assets/szd-*.glb; do
      if [ ! -f "dist/viewmodel/${model##*/}" ]; then cp "$model" dist/viewmodel/; fi
    done
  fi
  mkdir -p dist/viewmodel/loaders dist/viewmodel/utils
  # The static preview uses relative module paths instead of an npm-aware bundler.
  sed "s|} from 'three';|} from '../three.module.min.js';|" \
    node_modules/three/examples/jsm/loaders/GLTFLoader.js > dist/viewmodel/loaders/GLTFLoader.js
  sed "s|} from 'three';|} from '../three.module.min.js';|" \
    node_modules/three/examples/jsm/utils/BufferGeometryUtils.js > dist/viewmodel/utils/BufferGeometryUtils.js
  cp node_modules/three/build/three.module.min.js node_modules/three/build/three.core.min.js dist/viewmodel/
  cp node_modules/three/LICENSE dist/viewmodel/three-LICENSE.txt
  ;;
esac
