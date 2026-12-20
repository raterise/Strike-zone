// First-pass roster assets. Attachment combinations outside these base models use the legacy renderer.
export const ROSTER_VIEWMODELS = Object.freeze({
  ar2: ['rake-7', 'magazine'],
  ar3: ['talon-4', 'magazine'],
  ar4: ['vandal', 'magazine'],
  smg2: ['wasp-9', 'magazine'],
  smg3: ['mauler-45', 'magazine'],
  smg4: ['stinger', 'cassette'],
  sg2: ['riot-12', 'magazine'],
  sg3: ['scatter', 'scatter'],
  rev: ['warden-44', 'pistol-magazine'],
  mpis: ['hornet-mp', 'magazine'],
  bpis: ['triad', 'magazine'],
  shorty: ['stubby', 'break'],
  lmg: ['bulwark-lmg', 'magazine'],
  lmg2: ['hailstorm-lmg', 'drum'],
  xbow: ['nightshade-xbow', 'bolt'],
  rpg: ['warhammer', 'rocket'],
  kn: ['combat-knife', 'melee'],
  mach: ['brush-machete', 'melee'],
  bat: ['slugger-bat', 'melee'],
  axe: ['fire-axe', 'melee'],
  katana: ['ronin-blade', 'melee']
});

const reloadNodes = {
  magazine: ['MagazineRig', 'Magazine'],
  'pistol-magazine': ['MagazineRig', 'Magazine'],
  cassette: ['TopCassetteRig'],
  drum: ['Drum'],
  cylinder: ['SpeedLoader', 'Cylinder'],
  break: ['Shells', 'Barrels'],
  scatter: ['ShellRig', 'BreakActionRig'],
  bolt: ['Bolt'],
  rocket: ['Rocket'],
  melee: []
};

export function prepareRosterWeapon(THREE, root, weapon) {
  const [, mode] = ROSTER_VIEWMODELS[weapon];
  const required = name => {
    const node = root.getObjectByName(name);
    if (!node) throw new Error(`${weapon} is missing ${name}`);
    return node;
  };
  if (root.userData.weapon !== weapon) throw new Error(`Unexpected asset for ${weapon}`);
  const ammoParts = reloadNodes[mode].map(required);
  const [prop, pivot] = ammoParts;
  const reloadProp = mode.endsWith('magazine') ? pivot : prop;
  const reloadGrip = reloadProp?.getObjectByName('ReloadGrip');
  if (reloadProp && !reloadGrip) throw new Error(`${weapon} is missing ReloadGrip`);
  const left = root.getObjectByName('Grip_L');
  const sight = mode === 'melee' ? null : required('Sight');
  if (sight) required('SightFront');
  const muzzle = sight && root.userData.flash !== null ? required('Muzzle') : null;
  if (mode === 'melee') required('SwingPivot');
  // The P90 asset carries its real top magazine; the glove takes it by the rear, where the release is.
  const p90 = weapon === 'smg4' && !!root.getObjectByName('P90_body');
  if (p90) reloadGrip.position.set(-.040, .026, .205);
  return {
    p90,
    weapon, root, mode, left, right: required('Grip_R'), elbowRight: required('Elbow_R'),
    elbowLeft: left ? required('Elbow_L') : null,
    sightY: sight?.getWorldPosition(new THREE.Vector3()).y ?? 0,
    muzzle: muzzle?.getWorldPosition(new THREE.Vector3()),
    flashSize: root.userData.flash || [.04, .04, .07], flashLead: .5,
    prop, propRest: prop?.position.clone(), propTurn: prop?.quaternion.clone(), pivot, reloadGrip,
    slide: root.getObjectByName('Slide'),
    cylinderSeat: mode === 'cylinder' ? required('SpeedLoaderSeat') : null,
    loaderRounds: mode === 'cylinder' ? required('SpeedLoaderRounds') : null,
    magazineBody: reloadProp?.getObjectByName('MagazineBody'),
    magazinePlate: reloadProp?.getObjectByName('MagazinePlate'),
    lengths: root.userData.magazine,
    string: root.getObjectByName('String'), releasedString: root.getObjectByName('StringReleased'),
    breeches: mode === 'scatter' ? [required('Breech_L'), required('Breech_R')] : null
  };
}

const EXCHANGE_PATHS = {
  'pistol-magazine': [
    [[.18,0,0,0], [.30,0,-.19,.035], [.50,-.16,-1.05,.10]],
    [[.56,-.16,-1.05,.10], [.70,-.03,-.22,.035], [.84,0,0,0]]
  ],
  cassette: [
    [[.16,0,0,0], [.29,0,.18,0], [.39,-.34,.19,.05], [.52,-.34,-1.12,.14]],
    [[.56,-.34,-1.12,.14], [.67,-.34,.19,.05], [.77,0,.18,0], [.87,0,0,0]]
  ],
  drum: [
    [[.17,0,0,0], [.31,-.06,-.21,.04], [.51,-.19,-1.03,.11]],
    [[.56,-.19,-1.03,.11], [.72,-.06,-.21,.04], [.87,0,0,0]]
  ]
};

// P90 top magazine: tip the rear up about the front lug, draw it back off the
// receiver and away; the new one hooks in nose first and the rear is pressed down.
let p90Temp = null;
function animateP90(THREE, gun, t) {
  const s = THREE.MathUtils.smoothstep, {prop} = gun;
  if (!p90Temp) p90Temp = {pivot: new THREE.Vector3(0, -.029, -.27), turned: new THREE.Vector3(),
    q: new THREE.Quaternion(), r: new THREE.Quaternion(), x: new THREE.Vector3(1, 0, 0),
    z: new THREE.Vector3(0, 0, 1), off: new THREE.Vector3()};
  const {pivot, turned, q, r, x, z, off} = p90Temp;
  // Grip the rear and tip it up about the front lug, draw it back off the receiver, then
  // carry it out past the top-left of the screen. The new one returns from there, nose
  // first, slides forward and the rear is pressed down.
  let lift, back, up, away;
  if (t < .50) {
    lift = .14 * s(t, .13, .22) + .16 * s(t, .22, .32);
    back = .12 * s(t, .24, .36);
    up = .04 * s(t, .24, .36);
    away = s(t, .33, .46);
  } else {
    away = 1 - s(t, .58, .70);
    back = .08 * (1 - s(t, .68, .75));
    up = .02 * (1 - s(t, .70, .75)) - .004 * Math.sin(Math.PI * s(t, .80, .85));
    lift = .18 * (1 - s(t, .72, .77)) + .05 * (1 - s(t, .80, .84));
  }
  // Seated pose, rotated about the front-bottom lug: negative pitch raises the rear (+z).
  q.setFromAxisAngle(x, -lift).premultiply(r.setFromAxisAngle(z, .6 * away));
  turned.copy(pivot).applyQuaternion(q);
  prop.quaternion.copy(gun.propTurn).multiply(q);
  prop.position.copy(gun.propRest).add(pivot).sub(turned);
  prop.position.y += up; prop.position.z += back;
  if (away > 0) {
    // The overlay camera sits at the origin looking down -z: this point is just past the top-left edge.
    prop.parent.updateWorldMatrix(true, false);
    prop.parent.worldToLocal(off.set(-.30, .60, -.62));
    prop.position.lerp(off, away);
  }
  prop.visible = t < .46 || t >= .58;
  return s(t, .02, .12) * (1 - s(t, .85, .95));
}

// The game owns all ammo and reload timing. These transforms are entirely visual.
export function animateRosterWeapon(THREE, gun, pose, pointFor) {
  const smooth = THREE.MathUtils.smoothstep;
  const t = pose.reloadProgress;
  const {mode, prop, pivot} = gun;
  if (!prop) return 0;
  if (gun.p90) {
    if (t <= 0) { prop.position.copy(gun.propRest); prop.quaternion.copy(gun.propTurn); prop.visible = true; return 0; }
    return animateP90(THREE, gun, t);
  }
  const open = smooth(t, .04, .24) * (1 - smooth(t, .78, .96));
  const take = smooth(t, .03, .21) * (1 - smooth(t, .78, .95));
  prop.position.copy(gun.propRest);
  prop.quaternion.copy(gun.propTurn);
  const moving = mode.endsWith('magazine') ? null : pivot;
  if (moving) {
    const axis = moving.userData.axis || [1, 0, 0];
    const angle = moving.userData.open ?? -.65;
    moving.quaternion.setFromAxisAngle(new THREE.Vector3(...axis).normalize(), angle * open);
  }

  if (mode === 'pistol-magazine') {
    const shot = pose.shotAge >= 0 && pose.shotAge < .09;
    const cycle = shot ? Math.sin(Math.PI * pose.shotAge / .09)**.7 : 0;
    const lock = !pose.loaded ? 1-smooth(t,.86,.96) : 0;
    gun.slide.position.z = .034*Math.max(cycle,lock);
  }
  if (mode in EXCHANGE_PATHS) {
    // The exchange happens below the view, with the new prop already in hand
    // before either comes back up. Clear the top rail before moving sideways.
    const path = EXCHANGE_PATHS[mode][t < .54 ? 0 : 1];
    const end = path.findIndex(point => point[0] > t);
    const from = path[Math.max(0,(end<0 ? path.length : end)-1)];
    const to = path[end<0 ? path.length-1 : end];
    const phase = from === to ? 0 : smooth(t,from[0],to[0]);
    prop.position.x += THREE.MathUtils.lerp(from[1],to[1],phase);
    prop.position.y += THREE.MathUtils.lerp(from[2],to[2],phase);
    prop.position.z += THREE.MathUtils.lerp(from[3],to[3],phase);
    prop.visible = t < .52 || t >= .56;
    return smooth(t,.035,.16)*(1-smooth(t,.87,.99));
  }

  if (mode === 'magazine') {
    const travel = smooth(t, .21, .44) * (1 - smooth(t, .54, .77));
    prop.position.x -= .045 * travel;
    prop.position.y -= .23 * travel;
    prop.position.z += .04 * travel;
    prop.rotateX(.18 * travel);
    pivot.visible = t < .44 || t >= .54;
    if (gun.lengths && gun.magazineBody) {
      const [standard, extended] = gun.lengths;
      const ratio = pose.extendedMagazine ? extended / standard : 1;
      gun.magazineBody.scale.y = ratio;
      if (gun.magazinePlate) gun.magazinePlate.position.y = -(ratio - 1) * standard;
    }
    return take;
  }

  if (mode === 'bolt' || mode === 'rocket') {
    const loading = smooth(t, .35, .76);
    prop.visible = pose.loaded || t > .32;
    if (!pose.loaded && prop.visible) {
      prop.position.x -= .16 * (1 - loading);
      prop.position.y -= .15 * (1 - loading);
      prop.position.z += (mode === 'rocket' ? -.22 : .14) * (1 - loading);
    }
    const cocked = pose.loaded || t >= .76;
    if (gun.string) gun.string.visible = cocked;
    if (gun.releasedString) gun.releasedString.visible = !cocked;
    return take;
  }

  if (mode === 'scatter') {
    const cycle = (t - .25) / .48 * Math.max(1, Math.min(2, pose.reloadRounds));
    const phase = cycle % 1;
    const loading = pose.reloadRounds > 0 && t >= .25 && t < .73;
    prop.visible = loading && phase >= .23 && phase < .82;
    if (loading) {
      const insertion = smooth(phase, .23, .82) * (1 - smooth(phase, .82, 1));
      prop.position.copy(pointFor(gun.breeches[Math.min(1, Math.floor(cycle))]));
      prop.position.x -= .17 * (1 - insertion);
      prop.position.y -= .24 * (1 - insertion);
      prop.position.z += .18 * (1 - insertion);
      prop.quaternion.copy(pivot.quaternion);
    }
    return loading ? smooth(phase, 0, .23) * (1 - smooth(phase, .84, 1)) : 0;
  }

  if (mode === 'cylinder') {
    prop.visible = t > .25 && t < .77;
    gun.loaderRounds.visible = t < .63;
    if (prop.visible) {
      const approach = 1 - smooth(t, .25, .42);
      const gap = 1 - smooth(t, .42, .59) + smooth(t, .63, .77);
      gun.cylinderSeat.getWorldPosition(prop.position);
      prop.parent.worldToLocal(prop.position);
      prop.position.x -= .09 * approach;
      prop.position.y -= .10 * approach + .08 * smooth(t, .70, .77);
      prop.position.z += .14 * gap;
      prop.quaternion.copy(pivot.quaternion).multiply(gun.propTurn);
    }
    return take;
  }

  prop.visible = t > .25 && t < .77;
  if (prop.visible) {
    const insertion = smooth(t, .25, .66);
    prop.position.x -= .15 * (1 - insertion);
    prop.position.y -= .12 * (1 - insertion);
    prop.position.z += .12 * (1 - insertion);
  }
  return take;
}
