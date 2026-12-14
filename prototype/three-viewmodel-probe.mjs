/* The preview build serves this module alongside the pinned Three.js modules. */
// Sweep a single sleeve through the upper arm, a rounded elbow, and the forearm.
function createSupportSleeve(THREE) {
  const sides = 20, upperRings = 7, bendRings = 12, forearmRings = 12;
  const lastRing = upperRings + bendRings + forearmRings;
  const positions = new THREE.BufferAttribute(new Float32Array((lastRing + 1) * sides * 3), 3)
    .setUsage(THREE.DynamicDrawUsage);
  const colors = new Float32Array(positions.array.length);
  const geometry = new THREE.BufferGeometry();
  const indices = [];
  const hoop = Array.from({length: sides}, (_, side) => {
    const angle = side * Math.PI * 2 / sides;
    return {cos: Math.cos(angle), sin: Math.sin(angle)};
  });

  for (let ring = 0; ring <= lastRing; ring++) {
    for (let side = 0; side < sides; side++) {
      const vertex = ring * sides + side;
      const {cos, sin} = hoop[side];
      const shade = .94 + .047 * Math.sin(ring * 2.7 + cos * 3 + sin * 5)
        + .026 * Math.cos(ring * 5.2 - sin * 6);
      colors.set([shade, shade, shade], vertex * 3);
      if (ring < lastRing) {
        const next = ring * sides + ((side + 1) % sides);
        indices.push(vertex, next, vertex + sides, next, next + sides, vertex + sides);
      }
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position', positions);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const incoming = new THREE.Vector3(), outgoing = new THREE.Vector3();
  const bendAxis = new THREE.Vector3(), tangent = new THREE.Vector3(), inside = new THREE.Vector3();
  const start = new THREE.Vector3(), end = new THREE.Vector3(), center = new THREE.Vector3();
  const sleeveEnd = new THREE.Vector3();

  function fit(shoulder, elbow, cuff, wristDirection) {
    incoming.subVectors(elbow, shoulder);
    outgoing.subVectors(cuff, elbow);
    const upperLength = incoming.length(), lowerLength = outgoing.length();
    incoming.normalize();
    outgoing.normalize();
    bendAxis.crossVectors(incoming, outgoing).normalize();
    if (bendAxis.lengthSq() < .5) bendAxis.crossVectors(incoming, wristDirection).normalize();
    if (bendAxis.lengthSq() < .5) bendAxis.set(1, 0, 0);
    const flex = Math.sqrt(Math.max(0, (1 - incoming.dot(outgoing)) / 2));
    const round = Math.min(.085, upperLength * .34, lowerLength * .34);
    start.copy(elbow).addScaledVector(incoming, -round);
    end.copy(elbow).addScaledVector(outgoing, round);
    sleeveEnd.copy(cuff).addScaledVector(outgoing, -.027);

    for (let ring = 0; ring <= lastRing; ring++) {
      let radius, crease = 0, cuffGather = 0;
      if (ring < upperRings) {
        const t = ring / upperRings;
        center.lerpVectors(shoulder, start, t);
        tangent.copy(incoming);
        radius = .079 - .021 * t + .005 * Math.sin(Math.PI * t);
      } else if (ring <= upperRings + bendRings) {
        const t = (ring - upperRings) / bendRings, q = 1 - t;
        center.copy(start).multiplyScalar(q * q).addScaledVector(elbow, 2 * q * t).addScaledVector(end, t * t);
        tangent.copy(incoming).lerp(outgoing, t).normalize();
        radius = .058 - .005 * t;
        crease = Math.sin(Math.PI * t) ** 1.5 * flex;
      } else {
        const t = (ring - upperRings - bendRings) / forearmRings;
        center.lerpVectors(end, sleeveEnd, t);
        tangent.copy(outgoing);
        radius = .053 - .023 * t + .009 * Math.sin(Math.PI * t) * (1 - t);
        cuffGather = Math.sin(Math.PI * t) * t;
      }

      inside.crossVectors(bendAxis, tangent).normalize();
      for (let side = 0; side < sides; side++) {
        const {cos, sin} = hoop[side];
        // Cloth gathers on the inner elbow and stretches over the outside of the bend.
        const fold = crease * (.003 + .010 * Math.max(0, cos) ** 2)
          * Math.sin((ring - upperRings) * 1.18 + sin * 1.5);
        const gather = .004 * cuffGather * Math.sin(ring * 2.5 + 2 * cos + sin);
        const r = radius + fold + gather;
        const across = 1 + .09 * (1 - cos * cos);
        positions.setXYZ(ring * sides + side,
          center.x + r * (inside.x * cos + bendAxis.x * sin * across),
          center.y + r * (inside.y * cos + bendAxis.y * sin * across),
          center.z + r * (inside.z * cos + bendAxis.z * sin * across));
      }
    }
    positions.needsUpdate = true;
    geometry.computeVertexNormals();
  }

  return {geometry, fit};
}

export function createViewmodelProbe({THREE, worldCanvas, asset}) {
  const magazine = asset.getObjectByName('Magazine');
  const supportWrist = asset.getObjectByName('wrist_L');
  const supportGrip = asset.getObjectByName('Grip_L');
  const supportElbow = asset.getObjectByName('elbow_L');
  const originalSleeve = asset.getObjectByName('Woven_sleeve_L');
  const originalCuff = asset.getObjectByName('Woven_sleeve_L_1');
  const foregrip = asset.getObjectByName('Foregrip');
  const sight = asset.getObjectByName('Sight');
  const muzzle = asset.getObjectByName('Muzzle');
  if (!magazine || !supportWrist || !supportGrip || !supportElbow || !originalSleeve || !originalCuff || !foregrip || !sight || !muzzle || !asset.getObjectByName('HandRig_R')) {
    throw new Error('Kestrel viewmodel is missing required nodes');
  }
  const magazineRest = magazine.position.clone();
  const magazineScale = magazine.scale.y;
  const wristRest = supportWrist.position.clone();
  const wristTurn = supportWrist.quaternion.clone();
  const handguardWrist = new THREE.Vector3(-.063, -.065, -.354);
  const handguardTurn = new THREE.Quaternion().setFromEuler(new THREE.Euler(.65, 1.08, .84, 'YXZ'))
    .multiply(wristTurn);
  const hipElbow = new THREE.Vector3(-.245, -.278, -.083);
  const aimElbow = new THREE.Vector3(-.235, -.291, -.125);
  const reloadElbow = new THREE.Vector3(-.32, -.34, .04);
  const shoulder = new THREE.Vector3(-.22, -.39, .29);
  const upAxis = new THREE.Vector3(0, 1, 0);
  const cuffOffset = new THREE.Vector3(-.023, -.024, -.021);
  const cuffCenter = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const cuffTurn = new THREE.Quaternion();
  const sleeveTurn = new THREE.Quaternion();
  // Keep the donor glove's knuckles intact: turn the whole hand across the fore-end,
  // then bring the thumb along the near face and lift the three lower finger pads.
  const handguardFingers = {
    thumb_1_L: [-.023208, -.012478, -.310218, .950300],
    thumb_2_L: [-.231106, -.242877, -.187177, .923345],
    thumb_3_L: [-.150482, -.341324, .071764, .925042],
    middle_1_L: [.013797, -.052245, -.946918, .316902],
    ring_1_L: [.025364, -.101205, -.922635, .371294],
    pinky_1_L: [.038038, -.158926, -.890795, .424005]
  };
  const fingerPoses = [];
  supportWrist.traverse(joint => {
    const magazine = joint.userData.magazineGripPose;
    const underHandguard = handguardFingers[joint.name];
    if (!magazine && !underHandguard) return;
    const restPosition = joint.position.clone();
    const restTurn = joint.quaternion.clone();
    const magazinePosition = magazine ? new THREE.Vector3().fromArray(magazine.position) : restPosition;
    const magazineTurn = magazine ? new THREE.Quaternion().fromArray(magazine.rotation).normalize() : restTurn;
    const thumb = joint.name.startsWith('thumb_');
    const gripCurl = thumb ? .85 : 0;
    const bareCurl = thumb ? .73 : 0;
    fingerPoses.push({
      joint, restPosition, magazinePosition, magazineTurn, gripCurl, bareCurl,
      gripTurn: restTurn.clone().slerp(magazineTurn, gripCurl),
      bareTurn: underHandguard ? new THREE.Quaternion().fromArray(underHandguard).normalize()
        : restTurn.clone().slerp(magazineTurn, bareCurl)
    });
  });
  const moveToMagazine = magazineRest.clone().add(new THREE.Vector3(-0.036, -0.075, -0.015))
    .sub(supportGrip.getWorldPosition(new THREE.Vector3()));
  const magazineDrop = new THREE.Vector3(-0.025, -0.31, 0.05);
  const startRotation = magazine.rotation.x;
  const sightY = sight.getWorldPosition(new THREE.Vector3()).y;
  const muzzlePosition = muzzle.getWorldPosition(new THREE.Vector3());
  const canvas = document.createElement('canvas');
  canvas.id = 'sz-three-viewmodel';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed', inset: '0', width: '100%', height: '100%',
    pointerEvents: 'none', zIndex: '1', display: 'none'
  });

  let renderer, scene, camera, model, flash, hemi, light, baseSky;
  let lost = false, disposed = false, visible = false;
  let width, height;
  let sleeve, cuff;
  const geometries = new Set();
  const materials = new Set();
  const skeletons = new Set();
  asset.traverse(object => {
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) {
      for (const material of [].concat(object.material)) materials.add(material);
    }
    if (object.skeleton) skeletons.add(object.skeleton);
  });

  function show(next) {
    if (next === visible) return;
    visible = next;
    canvas.style.display = next ? 'block' : 'none';
  }

  function onLost(event) {
    event.preventDefault();
    lost = true;
    show(false);
  }

  function onRestored() {
    lost = false;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    show(false);
    canvas.remove();
    canvas.removeEventListener('webglcontextlost', onLost);
    canvas.removeEventListener('webglcontextrestored', onRestored);
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    for (const skeleton of skeletons) skeleton.dispose();
    renderer?.dispose();
  }

  try {
    baseSky = new THREE.Color(0xffeed9);
    renderer = new THREE.WebGLRenderer({
      canvas, alpha: true, antialias: false, powerPreference: 'low-power'
    });
    renderer.setClearColor(0, 0);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(60, 1, 0.02, 10);
    model = new THREE.Group();
    model.matrixAutoUpdate = false;
    scene.add(model);
    model.add(asset);
    const sleeveMaterial = originalSleeve.material.clone();
    sleeveMaterial.vertexColors = true;
    sleeveMaterial.color.setRGB(.071, .075, .060);
    const cuffMaterial = originalCuff.material.clone();
    cuffMaterial.vertexColors = false;
    cuffMaterial.color.setRGB(.019, .023, .018);
    materials.add(sleeveMaterial);
    materials.add(cuffMaterial);
    const cuffProfile = [[0, -.055], [.041, -.055], [.042, -.046], [.037, -.005],
      [.034, .010], [.023, .024], [0, .032]];
    sleeve = createSupportSleeve(THREE);
    const sleeveMesh = new THREE.Mesh(sleeve.geometry, sleeveMaterial);
    sleeveMesh.name = 'KestrelSupportSleeve';
    sleeveMesh.frustumCulled = false;
    cuff = new THREE.Mesh(new THREE.LatheGeometry(
      cuffProfile.map(([radius, y]) => new THREE.Vector2(radius, y)), 20
    ), cuffMaterial);
    geometries.add(sleeve.geometry);
    geometries.add(cuff.geometry);
    model.add(sleeveMesh, cuff);
    originalSleeve.visible = originalCuff.visible = false;
    hemi = new THREE.HemisphereLight(0xffeed9, 0x647383, 2);
    scene.add(hemi);
    light = new THREE.DirectionalLight(0xffeed9, 2.2);
    light.position.set(-1, 2, 1);
    scene.add(light);

    flash = new THREE.Mesh(
      new THREE.BoxGeometry(0.044, 0.044, 0.073),
      new THREE.MeshBasicMaterial({color: 0xffc058})
    );
    geometries.add(flash.geometry);
    materials.add(flash.material);
    flash.position.copy(muzzlePosition);
    flash.position.z -= 0.036;
    flash.rotation.z = Math.PI / 4;
    model.add(flash);

    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    worldCanvas.insertAdjacentElement('afterend', canvas);
  } catch (error) {
    dispose();
    throw error;
  }

  function render(pose) {
    if (disposed || lost) return false;

    // Match the map: the game passes its sun and ambient (already dimmed indoors, with neon or bounce light added).
    // Scaled against Ashfall's daylight, where the original fixed lights were tuned.
    if (pose.light) {
      const {sun, amb, exp} = pose.light, lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11;
      const ka = lum(amb) / .455, ks = lum(sun) / .97, k = exp || 1;
      const tint = (c, base) => { const l = Math.max(1e-3, Math.max(c[0], c[1], c[2])); return base.setRGB(c[0] / l, c[1] / l, c[2] / l); };
      tint(amb, hemi.color).lerp(baseSky, .35); hemi.intensity = 2 * ka * k;
      tint(sun, light.color).lerp(baseSky, .25); light.intensity = 2.2 * ks * k;
    }

    // Follow the world's render scale, including the lower-resolution graphics setting.
    const w = Math.max(1, worldCanvas.width);
    const h = Math.max(1, worldCanvas.height);
    if (w !== width || h !== height) {
      width = w;
      height = h;
      renderer.setSize(w, h, false);
    }
    if (pose.aspect !== camera.aspect) {
      camera.aspect = pose.aspect;
      camera.updateProjectionMatrix();
    }

    model.matrix.fromArray(pose.matrix);
    // Use the authored sight height and 0.56-unit eye distance at the game's 0.75 scale.
    model.matrix.elements[13] += 0.75 * (pose.legacySightY - sightY) * pose.ads;
    model.matrix.elements[14] += (-0.42 - pose.legacyAimZ) * pose.ads;
    model.matrixWorldNeedsUpdate = true;
    // The game owns reload timing and ammo. Drive only the visible hand and magazine here.
    const t = pose.reloadProgress;
    const reach = THREE.MathUtils.smoothstep(t, 0, 0.23)
      * (1 - THREE.MathUtils.smoothstep(t, 0.81, 1));
    const pull = THREE.MathUtils.smoothstep(t, 0.23, 0.45)
      * (1 - THREE.MathUtils.smoothstep(t, 0.56, 0.81));
    magazine.scale.y = magazineScale * (pose.extendedMagazine ? 1 : 0.76);
    magazine.position.copy(magazineRest).addScaledVector(magazineDrop, pull);
    magazine.rotation.x = startRotation - pull * 0.28;
    magazine.visible = t < 0.46 || t > 0.55;
    const handguardHold = pose.foregrip === false;
    foregrip.visible = !handguardHold;
    supportWrist.position.copy(handguardHold ? handguardWrist : wristRest)
      .lerp(direction.copy(wristRest).add(moveToMagazine), reach)
      .addScaledVector(magazineDrop, pull);
    supportWrist.quaternion.slerpQuaternions(handguardHold ? handguardTurn : wristTurn, wristTurn, reach);
    supportElbow.position.lerpVectors(hipElbow, aimElbow, pose.ads).lerp(reloadElbow, reach);

    cuffCenter.copy(cuffOffset).applyQuaternion(supportWrist.quaternion).add(supportWrist.position);
    cuff.position.copy(cuffCenter);
    sleeveTurn.setFromUnitVectors(upAxis, direction.subVectors(cuffCenter, supportElbow.position).normalize());
    cuffTurn.setFromUnitVectors(upAxis, direction.subVectors(supportWrist.position, cuffCenter).normalize());
    sleeve.fit(shoulder, supportElbow.position, cuffCenter, direction);
    cuff.quaternion.slerpQuaternions(sleeveTurn, cuffTurn, .3);
    for (const finger of fingerPoses) {
      const holdCurl = handguardHold ? finger.bareCurl : finger.gripCurl;
      finger.joint.position.lerpVectors(finger.restPosition, finger.magazinePosition,
        THREE.MathUtils.lerp(holdCurl, 1, reach));
      finger.joint.quaternion.slerpQuaternions(handguardHold ? finger.bareTurn : finger.gripTurn,
        finger.magazineTurn, reach);
    }
    flash.visible = pose.flash;
    renderer.render(scene, camera);
    if (lost || renderer.getContext().isContextLost()) {
      show(false);
      return false;
    }
    show(true);
    return true;
  }

  return {render, hide: () => show(false), dispose};
}
