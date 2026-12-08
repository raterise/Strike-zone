/* The Three.js viewmodels default on for the live game (?viewmodel=legacy turns them off). Previews and localhost
   opt in with ?viewmodel=three. */
let threeViewmodel = null;
let threeVmWeapon = null;
// Full-roster support rules: on for the live game, and for previews and localhost that opt in.
let threeVmPreview = false;
async function initThreeViewmodel() {
  const host = location.hostname;
  const local = host === 'localhost' || host === '127.0.0.1';
  const live = PROD_HOSTS.includes(host) || host === 'strike-zone-git-main-corvea-os.vercel.app';
  const preview = host.startsWith('strike-zone-') && host.endsWith('.vercel.app');
  const preference = new URLSearchParams(location.search).get('viewmodel');
  const testWeapons = live || ((preview || local) && preference === 'three');
  if (location.protocol !== 'https:' && !(local && location.protocol === 'http:')) return;
  if (preference === 'legacy' || !(live || testWeapons)) return;

  try {
    const [THREE, {createViewmodelProbe, ROSTER_VIEWMODELS}, {GLTFLoader}] = await Promise.all([
      import('./viewmodel/three.module.min.js'),
      import('./viewmodel/three-viewmodel-probe.mjs'),
      import('./viewmodel/loaders/GLTFLoader.js')
    ]);
    const loader = new GLTFLoader();
    const {scene: asset} = await loader.loadAsync('./viewmodel/szd-kestrel-v7.glb');
    let sidearm = null, smg = null, shotgun = null;
    const scopedRifles = {};
    let roster = {};
    if (testWeapons) {
      const loadOptional = async (filename, name) => {
        try { return (await loader.loadAsync('./viewmodel/' + filename)).scene; }
        catch (error) { console.warn('Three.js ' + name + ' unavailable', error); return null; }
      };
      [sidearm, smg, shotgun, scopedRifles.dmr, scopedRifles.dmr2, scopedRifles.snp2, roster] = await Promise.all([
        loadOptional('szd-sidearm-p9.glb', 'sidearm'),
        loadOptional('szd-hornet-smg.glb', 'Hornet'),
        loadOptional('szd-breacher.glb', 'Breacher'),
        loadOptional('szd-longshot-dmr.glb', 'Longshot'),
        loadOptional('szd-vector-marksman.glb', 'Vector Marksman'),
        loadOptional('szd-halberd-50.glb', 'Halberd'),
        Promise.all(Object.entries(ROSTER_VIEWMODELS).map(async ([id, [file]]) =>
          [id, await loadOptional('szd-' + file + '.glb', file)])).then(Object.fromEntries)
      ]);
    }
    threeVmPreview = testWeapons;
    threeViewmodel = createViewmodelProbe({THREE, worldCanvas: C, asset, sidearm, smg, shotgun, scoped: scopedRifles, roster});
  } catch (error) {
    console.warn('Three.js viewmodel unavailable', error);
  }
}

function renderThreeViewmodel(weapon, scoped, matrix, aspect, reloadProgress, flash, viewmodelRoll = 0) {
  threeVmWeapon = null;
  if (!threeViewmodel) return false;
  const grip = attOn(weapon, 'under') === 'grip';
  const extendedMagazine = attOn(weapon, 'mag') === 'ext';
  const bare = !(weapon.att && Object.keys(weapon.att).some(slot => attOn(weapon, slot)));
  // 'ar' is the VK-12 with the default foregrip (optionally the extended magazine); 'pis' is the plain default
  // sidearm; 'smg' is the Hornet, bare or with a magazine-slot attachment (extended, or fast, which looks standard).
  // The Longshot ('dmr') is the same, with its own built-in scope. Every other attachment draws legacy-only meshes, so those configurations stay on the legacy path.
  const kind = weapon.id;
  const magOnly = !(weapon.att && Object.keys(weapon.att).some(slot => slot !== 'mag' && attOn(weapon, slot)));
  // The VK-12 with or without its vertical grip (without it, the model hides its foregrip and the left hand holds the
  // handguard), optionally the extended magazine or the fast magazine, which looks standard.
  const fastMagazine = attOn(weapon, 'mag') === 'fast';
  const supported = kind === 'ar'
    ? (grip || threeVmPreview) && !(weapon.att && Object.keys(weapon.att).some(slot =>
        !(slot === 'under' && grip) && !(slot === 'mag' && (extendedMagazine || (threeVmPreview && fastMagazine))) && attOn(weapon, slot)))
    : kind === 'pis' ? bare && threeViewmodel.hasSidearm
      : kind === 'smg' ? magOnly && threeViewmodel.hasHornet
        : kind === 'sg' ? bare && threeViewmodel.hasBreacher
          // The Longshot's scope is part of the model, so only its own scope (bare or a magazine-slot attachment)
          // is supported; an optic or any other attachment draws legacy meshes that the overlay would cover.
          : (kind === 'dmr' || kind === 'dmr2' || kind === 'snp2') ? magOnly && threeViewmodel.hasScoped(kind)
            : threeViewmodel.hasRoster(kind) && (bare || (magOnly && threeViewmodel.hasRosterMagazine(kind)));
  if (!supported || scoped || KC.on) {
    threeViewmodel.hide();
    return false;
  }

  try {
    const legacySight = sightW(weapon), weaponStats = WS(weapon);
    // The full-screen scope overlay fades in from ads .7 and sits above the world canvas but below this one, so a
    // scoped weapon's model fades out over the same stretch (the legacy gun is hidden at .82) instead of drawing over the lens.
    const fade = legacySight.scope && (S.scopeMode || 'pip') === 'full' ? Math.max(0, Math.min(1, 1 - (adsK - .7) / .12)) : 1;
    const drawn = threeViewmodel.render({
      weapon: kind, matrix, aspect, reloadProgress, flash, extendedMagazine, viewmodelRoll, fade, foregrip: grip,
      reloadRounds: reloadProgress > 0 ? Math.min(weaponStats.mag - weapon.mag, weapon.res) : 0,
      loaded: weapon.mag > 0,
      ads: adsK, legacySightY: legacySight.y, legacyAimZ: legacySight.ez || -.6
    });
    if (drawn) threeVmWeapon = kind;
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
