/* The Kestrel viewmodel defaults on for the production aliases and is opt-in on previews. */
let threeViewmodel = null;
let threeKestrelPreview = false;
async function initThreeViewmodel() {
  const host = location.hostname;
  const local = host === 'localhost' || host === '127.0.0.1';
  const live = host === 'strike-zone-delta.vercel.app' || host === 'strike-zone-git-main-corvea-os.vercel.app';
  const preview = host.startsWith('strike-zone-') && host.endsWith('.vercel.app');
  const preference = new URLSearchParams(location.search).get('viewmodel');
  if (location.protocol !== 'https:' && !(local && location.protocol === 'http:')) return;
  if (preference === 'legacy' || !(live || ((preview || local) && preference === 'three'))) return;

  try {
    const [THREE, {createViewmodelProbe}, {GLTFLoader}] = await Promise.all([
      import('./viewmodel/three.module.min.js'),
      import('./viewmodel/three-viewmodel-probe.mjs'),
      import('./viewmodel/loaders/GLTFLoader.js')
    ]);
    const {scene: asset} = await new GLTFLoader().loadAsync('./viewmodel/szd-kestrel-v7.glb');
    threeViewmodel = createViewmodelProbe({THREE, worldCanvas: C, asset});
    threeKestrelPreview = !live && (preview || local) && preference === 'three';
  } catch (error) {
    console.warn('Three.js viewmodel unavailable', error);
  }
}

function renderThreeViewmodel(weapon, scoped, matrix, aspect, reloadProgress, flash) {
  if (!threeViewmodel) return false;
  const grip = attOn(weapon, 'under') === 'grip';
  const extendedMagazine = attOn(weapon, 'mag') === 'ext';
  if ((!grip && !threeKestrelPreview) || scoped || KC.on || weapon.id !== 'ar' ||
      (weapon.att && Object.keys(weapon.att).some(slot =>
        !(slot === 'under' && grip) && !(slot === 'mag' && extendedMagazine) && attOn(weapon, slot)))) {
    threeViewmodel.hide();
    return false;
  }

  try {
    const legacySight = sightW(weapon);
    return threeViewmodel.render({
      matrix, aspect, reloadProgress, flash, extendedMagazine, foregrip: grip,
      ads: adsK, legacySightY: legacySight.y, legacyAimZ: legacySight.ez || -.6,
      light: GUNL && {sun: GUNL.sun, amb: GUNL.amb, exp: (LIGHT.exp || 1) * (FX.on ? 1 : 1)}
    });
  } catch (error) {
    const failed = threeViewmodel;
    threeViewmodel = null;
    try { failed.dispose(); }
    catch (disposeError) { console.warn('Three.js viewmodel cleanup failed', disposeError); }
    console.warn('Three.js viewmodel stopped', error);
    return false;
  }
}
