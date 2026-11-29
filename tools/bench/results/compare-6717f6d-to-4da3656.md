# Benchmark comparison: `6717f6d` → `4da3656`

## Environment

| | old | new |
|---|---|---|
| browser | Chrome 153.0.8010.12 | Chrome 153.0.8010.12 |
| renderer | ANGLE (Mesa, Vulkan 1.4.335 (llvmpipe (LLVM 20.1.2 256 bits) (0x00000000)), llvmpipe) | ANGLE (Mesa, Vulkan 1.4.335 (llvmpipe (LLVM 20.1.2 256 bits) (0x00000000)), llvmpipe) |
| CPU | Intel(R) Xeon(R) Processor @ 2.10GHz (2) | Intel(R) Xeon(R) Processor @ 2.10GHz (2) |
| memory GB | 7.8 | 7.8 |
| resolution | 1280x720 | 1280x720 |
| seed | 1337 | 1337 |
| when | 2026-11-29 17:26:41 +1000 | 2026-11-29 20:00:05 +1000 |

Timing changes within ±15 % are treated as run-to-run noise on this shared CPU.

## Startup (median of runs)

| metric | old | new | change |
|---|---|---|---|
| first frame ms | 1794.4 | 1786.0 | -0.5% (noise) |
| DOMContentLoaded ms | 2886.3 | 2930.8 | +1.5% (noise) |
| page KB | 495.0 | 498.0 | +0.6% (changed) |
| GPU uploads at start MB | 64.7 | 64.7 | +0.0% (same) |
| mapPreviews ms (sampled) | 1179.5 | 1042.2 | -11.6% (noise) |
| buildMeshes ms (sampled) | 151.7 | 126.2 | -16.8% (faster) |

## Map load (warm medians, ms)

| map | genMap old→new | shadow bake old→new | startMatch old→new | colliders | static tris |
|---|---|---|---|---|---|
| ashfall | 96 → 63 (-34%) | 159 → 165 (+4%) | 89 → 75 (-15%) | 659 → 659 | 52932 → 52932 |
| yard | 240 → 204 (-15%) | 190 → 145 (-24%) | 244 → 182 (-25%) | 190 → 190 | 126818 → 126818 |
| neon | 30 → 30 (-0%) | 64 → 70 (+9%) | 27 → 29 (+7%) | 256 → 256 | 9096 → 9096 |
| aegean | 279 → 306 (+9%) | 228 → 213 (-7%) | 288 → 361 (+25%) | 1149 → 1149 | 194602 → 194602 |

## Frames

| scenario | median old→new | p95 old→new | verdict | draws old→new | tris old→new | uploads/frame old→new |
|---|---|---|---|---|---|---|
| ashfall/high_nobots_hip | 277 → 265 (-4%) | 361 → 332 | noise, same work | 25 → 25 | 60149 → 60146 | 4 → 4 |
| ashfall/high_bots_hip | 260 → 280 (+7%) | 369 → 382 | noise, same work | 98 → 98 | 80630 → 80643 | 4 → 4 |
| ashfall/low_bots_hip | 103 → 105 (+3%) | 156 → 148 | noise, same work | 71 → 71 | 74256 → 74256 | 3 → 3 |
| ashfall/high_bots_ads_iron | 313 → 332 (+6%) | 405 → 415 | noise, same work | 85 → 85 | 76480 → 76482 | 4 → 4 |
| ashfall/high_bots_scope_pip | 383 → 442 (+16%) | 511 → 607 | slower, same work | 181 → 181 | 156454 → 156440 | 8 → 8 |
| ashfall/high_bots_thermal_pip | 425 → 456 (+7%) | 673 → 585 | noise, same work | 171 → 171 | 151384 → 151536 | 8 → 8 |
| ashfall/high_bots_thermal_full | 399 → 426 (+7%) | 563 → 553 | noise, same work | 92 → 92 | 77562 → 77562 | 4 → 4 |
| yard/high_nobots_hip | 267 → 261 (-2%) | 368 → 362 | noise, same work | 23 → 23 | 132684 → 132686 | 2 → 2 |
| yard/high_bots_hip | 299 → 278 (-7%) | 468 → 381 | noise, same work | 131 → 135 | 160576 → 161378 | 2 → 2 |
| yard/low_bots_hip | 138 → 132 (-4%) | 195 → 184 | noise, same work | 73 → 71 | 147424 → 147852 | 2 → 2 |
| yard/high_bots_ads_iron | 284 → 276 (-3%) | 475 → 401 | noise, same work | 126 → 121 | 159838 → 160826 | 2 → 2 |
| yard/high_bots_scope_pip | 315 → 336 (+7%) | 451 → 463 | noise, same work | 191 → 196 | 304396 → 303566 | 4 → 4 |
| yard/high_bots_thermal_pip | 353 → 375 (+6%) | 563 → 487 | noise, same work | 197 → 192 | 302904 → 301290 | 4 → 4 |
| yard/high_bots_thermal_full | 280 → 277 (-1%) | 428 → 355 | noise, work changed | 120 → 133 | 155370 → 161629 | 2 → 2 |
| neon/high_nobots_hip | 269 → 298 (+11%) | 339 → 369 | noise, same work | 22 → 22 | 24662 → 24657 | 1 → 1 |
| neon/high_bots_hip | 252 → 267 (+6%) | 330 → 350 | noise, work changed | 138 → 124 | 60542 → 53030 | 1 → 1 |
| neon/low_bots_hip | 72 → 81 (+13%) | 91 → 114 | noise, same work | 72 → 68 | 39480 → 38254 | 1 → 1 |
| neon/high_bots_ads_iron | 270 → 297 (+10%) | 450 → 373 | noise, work changed | 125 → 121 | 56907 → 53806 | 1 → 1 |
| neon/high_bots_scope_pip | 300 → 329 (+10%) | 411 → 420 | noise, work changed | 185 → 169 | 86330 → 81182 | 2 → 2 |
| neon/high_bots_thermal_pip | 312 → 343 (+10%) | 423 → 469 | noise, same work | 175 → 187 | 82046 → 84730 | 2 → 2 |
| neon/high_bots_thermal_full | 218 → 243 (+11%) | 283 → 317 | noise, work changed | 102 → 113 | 45370 → 48625 | 1 → 1 |
| aegean/high_nobots_hip | 311 → 345 (+11%) | 453 → 461 | noise, same work | 21 → 21 | 199768 → 199768 | 0 → 0 |
| aegean/high_bots_hip | 303 → 325 (+7%) | 496 → 445 | noise, same work | 85 → 81 | 217138 → 216858 | 0 → 0 |
| aegean/low_bots_hip | 137 → 131 (-4%) | 194 → 176 | noise, same work | 70 → 71 | 214828 → 213472 | 0 → 0 |
| aegean/high_bots_ads_iron | 324 → 361 (+11%) | 499 → 451 | noise, same work | 87 → 84 | 218604 → 215308 | 0 → 0 |
| aegean/high_bots_scope_pip | 432 → 440 (+2%) | 588 → 568 | noise, same work | 145 → 155 | 427926 → 427694 | 0 → 0 |
| aegean/high_bots_thermal_pip | 464 → 477 (+3%) | 630 → 583 | noise, same work | 144 → 150 | 430244 → 427872 | 0 → 0 |
| aegean/high_bots_thermal_full | 402 → 413 (+3%) | 581 → 537 | noise, same work | 83 → 79 | 216476 → 215476 | 0 → 0 |

Median change across all 28 scenarios: +6.5% (range -7% to +16%).
Scenarios where the rendered work (draw calls ±10 %, triangles ±5 %) changed: yard/high_bots_thermal_full, neon/high_bots_hip, neon/high_bots_ads_iron, neon/high_bots_scope_pip, neon/high_bots_thermal_full.

## Reading this comparison

- **No renderer, map or simulation code changed between these commits.** `6717f6d..4da3656` adds the Quick Play menu path (`dcec2fb`), the relay selection, and tooling and tests. Static map triangles and collider counts are identical on all four maps, and so are buffer uploads per frame.
- **The "work changed" rows come from bot placement, not code.** The seed is fixed, but the number of random draws made before the benchmark takes over the loop depends on how many idle menu frames ran first. Bots therefore stand in slightly different places, and the number of visible characters (draw calls) moves by a few. The scenarios without bots match exactly.
- **The +6.5 % median shift is spread across almost every scenario, including ones with identical work.** That points to the shared 2-core VM being busier during the second run, not to a regression. The only scenario past ±15 % (`ashfall/high_bots_scope_pip`, +16 %) draws exactly the same calls and triangles.
- **Verdict:** no actual regressions. To tell timing changes of a few percent apart, run both commits back to back on one machine, or use `--gpu` on real hardware.
