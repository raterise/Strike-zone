/* Hand life: small motion layered on the arm rig's finished pose each frame, so the hands stop looking welded in place.
   The rig (roster-arms.js) poses each finger to grip the gun. This works from that pose, not from per-gun tuning: for every
   finger joint, the turn from its open rest to its gripping pose is its curl, and the layer pushes a little further along that
   curl (tighter) or back toward open (looser). So it fits every gun and every grip the rig makes, reloads included (it eases
   off while the rig is animating the hands for a reload, swap or throw).
     trigger  - the right index curls on each shot and eases back (a flutter on full auto); the curl axis is the middle
                finger's, since the trigger finger is nearly straight and has little curl of its own to follow
     grip     - firmer when aiming and through recoil, looser when sprinting, relaxed a touch when idle
     breathe  - very slow, small, out-of-step drift per finger and in the thumbs
     follow   - turning the view flexes the support fingers a little, as if they settle on the handguard, and the wrists give
                a degree or so behind the turn
   Dev: globalThis.__HL_OFF = true turns it off, to compare. */
const DIGITS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
// test key, previews and localhost only (never the live site): H turns hand life off and on, to compare in a real match
{ const h = location.hostname, dev = h === 'localhost' || h === '127.0.0.1' || (h.startsWith('strike-zone-git-') && h.endsWith('.vercel.app') && !h.startsWith('strike-zone-git-main-'));
  if (dev && !globalThis.__HL_KEY) { globalThis.__HL_KEY = true;
    addEventListener('keydown', e => { if (e.code !== 'KeyH' || e.repeat || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
      globalThis.__HL_OFF = !globalThis.__HL_OFF;
      try { msg(globalThis.__HL_OFF ? 'HAND LIFE OFF' : 'HAND LIFE ON', 'press H to switch (test key, previews only)', 1.6, true); } catch (err) {} }); } }
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function createHandLife(THREE, root) {
  const get = n => root.getObjectByName(n);
  // each finger joint's straight rest (the skin's bind pose, fingers out flat): the reference its curl is measured from.
  // (Not the rig's pose at load: that is already the rifle grip.)
  let skel = null; root.traverse(o => { if (!skel && o.isSkinnedMesh) skel = o.skeleton; });
  const restLocal = bone => {
    if (!skel) return bone.quaternion.clone();
    const i = skel.bones.indexOf(bone), pi = skel.bones.indexOf(bone.parent);
    if (i < 0 || pi < 0) return bone.quaternion.clone();
    const bw = skel.boneInverses[i].clone().invert(), pw0 = skel.boneInverses[pi].clone().invert();
    const m = pw0.invert().multiply(bw), qq = new THREE.Quaternion(); m.decompose(new THREE.Vector3(), qq, new THREE.Vector3()); return qq;
  };
  const sides = {};
  for (const side of ['Left', 'Right']) {
    const joints = [];
    for (const d of DIGITS) for (let k = 1; k <= 3; k++) {
      const bone = get(side + 'Hand' + d + k);
      if (bone) joints.push({bone, d, k, open: restLocal(bone), ph: Math.random() * 6.28, sp: .35 + Math.random() * .3});
    }
    sides[side] = {hand: get(side + 'Hand'), joints};
  }
  const q = new THREE.Quaternion(), dq = new THREE.Quaternion(), ax = new THREE.Vector3(), pw = new THREE.Quaternion(), up = new THREE.Vector3(), rt = new THREE.Vector3(), cq = new THREE.Quaternion();
  const st = {t: 0, grip: 0, spring: 0, springV: 0, yaw: null, pitch: null, wy: 0, wp: 0, busy: 0, lastShot: -9, flutter: 0};
  const axisOf = (j, out) => {   // the joint's curl axis (local): from open to its current pose
    dq.copy(j.open).invert().multiply(j.bone.quaternion);
    const s = Math.sqrt(Math.max(0, 1 - dq.w * dq.w));
    if (s < 1e-4) return 0;
    out.set(dq.x / s, dq.y / s, dq.z / s); return 2 * Math.acos(clamp(dq.w, -1, 1));
  };
  const api = {
    restore() {
      if (!st.applied) return; st.applied = false;
      for (const S of Object.values(sides)) { for (const j of S.joints) if (j.saved) j.bone.quaternion.copy(j.saved); if (S.hand && S.saved) { S.hand.quaternion.copy(S.saved); S.hand.updateMatrixWorld(true); } }
    },
    apply(camera) {
      if (globalThis.__HL_OFF || typeof me === 'undefined' || !me || me.dead) return;
      const now = performance.now() / 1000, dt = st.t ? clamp(now - st.t, 0, .1) : 0; st.t = now;
      const W = typeof curW === 'function' ? curW(me) : null;
      // the rig animates the hands for reloads, swaps, throws and melee: ease off then
      const busyNow = (W && W.rl > 0) || (me.swapT && now - me.swapT < .5) || (typeof T === 'number' && me.meleeCd > T - .1) ? 1 : 0;
      st.busy += (busyNow - st.busy) * Math.min(1, dt * 10);
      const live = 1 - st.busy;
      if (live < .02) return;
      // grip: aim and recoil firm it up, sprint loosens it, a little looser when idle
      const ads = typeof adsK === 'number' ? adsK : 0, rec = typeof recoil === 'number' ? clamp(recoil * 12, 0, 1) : 0, spr = me.sprintK || 0;
      const gripT = .16 * ads + .22 * rec - .5 * spr - .08 * (1 - ads);
      st.grip += (gripT - st.grip) * Math.min(1, dt * 8);
      if (typeof globalThis.__HL_GRIP === 'number') st.grip = globalThis.__HL_GRIP;   // dev: hold a grip to look at it
      // view turns: a spring the support fingers and wrists follow
      const yaw = typeof camY === 'number' ? camY : 0, pitch = typeof camP === 'number' ? camP : 0;
      if (st.yaw === null) { st.yaw = yaw; st.pitch = pitch; }
      let dy = yaw - st.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const dp = pitch - st.pitch; st.yaw = yaw; st.pitch = pitch;
      const vy = dt > 0 ? clamp(dy / dt, -12, 12) : 0, vp = dt > 0 ? clamp(dp / dt, -12, 12) : 0;
      st.springV += (-(st.spring) * 90 - st.springV * 14 + (Math.abs(vy) + Math.abs(vp)) * 1.2) * dt; st.spring += st.springV * dt;
      st.wy += (clamp(-vy * .03, -.09, .09) - st.wy) * Math.min(1, dt * 7); st.wp += (clamp(-vp * .03, -.09, .09) - st.wp) * Math.min(1, dt * 7);
      if (Array.isArray(globalThis.__HL_WRIST)) [st.wy, st.wp] = globalThis.__HL_WRIST;   // dev: hold a wrist offset to look at it
      // trigger: a squeeze per shot (eased in over 35 ms, back over 120 ms)
      const shotT = typeof me.shotT === 'number' ? me.shotT : -9, since = typeof T === 'number' ? T - shotT : 9;
      let trig = since < 0 ? 0 : since < .035 ? since / .035 : Math.exp(-(since - .035) / .06);
      if (typeof globalThis.__HL_TRIG === 'number') trig = globalThis.__HL_TRIG;   // dev: hold the trigger squeeze
      // keep the rig's own pose: restore() puts it back after the frame is drawn, so nothing piles up frame on frame
      for (const S of Object.values(sides)) { for (const j of S.joints) (j.saved ||= new THREE.Quaternion()).copy(j.bone.quaternion); if (S.hand) (S.saved ||= new THREE.Quaternion()).copy(S.hand.quaternion); }
      st.applied = true;
      for (const [side, S] of Object.entries(sides)) {
        let midAx = null;
        for (const j of S.joints) {
          const ang = axisOf(j, ax);
          if (ang > .05 && j.d === 'Middle' && j.k === 1) midAx = ax.clone();
          // tighter or looser along the joint's own curl, plus a slow drift; the support hand also follows view turns
          const drift = (Math.sin(now * j.sp + j.ph) + .5 * Math.sin(now * j.sp * 2.3 + j.ph * 1.7)) * (j.d === 'Thumb' ? .12 : .08);
          const follow = side === 'Left' ? clamp(st.spring, -.8, .8) * .25 : 0;
          const t = 1 + (st.grip + drift + follow) * live;
          if (ang > .05) j.bone.quaternion.slerpQuaternions(j.open, j.bone.quaternion.clone(), t);
        }
        // trigger finger: index curls about the middle finger's curl axis
        if (side === 'Right' && trig > .001 && midAx) {
          for (const j of S.joints) if (j.d === 'Index') j.bone.quaternion.multiply(q.setFromAxisAngle(midAx, trig * live * (j.k === 1 ? .32 : j.k === 2 ? .45 : .35)));
        }
        // wrists: a degree or two behind the turn, about the camera's own up and right axes (a left turn leaves them turned
        // a touch right, looking up leaves them tipped down)
        if (S.hand && camera && (Math.abs(st.wy) > 1e-4 || Math.abs(st.wp) > 1e-4)) {
          S.hand.parent.getWorldQuaternion(pw); camera.getWorldQuaternion(cq);
          up.set(0, 1, 0).applyQuaternion(cq); rt.set(1, 0, 0).applyQuaternion(cq);
          const wq = q.setFromAxisAngle(up, st.wy * live).multiply(dq.setFromAxisAngle(rt, st.wp * live));
          S.hand.quaternion.premultiply(pw.clone().invert().multiply(wq).multiply(pw));
        }
        S.hand?.updateMatrixWorld(true);
      }
    }
  };
  api.st = st; api.sides = sides;
  globalThis.SZ_HANDLIFE = api;   // dev: the debug camera in arm-skins.js applies it too
  return api;
}
