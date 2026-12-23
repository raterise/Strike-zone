/* Class viewmodel overlay (Three.js) for weapons migrated from the six-weapon art preview.
   So far: the Halberd .50 (snp2), the P90 (smg4), the M4 (ar, Colt 727) and the Warden (rev) on live, preview
   links and local.
   The P90 and M4 hand over to the legacy gun when an attachment they don't model is on.
   ?viewmodel=legacy turns it off. Other weapons go through e1_viewmodel.js unchanged.
   Art: Halberd adapted from "Barrett M82 .50 Cal Sniper Rifle" by Farsit, CC BY 4.0; gloves and arm rig from the
   BarcodeGames M4 FPS Weapon Animations Pack, CC BY 4.0 (see viewmodel/CREDITS.txt). */
let classViewmodel = null, classPreview = null;
const CLASS_VIEWMODEL_WEAPONS = ['snp2'];
const ROSTER_WEAPONS = ['smg4', 'ar'];   // P90 and M4: on the class overlay when their models load
const PREVIEW_ROSTER = ['smg'];         // guns on preview links and local only until approved (Hornet as the MP5)
// Attachments each roster gun has modelled; with anything else the legacy gun (which has them all) is drawn.
const ROSTER_ATTACHMENTS_OK = new Set(['mag:ext', 'mag:fast', 'optic:iron']);
const ROSTER_ATTACHMENTS_BY_GUN = {ar: [], smg: []};
// Modelled but still being approved: on preview links and local only.
const ROSTER_ATTACHMENTS_PREVIEW = {ar: ['optic:reflex', 'optic:holo']};
let rosterPreviewAttachments = false;
function rosterAttachmentsOk(id, keys) {
  if (!(ROSTER_WEAPONS.includes(id) || PREVIEW_ROSTER.includes(id))) return true;
  const own = (ROSTER_ATTACHMENTS_BY_GUN[id] || []).concat(rosterPreviewAttachments ? ROSTER_ATTACHMENTS_PREVIEW[id] || [] : []);
  return keys.every(key => ROSTER_ATTACHMENTS_OK.has(key) || own.includes(key));
}
async function initClassViewmodel() {
  const host = location.hostname;
  const local = host === 'localhost' || host === '127.0.0.1';
  const live = host === 'strike-zone-delta.vercel.app' || host === 'strike-zone-git-main-corvea-os.vercel.app';
  const preview = host.startsWith('strike-zone-') && host.endsWith('.vercel.app') && !live;
  if (new URLSearchParams(location.search).get('viewmodel') === 'legacy' || !(live || preview || local)) return;
  rosterPreviewAttachments = !live;
  if (location.protocol !== 'https:' && !(local && location.protocol === 'http:')) return;
  try {
    const [THREE, {createViewmodelProbe}, {GLTFLoader}] = await Promise.all([
      import('./viewmodel/three.module.min.js'),
      import('./viewmodel/class/class-viewmodel.mjs'),
      import('./viewmodel/loaders/GLTFLoader.js')
    ]);
    const loader = new GLTFLoader();
    const [rig, hands, halberd, p90, vk12, warden, knife, mp5] = await Promise.all([
      loader.loadAsync('./viewmodel/szd-kestrel-v7.glb'),
      loader.loadAsync('./viewmodel/M4_Viewmodel.glb'),
      loader.loadAsync('./viewmodel/szd-halberd-50.glb'),
      loader.loadAsync('./viewmodel/szd-p90.glb').catch(error => { console.warn('P90 viewmodel unavailable', error); return null; }),
      loader.loadAsync('./viewmodel/szd-vk12.glb').catch(error => { console.warn('M4 viewmodel unavailable', error); return null; }),
      // Warden: authored model and motion
      Promise.all([loader.loadAsync('./viewmodel/szd-warden-authored.glb'),
        fetch('./viewmodel/szd-warden-motion.json').then(r => { if (!r.ok) throw new Error('Warden motion ' + r.status); return r.json(); })])
        .then(([source, motion]) => ({source, motion})).catch(error => { console.warn('Warden viewmodel unavailable', error); return null; }),
      // Combat knife: preview links and local only until approved
      live ? null : Promise.all([loader.loadAsync('./viewmodel/szd-knife.glb'),
        fetch('./viewmodel/szd-knife-stab.json').then(r => { if (!r.ok) throw new Error('Knife motion ' + r.status); return r.json(); })])
        .then(([source, motion]) => ({source, motion})).catch(error => { console.warn('Knife viewmodel unavailable', error); return null; }),
      // Hornet SMG as the MP5: preview links and local only until approved
      live ? null : loader.loadAsync('./viewmodel/szd-mp5.glb').catch(error => { console.warn('MP5 viewmodel unavailable', error); return null; })
    ]);
    // the overlay takes ownership of the originals; the loadout previews get clones
    const previewModels = {snp2: halberd.scene.clone(true), ...(p90 ? {smg4: p90.scene.clone(true)} : {}),
      ...(vk12 ? {ar: vk12.scene.clone(true)} : {}), ...(mp5 ? {smg: mp5.scene.clone(true)} : {})};
    const overlay = createViewmodelProbe({THREE, worldCanvas: C, asset: rig.scene, scoped: {snp2: halberd.scene},
      roster: {...(p90 ? {smg4: p90.scene} : {}), ...(vk12 ? {ar: vk12.scene} : {}), ...(mp5 ? {smg: mp5.scene} : {})}, authoredHands: hands,
      wardenAuthored: warden || undefined, knifeAuthored: knife || undefined});
    if (p90 && overlay.hasRoster('smg4')) CLASS_VIEWMODEL_WEAPONS.push('smg4');
    else delete previewModels.smg4;
    if (vk12 && overlay.hasRoster('ar')) CLASS_VIEWMODEL_WEAPONS.push('ar');
    else delete previewModels.ar;
    if (mp5 && overlay.hasRoster('smg')) CLASS_VIEWMODEL_WEAPONS.push('smg');
    else delete previewModels.smg;
    if (warden && overlay.hasRoster('rev')) CLASS_VIEWMODEL_WEAPONS.push('rev');
    if (knife && overlay.hasRoster('kn')) CLASS_VIEWMODEL_WEAPONS.push('kn');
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
    const attachments = Object.keys(weapon.att || {}).filter(slot => attOn(weapon, slot)).map(slot => slot + ':' + attOn(weapon, slot));
    if (!classViewmodel || !CLASS_VIEWMODEL_WEAPONS.includes(weapon.id) || !rosterAttachmentsOk(weapon.id, attachments)) {   // killcams too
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
      const drawn = classViewmodel.render({
        weapon: weapon.id, matrix, aspect, reloadProgress, flash: !!flash, viewmodelRoll: 0,
        meleeProgress: meleeT > 0 ? 1 - meleeT / .35 : 0,
        fade: sight.scope ? Math.max(0, Math.min(1, 1 - (adsK - .7) / .12)) : 1,
        reloadRounds: reloadProgress > 0 ? Math.min(stats.mag - weapon.mag, weapon.res) : 0,
        loaded: weapon.mag > 0, now: performance.now(), shotAge: T - (me.shotT ?? -9),
        shotId: me.shotT ?? null, silent: !!(stats.quiet || stats.noflash),
        motion: {bobX: Math.sin(bob) * bobAmount, bobY: Math.abs(Math.cos(bob)) * bobAmount, sprint: me.sprintK || 0,
          recoil, roll: 0, stridePhase: bob, strideAmount: me.ground ? Math.min(1, speed / 4) : 0},
        ads: adsK, legacySightY: sight.y, legacyAimZ: sight.ez || -.6,
        attachments
      });
      const mp = drawn && classViewmodel.muzzlePosition(weapon.id);
      if (mp) { classMuzzle = [mp.x, mp.y, mp.z]; classMuzzleAt = performance.now(); }
      return drawn;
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
      const equipped = Object.entries(att || {}).filter(([, v]) => v).map(([slot, v]) => slot + ':' + v);
      // A part can belong to several attachments (every optic uses the flat-top rail): hide all, then show the fitted ones.
      const parts = Object.entries(root.userData.attachmentNodes || {})
        .flatMap(([key, names]) => [].concat(names).map(name => [key, root.getObjectByName(name)])).filter(([, node]) => node);
      for (const [, node] of parts) node.visible = false;
      for (const [key, node] of parts) if (equipped.includes(key)) node.visible = true;
      const hides = Object.entries(root.userData.attachmentHides || {})
        .flatMap(([key, names]) => [].concat(names).map(name => [key, root.getObjectByName(name)])).filter(([, node]) => node);
      for (const [, node] of hides) node.visible = true;
      for (const [key, node] of hides) if (equipped.includes(key)) node.visible = false;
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
    const keys = Object.entries(att || {}).filter(([, v]) => v).map(([slot, v]) => slot + ':' + v);
    if (classPreview?.has(id) && rosterAttachmentsOk(id, keys)) {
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

/* Heavy rounds (Halberd): the shot leaves the overlay's real muzzle; a hot streak flies down the path and stops at
   the impact, leaving a faint vapour trail that widens and fades. Other weapons and other players keep the plain tracer. */
let classMuzzle = null, classMuzzleAt = -1e9;
const HEAVY_SHOTS = new WeakSet();
{
  const legacyMuzzle = muzzleWorld;
  muzzleWorld = function (left) {
    const w = me && curW(me), fromOverlay = !!(classViewmodel && w && CLASS_VIEWMODEL_WEAPONS.includes(w.id) && !left);
    const heavy = fromOverlay && w.id === 'snp2';   // the .50 gets the heavy round and vapour trail
    let out = null;
    if (fromOverlay && classMuzzle && performance.now() - classMuzzleAt < 250 && projV) {
      // Overlay camera space -> world: match the overlay's 60 degree projection to the world camera's.
      const fit = (1 / projV[5]) / Math.tan(Math.PI / 6), V = viewM(camE, camY, camP), [x, y, z] = classMuzzle;
      const cx = x * fit, cy = y * fit;
      out = [0, 1, 2].map(i => camE[i] + V[i * 4] * cx + V[i * 4 + 1] * cy + V[i * 4 + 2] * z);
    }
    if (!out) out = legacyMuzzle(left);
    if (heavy) HEAVY_SHOTS.add(out);
    return out;
  };
}
function heavyTracersBegin(pbGet) {
  const trail = pbGet('trH'), glow = pbGet('trG'), core = pbGet('trC');
  const SPEED = 480, HEAD = 9, TRAIL_LIFE = .9;
  function strip(b, P, Q, width, aP, aQ, eye) {
    const d = [Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]], m = [(P[0] + Q[0]) / 2 - eye[0], (P[1] + Q[1]) / 2 - eye[1], (P[2] + Q[2]) / 2 - eye[2]];
    let sd = [d[1] * m[2] - d[2] * m[1], d[2] * m[0] - d[0] * m[2], d[0] * m[1] - d[1] * m[0]];
    const sl = Math.hypot(...sd); if (sl < 1e-6) return; sd = sd.map(v => v / sl * width);
    const v = (X, k, side, a) => pbPush(b, X[0] + sd[0] * side, X[1] + sd[1] * side, X[2] + sd[2] * side, 0, 1, 0, k, (side + 1) / 2, a);
    v(P, 0, -1, aP); v(Q, 1, -1, aQ); v(Q, 1, 1, aQ); v(P, 0, -1, aP); v(Q, 1, 1, aQ); v(P, 0, 1, aP);
  }
  return {
    take(t, eye) {
      if (!HEAVY_SHOTS.has(t.a)) return false;
      if (t.h0 == null) { t.h0 = T; t.t = Math.max(t.t, TRAIL_LIFE); }
      const A = t.a, B = t.b, D = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L = Math.hypot(...D) || 1, u = D.map(v => v / L);
      const age = T - t.h0, flown = age * SPEED, at = s => [A[0] + u[0] * s, A[1] + u[1] * s, A[2] + u[2] * s];
      const head = Math.min(L, flown), tail = Math.min(L, Math.max(0, flown - HEAD));
      // vapour trail behind the round: widens and fades
      const fade = Math.max(0, 1 - age / TRAIL_LIFE) ** 1.5;
      if (fade > 0 && head > .05) strip(trail, A, at(head), .02 + age * .11, .16 * fade, .42 * fade, eye);
      // the round: a glowing streak with a white-hot core, gone once it reaches the impact
      if (tail < L - .01) {
        const H = at(head), Tl = at(tail);
        strip(glow, Tl, H, .13, 0, .7, eye);
        strip(core, Tl, H, .035, .2, 1, eye);
      }
      return true;
    },
    draw() {
      const send = (b, color, additive) => {
        if (!b.n) return;
        if (additive) gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.uniform1f(U.uMode, 2); gl.uniform3fv(U.uPC, color);
        gl.bindBuffer(gl.ARRAY_BUFFER, pbuf); gl.bufferData(gl.ARRAY_BUFFER, b.f.subarray(0, b.n), gl.DYNAMIC_DRAW); draw({b: pbuf, n: b.n / 10});
        if (additive) gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      };
      send(trail, [.86, .86, .84], false);
      send(glow, [1, .58, .22], true);
      send(core, [1, .95, .82], true);
    }
  };
}
