# Strike Zone Delta

Browser FPS, live at the Vercel production deploy of `main`. Owner: Lachlan. He tests on preview links, on a weak Windows work laptop (the
performance target) and a Mac mini. Report changes concisely; offer next steps as a numbered list.

## Rules

- **Never push to `main` without Lachlan saying to push it live.** Pushing any other branch deploys a preview; that's fine without asking.
- Several chats work here at once (characters, weapons, maps). Fetch and merge `origin/main` before starting; keep to your own files, and tell
  Lachlan what to pass on when you touch someone else's.
- Don't touch the sound (`src/d2_snd.js`, `src/d9_audio.js`) or `src/e1_viewmodel.js`. No changes to production multiplayer config
  (`server/`). Never use the Supabase secret key.
- Maps are original: no copies of CoD maps. Graphics settings never change layout or gameplay.
- "Faster" never means visibly worse. Measure before and after, and say what was measured on (this sandbox has no graphics card).
- Credits: Lachlan handles the licence credits for models he supplies; keep `prototype/assets/CREDITS.txt` accurate.

## Build

- `index.html` is generated (1.7 MB): edit `src/`, run `./build.sh`, commit both. Search `src/`, never `index.html`.
  **Forgetting to commit `index.html` fails the deploy.** On a merge conflict in it, resolve `src/`, then `./build.sh`.
- `npm ci --ignore-scripts` once, then `VERCEL_ENV=preview sh deploy.sh` makes `dist/` exactly as Vercel does (minified by
  `tools/minify.mjs`; if that fails the page ships unminified and `/minify-log.txt` says why). `dist/` and `node_modules/` are not in git.
- A new file in `src/` goes in the `FILES` list in `build.sh`. All files share one global scope: a second `const` with the same name stops
  the game loading, and a second `function` silently replaces the first.
- Previews: `strike-zone-git-<branch, / as ->-corvea-os.vercel.app`. Deploy status: `gh api repos/raterise/Strike-zone/commits/<sha>/status --jq .state`.

## Where things are

Hand-written WebGL 1 in `src/`; first-person guns and arms are a separate three.js canvas on top.

| Area | Files |
|---|---|
| Renderer, world shader, map textures | `b_engine.js`, `e_render.js`, `e0_fx.js` (shadows, post), `e0b_fxhigh.js` (High+) |
| Ultra | `b3_ultrasplit.js` (Stackyard shader copies), `c22_ultra.js` (shared detail), `c23_mall_ultra.js`, `c24_saltworks_ultra.js` |
| Maps | Ashfall `c16`, Stackyard `c17`, Forest `c14`, Mall `c19`, Meridian `c20`, Saltworks `c21`, Aegean `c7`, Neon `c3`; shared: `c_map`, `c8_lights` (baked light), `c9_detail`, `c11`-`c13`, `c15` |
| Characters, skins, exo suit, thrusters | `d39_chars.js`; assets `chars/`; tools `tools/chars/` |
| Armoury, lobby, home | `d7_lobby.js` (`ARM` = the item list), `d36_olobby.js`, `d37_home.js`; styles in `a_head.html` |
| First-person weapons | `prototype/class-viewmodel/`: **read the CLAUDE.md there first**; loader `e3_class_viewmodel.js` |
| Match, modes, bots | `d_game.js`, `d25_bots.js`, `d33`-`d35`, `d16_gungame.js` |
| Online | `d3_net.js` (browser), `server/src/index.js` (Cloudflare), accounts `d38_account.js` |

`c2_yard.js` and `c4_ashfall.js` (the first Stackyard and Ashfall) are not on the menu, but the parity tests and other maps use them: keep.

## Characters

- One skeleton, several meshes chosen by height on screen (`LOD_PX`): `vet_h`, `vet`, `vet_c5`, `vet_k2`, `vet_k1`, `vet_k0`. The exo suit
  is its own model (`vet_exo`, `vet_exo_h`) and the thrusters are separate too; the small meshes have both built in.
- **A new operator model needs the exo suit and the thrusters fitted to it.**
- New skin: one entry in `SKINS`, plus sheets from `tools/chars/build_patterns.py` (body `pat_`, sleeves `fppat_`) and a picture in
  `chars/thumbs/`. Planned ones are in `SKIN_SOON` and show locked.
- Dev switches in the console: `SKC.exo=false`, `SKC.lod='k2'`, `SKC.skip=true`, `SKC.animFull=true`.

## Traps

- **Texture slots are shared by everything.** Take a free one from the `UNITS` list in `b_engine.js` and add it there. Four features once all
  used slot 12, and only playing one map after another showed it. Same for shader `#define` names.
- `progVariant` (Saltworks) relinks the world shader, so every uniform location changes: read them from `U`, never keep one.
- In the shadow pass `U.uM` belongs to another program. Check `U.uM===FX.dU.uM` before setting anything else.
- A lite map (`genMapLite`) sits behind the menu; matches rebuild it in full.
- Vertex material numbers: 60 skinned character, 61 far character (colour per vertex), 70+ Saltworks Ultra. Look for a free one first.

## Checks

| What | Command |
|---|---|
| Unit | `node --test tests/viewmodel/probe.test.mjs tests/drs.test.mjs tests/gunfight/*.test.mjs` |
| Movement, collision, weapons unchanged | `python3 tests/parity/parity.py` |
| A quick match | `python3 tests/smoke/quickplay.py` |
| Maps unchanged, no clashes between maps | `tools/check/fingerprint.py` (see its docstring) |
| Opening time | `python3 tools/check/open_time.py dist` |
| Unused code | `node tools/deadcode.mjs` |

Look at a picture before saying something visual is fixed. Commit or push only finished steps, and check the deploy went through.
