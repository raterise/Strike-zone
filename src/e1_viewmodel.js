/* Optional first-person preview renderer. The deployment build supplies these modules
   only in previews. The host check also excludes the known production aliases. */
let threeViewmodel = null;
/* The sidearm overlay replaces the gun and magazine only; its hands stay legacy (no sidearm hand rig exists yet). */
let threeVmHands = false;
async function initThreeViewmodel() {
  const host = location.hostname;
  const local = host === 'localhost' || host === '127.0.0.1';
  const preview = host.startsWith('strike-zone-') && host.endsWith('.vercel.app') &&
    !PROD_HOSTS.includes(host) && !host.startsWith('strike-zone-git-main-');
  if (location.protocol !== 'https:' && !(local && location.protocol === 'http:')) return;
  if (!(preview || local) || new URLSearchParams(location.search).get('viewmodel') !== 'three') return;

  try {
    const [THREE, {createViewmodelProbe}, {GLTFLoader}] = await Promise.all([
      import('./viewmodel/three.module.min.js'),
      import('./viewmodel/three-viewmodel-probe.mjs'),
      import('./viewmodel/loaders/GLTFLoader.js')
    ]);
    const loader = new GLTFLoader();
    const {scene: asset} = await loader.loadAsync('./viewmodel/szd-kestrel-v7.glb');
    // The sidearm asset is optional: if it fails to load, the legacy sidearm stays in use.
    let sidearm = null;
    try { sidearm = (await loader.loadAsync('./viewmodel/szd-sidearm-p9.glb')).scene; }
    catch (error) { console.warn('Three.js sidearm unavailable', error); }
    threeViewmodel = createViewmodelProbe({THREE, worldCanvas: C, asset, sidearm});
  } catch (error) {
    console.warn('Three.js viewmodel unavailable', error);
  }
}

function renderThreeViewmodel(weapon, scoped, matrix, aspect, reloadProgress, flash) {
  threeVmHands = false;
  if (!threeViewmodel) return false;
  const grip = attOn(weapon, 'under') === 'grip';
  const extendedMagazine = attOn(weapon, 'mag') === 'ext';
  const bare = !(weapon.att && Object.keys(weapon.att).some(slot => attOn(weapon, slot)));
  // 'ar' is the VK-12 with the default foregrip (optionally the extended magazine); 'pis' is the plain default sidearm.
  const kind = weapon.id === 'ar' ? 'ar' : weapon.id === 'pis' ? 'pis' : null;
  const supported = kind === 'ar'
    ? grip && !(weapon.att && Object.keys(weapon.att).some(slot =>
        !(slot === 'under' && grip) && !(slot === 'mag' && extendedMagazine) && attOn(weapon, slot)))
    : kind === 'pis' && bare && threeViewmodel.hasSidearm;
  if (!supported || scoped || KC.on) {
    threeViewmodel.hide();
    return false;
  }

  try {
    const legacySight = sightW(weapon);
    const drawn = threeViewmodel.render({
      weapon: kind, matrix, aspect, reloadProgress, flash, extendedMagazine,
      ads: adsK, legacySightY: legacySight.y, legacyAimZ: legacySight.ez || -.6
    });
    threeVmHands = drawn && kind === 'pis';
    return drawn;
  } catch (error) {
    const failed = threeViewmodel;
    threeViewmodel = null;
    try { failed.dispose(); }
    catch (disposeError) { console.warn('Three.js viewmodel cleanup failed', disposeError); }
    console.warn('Three.js viewmodel stopped', error);
    return false;
  }
}
