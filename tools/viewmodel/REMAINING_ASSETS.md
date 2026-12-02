# Remaining first-pass viewmodel assets

Asset lane only: GLBs in `prototype/assets/`, generators and checks in `tools/viewmodel/`. Nothing here is wired into
the game, the shared renderer (`prototype/three-viewmodel-probe.mjs`, `src/e1_viewmodel.js`) or packaging (`deploy.sh`).

- Build: `python3 tools/viewmodel/sidearms_lmg.py`, `special_weapons.py`, `melee_weapons.py` (optional `OUTDIR` and ids).
- Validate: `python3 tools/viewmodel/validate_assets.py prototype/assets [ids]` (exit 0 = all pass).
- Look: `python3 tools/viewmodel/fp_preview.py OUTDIR [ids]` renders each GLB from the game's viewmodel camera
  (60 deg, modelM pose from `src/e_render.js`) with arm proxies, at rest and in the reload state, plus side views.

## Conventions (all assets)

- Gun-local legacy coordinates (metres, -z forward, y up), drawn by the game at scale .75 (guns) or .95 (melee).
- Node tree: `Viewmodel > <Root> > <Root>_Body` (static mesh), anchors, moving-part pivots, prop nodes.
- `Grip_R` / `Grip_L`: palm centre on the grip (guns: on the grip axis; handguard: just under its surface).
  `Elbow_R` / `Elbow_L`: from the Kestrel rig's forearm vectors (right +.153,-.196,+.400; left -.251,-.234,+.584).
  The wrist sits roughly +.05 x (right) / -.05 x (left) of the grip anchor, as on the Kestrel.
- Moving parts: an empty pivot node at the hinge with extras `{moving, axis, open, pivot}`; rotate the node by
  `open` radians about `axis` (node-local) for the fully open pose. Closed = rest.
- Props: their own node with extras `{prop, ...}`; `visibleAtRest: false` means hide at rest. Each carried prop
  has a `ReloadGrip` child where the support hand holds it.
- Ranged: `Sight` (rear sight or eyepiece), `SightFront`, `Muzzle`. Scene extras repeat `legacySightY` from GUNM/SIGHT.
- Melee: `SwingPivot` at the model origin (the legacy swing rotates modelM about it), `Tip` at the far end of the
  blade or head, `Grip_R` / `Elbow_R`.

## Batch 1: sidearms and LMGs (`sidearms_lmg.py`) — complete

| id | file | hands / grips | moving parts and props | special cases |
|---|---|---|---|---|
| `rev` Warden .44 | `szd-warden-44.glb` | 1: `Grip_R`, `Elbow_R` | `Cylinder` pivot on the crane, swings out left, +1.3 rad about z. `SpeedLoader` (6 rounds, hidden at rest, `ReloadGrip` on the knob, extras `insertAt`) | Legacy has **no magazine** (`GUNM.rev.mag` null): reload is only the rl dip, so a cylinder/speed-loader animation is new. **Akimbo** capable (`AKIMBO_SEC`). |
| `mpis` Hornet Machine Pistol | `szd-hornet-mp.glb` | 1 | `MagazineRig > Magazine` (.24 long, magTilt -.22 rad, `ReloadGrip` on the base plate) | **Akimbo** capable. Auto fire. |
| `bpis` Triad | `szd-triad.glb` | 1 | `MagazineRig > Magazine` (.15, magTilt) | **Akimbo** capable. 3-round burst. |
| `shorty` Stubby | `szd-stubby.glb` | 1 | `Barrels` (barrels + fore-end) on the hinge pin, -0.6 rad about x (muzzle drops). `Shells` (two, hidden at rest, seated position, `ReloadGrip` on the rims) | Legacy has **no magazine**: break-action reload is new. 8 pellets. Two muzzles: `MuzzleLeft` / `MuzzleRight` beside `Muzzle`. **Akimbo** capable. |
| `lmg` Bulwark | `szd-bulwark-lmg.glb` | 2: `Grip_R`/`Elbow_R`, `Grip_L`/`Elbow_L` (under the handguard) | `FeedCover` hinged at its rear, +1.1 rad about x. `MagazineRig > Magazine` belt box with belt links (`ReloadGrip` on its left side, lengths .16 / .22 ext) | Longest legacy reload (rl 5.2). Folded bipod and carry handle are static. |
| `lmg2` Hailstorm | `szd-hailstorm-lmg.glb` | 2 | `FeedCover` as above. `Drum` (radius .09, .11 ext in legacy; `ReloadGrip` on the left face) | Legacy `GUNM.lmg2.drum`: the drum replaces the box, and the `drum`/`belt` attachments are refused for it. |

Pistols: the legacy viewmodel draws one hand (they are in `SIDEARMS`). With akimbo the legacy second gun is the same
mesh at `modelM(-gx-.03, gy, gz+.02, -ry, ...)`: use a second instance and put the left arm on its `Grip_R`.

Fit checked from the viewmodel camera with arm proxies (captures `sheet_rev-lmg2.png`): no hand gaps, straight
forearms, elbows behind/below/outboard. Elbows of the one-handed weapons are off screen at the hip (NDC y < -1), as
on the Kestrel; that is reported numerically by the validator, not visible.

## Batch 2: special weapons (`special_weapons.py`) — complete

| id | file | hands / grips | moving parts and props | special cases |
|---|---|---|---|---|
| `xbow` Nightshade crossbow | `szd-nightshade-xbow.glb` | 2: `Grip_R` on the grip, `Grip_L` under the fore-stock | `String` (drawn, rest) swaps with `StringReleased` (hidden at rest) after the shot; extras `moving: 'swap'`. `Bolt` node with its nock at the origin, nocked at rest, `ReloadGrip` on the shaft | **Projectile path** `proj: 'bolt'` (pspd 75): hide `Bolt` on fire, show it again during reload. **Scoped**: `SIGHT.xbow.scope` — the game hides the weapon when scoped, like the scoped rifles. No muzzle flash (`flash: null`); `Muzzle` is the bolt tip. Legacy has no magazine. |
| `rpg` Warhammer launcher | `szd-warhammer.glb` | 2: `Grip_R` rear grip, `Grip_L` front grip | `Rocket` node at the tube mouth: warhead out front, motor inside the tube; `ReloadGrip` on the warhead | **Projectile path** `proj: 'rocket'` (pspd 46): hide `Rocket` on fire, load it from the front on reload. **Legacy draws one hand**: `rpg` is pushed into `SIDEARMS`, so the legacy viewmodel skips the support hand; this asset provides `Grip_L`, so Codex decides whether to show it. Backblast point in extras. The tube runs to z .5, close to the camera at the hip. |

Validator note: the muzzle-at-front check ignores props, because the seated rocket protrudes past the tube mouth.

## Batch 3: melee (`melee_weapons.py`) — complete

All melee assets: one hand (`Grip_R`, `Elbow_R`), `SwingPivot` at (0,0,0) because the legacy swing rotates
`modelM(.24+bx-ml*.1, -.24-by, -.5-ml*.32, .25-ml*.5, .15+ml*.4-sprint*.3, .95)` about the model origin,
`Tip` on the striking end and `HitCentre` on the striking part (for trails and hit effects). No moving parts, no reload.

| id | file | grip anchor | special cases |
|---|---|---|---|
| `kn` Combat Knife | `szd-combat-knife.glb` | handle (0,-.015,.04) | Also the default melee (`melOf` falls back to `kn`) and the quick-knife path (`melee(p, knife)`). |
| `mach` Brush Machete | `szd-brush-machete.glb` | handle (0,-.035,.05) | Edge on the top of the blade, as in the legacy mesh. |
| `bat` Slugger Bat | `szd-slugger-bat.glb` | handle (0,-.03,.04) | `HitCentre` on the barrel axis. Optional second hand noted in extras (`twoHandOption`); the legacy uses one. |
| `axe` Fire Axe | `szd-fire-axe.glb` | haft (0,-.03,.07) | `Tip` is the middle of the cutting edge (below the haft), not the far end. Optional second hand in extras. |
| `katana` Ronin Blade | `szd-ronin-blade.glb` | handle (0,-.03,.06) | Guard is a disc square to the blade (the legacy one is a cylinder across x). Optional second hand in extras. |
| `knux` Iron Knuckles | `szd-iron-knuckles.glb` | fist on the palm grip (0,-.075,0) | One set, right hand, as in the legacy. A mirrored left set would be new. |

## Roster status

All 14 assets are complete first passes and pass `validate_assets.py`. Nothing is left incomplete.

Fit checks: every asset was rendered from the viewmodel camera with arm proxies (`fp_preview.py`) at rest and in the
reload state, plus side views; no hand gaps, backwards elbows or visible clipping were found. Checked only numerically
(validator, not visible from the hip camera): elbow positions (all elbows sit below the bottom of the frame at the hip,
NDC y < -1; the support elbows of the LMGs, crossbow and launcher sit right at the bottom edge), forearm lengths, and
`ReloadGrip` contact on props during an actual reload animation (the preview only offsets props, it does not animate
the hand). Metal parts look dark in the preview because it has no environment map.
