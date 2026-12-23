# First-person weapons

Test branch: local `weapons/lab`, pushed with `git push origin weapons/lab:weapons-lab`
(https://strike-zone-git-weapons-lab-corvea-os.vercel.app/). Weapon changes go there without asking; live needs Lachlan's word.
If only some of the branch is approved for live, put just those files on top of `origin/main` in a worktree.

## Where things are

| Weapon | id | Model | Built by (`tools/viewmodel/`) | Status |
|---|---|---|---|---|
| M4 | `ar` | szd-vk12.glb | build_vk12.py + optics.py (optics_m4.json) | live; optics on preview |
| MP5 (Hornet SMG) | `smg` | szd-mp5.glb | build_mp5.py | preview |
| P90 | `smg4` | szd-p90.glb | build_p90.py | live |
| Halberd | `snp2` | szd-halberd-50.glb | build_halberd_m82.py | live |
| Warden | `rev` | szd-warden-authored.glb | authored elsewhere, no build script | live |
| Knife | `kn` | szd-knife.glb | build_knife.py, bake_knife_stab.py | preview |

- `src/e3_class_viewmodel.js`: which guns load where (`ROSTER_WEAPONS` live, `PREVIEW_ROSTER` preview), which attachments are modelled, and the loadout menu's own renderer.
- `class-viewmodel.mjs`: the frame loop, per-gun hip and aim placement, `previewProfile` (hands), materials.
- `roster-viewmodels.js`: reads each .glb's scene extras. `roster-arms.js`: glove rig, support-hand fit, M4-pack reloads.
- `arm-skins.js`, `scene-light.js`, `hand-life.js` belong to the characters chat.

## Checking work

`python3 -I tools/viewmodel/shot.py hip ar smg+...` captures the real game with the HUD hidden, always from the same spot. Modes: hip, ads, reload, side, menu, arms, perf (see its docstring). Extend it rather than writing one-off scripts. `--tune` tries `__vmTune` values with no rebuild.

Look at the picture before saying something is fixed. Check the plain gun as well as the attachment, daylight as well as shade, and `menu` as well as in-match.

## Things that have gone wrong before

- **Axes.** Game: x right, y up, -z to the muzzle. Blender: `(x, -z, y)`. Scale: 1.36 units = 757 mm for every gun, so hands stay the same size.
- **Parts shared by attachments** (the M4 rail serves every optic): hide all, then show the fitted ones. The in-match and menu renderers each do this separately. An attachment must never change the plain gun.
- **Unmodelled attachments** drop the whole gun back to the old legacy model.
- **Cut sleeve end showing.** Pushing a gun forward or the support hand along the handguard lifts the forearm's open end into view. Keep `LeftForeArm` y under -1.05 in `shot.py arms` (M4 is -1.09).
- **Support hand floating.** The automatic handguard measurement assumes a round handguard on the bore. For anything else, store `handguard` and `handguardProfile` in the build script, as build_mp5.py does.
- **Knife and new grips.** Place the hand first with a straight wrist, then fit the weapon to the palm.
- **bmesh vertices go stale after `to_mesh`**: copy coordinates first. This once zeroed the M4's front sight.
- **One-sided materials.** `tuneMaterials` culls back faces for speed. A mesh with an open edge facing the camera goes in `KEEP_TWO_SIDED`.
- **Textures** are capped at 2048 with cap_glb_textures.py; run it after every build.
- **Reticles** are drawn by the 2D HUD at screen centre (`OPTIC_SIGHT`), so optics need a clear window, not a reticle mesh.

## Adding a gun

Copy build_mp5.py, the smallest complete example. Then add the .glb to `deploy.sh`, load it in `e3_class_viewmodel.js` behind `live ? null :`, add it to `PREVIEW_ROSTER`, and credit it in `prototype/assets/CREDITS.txt`.
Source downloads are not in the repo; ask Lachlan for the zip if a rebuild needs one. `bpy` is a pip module here: `python3 -I script.py`, no Blender binary.
