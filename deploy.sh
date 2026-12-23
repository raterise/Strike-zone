#!/bin/sh
# Package the static game and the Kestrel renderer on Vercel builds.
set -eu
cd "$(dirname "$0")"
sh build.sh --check
rm -rf dist
mkdir dist
cp index.html dist/
# smaller page for players: minified script and styles (tools/minify.mjs); the source stays as it is
(node -v; node tools/minify.mjs dist/index.html) > dist/minify-log.txt 2>&1 || echo "exit $?" >> dist/minify-log.txt  # never fails the deploy; what happened is in /minify-log.txt
# surface texture atlases for maps that use them (see tools/tex)
mkdir -p dist/tex
cp tex/*.jpg tex/*.png tex/*.bin dist/tex/
# rigged character models and third-person guns (see tools/chars)
mkdir -p dist/chars
cp chars/*.szc chars/*.szw chars/*.sza chars/*.jpg dist/chars/ && mkdir -p dist/chars/thumbs && cp chars/thumbs/*.jpg dist/chars/thumbs/
case "${VERCEL_ENV:-}" in
preview|production)
  mkdir -p dist/viewmodel
  cp prototype/three-viewmodel-probe.mjs dist/viewmodel/
  cp prototype/assets/szd-kestrel-v7.glb dist/viewmodel/
  # Class viewmodel overlay (Halberd so far): modules, glove/arm rig and weapon art.
  mkdir -p dist/viewmodel/class
  cp prototype/class-viewmodel/*.mjs prototype/class-viewmodel/*.js dist/viewmodel/class/
  cp prototype/assets/M4_Viewmodel.glb prototype/assets/szd-halberd-50.glb prototype/assets/szd-p90.glb prototype/assets/szd-vk12.glb prototype/assets/szd-warden-authored.glb prototype/assets/szd-warden-motion.json prototype/assets/szd-knife.glb prototype/assets/szd-knife-stab.json prototype/assets/szd-mp5.glb dist/viewmodel/
  cp prototype/assets/CREDITS.txt dist/viewmodel/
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
