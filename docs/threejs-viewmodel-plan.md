# Three.js first-person viewmodel — integration contract (phase 1)

Status: design and integration guardrails. **No renderer migration or Three.js dependency has been shipped yet.**

## Baseline and branch
- Base branch: `perf/baseline-harness` (draft PR #1, unmerged).
- Feature branch: `feat/threejs-viewmodel-foundation`.
- Keep PR #1 separate; don't merge this feature until baseline and manual live multiplayer checks are complete.

## Verified code landmarks
- `src/b_engine.js`: one existing `webgl` context on canvas `#c`, custom shaders, VBOs and draw pipeline.
- `src/e_render.js`: `buildMeshes()` and `gunGeoV()` create procedural weapon geometry and simple first-person hand geometry.
- `src/f_main.js`: game loop and weapon/gameplay state.
- `build.sh`: concatenates ordered `src/*` files into `index.html`; `build.sh --check` detects drift.
- Multiplayer is in `src/d3_net.js`; don't change relay routing or room protocol for this prototype.

## Rendering approach
Use a **second, transparent canvas layered over the existing world canvas**, with a dedicated Three.js WebGLRenderer for the local player's first-person weapon and hands only. This avoids mixing Three.js state with the existing raw WebGL context. Keep the overlay pointer-events:none and below HUD. Do not render the world, other players, projectiles or hitboxes through Three.js in phase 1.

The existing world canvas must still render as normal. Clear the viewmodel canvas to transparent every frame. Handle resize and device pixel ratio, with a conservative DPR cap and a switch to disable the overlay. Handle WebGL context loss; immediately restore legacy rendering rather than leaving invisible weapons.

### Critical occlusion requirement
A transparent overlay **does not share the world depth buffer**. This is intentional for an FPS viewmodel, but inspect clipping, muzzle position, wall intersections and ADS sight alignment before acceptance. Do not claim that the viewmodel is physically occluded by world geometry.

### Compatibility gate
Only activate the new renderer when **all** of these hold:
1. Explicit preview-only opt-in is enabled (off by default).
2. Three.js loads successfully and WebGL context creation succeeds.
3. A compatible weapon + arm asset has loaded.
4. The current gameplay mode supports the prototype.

If any gate fails, keep legacy weapon and hand rendering. Avoid drawing both at once. Never make production depend on a CDN asset or module load for core gameplay.

### Data ownership
Game state remains authoritative in the existing engine. A narrow, read-only viewmodel adapter receives weapon ID, ADS fraction, recoil, sprint, reload state, camera/view orientation and time delta. Three.js animations must never alter weapon timing, ammunition, fire rate, hits, network messages or physics.

### Asset contract for Claude
- First deliverable: one rifle and two rigged arms, ideally a single glTF/GLB with consistent named bones and attachment anchors.
- Animation clips: idle, aim/ADS, fire/recoil, reload, sprint (names and actual coverage documented).
- Grip points and sight line should be measurable and adjustable without modifying hit detection.
- Document triangle counts, texture sizes, GPU memory estimates and licensing/asset provenance.
- Provide a placeholder fallback when an animation or attachment is absent.

## Implementation sequence
1. Add opt-in feature flag and renderer lifecycle scaffold; no visual replacement.
2. Add Three.js dependency via a pinned, reproducible asset/build approach compatible with the current static single-file deployment. Don't depend on unpinned remote CDN URLs.
3. Render a test primitive in the overlay in a preview only, verify transparent composition, sizing and context-loss fallback.
4. Connect a read-only viewmodel state adapter.
5. Swap in the rifle/arms asset behind the same flag; suppress legacy first-person geometry only after the replacement is ready.
6. Compare GPU benchmarks and visual behavior, then decide whether to expand scope.

## Acceptance checklist
- `./build.sh --check` passes and existing parity, Quick Play, and multiplayer simulation tests pass.
- Legacy mode visually and behaviorally unchanged with flag off.
- Feature flag never enables Three.js automatically on production.
- No new calls to the production multiplayer relay from a preview.
- Test rifle visible in hip-fire and ADS, no double-rendered weapon, no blank weapon during load failure.
- Resize, device pixel ratio, tab background/foreground, and WebGL context loss handled.
- Measured performance on a real GPU compared to the recorded baseline; no invented FPS claims.
- Vercel preview manual checks and live preview room test remain required before merging.

## Open engineering questions
- Exact first-person draw call sites and how to suppress only local gun/hands without affecting third-person weapon visuals.
- How the existing code distinguishes ADS, sprint and reload for a minimal adapter.
- Asset packaging under Vercel's static deployment and whether the existing `.vercelignore` needs adjustment.
- Browser support and GPU budget for a second WebGL context, particularly mobile Safari.

## Implementation log
- Added `prototype/three-viewmodel-probe.mjs`: optional, isolated overlay lifecycle, transparent canvas, test primitive, DPR cap and context-loss handling. It is not imported by the shipped game.
- Added `tests/viewmodel/probe.test.mjs`: Node built-in test runner with a mocked Three.js API and DOM. Run with `node --test tests/viewmodel/probe.test.mjs` in a checkout. **Not yet executed in this session.**
- Next gate: select and pin the Three.js dependency, wire an explicitly opt-in preview-only harness, and run build/parity/Quick Play tests before requesting manual verification.
