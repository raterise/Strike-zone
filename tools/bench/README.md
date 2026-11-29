# Baseline benchmark

`bench.py` measures the static frontend (`index.html`) without changing it. It serves the repo on
`127.0.0.1`, injects `inject.js` before the game script, then:

1. **Startup** (cold, 3 fresh tabs): time to the first `requestAnimationFrame`, DOMContentLoaded, load,
   page size, GPU buffer uploads made during startup, and sampled CPU-profile time for the startup
   functions (`buildMeshes`, `mapPreviews`, `genMap`, `fxBakeStatic`, `fxBakeAO`, ...).
2. **Map load** (warm, 3 runs per map): `genMap`, the static shadow bake, the AO bake, `startMatch`,
   collider count and static triangle count.
3. **Frames**: the game's own loop is parked and frames are driven in the same order as `loop()`
   (`update` twice, killcam hooks, `render`, `hud`, `overlay`, `scopeOv`), with a 1-pixel `readPixels`
   after `render` so GPU work is included. Seven scenarios on each of the four maps:

   | scenario | quality | bots | weapon / view |
   |---|---|---|---|
   | high_nobots_hip | high | 0 | AR, hip |
   | high_bots_hip | high | 7 | AR, hip |
   | low_bots_hip | low | 7 | AR, hip |
   | high_bots_ads_iron | high | 7 | AR, aiming down iron sights |
   | high_bots_scope_pip | high | 7 | sniper, 4x scope, picture-in-picture |
   | high_bots_thermal_pip | high | 7 | sniper, thermal, picture-in-picture |
   | high_bots_thermal_full | high | 7 | sniper, thermal, full-screen |

   Each reports median and p95 frame time, simulation time, render time, draw calls, triangles and
   buffer uploads per frame.
4. **Per-pass breakdown**: a second, shorter run that forces a GPU sync at each pass boundary
   (world, picture-in-picture scope, sky, dynamic shadows, characters, particles, post-processing,
   viewmodel attachments, 2D HUD). The syncs add overhead, so use it for proportions, not totals.

Math.random is seeded (`window.__SZ_SEED`) so bots and spawns repeat between runs.

```
pip install playwright && playwright install chromium   # once
python3 tools/bench/bench.py            # full run, ~40 min on a 2-core software-GL box
python3 tools/bench/bench.py --quick    # one map, short smoke run
python3 tools/bench/bench.py --gpu      # use the machine's graphics card
python3 tools/bench/bench.py --res 1920x1080 --maps aegean
```

Results go to `tools/bench/results/baseline-<commit>-<stamp>.json` and `.md`; the commit in the name is the one measured. Compare runs from the same
machine and mode only.
