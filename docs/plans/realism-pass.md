# Realism pass (started on Aegean)

Step 1 and 2 of the realism plan: real image textures and material-based lighting, Aegean first.

- **Textures** are generated in code by `tools/tex/gen_aegean.py`. There are no downloads and no AI credits.
  - The script builds two 2048×1024 JPEG atlases in `tex/`, each 4×2 cells of 512 px (a 480 px tile plus a 16 px wrapped gutter).
  - `aegean_a.jpg` holds colour detail, with a mean of about 0.5. The shader multiplies the map's own colour by 2× this.
  - `aegean_n.jpg` holds the tangent normal in RG and roughness in B.
  - Tiles: plaster, lane paving with white grout, rock face, rocky ground, flagstones with whitewashed joints, cut stone blocks, painted planks (not used yet) and weathered wood.
- **Shader** (`b_engine.js`, `uTex`):
  - Picks a tile by material and face. Aegean uses:
    - 10 (plaster walls / lane paving)
    - 9 (rock face / rocky ground)
    - 11 and 2 (stone blocks / flagstones)
    - 6 (wood)
  - Samples with `texture2DGradEXT`, so tile wraps don't seam at mip changes.
  - Normal-maps against the face's world axes, adds roughness-driven sun highlights and a sky fresnel, and keeps large-scale variation to hide the repeat.
  - The old glare term no longer applies to textured surfaces.
- **Loading:** atlases load per map from `tex/<map>_*.jpg` (texture units 6 and 7). Until they arrive, or on Low, the map draws its procedural surfaces as before. `deploy.sh` copies `tex/` into `dist/`.
- Flat HQ ground patches are skipped on textured maps; the texture carries the wear.
- **Next:** check on the work laptop, then roll out to the other maps (each needs its own tile set), then baked lighting, then real prop models.

## Aegean pass 2: the smaller things

- **Foliage:** `leafBall` draws a jittered, smooth-shaded icosphere, with a leaf texture as atlas tile 6 (material 27).
  - Olive trees now have a gnarled, twisting trunk with limbs, bark material 15 and a canopy of flattened leaf balls.
  - Planters, window pots and door clumps (`blobs`) use leaf balls in place of boxes.
  - Bougainvillea has a leafy body, finer flower cards and leaf texture.
- **Windows:** frame, dark reveal, glass with white glazing bars, louvred shutters folded back, sill and lintel, and some pots on the sills.
- **Doors:** a brass handle, and wall lanterns over some doors.
- **Windmill:** smooth tower, layered thatch cap, a step and door frame, and sails that sag in the middle.
- **Roofs:** an invisible barrier sits over every rooftop, arch and landmark 2.4 m or taller.
  - These colliders are flagged `pc`, so they block players only: `rayWorld` ignores them for shots and grenades, and `floorAt` ignores them as floors.
  - Chimneys, water heaters and the roof kit are gone; domes stay because they're seen from the street.
  - Check: from 490k standing spots and directions, no mantle or jump-mantle reaches anything above 2.4 m.
- Cistern and arch undersides use the plaster tile, not paving.
- The collision golden was updated: Aegean has more colliders now, from the barriers and the removed roof kit.

## Rollout: the urban atlas (Ashfall, Stackyard, Neon, Dead Mall)

- **Per-map rules:** the shader no longer hard-codes Aegean's tiles. `TEXMAPS` in `b_engine.js` gives each map an atlas file (`f`) and up to 12 rules `[material, face, tile, metres per tile]`, sent as `uTR[12]`; the first match wins. Faces: 0 any, 1 walls, 2 not walls, 3 walls and undersides, 4 floors and tops. Aegean's rules reproduce its old mapping exactly (renders match apart from clouds and the windmill).
- **One shared atlas** for the four urban maps, `tools/tex/gen_urban.py` → `tex/urban_a.jpg`, `tex/urban_n.jpg` (about 1 MB together, loaded once and reused when you switch between these maps). Tiles: cast concrete wall (formwork lines, tie holes, water streaks), concrete slab (saw-cut joints, cracks, stains, tyre marks), brick (grey mortar, overfired bricks, soot), asphalt (aggregate, cracks, alligator patch, repairs), rubble and ash ground, corrugated sheet (paint, chips, rust), painted planks, weathered wood.
- **Mapping:**

| Map | Textured materials |
|---|---|
| Ashfall | concrete walls and floors (2), brick (1), asphalt (3), rubble ground (4), sheet metal walls (5), wood (6) |
| Stackyard | concrete (2), asphalt (3), sheet metal incl. container sides (5), wood (6) |
| Neon | concrete (2), sheet metal (5), wood (6, painted) |
| Dead Mall | concrete (2), floors (3, slab tile), brick (1), sheet metal (5), wood (6) |

- Stackyard's container colours are now material 5 (corrugated) instead of 2 (concrete), so their sides take the corrugated tile.
- Not done: Forest (its ground and most props are material 0, which has no surface detail, so it needs materials tagged first), Mall's render (10) and cladding/shutters (16, 17) stay procedural, Meridian keeps its own finishes.
- **Still to check on the work laptop:** frame rate on High on these four maps.

## Aegean: the islands out to sea

The seven block islands are now sculpted low-poly hills (`aeIslands` in `c7_aegean.js`), built into the static mesh once at map load.
- Each island is a polar grid (40 around, 10 rings out to the coast plus a skirt under the water) with one to three rounded peaks, a wavy coastline and smooth normals.
- Colour by height and slope: sand and pale rock at the waterline, dark scrub on gentle slopes, rock on steep slopes and high ground; slightly hazier the further out. A thin foam band rings each coast.
- Villages of whitewashed cubes on the four largest islands, each with a blue-domed chapel, a lighthouse on one, and six boats at anchor (motor boats and sailing boats).
- Material 0 (no surface detail or texture), no colliders, outside the shadow and baked-light areas. Same `DR` draws as before, so the rest of the map is unchanged: colliders identical, parity tests pass.
- Cost: about 8.4k more triangles in Aegean's static mesh (+3.4%), no extra draw calls.

## Water: sea swell and the fountain

- **Sea (material 8, High only):** four travelling waves plus a fine one near the camera, added to the normal in the shader (no geometry, loops with `uWT2`'s 64 s). Gentler at grazing angles and far away so it doesn't band. A tight sun glitter on the wave faces. Applies to any upward-facing material 8 on High (Aegean's sea, Meridian's sea, puddles); Low and Medium unchanged.
- **Fountain:** the jets and overflow were streams of cube particles. They are now geometry in a new flowing-water material 28: eight thin jets arcing from the spout into the bowl, eight streams pouring off the bowl's lip, and a water disc in the bowl. Streaks run along them in the shader. Particles are now only small, short splashes where the jets and streams land (about 54 a second instead of 180). About 1.5k triangles.

## Performance pass on Aegean (Dec 2026)

Measured with `tools/bench/bench.py --maps aegean` (software GL, so compare runs, not absolute ms). Before = after the realism pass, islands and water; base = before the realism pass (26ffba7).

| | base | before | after |
|---|---|---|---|
| static triangles | 159k | 258k | 149k |
| map load (genMap) | 1.3 s | 2.5 s | 1.2 s |
| draw calls, High with bots | 406 | 485 | 238 |
| triangles drawn, High with bots | 253k | 406k | 246k |
| Low frame, with bots | 42.8 ms | 52.4 ms | 41.3 ms |
| High frame, with bots | 198.9 ms | 228.7 ms | 218.4 ms |

- **Windows** were 150k triangles (44% of the map): every part was a full box, most bevelled, with faces against the wall or too small to see. They now emit only the faces that can be seen, unbevelled: about 250 triangles a window instead of 600, same look. The High dressing picks its grass, weed and stain spots by scanning the map's faces, so it still scans the old window boxes (built with a .25 material marker and removed straight after, `aeSwapWindows`): placement is identical to before.
- **Small leaf balls** (pot plants, bougainvillea, under 30 cm) use the 20-face icosahedron instead of the 80-face one: the sway mesh went from 68k to 23k triangles. The only visible change of the pass: these small plants are a little more faceted up close.
- **Far scenery chunks:** `mkChunked` now puts everything beyond 90 m from the centre in 160 m cells instead of 20 m. Aegean had 252 tiny far chunks (sea, cliff, islands), each a draw call when in view; static chunks went from 310 to 105. Applies to every map.
- The remaining High cost over base is fragment shading (textures, sea, sky fresnel). If the work laptop struggles on High, the next lever is texturing on High only (not Medium) or a cheaper path for distant pixels.

## Forest: realism pass and performance pass (Dec 2026)

**Realism.** New atlas `tools/tex/gen_forest.py` → `tex/forest_a.jpg`, `tex/forest_n.jpg`: forest dirt (pebbles, pine needles, twigs, faint ruts), grass, rock face, mossy rock top, bark, corrugated roofing, weathered boards (horizontal and vertical). Surfaces had to be tagged first:
- `FC.dirt`/`dirt2` → 4 (dirt), `FC.trunk`/`bark` → 15 (bark); Forest v3's ridge and boulder greys (`F3RK`) → 9 (rock).
- `ncyl` always writes material 0, so logs and pine trunks (proto and High pines) are set to 15 after building (`barkMat`).
- Rules: dirt 4 m, grass (tops) 3 m, rock walls 4 m, rock tops 3 m, bark 1.5 m, roofing 2 m, wood walls horizontal boards, wood floors vertical boards.

**Performance.** Forest was ~306k triangles, 20% of them under 2 cm².
- `ncyl` takes an optional faces mask (1 cap at p, 2 cap at q, 4 sides). Logs: the bark tube has no end caps (the rings cover them) and each end ring is only its outward face (the outer one keeps its rim): 720 → 216 triangles a log, 100k → 33k on the map. Pines: no buried trunk ends, no cap on the 4 cm tip; High pines: skirts keep sides and underside, cones sides only. Pines 85k → 58k.
- The High dressing scans the map's faces to place grass, so faces left out are still written on High with a .25 material marker and `hqStripScan` removes them right after `hqDress` (generalises Aegean's window trick). Grass, fern and blob placement is identical on Forest, Aegean, Mall and Neon.
- Static mesh 169k → 91k, sway mesh 60k → 44k, triangles drawn (High, bots) 262k → 166k, map load 0.87 → 0.75 s. Renders with and without the cuts match (≤0.14% of pixels).
- **Textures are now High only** (and off in the thermal view): on software GL they cost Medium ~30%, and Medium is the setting for weaker machines. Medium and Low don't download the atlases at all. Applies to every textured map.

## Medium and Low rebalance (Dec 2026)

Measured per feature on software GL (1280x720 window, fixed views), then moved what is cheap down a preset:

| feature | cost on Medium | where now |
|---|---|---|
| uHQ shading: bounce light, sky sheen, sea swell and glitter, flowing water | ~0-1% | High + Medium |
| High dressing: grass tufts, weeds, ferns, wall stains, ground patches, detailed Forest pines | ~7-9% | High + Medium |
| surface textures | ~19% | High only (since the Forest pass) |
| SSAO and sun shafts, dynamic shadows, 2-pass bloom, resolution up to 1.5x | (High's main cost) | High only |

- On Low the same features cost more relative to its budget (uHQ +3-9%, dressing +10-15%), so Low is unchanged: no FX, flat colours, 0.8x resolution.
- Colliders don't depend on the preset (checked on every map), so mixed presets online stay fair.
- Ground patches were skipped on textured maps; now only when the textures are actually on (High).
- Medium frame time, before → after: Aegean 142 → 116 ms, Ashfall 144 → 110, Mall 143 → 105 (those had textures on Medium before), Forest 105 → 116 (gains the dressing). Low: unchanged (within noise).

## Other maps: graphics and performance pass (Dec 2026)

**Fix:** the preset rebalance made `hqBlobDraw` read `S` before its own local `S` was set, which threw and stopped the dressing (grass, stains, patches) on every map on High and Medium. Now `hqTexOn()`. Placement checked identical to before on Aegean, Forest, Mall and Neon.

**Graphics.**
- Ashfall, Stackyard and Neon already had full texture coverage (checked: almost no untextured surface left in the play areas).
- Dead Mall: urban tile 6 is now **cement render** (was painted planks, which only Neon used; Neon's wood now uses weathered wood): Mall's render walls (10) take it, and its ribbed cladding (16) takes the corrugated tile. Roller shutters (17) and shop fronts (7) stay procedural. (The urban brick tile also picks up its intended milder colour variation: it had been generated before that tweak.)
- Meridian (preview only): new yacht atlas, `tools/tex/gen_yacht.py` → `tex/yacht_*.jpg`: teak decking with caulking, carpet, marble, brushed steel, lacquered wood, upholstery. Painted panels and gloss paint stay procedural.

**Performance.** These maps are already light (23k-78k static triangles, 100-180 draw calls; Aegean is 148k). Their frame time is almost all per-pixel shading, so geometry cuts gain little.
- Box faces completely covered by another box's face (back-to-back walls, slabs) are left out (marked for the dressing scans like the Forest ncyl faces); `mkChunked` now strips any scan-only faces itself, so maps without dressing are safe. Small saving (Neon -400, Aegean -1.8k triangles), renders identical.
- Fire lights (a per-pixel loop) now reach 28 m instead of 38 m (glow there is ~2%), and Low lights only the 3 nearest: Ashfall Low ~11% faster in the view measured.

## Neon: wet streets and sign light (Dec 2026)

- **Sign lights:** at map build, Neon's glowing geometry is clustered into 2 m cells (`neonLights`, c3_neon.js; ~425 lights). The fire-light uniforms now carry a colour each (`uFC`); each frame the nearest are picked (fires first, then signs), and the last one fades out as it nears the next in line so nothing pops.
- **Wet streets (Medium and High, street level only):** each sign light streaks across the ground toward the eye (an anisotropic highlight stretched along the view direction), patchy so it reads as puddles and drying ground; the street is darkened a little where wet and picks up the night sky at grazing angles. High uses the 6 nearest lights, Medium 3. Pixels that aren't wet street only loop over fires, so other maps are unaffected.
- **Light on walls and ground:** signs already bake their glow into Neon's light texture (`c8_lights`); its strength (`lightK`) is up from 1.15 to 2.1 so the colour pools read. Free at run time.
- Cost on software GL in one view: High 216 → 226 ms (+5%), Medium 108 → 118 ms (+9%), Low unchanged.
- Gotcha: some glow triangles have non-finite colours, which made a light NaN and turned the street black; `neonLights` skips them, and the streak exponent is clamped (mediump overflow).

## Neon: rain (Dec 2026)

- Medium and High only, in `partPass` (replaces Neon's drifting dust): 2,600 streaks on High (1,300 on Medium) falling 9-12 m/s with a slight wind, in a 26 x 16 x 26 m box that follows the eye; drawn as thin view-facing streaks with the tracer mode, fading close up and with distance.
- **Roof mask:** `rainRoof` (c3_neon.js) records the highest surface in each 50 cm cell from the map's faces at build; a drop is drawn only above it, so rain stops at canopies, signs and floors above, and there's none indoors.
- **Splashes:** 140 slots on High (70 Medium), each flashing briefly at a new spot on open street every cycle.
- Cost (software GL, one view): High ~+2%, Medium ~+1%. Low unchanged (keeps the dust).

## Neon: storm (Dec 2026)

- **Lightning** (`STORM`, e2_alive.js; Medium and High): one possible strike per 11 s slot of the match clock (`1000 - matchT`, so everyone in a match sees the same strikes; ~85% of slots strike, at a random point in the slot). A strike is a bright hit, a dip, a second hit and a fading glow over ~1 s: the sky, fog and ambient light are raised for that frame (render wrapper), so the whole street flashes. A jagged bolt with a branch or two is drawn for the first half second, 75-120 m out and high in the sky (the towers hide anything lower). The rain also catches the flash.
- **Heavier rain:** 3,600 streaks on High (1,800 Medium), faster and more wind-driven; 180 splash slots (90 Medium).
- **No thunder:** the game's sound is off-limits for now; a thunder clap would hook on `STORM.age` crossing 0 (delay it by distance for realism).
- Test hook: `window.__STORMT` overrides the storm clock.

## Ultra preset, Stackyard first (Dec 2026)

A new **Ultra** graphics setting above High. High, Medium and Low are unchanged (High renders pixel-identical to before). Colliders, spawns and nav are identical on every preset (checked: same collider hash on Stackyard for all four; collision parity passes), so Ultra is visual only.
- **Plumbing:** `gUltra()` / `gHi()` (High or Ultra) in `b_engine.js`. Everything gated on High now uses `gHi()`. The map rebuilds when switching High ↔ Ultra. `texKey(id)` lets Ultra use its own atlas (`TEXMAPS[id+'_u']`, none yet). Resolution goes up to 2x on Ultra (High 1.5x).
- **Lighting (`uUl`):** soft 8-tap Poisson shadows, an 8192 static shadow map and a 2048 dynamic one; 16-sample SSAO with a wider reach and stronger mix; a cooler sky fill in shade with a sun-side sky term, so folds and edges in shadow still read; a filmic shoulder (bright concrete no longer clips); aerial perspective (colour drains into the haze with distance).
- **Stackyard geometry (`c22_ultra.js`):** real containers (trapezoid corrugation, posts, rails, castings, door ends with locking bars, cams, handles and hinges, corrugated front walls, ribbed roofs, dark slots between boxes), per-box shade and the odd box from another line; markings from a decal atlas (`tools/tex/gen_decals.py` → `tex/decals_u.png`: invented liveries, box codes, data plates, stencils); container paint material 30 (sun fade, rust streaks, chips, dirt); crates become wooden crates, stretch-wrapped loads or drums on pallets (same colliders); rack goods on pallets; loose clutter becomes low debris (lashing bars, twistlocks, chocks, rope coils); ground paint (quay hazard stripes, lane lines, bay codes, KEEP CLEAR, arrows); crane bracing, machinery house, trolley, cab, hoist ropes, spreader and leg stripes; four floodlight masts out of bounds.
- **Decals** are alpha-tested (material 31, texture unit 5) and skipped by the depth prepass. `deploy.sh` now copies `tex/*.png` too.
- **Cost:** Stackyard static mesh 35.7k → 126.6k triangles on Ultra.
- **Next:** imported prop models (user-supplied CC0 glTF) for drums, pallets, cones, bollards and similar, through a textured-model path; then the other maps.

### Ultra pass 2 (Dec 2026)
- Grain fix: soft shadows use 12 fixed disc taps (no per-pixel jitter); Ultra SSAO back to a 1.15 m reach.
- Decals sample with gradients taken outside the branch (some GPUs picked a wrong mip there and nothing showed).
- Containers: true ISO side profile (72/68/70/68 mm, 36 mm deep; the old one had wide flats and steep slots, which read as planks), rounded folds with smooth normals, darker valleys, muted paint; liveries and codes are laid on every fold of the corrugation and the door ribs.
- Portacabins (site offices, gate booths, the mezzanine office): painted steel cladding material 35 in place of the concrete texture.
- Stairs: steel stairs (chequer-plate treads, yellow nosing, closed steel sides, handrails); stairRun still makes the colliders.
- Crane: a real ship-to-shore crane (uSTS): plated legs on bogies and rails, portal and sill girders, K-bracing, a 74 m twin-girder boom, A-frame apex with forestays and backstay, machinery house, trolley and cab, eight hoist falls, headblock and spreader.
- Forklifts modelled (quay and warehouse); the warehouse one is now a pallet line of wrapped loads.
- Stackyard on Ultra: 165k triangles. Colliders unchanged.

### Ultra pass 3 and open containers (Dec 2026)
- Container ends: dark backing behind the door ribs and the front-wall corrugation, plus the small faces between door ribs (no slits to see through). Crane feet: the leg starts above the bogie block and the corner angles stand proud (no coplanar faces). More grime: a dust film, dust on roofs and ledges, wash streaks from the top rail, road splash up the bottom.
- Lights: lamps are fixtures (housing and a small warm lens; the lens is what the light bake sees, and the bake's rays give the shadows). The three fires were lights with nothing there: on Ultra each is a shin-high brazier with charred wood, coals and wind-blown flame tongues, the light lowered into the flames. Quay: tube railing on the unchanged solid railing collider; mooring bollards.
- **Open containers (gameplay, every preset):** `hollowColl` / `HOL` in `c17_yard6.js`, Ultra look `uHollow`. 12 cm floor, roof slab at 2.45-2.6 m (still walkable on top), 10 cm walls, 2.15 m clear under cut-outs. (1) North separators: the west/east bottom box is open with a cut-out in each long wall, a way between the quay and the stacks. (2) Tower: the two inner rows are open at both ends, two tunnels through the base. (3) The lone grey box in the middle lane is a dead end, open toward the map edge. Mirrored both sides; nav paths go through all of them; colliders identical across presets; parity passes.

### Ultra ground and grime pass (Dec 2026)
- Ground material 38 (Stackyard on Ultra): the atlas asphalt with its drawn tar lines lifted (they read as cartoon outlines), darker and grimier; rectangular repairs with tar-sealed edges; crack networks in tired areas and long cracks, some tar-sealed; wandering tyre tracks; oil spills (glossy, faint iridescent rim); dust and grit drifts; rust stains; shallow puddles that mirror the sky; potholes on a 5 m grid (about 1 in 5 cells) parallax-traced 6-13 cm deep with crumbled rims and gravel, half holding water. Manholes and gully grates. Nothing flat sits at the ground's own height any more (crane rail strip, grates and covers raised): that was the flicker by the water.
- Structural steel material 39 (landings, slabs, parapets, stair sides): painted plate in welded panels, rust weeping from seams, grime low down; floors are dusty chequer plate. Solid rail colliders are drawn as solid steel parapets with a yellow tube rail (no see-through cover). The tower core is a grey container.
- Forklift remodelled (uForklift2). Braziers: low flames among the wood. Portacabins painted a dirtier off-white. Ultra grade: a little darker, less saturated, more contrast.

### Ultra: props, stairs v3, lights (Dec 2026)
- Potholes removed (looked wrong). Ground keeps repairs, cracks, tracks, oil, dust, puddles.
- Textured props: `tools/models/obj2prop.py` packs an OBJ + PBR maps into `tex/prop_NAME.bin` (triangles: position, normal, uv) and `tex/prop_NAME.jpg` (2048 atlas: colour, normal, rough/metal/AO). Material 40 samples it on texture unit 8 (only where the GPU has a 9th unit, `PROPU`; elsewhere the map's built version is drawn). Normal mapping uses a screen-derivative frame. `deploy.sh` copies `tex/*.bin`.
- Forklift: the user's downloaded low-poly loader at 1.45x, its own wheels dropped and replaced by `uWheel` (40 segments, rounded shoulders, sidewall bulge, chevron lugs, a rim dished 6 cm in with a stepped flange, hub and nuts). The model is narrower than the old 2.4 m collider (unchanged).
- Stairs v3 (after the grating was too many triangles): galvanised side plates cut to the pitch (material 41), chequer-plate risers, dark anti-slip treads and a raised yellow grit nosing (material 42), handrails on the plates.
- No fire barrels on Ultra (no FIRES, smoke or fire light). Lights: LED floodlights (fins, visor, recessed lens, yoke) on walls, the fence and the warehouse front; quay street-light poles (tapered, access door, outreach arm, flat LED head). Their lenses feed the light bake.
- Forklift collision fitted to the model on every preset (`FK_BOXES` in c22_ultra.js): chassis, counterweight and cover, seat, dash, four guard posts, roof, mast uprights, carriage; the cab and mast stay open to shots. High and below draw those boxes.
- Stackyard on Ultra is an overcast evening (`ENVS.yard6_u`, `envOf()`): sky value `cloud: 2` draws a full grey deck and hides the sun disc; weak sun, cool skylight, lamps baked brighter (lightK 2.6), no shafts.
- Thin bright lines along container folds (read as outlines): wider rounded bends and a duller satin paint. Crate braces are single diagonal planks. Structural steel is neutral grey.
- Buildings on Ultra (Dec 2026): site offices read as two stacked site cabins (steel frames, framed doors and windows, "GATE OPERATIONS" / "TERMINAL CONTROL" signs, safety notices by the door, AC units, downpipe, dish and aerial); gate houses get frames, a window band and GATE 1 / GATE 2; the warehouse is a clad portal-frame shed (material 43: profiled cladding over a precast plinth) with framed openings, roller-shutter drums and yellow guide rails over the loading bays, LOADING BAY signs with numbers, "WAREHOUSE 3", fire exits, gutters and downpipes. The decal atlas is now 2048 x 2048 with sign text rows. No pixel-icon hanging boards on Ultra's Stackyard.
