// First-person combat knife, hammer grip. The glove rig's right hand holds the knife the way the M4 pack's
// right hand holds the rifle's pistol grip: the same finger pose, with the knife handle laid along the pistol
// grip's line (measured on the rig: arms.rightGrip()), blade out of the index side, edge toward the fingers.
// The knife is placed in view (lower right, blade toward the crosshair and tilted up) and the hand follows it.
// A stab drives the knife toward the crosshair on the timing of the Mixamo "Stabbing" clip's thrust
// (tools/viewmodel/bake_knife_stab.py); the left arm stays out of view.
export function createKnifeViewmodel(THREE, {scene, source, motion, arms, geometries, materials}) {
  const view = new THREE.Group();
  view.name = 'Knife viewmodel';
  view.visible = false;
  scene.add(view);
  const knife = source.scene;
  knife.name = 'Combat knife';
  scene.add(knife);
  knife.visible = false;
  knife.traverse(object => {
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) for (const material of [].concat(object.material)) materials.add(material);
    if (object.isMesh) object.frustumCulled = false;
  });
  const hands = motion.hands;
  if (!hands?.length || !arms?.rightGrip) throw new Error('Incomplete knife rig');
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const ss = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  // ---- the hold, in the palm frame (x middle finger, y index->pinky across, z normal), palm-width units ----
  const grip = arms.rightGrip();
  // The hand leads and the knife follows the grip (CS-style hold): forearm in from the lower right with the wrist
  // straight (knuckles carry on along the forearm), back of the glove up, so the blade leaves the thumb side and
  // runs diagonally forward-left across the view.
  const T = {
    handleIn: .12,                          // a knife handle is slimmer than the rifle's grip: sit it deeper
    ready: V3(.19, -.17, -.44),             // handle centre between stabs (metres in view)
    forearm: V3(-.4, .3, -.86),             // elbow -> knuckles direction (straight wrist)
    back: V3(.6, 1, .4),                    // which way the back of the glove faces: up and out, toward the eye
    shoulder: V3(.1, -.16, .24),
    knifeScale: 1.15,                       // a touch over life size so it reads at a glance
    handleR: .016,                          // handle half-thickness in the model (metres), measured
    fingerPad: .0105,                       // finger/palm flesh between bone and handle surface, in palm widths x 1/8.4cm
    knifeRoll: .5,                          // turn of the blade in the fist about its own length
    hitReach: .13,                          // how far the fist drives along the forearm line at full stab
    hitBack: V3(.35, 1, .3),                // back of the glove at full extension (slight roll on the thrust)
  };
  const gripAxis = grip.axis.clone().normalize();
  const gripFront = grip.front.clone().addScaledVector(gripAxis, -grip.front.dot(gripAxis)).normalize();
  const knifeInPalmQ = (() => {   // knife frame (x, y spine, z = -blade) in palm axes
    const z = gripAxis.clone().negate(), y = gripFront.clone().negate(), x = new THREE.Vector3().crossVectors(y, z);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  })();
  const handleInPalm = grip.centre.clone().addScaledVector(gripFront, -T.handleIn);
  // test harness hook: live tuning of T (arrays become vectors)
  const tune = () => { const k = globalThis.__knifeTune; if (!k) return; for (const [n, v] of Object.entries(k)) T[n] = Array.isArray(v) ? V3(...v) : v;
    handleInPalm.copy(grip.centre).addScaledVector(gripFront, -T.handleIn); };
  const KNIFE_PER_PALM = 1 / .084;   // the knife model is in metres; a gloved palm is about 8.4 cm across

  // palm rotation in view from the forearm line and the back of the glove (palm axes: middle finger, across, back)
  const palmFrom = (forearm, back) => {
    const mid = forearm.clone().normalize();
    const cross = back.clone().addScaledVector(mid, -back.dot(mid)).normalize();
    const across = new THREE.Vector3().crossVectors(cross, mid).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(mid, across, cross));
  };

  // the clip's thrust timing: how far forward the wrist is, frame by frame, as 0..1 of its reach
  const zs = hands.map(h => h[1][2]);
  const z0 = zs[9], zMin = Math.min(...zs.slice(9, 36));
  const reachAt = f => { const i = Math.max(0, Math.min(zs.length - 1, f)); return THREE.MathUtils.clamp((z0 - zs[i]) / (z0 - zMin), 0, 1); };
  function stabReach(t) {
    // frames 10 -> 20 out over 40 % of the stab, hold the hit to 60 %, 20 -> 40 back
    const fr = t < .4 ? 9 + 11 * ss(0, .4, t) : t < .6 ? 20 : 20 + 20 * ss(.6, 1, t);
    const a = Math.floor(fr), m = fr - a;
    return reachAt(a) * (1 - m) + reachAt(a + 1) * m;
  }

  let palmWidth = .084 * .82;   // refined from the rig after the first pose
  const leftRow = hands[0][0];
  let forearmLen = .25;   // refined from the rig
  const rowFor = (pos, pq, forearm) => {
    const wrist = pos.clone().sub(handleInPalm.clone().multiplyScalar(palmWidth).applyQuaternion(pq));
    const elbow = wrist.clone().addScaledVector(forearm.clone().normalize(), -forearmLen);   // wrist straight
    const shoulder = elbow.clone().add(T.shoulder);   // upper arm down and back, its cut end out of view
    return [...wrist.toArray(), ...elbow.toArray(), ...shoulder.toArray(), ...pq.toArray(), 1.4, 1.6, 1.6, 1.6, 1.6];
  };

  const g = n => arms.root.getObjectByName('RightHand' + n).getWorldPosition(new THREE.Vector3());
  const palmQ = new THREE.Quaternion(), basis = new THREE.Matrix4(), rollQ = new THREE.Quaternion(), zAxis = V3(0, 0, 1);
  function placeKnife() {
    const w = g(''), i1 = g('Index1'), p1 = g('Pinky1'), m1 = g('Middle1');
    const mid = m1.sub(w).normalize(), across = i1.clone().sub(p1);
    palmWidth = across.length();
    forearmLen = g('').distanceTo(arms.root.getObjectByName('RightForeArm').getWorldPosition(new THREE.Vector3()));
    across.addScaledVector(mid, -across.dot(mid)).normalize();
    const cross = new THREE.Vector3().crossVectors(mid, across);
    palmQ.setFromRotationMatrix(basis.makeBasis(mid, across, cross));
    knife.position.copy(handleInPalm).multiplyScalar(palmWidth).applyQuaternion(palmQ).add(w);
    knife.quaternion.copy(palmQ).multiply(knifeInPalmQ).multiply(rollQ.setFromAxisAngle(zAxis, T.knifeRoll));
    knife.scale.setScalar(palmWidth * KNIFE_PER_PALM * T.knifeScale);
    knife.updateMatrixWorld(true);
  }

  // ---- close the hand on the handle: seat the palm against it, then curl each digit until it touches ----
  const DIGITS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
  const bone = n => arms.root.getObjectByName('RightHand' + n);
  const axisP = V3(0, 0, 0), axisD = V3(0, 0, 1), tmp = V3(0, 0, 0), qs = grip.fingers.map(q => q.clone());
  const distToAxis = p => tmp.subVectors(p, axisP).addScaledVector(axisD, -tmp.subVectors(p, axisP).dot(axisD)).length();
  let seated = 0;
  function handleAxis() {
    knife.getWorldPosition(axisP);
    axisD.set(0, 0, 1).applyQuaternion(knife.quaternion).normalize();
  }
  function wrapFingers() {
    const scale = palmWidth / .084;                 // world units per real metre for this rig
    const r = T.handleR * KNIFE_PER_PALM * palmWidth * T.knifeScale, pad = T.fingerPad * scale;
    handleAxis();
    // seat: the middle and ring knuckles sit one pad off the handle (first few frames, then fixed)
    if (seated < 4) {
      seated++;
      const k = bone('Middle1').getWorldPosition(V3(0, 0, 0)).add(bone('Ring1').getWorldPosition(V3(0, 0, 0))).multiplyScalar(.5);
      const off = tmp.subVectors(k, axisP); off.addScaledVector(axisD, -off.dot(axisD));
      const d = off.length(), want = r + pad * 1.3;
      if (d > 1e-6) {
        const move = off.normalize().multiplyScalar(d - want).applyQuaternion(palmQ.clone().invert()).divideScalar(palmWidth);
        handleInPalm.add(move);
        placeKnife(); handleAxis();
      }
    }
    // each digit: largest curl (slerp open -> held pose, carried on past it) with every joint clear of the handle
    DIGITS.forEach((d, di) => {
      const idx = [0, 1, 2].map(k => di * 3 + k), joints = [2, 3, 4].map(k => bone(d + k)).filter(Boolean);
      const setT = t => { idx.forEach(i => fingerBones[i].quaternion.copy(grip.open[i]).slerp(grip.fingers[i], t)); fingerBones[idx[0]].updateMatrixWorld(true); };
      const clear = () => joints.every(j => distToAxis(j.getWorldPosition(V3(0, 0, 0))) >= r + pad);
      let lo = .2, hi = d === 'Thumb' ? 1.5 : 1.9;
      setT(hi); if (clear()) return;
      setT(lo); if (!clear()) return;
      for (let n = 0; n < 9; n++) { const m = (lo + hi) / 2; setT(m); if (clear()) lo = m; else hi = m; }
      setT(lo);
    });
  }
  const fingerBones = DIGITS.flatMap(d => [1, 2, 3].map(k => bone(d + k)));

  const tip = new THREE.Object3D();
  (knife.getObjectByName('Tip') || knife).add(tip);
  let shownAt = null;
  function setVisible(visible) {
    if (!visible) shownAt = null;
    view.visible = visible;
    knife.visible = visible;
  }
  function renderPose(pose, camera) {
    shownAt ??= pose.now;
    tune();
    const equip = ss(0, 1, THREE.MathUtils.clamp((pose.now - shownAt) / 1000 / .35, 0, 1));
    const t = pose.meleeProgress || 0;
    const r = t > 0 ? stabReach(t) : 0;
    const fwd = T.forearm.clone().normalize();
    const pos = T.ready.clone().addScaledVector(fwd, T.hitReach * r);
    const pq = palmFrom(fwd, T.back.clone().normalize().lerp(T.hitBack.clone().normalize(), r));
    const {bobX, bobY, sprint} = pose.motion;
    view.position.set(bobX + sprint * .03, -bobY - (1 - equip) * .18 - sprint * .05, 0);
    view.rotation.set(-sprint * .12 - (1 - equip) * .5, -sprint * .15, 0);
    view.updateMatrixWorld(true);
    const right = rowFor(pos, pq, fwd);
    arms.poseClip(view, [leftRow, right], [leftRow, right], 0);
    arms.setRightFingers(grip.fingers);
    placeKnife();
    wrapFingers();
    if (pose.debug) {
      return {weapon: 'kn', action: t > 0 ? 'Stab' : 'Ready', progress: t, reach: +r.toFixed(3),
        tip: tip.getWorldPosition(new THREE.Vector3()).toArray().map(v => +v.toFixed(3)),
        knife: knife.position.toArray().map(v => +v.toFixed(3)), palmWidth: +palmWidth.toFixed(4),
        grip: {count: grip.count, centre: grip.centre.toArray().map(v => +v.toFixed(3)), axis: grip.axis.toArray().map(v => +v.toFixed(3)), front: grip.front.toArray().map(v => +v.toFixed(3))}};
    }
  }
  return {setVisible, renderPose, muzzle: tip};
}
