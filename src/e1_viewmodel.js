/* Kestrel defaults on for the live game. The P9 and Hornet are opt-in preview models. */
let threeViewmodel = null;
/* The sidearm and Hornet overlays replace the gun and magazine only; their hands stay legacy (no hand rig exists for them yet). */
let threeVmHands = false;
async function initThreeViewmodel() {
  const host = location.hostname;
  const local = host === 'localhost' || host === '127.0.0.1';
  const live = PROD_HOSTS.includes(host) || host === 'strike-zone-git-main-corvea-os.vercel.app';
  const preview = host.startsWith('strike-zone-') && host.endsWith('.vercel.app');
  const preference = new URLSearchParams(location.search).get('viewmodel');
  const testWeapons = !live && (preview || local) && preference === 'three';
  if (location.protocol !== 'https:' && !(local && location.protocol === 'http:')) return;
  if (preference === 'legacy' || !(live || testWeapons)) return;

  try {
    const [THREE, {createViewmodelProbe}, {GLTFLoader}] = await Promise.all([
      import('./viewmodel/three.module.min.js'),
      import('./viewmodel/three-viewmodel-probe.mjs'),
      import('./viewmodel/loaders/GLTFLoader.js')
    ]);
    const loader = new GLTFLoader();
    const {scene: asset} = await loader.loadAsync('./viewmodel/szd-kestrel-v7.glb');
    let sidearm = null, smg = null;
    if (testWeapons) {
      const loadOptional = async (filename, name) => {
        try { return (await loader.loadAsync('./viewmodel/' + filename)).scene; }
        catch (error) { console.warn('Three.js ' + name + ' unavailable', error); return null; }
      };
      [sidearm, smg] = await Promise.all([
        loadOptional('szd-sidearm-p9.glb', 'sidearm'),
        loadOptional('szd-hornet-smg.glb', 'Hornet')
      ]);
    }
    threeViewmodel = createViewmodelProbe({THREE, worldCanvas: C, asset, sidearm, smg});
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
  // 'ar' is the VK-12 with the default foregrip (optionally the extended magazine); 'pis' is the plain default
  // sidearm; 'smg' is the Hornet, bare or with a magazine-slot attachment (extended, or fast, which looks standard).
  // Every other attachment draws legacy-only meshes, so those configurations stay on the legacy path.
  const kind = weapon.id === 'ar' ? 'ar' : weapon.id === 'pis' ? 'pis' : weapon.id === 'smg' ? 'smg' : null;
  const magOnly = !(weapon.att && Object.keys(weapon.att).some(slot => slot !== 'mag' && attOn(weapon, slot)));
  const supported = kind === 'ar'
    ? grip && !(weapon.att && Object.keys(weapon.att).some(slot =>
        !(slot === 'under' && grip) && !(slot === 'mag' && extendedMagazine) && attOn(weapon, slot)))
    : kind === 'pis' ? bare && threeViewmodel.hasSidearm
      : kind === 'smg' && magOnly && !WS(weapon).akimbo && threeViewmodel.hasHornet;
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
    threeVmHands = drawn && kind !== 'ar';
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
