/* Optional first-person preview renderer. The deployment build supplies these modules
   only in previews. The host check also excludes the known production aliases. */
let threeViewmodel = null;
async function initThreeViewmodel() {
  const host = location.hostname;
  const local = host === 'localhost' || host === '127.0.0.1';
  const preview = host.startsWith('strike-zone-') && host.endsWith('.vercel.app') &&
    !PROD_HOSTS.includes(host) && !host.startsWith('strike-zone-git-main-');
  if (location.protocol !== 'https:' && !(local && location.protocol === 'http:')) return;
  if (!(preview || local) || new URLSearchParams(location.search).get('viewmodel') !== 'three') return;

  try {
    const [THREE, {createViewmodelProbe}] = await Promise.all([
      import('./viewmodel/three.module.min.js'),
      import('./viewmodel/three-viewmodel-probe.mjs')
    ]);
    threeViewmodel = createViewmodelProbe({THREE, worldCanvas: C, rifle: GUNM.ar});
  } catch (error) {
    console.warn('Three.js viewmodel unavailable', error);
  }
}

function renderThreeViewmodel(weapon, scoped, matrix, aspect, magazineOffset, hasMagazine, handOffset, flash) {
  if (!threeViewmodel) return false;
  const grip = attOn(weapon, 'under') === 'grip';
  const extendedMagazine = attOn(weapon, 'mag') === 'ext';
  if (scoped || KC.on || weapon.id !== 'ar' ||
      (weapon.att && Object.keys(weapon.att).some(slot =>
        !(slot === 'under' && grip) && !(slot === 'mag' && extendedMagazine) && attOn(weapon, slot)))) {
    threeViewmodel.hide();
    return false;
  }

  try {
    return threeViewmodel.render({matrix, aspect, magazineOffset, hasMagazine, handOffset, flash, grip, extendedMagazine});
  } catch (error) {
    const failed = threeViewmodel;
    threeViewmodel = null;
    try { failed.dispose(); }
    catch (disposeError) { console.warn('Three.js viewmodel cleanup failed', disposeError); }
    console.warn('Three.js viewmodel stopped', error);
    return false;
  }
}
