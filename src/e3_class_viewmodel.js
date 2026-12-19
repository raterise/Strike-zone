/* Class viewmodel overlay (Three.js) for weapons migrated from the six-weapon art preview.
   So far: the Halberd .50 (snp2), on preview links and local only; live hosts keep their current path.
   ?viewmodel=legacy turns it off. Other weapons go through e1_viewmodel.js unchanged.
   Art: Halberd adapted from "Barrett M82 .50 Cal Sniper Rifle" by Farsit, CC BY 4.0; gloves and arm rig from the
   BarcodeGames M4 FPS Weapon Animations Pack, CC BY 4.0 (see viewmodel/CREDITS.txt). */
let classViewmodel = null;
const CLASS_VIEWMODEL_WEAPONS = ['snp2'];
async function initClassViewmodel() {
  const host = location.hostname;
  const local = host === 'localhost' || host === '127.0.0.1';
  const live = host === 'strike-zone-delta.vercel.app' || host === 'strike-zone-git-main-corvea-os.vercel.app';
  const preview = host.startsWith('strike-zone-') && host.endsWith('.vercel.app') && !live;
  if (new URLSearchParams(location.search).get('viewmodel') === 'legacy' || !(preview || local)) return;
  if (location.protocol !== 'https:' && !(local && location.protocol === 'http:')) return;
  try {
    const [THREE, {createViewmodelProbe}, {GLTFLoader}] = await Promise.all([
      import('./viewmodel/three.module.min.js'),
      import('./viewmodel/class/class-viewmodel.mjs'),
      import('./viewmodel/loaders/GLTFLoader.js')
    ]);
    const loader = new GLTFLoader();
    const [rig, hands, halberd] = await Promise.all([
      loader.loadAsync('./viewmodel/szd-kestrel-v7.glb'),
      loader.loadAsync('./viewmodel/M4_Viewmodel.glb'),
      loader.loadAsync('./viewmodel/szd-halberd-50.glb')
    ]);
    const overlay = createViewmodelProbe({THREE, worldCanvas: C, asset: rig.scene, scoped: {snp2: halberd.scene}, authoredHands: hands});
    if (!overlay.hasScoped('snp2')) throw new Error('Halberd viewmodel did not load');
    classViewmodel = overlay;
  } catch (error) {
    console.warn('Class viewmodel unavailable', error);
  }
}

{
  const legacyRender = renderThreeViewmodel;
  // e_render.js calls renderThreeViewmodel(c, scoped, gm, aspect, mo, hasMag, lh, flashing).
  renderThreeViewmodel = function (weapon, scoped, matrix, aspect, ...rest) {
    if (!classViewmodel || !CLASS_VIEWMODEL_WEAPONS.includes(weapon.id) || KC.on) {
      classViewmodel?.hide();
      return legacyRender(weapon, scoped, matrix, aspect, ...rest);
    }
    threeViewmodel?.hide();
    const sight = sightW(weapon), stats = WS(weapon);
    if (scoped) { classViewmodel.hide(); return true; }   // the scope overlay covers the screen; the legacy gun is hidden too
    const flash = rest[rest.length - 1];
    const reloadProgress = weapon.rl > 0 ? 1 - weapon.rl / stats.rl : 0;
    const speed = Math.hypot(me.vx, me.vz);
    const bobAmount = .012 * Math.min(1, speed / 4) * (1 - adsK);
    try {
      return classViewmodel.render({
        weapon: weapon.id, matrix, aspect, reloadProgress, flash: !!flash, viewmodelRoll: 0,
        fade: sight.scope ? Math.max(0, Math.min(1, 1 - (adsK - .7) / .12)) : 1,
        reloadRounds: reloadProgress > 0 ? Math.min(stats.mag - weapon.mag, weapon.res) : 0,
        loaded: weapon.mag > 0, now: performance.now(), shotAge: T - (me.shotT ?? -9),
        motion: {bobX: Math.sin(bob) * bobAmount, bobY: Math.abs(Math.cos(bob)) * bobAmount, sprint: me.sprintK || 0,
          recoil, roll: 0, stridePhase: bob, strideAmount: me.ground ? Math.min(1, speed / 4) : 0},
        ads: adsK, legacySightY: sight.y, legacyAimZ: sight.ez || -.6,
        attachments: Object.keys(weapon.att || {}).filter(slot => attOn(weapon, slot)).map(slot => slot + ':' + attOn(weapon, slot))
      });
    } catch (error) {
      const failed = classViewmodel;
      classViewmodel = null;
      try { failed.dispose(); } catch (disposeError) { console.warn('Class viewmodel cleanup failed', disposeError); }
      console.warn('Class viewmodel stopped', error);
      return legacyRender(weapon, scoped, matrix, aspect, ...rest);
    }
  };
}
