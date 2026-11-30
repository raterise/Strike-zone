# Three.js first-person viewmodel — integration contract (phase 1)

Status: the preview integration is implemented with a procedural rifle and placeholder arms. Hosted preview and hardware GPU acceptance are pending.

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

## Implemented preview

- Three.js is pinned to npm version `0.180.0` with a lockfile. The preview build copies the library and its MIT license into `dist/viewmodel/`; the browser loads the same-origin ES modules only when requested.
- Vercel must expose its system environment variables so the build can see `VERCEL_ENV=preview`. Builds with any other value (including unset) package only the static game.
- The opt-in is `?viewmodel=three` on the Strike Zone Vercel preview and on local HTTP when serving the packaged preview. Remove the parameter and reload to compare the legacy renderer.
- The Kestrel v6 GLB supports the base Assault Rifle (`ar`) with the default foregrip. It supports both magazine sizes and uses the authored rear sight and front post for the ADS line. Other weapons, attachments, killcams, and streak views use the existing renderer.
- The overlay reads the existing camera-space pose, iron-sight and muzzle anchors, reload progress, and muzzle flash state. The support thumb sits along the fore-end in the ready pose and curls around the magazine during reload. For reloads, the support hand reaches for the magazine, follows it down and back, then returns to the foregrip. The sleeve is weighted between the wrist and a fixed elbow so the lower arm follows the hand without translating as one rigid piece. It suppresses the legacy local gun, hands, magazine, and flash only after a successful overlay draw. The overlay follows the world canvas backing resolution, including the reduced render scale in Low graphics, and updates its drawing buffer only when that resolution changes.

## Local verification

```sh
npm ci
VERCEL_ENV=preview sh deploy.sh
node --test tests/viewmodel/probe.test.mjs
python3 tests/viewmodel/browser.py
python3 -m http.server 8000 --directory dist
```

Open `http://127.0.0.1:8000/?viewmodel=three` and start Quick Play with the default Assault loadout. The browser test uses Playwright Chromium with software WebGL. It checks packaging and opt-in, visible pixels in hip-fire and ADS, absence of double drawing in the local pass, switching weapon, resize, context loss and recovery, and fallback on module load failure.

## Hosted preview and hardware acceptance

1. Open the branch preview from PR #2 and append `?viewmodel=three`. Start Quick Play with the default Assault loadout. The Kestrel has a slate finish and a centred amber post. Its approved open-notch sight is Kestrel-specific. Give each future gun its own iron-sight geometry and sight anchors.
2. Aim down sights, fire, reload, sprint, swap to the sidearm and back, then resize the browser and switch tabs. Confirm the sights line up, the rifle is visible once, and the sidearm keeps its original model.
3. Reload the same URL without the parameter and repeat on the same map and graphics settings. Record device, browser, and frame timing if the flagged run feels slower.
4. Follow the existing branch relay checks in [tests/net/README.md](../tests/net/README.md). Open the branch alias in two windows, verify the test relay shown under Play Online, then create and join the same room. Check movement, hit registration, reconnect, and host handoff. Stop at the lobby if it reports the test relay is unavailable.
