#!/bin/sh
# Builds index.html (the whole game) by joining the files in src/ in order.
#   ./build.sh          write index.html
#   ./build.sh --check  exit 1 if index.html differs from what src/ builds
set -e
cd "$(dirname "$0")"
FILES="src/a_head.html src/b_engine.js src/b2_bevel.js src/b3_ultrasplit.js src/c_map.js src/c2_yard.js src/c3_neon.js src/c4_ashfall.js src/c5_props.js src/c6_dress.js src/c7_aegean.js src/c8_lights.js src/c9_detail.js src/c11_proto.js src/c12_proto2.js src/c13_mall.js src/c14_forest3.js src/c15_mall2.js src/c16_ashfall6.js src/c17_yard6.js src/c19_mall3.js src/c20_meridian.js src/c21_saltworks.js src/c22_ultra.js src/c23_mall_ultra.js src/c24_saltworks_ultra.js src/c10_alive.js src/d_game.js src/c18_hqdress.js src/d2_snd.js src/d3_net.js src/d4_streaks.js src/d5_killcam.js src/e0_fx.js src/e0b_fxhigh.js src/e_render.js src/d39_chars.js src/e1_viewmodel.js src/e3_class_viewmodel.js src/e2_alive.js src/d6_loadout.js src/d10_guns.js src/d12_weapons.js src/d13_atts.js src/d14_akimbo.js src/d15_compat.js src/d8_ops.js src/d7_lobby.js src/d9_audio.js src/d11_flow.js src/d16_gungame.js src/d17_modecfg.js src/d18_perks_melee.js src/d19_move.js src/d20_irons.js src/d21_perf.js src/d22_res.js src/d23_bench.js src/d24_ui.js src/d25_bots.js src/d26_endseq.js src/d27_spec.js src/d28_pov.js src/d29_hitfx.js src/d30_pad.js src/d31_ui2.js src/d32_place.js src/d33_gf_rules.js src/d34_gunfight.js src/d35_ctf.js src/d36_olobby.js src/d37_home.js src/d38_account.js src/d39_feel.js src/d40_fx.js src/d41_hud.js src/d42_drops.js src/d43_glass.js src/f_main.js"
if [ "$1" = "--check" ]; then
  tmp=$(mktemp); cat $FILES > "$tmp"
  same_file() {
    if command -v cmp >/dev/null 2>&1; then
      cmp -s "$1" "$2"
    else
      # Vercel's build image has Node.js but may not include cmp.
      node -e 'const fs = require("node:fs"); process.exitCode = fs.readFileSync(process.argv[1]).equals(fs.readFileSync(process.argv[2])) ? 0 : 1' "$1" "$2"
    fi
  }
  if same_file "$tmp" index.html; then rm -f "$tmp"; echo "index.html matches src/"; exit 0; fi
  rm -f "$tmp"; echo "index.html differs from src/ (run ./build.sh)"; exit 1
fi
cat $FILES > index.html
echo "built index.html"
