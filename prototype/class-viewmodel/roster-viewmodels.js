// First-pass roster assets. Attachment combinations outside these base models use the legacy renderer.
export const ROSTER_VIEWMODELS = Object.freeze({
  ar: ['vk-12', 'magazine'],
  smg: ['hornet', 'magazine'],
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
  const clip = p90 ? root.userData.reloadClip : null;
  const authored = root.userData.authoredReload === 'm4';
  const bodyMesh = authored ? root.getObjectByName('Rifle_body') : null;
  if (bodyMesh) bodyMesh.geometry.computeBoundingBox();
  const bodyPoints = [];
  if (bodyMesh) {
    const pos = bodyMesh.geometry.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i += 2) bodyPoints.push(v.fromBufferAttribute(pos, i).clone());
  }
  return {
    p90, clip, authored, bodyPoints,
    // the glove pack's hand paths are scaled by our length over its M4's; a shorter gun gives its M4-scale length
    // (packLength) so the hands stay the same size
    length: root.userData.packLength || (bodyMesh ? bodyMesh.geometry.boundingBox.max.z - bodyMesh.geometry.boundingBox.min.z : 0),
    handShift: {right: root.userData.rightShift || null, supportZ: root.userData.supportZ ?? null, handguard: root.userData.handguard || null, handguardProfile: root.userData.handguardProfile || null},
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
    breeches: mode === 'scatter' ? [required('Breech_L'), required('Breech_R')] : null,
    ...attachmentParts(THREE, root)
  };
}

// Modelled attachments in the asset's extras (same format as the class guns): parts shown per attachment
// ('slot:id' -> node name or names), parts it replaces (hidden), and its own sight pair.
function attachmentParts(THREE, root) {
  const named = name => root.getObjectByName(name);
  return {
    attachmentNodes: Object.entries(root.userData.attachmentNodes || {})
      .flatMap(([key, names]) => [].concat(names).map(name => [key, named(name)])).filter(([, node]) => node),
    attachmentHides: Object.entries(root.userData.attachmentHides || {})
      .map(([key, names]) => [key, [].concat(names).map(named).filter(Boolean)]),
    attachmentSights: Object.entries(root.userData.attachmentSights || {})
      .map(([key, [rear, front]]) => [key, named(rear), named(front)])
      .filter(([, rear, front]) => rear && front)
      .map(([key, rear, front]) => [key, [rear, front], rear.getWorldPosition(new THREE.Vector3()).y])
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

// P90: a keyframed reload (baked from P90Reload.fbx by tools/viewmodel/bake_p90_reload.py)
// carried in the model's extras. Tracks are relative to our gun: g gun sway, m magazine, h left arm.
export function sampleP90Clip(THREE, clip, t, out) {
  const n = clip.frames.length, frame = 1 + Math.min(1, Math.max(0, t)) * (clip.frames[n - 1] - 1);
  let i = 0;
  while (i < n - 2 && clip.frames[i + 1] <= frame) i++;
  const k = Math.min(1, Math.max(0, (frame - clip.frames[i]) / (clip.frames[i + 1] - clip.frames[i])));
  const mix = (track, quatAt, size) => {
    const a = track[i], b = track[i + 1], r = new Array(size);
    for (let j = 0; j < size; j++) r[j] = a[j] + (b[j] - a[j]) * k;
    if (quatAt >= 0) {
      out.qa.fromArray(a, quatAt).slerp(out.qb.fromArray(b, quatAt), k);
      r[quatAt] = out.qa.x; r[quatAt + 1] = out.qa.y; r[quatAt + 2] = out.qa.z; r[quatAt + 3] = out.qa.w;
    }
    return r;
  };
  out.g = mix(clip.g, 0, 7); out.m = mix(clip.m, 3, 7); out.h = mix(clip.h, 9, 18); out.v = mix(clip.v, 0, 7);
  return out;
}

function animateP90(THREE, gun, t) {
  const {prop} = gun;
  prop.position.copy(gun.propRest); prop.quaternion.copy(gun.propTurn); prop.visible = true;
  const sample = gun.clipSample;
  if (!sample || t <= 0) return 0;
  const m = sample.m;
  prop.position.x += m[0]; prop.position.y += m[1]; prop.position.z += m[2];
  prop.quaternion.premultiply(sample.qa.fromArray(m, 3));
  return 0;
}

// The game owns all ammo and reload timing. These transforms are entirely visual.
export function animateRosterWeapon(THREE, gun, pose, pointFor) {
  const smooth = THREE.MathUtils.smoothstep;
  const t = pose.reloadProgress;
  const {mode, prop, pivot} = gun;
  if (!prop) return 0;
  if (gun.authored) {
    prop.position.copy(gun.propRest); prop.quaternion.copy(gun.propTurn); prop.visible = true; pivot.visible = true;
    const a = gun.authoredSample;
    if (a && t > 0) { prop.position.add(a.magP); prop.quaternion.premultiply(a.magQ); }
    return 0;
  }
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
