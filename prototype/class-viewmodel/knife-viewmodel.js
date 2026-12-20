// First-person combat knife: the knife model in the glove rig's right hand, driven by the Mixamo "Stabbing" clip
// baked by tools/viewmodel/bake_knife_stab.py (view-space arm tracks from an eye in front of the head).
// The clip's guard sits beside the hip, out of view, so between stabs the arm holds the clip's extended pose moved
// back to a low-right ready position; a stab runs the clip's thrust from there and returns.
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
  if (!hands?.length || !arms) throw new Error('Incomplete knife rig');
  const frameOf = f => hands[Math.max(0, Math.min(hands.length - 1, Math.round(f) - motion.frames[0]))];

  const READY = new THREE.Vector3(.17, -.17, -.40);    // wrist between stabs, low right
  // the clip thrusts straight out from the eye line; first person reads better driving in from the lower right
  const THRUST = [.06, -.05, .03];
  const POSE_FRAME = 20;                                 // the thrust's extended frame gives the hand its turn
  const shift = (row, d) => row.map((v, i) => i < 9 ? v + d[i % 3] : v);
  const ready = () => {
    const [L, R] = frameOf(POSE_FRAME);
    return [L, shift(R, [READY.x - R[0], READY.y - R[1], READY.z - R[2]])];
  };
  const readyPose = ready();
  // Hand turn for the whole knife: the forearm rises from the lower right and the hand carries straight on from
  // it (knuckles along the forearm), so the blade, leaving the fist on the thumb side, points ahead at the crosshair.
  const FOREARM = new THREE.Vector3(-.28, .62, -.73).normalize();     // elbow -> wrist
  const AHEAD = new THREE.Vector3(-.15, .08, -1).normalize();           // where the blade should point
  let settle = 3;   // the fist's handle line is measured on the rig and the hand turned onto AHEAD over the first frames
  const HOLD = (() => {
    const across = new THREE.Vector3(-.15, .08, -1).normalize();
    const mid = FOREARM.clone().addScaledVector(across, -FOREARM.dot(across)).normalize();
    const blade = across.clone().addScaledVector(mid, -across.dot(mid)).normalize();
    const cross = new THREE.Vector3().crossVectors(mid, blade).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(mid, blade, cross));
  })();
  // forearm in from the lower right (not straight back toward the eye, where it hides the blade)
  const ELBOW = FOREARM.clone().multiplyScalar(-.27).toArray(), SHOULDER = [ELBOW[0] + .12, ELBOW[1] - .1, ELBOW[2] + .28];
  const hold = row => {
    HOLD.toArray(row, 9);
    for (let i = 0; i < 3; i++) { row[3 + i] = row[i] + ELBOW[i]; row[6 + i] = row[i] + SHOULDER[i]; }
    return row;
  };
  hold(readyPose[1]);
  const ss = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const lerpRow = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  // Stab: clip frames 10 -> 20 drive forward over the first 40 %, hold to 60 %, then 26 -> 34 pull back; the
  // offset that places frame 10 at the ready position fades out as the thrust lands and back in on the way home.
  function stabSample(t) {
    const fr = t < .4 ? 10 + 10 * ss(0, .4, t) : t < .6 ? 20 + 6 * (t - .4) / .2 : 26 + 8 * ss(.6, 1, t);
    const w = t < .5 ? ss(0, .38, t) : 1 - ss(.62, 1, t);
    const f = Math.floor(fr), m = fr - f;
    const [La, Ra] = frameOf(f), [Lb, Rb] = frameOf(f + 1);
    const R = lerpRow(Ra, Rb, m), L = lerpRow(La, Lb, m);
    const d = [READY.x - R[0], READY.y - R[1], READY.z - R[2]].map((v, i) => v * (1 - w) + THRUST[i] * w);
    // keep the hand's turn from the extended frame while it is near the ready position
    const R2 = shift(R, d);
    return [L, hold(R2)];
  }

  // Knife in the palm: handle across the fist (index side forward), spine toward the back of the hand.
  const pts = {};
  const v = n => (pts[n] ||= new THREE.Vector3());
  const viewQ = new THREE.Quaternion();
  const rollQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0);
  const basis = new THREE.Matrix4(), mid = new THREE.Vector3(), across = new THREE.Vector3(), normal = new THREE.Vector3();
  function placeKnife(rig) {
    const get = n => rig.getObjectByName('RightHand' + n);
    const w = rig.getObjectByName('RightHand').getWorldPosition(v('w'));
    const m1 = get('Middle1').getWorldPosition(v('m1'));
    // the handle runs through the tube the curled fingers make: centre = mean of the knuckles and the third
    // joints, axis = index side minus little-finger side
    const c = v('c').set(0, 0, 0), ci = v('ci').set(0, 0, 0), cp = v('cp').set(0, 0, 0), t = v('t');
    for (const d of ['Index', 'Middle', 'Ring', 'Pinky']) for (const j of [1, 3]) {
      get(d + j).getWorldPosition(t); c.addScaledVector(t, 1 / 8);
      if (d === 'Index') ci.addScaledVector(t, .5);
      if (d === 'Pinky') cp.addScaledVector(t, .5);
    }
    mid.subVectors(m1, w).normalize();
    across.subVectors(ci, cp).normalize();
    knife.position.copy(c);
    if (settle > 0) {
      settle--;
      const turn = new THREE.Quaternion().setFromUnitVectors(across.clone().applyQuaternion(viewQ.clone().invert()), AHEAD);
      HOLD.premultiply(turn);
      hold(readyPose[1]);
    }
    // knife axes: blade along the fist's index->pinky line reversed (out of the thumb side), spine up, edge down
    const blade = across.clone();
    const z = blade.clone().negate();
    const y = new THREE.Vector3(0, 1, 0).applyQuaternion(viewQ).addScaledVector(blade, -blade.y).normalize();
    const x = new THREE.Vector3().crossVectors(y, z).normalize();
    y.crossVectors(z, x).normalize();
    basis.makeBasis(x, y, z);
    knife.quaternion.setFromRotationMatrix(basis);
    // roll the blade about its length so its flat side turns toward the eye instead of showing the edge
    knife.quaternion.multiply(rollQ);
    knife.updateMatrixWorld(true);
  }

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
    const equip = THREE.MathUtils.clamp((pose.now - shownAt) / 1000 / .35, 0, 1);
    const t = pose.meleeProgress || 0;
    const [L, R] = t > 0 ? stabSample(t) : readyPose;
    const {bobX, bobY, sprint} = pose.motion;
    const drop = (1 - ss(0, 1, equip)) * .18;
    view.position.set(bobX + sprint * .03, -bobY - drop - sprint * .05, 0);
    view.rotation.set(-sprint * .12 - (1 - ss(0, 1, equip)) * .5, -sprint * .15, 0);
    view.updateMatrixWorld(true);
    const both = [L, R];
    arms.poseClip(view, both, both, 0);
    placeKnife(arms.root);
    if (pose.debug) {
      return {weapon: 'kn', action: t > 0 ? 'Stab' : 'Ready', progress: t,
        tip: tip.getWorldPosition(new THREE.Vector3()).toArray(), across: across.toArray().map(v=>+v.toFixed(3)), mid: mid.toArray().map(v=>+v.toFixed(3)), hold: [0,1,0].map((_, i) => 0) };
    }
  }
  return {setVisible, renderPose, muzzle: tip};
}
