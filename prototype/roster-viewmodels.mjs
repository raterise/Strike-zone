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
  rev: ['warden-44', 'cylinder'],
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
  katana: ['ronin-blade', 'melee'],
  knux: ['iron-knuckles', 'melee']
});

const reloadNodes = {
  magazine: ['MagazineRig', 'Magazine'],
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
  const reloadProp = mode === 'magazine' ? pivot : prop;
  const reloadGrip = reloadProp?.getObjectByName('ReloadGrip');
  if (reloadProp && !reloadGrip) throw new Error(`${weapon} is missing ReloadGrip`);
  const left = root.getObjectByName('Grip_L');
  const sight = mode === 'melee' ? null : required('Sight');
  if (sight) required('SightFront');
  const muzzle = sight && root.userData.flash !== null ? required('Muzzle') : null;
  if (mode === 'melee') required('SwingPivot');
  return {
    weapon, root, mode, left, right: required('Grip_R'), elbowRight: required('Elbow_R'),
    elbowLeft: left ? required('Elbow_L') : null,
    sightY: sight?.getWorldPosition(new THREE.Vector3()).y ?? 0,
    muzzle: muzzle?.getWorldPosition(new THREE.Vector3()),
    flashSize: root.userData.flash || [.04, .04, .07], flashLead: .5,
    prop, propRest: prop?.position.clone(), propTurn: prop?.quaternion.clone(), pivot, reloadGrip,
    cylinderSeat: mode === 'cylinder' ? required('SpeedLoaderSeat') : null,
    loaderRounds: mode === 'cylinder' ? required('SpeedLoaderRounds') : null,
    magazineBody: reloadProp?.getObjectByName('MagazineBody'),
    magazinePlate: reloadProp?.getObjectByName('MagazinePlate'),
    lengths: root.userData.magazine,
    cover: root.getObjectByName('FeedCover'),
    string: root.getObjectByName('String'), releasedString: root.getObjectByName('StringReleased'),
    breeches: mode === 'scatter' ? [required('Breech_L'), required('Breech_R')] : null
  };
}

// The game owns all ammo and reload timing. These transforms are entirely visual.
export function animateRosterWeapon(THREE, gun, pose, pointFor) {
  const smooth = THREE.MathUtils.smoothstep;
  const t = pose.reloadProgress;
  const {mode, prop, pivot} = gun;
  if (!prop) return 0;
  const open = smooth(t, .04, .24) * (1 - smooth(t, .78, .96));
  const take = smooth(t, .03, .21) * (1 - smooth(t, .78, .95));
  prop.position.copy(gun.propRest);
  prop.quaternion.copy(gun.propTurn);
  const moving = gun.cover || (mode === 'magazine' ? null : pivot);
  if (moving) {
    const axis = moving.userData.axis || [1, 0, 0];
    const angle = moving.userData.open ?? -.65;
    moving.quaternion.setFromAxisAngle(new THREE.Vector3(...axis).normalize(), angle * open);
  }

  if (mode === 'magazine' || mode === 'cassette' || mode === 'drum') {
    const travel = smooth(t, .21, .44) * (1 - smooth(t, .54, .77));
    prop.position.x -= (mode === 'cassette' ? .11 : .045) * travel;
    prop.position.y += (mode === 'cassette' ? .13 : -.23) * travel;
    prop.position.z += (mode === 'cassette' ? .06 : .04) * travel;
    prop.rotateX((mode === 'cassette' ? -.23 : .18) * travel);
    const visible = t < .44 || t >= .54;
    if (mode === 'magazine') pivot.visible = visible;
    else prop.visible = visible;
    if (gun.lengths && gun.magazineBody) {
      const [standard, extended] = gun.lengths;
      const ratio = pose.extendedMagazine ? extended / standard : 1;
      gun.magazineBody.scale.y = ratio;
      if (gun.magazinePlate) gun.magazinePlate.position.y = -(ratio - 1) * standard;
    } else if (mode === 'drum') {
      prop.scale.setScalar(pose.extendedMagazine && gun.lengths ? gun.lengths[1] / gun.lengths[0] : 1);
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
