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

  const READY = new THREE.Vector3(.15, -.17, -.37);    // wrist between stabs, low right
  // the clip thrusts straight out from the eye line; first person reads better driving in from the lower right
  const THRUST = [.075, -.07, .03];
  const POSE_FRAME = 20;                                 // the thrust's extended frame gives the hand its turn
  const shift = (row, d) => row.map((v, i) => i < 9 ? v + d[i % 3] : v);
  const ready = () => {
    const [L, R] = frameOf(POSE_FRAME);
    return [L, shift(R, [READY.x - R[0], READY.y - R[1], READY.z - R[2]])];
  };
  const readyPose = ready();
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
    const turn = 1 - w;
    const q = new THREE.Quaternion().fromArray(R2, 9).slerp(new THREE.Quaternion().fromArray(readyPose[1], 9), turn);
    q.toArray(R2, 9);
    return [L, R2];
  }

  // Knife in the palm: handle across the fist (index side forward), spine toward the back of the hand.
  const pts = {};
  const v = n => (pts[n] ||= new THREE.Vector3());
  const rollQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -.95);
  const basis = new THREE.Matrix4(), mid = new THREE.Vector3(), across = new THREE.Vector3(), normal = new THREE.Vector3();
  function placeKnife(rig) {
    const get = n => rig.getObjectByName('RightHand' + n);
    const w = rig.getObjectByName('RightHand').getWorldPosition(v('w'));
    const m1 = get('Middle1').getWorldPosition(v('m1')), r1 = get('Ring1').getWorldPosition(v('r1'));
    const i1 = get('Index1').getWorldPosition(v('i1')), p1 = get('Pinky1').getWorldPosition(v('p1'));
    mid.subVectors(m1, w).normalize();
    across.subVectors(i1, p1).normalize();
    normal.crossVectors(mid, across).normalize();
    across.crossVectors(normal, mid).normalize();
    const len = w.distanceTo(m1);
    // grip: inside the curled fingers, ahead of the knuckles and toward the palm
    knife.position.copy(m1).lerp(r1, .35).addScaledVector(mid, .45 * len).addScaledVector(normal, -.32 * len);
    // knife axes: blade out of the thumb side angled forward along the fist, cutting plane = the fist's plane
    // (palm normal across it), spine on the thumb side so the edge faces the little finger
    const blade = mid.clone().multiplyScalar(.45).addScaledVector(across, .9).normalize();
    const z = blade.clone().negate();
    const y = across.clone().addScaledVector(blade, -across.dot(blade)).normalize();
    const x = new THREE.Vector3().crossVectors(y, z).normalize();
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
        tip: tip.getWorldPosition(new THREE.Vector3()).toArray(), elbows: arms.elbows(camera)};
    }
  }
  return {setVisible, renderPose, muzzle: tip};
}
