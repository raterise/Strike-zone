/* Class viewmodel overlay (Three.js) for weapons migrated from the six-weapon art preview.
   So far: the Halberd .50 (snp2), on preview links and local only; live hosts keep their current path.
   ?viewmodel=legacy turns it off. Other weapons go through e1_viewmodel.js unchanged.
   Art: Halberd adapted from "Barrett M82 .50 Cal Sniper Rifle" by Farsit, CC BY 4.0; gloves and arm rig from the
   BarcodeGames M4 FPS Weapon Animations Pack, CC BY 4.0 (see viewmodel/CREDITS.txt). */
let classViewmodel = null, classPreview = null;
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
    const previewModels = {snp2: halberd.scene.clone(true)};   // the overlay takes ownership of the original
    const overlay = createViewmodelProbe({THREE, worldCanvas: C, asset: rig.scene, scoped: {snp2: halberd.scene}, authoredHands: hands});
    if (!overlay.hasScoped('snp2')) throw new Error('Halberd viewmodel did not load');
    classViewmodel = overlay;
    try { classPreview = createClassPreview(THREE, previewModels); }
    catch (error) { console.warn('Class weapon preview unavailable', error); }
  } catch (error) {
    console.warn('Class viewmodel unavailable', error);
  }
}

{
  const legacyRender = renderThreeViewmodel;
  // e_render.js calls renderThreeViewmodel(c, scoped, gm, aspect, mo, hasMag, lh, flashing).
  renderThreeViewmodel = function (weapon, scoped, matrix, aspect, ...rest) {
    if (!classViewmodel || !CLASS_VIEWMODEL_WEAPONS.includes(weapon.id)) {   // killcams too: me is the killer's view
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
        shotId: me.shotT ?? null, silent: !!(stats.quiet || stats.noflash),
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

/* Loadout previews (spinning gun and card pictures): the same art, drawn by a small Three.js renderer and
   composited over the menu background in pvEnd. Attachment parts the model carries (bipod, irons) follow the loadout. */
function createClassPreview(THREE, models) {
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({canvas, alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power'});
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffeed9, 0x647383, 2.2));
  const sun = new THREE.DirectionalLight(0xffeed9, 2.4); sun.position.set(2, 3, 1.5); scene.add(sun);
  const fill = new THREE.DirectionalLight(0xbfd6ff, .8); fill.position.set(-2, 1, -2); scene.add(fill);
  const camera = new THREE.PerspectiveCamera(30, 1, .05, 20);
  const holder = new THREE.Group(); scene.add(holder);
  for (const root of Object.values(models)) { root.visible = false; holder.add(root); }
  const box = new THREE.Box3(), size = new THREE.Vector3(), center = new THREE.Vector3();
  return {
    has: id => !!models[id],
    draw(id, att, w, h, ry, pitch, zoom) {
      const root = models[id]; if (!root) return null;
      for (const other of Object.values(models)) other.visible = other === root;
      const equipped = Object.entries(att || {}).map(([slot, v]) => slot + ':' + v);
      for (const [key, name] of Object.entries(root.userData.attachmentNodes || {})) {
        const node = root.getObjectByName(name); if (node) node.visible = equipped.includes(key);
      }
      for (const [key, names] of Object.entries(root.userData.attachmentHides || {})) {
        for (const name of names) { const node = root.getObjectByName(name); if (node) node.visible = !equipped.includes(key); }
      }
      holder.rotation.set(0, 0, 0); root.rotation.set(0, 0, 0); root.position.set(0, 0, 0);
      holder.updateMatrixWorld(true);
      box.setFromObject(root, true); box.getSize(size); box.getCenter(center);
      root.position.copy(center).negate();
      holder.rotation.set(0, (ry || 0) - Math.PI / 2, 0);   // barrel to the right, like the legacy previews
      // Same framing as pvGun: fov .5 rad, distance from the gun's length and the canvas aspect.
      const aspect = w / h;
      const dist = size.z * .5 / (Math.tan(.25) * Math.min(aspect, 2.4)) * (aspect > 1.9 ? 1.55 : 1.2) * (zoom || 1) + .25;
      camera.fov = THREE.MathUtils.radToDeg(.5);
      camera.aspect = aspect; camera.position.set(0, Math.sin(-(pitch ?? -.08)) * dist, Math.cos(pitch ?? -.08) * dist);
      camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
      if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
      renderer.render(scene, camera);
      return canvas;
    }
  };
}
{
  const legacyGun = pvGun, legacyEnd = pvEnd;
  let pending = null;
  pvGun = function (id, att, w, h, ry, pitch, zoom) {
    if (classPreview?.has(id)) {
      try { pending = classPreview.draw(id, att, w, h, ry, pitch, zoom); if (pending) return; }
      catch (error) { console.warn('Class weapon preview stopped', error); classPreview = null; }
    }
    pending = null;
    return legacyGun(id, att, w, h, ry, pitch, zoom);
  };
  pvEnd = function (cv) {
    legacyEnd(cv);
    if (pending) { cv.getContext('2d').drawImage(pending, 0, 0, cv.width, cv.height); pending = null; }
  };
}
