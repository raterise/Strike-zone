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

// The old glove shares its skeleton with the cuff. Build the new shell around the same
// wrist and finger joints so the grip and reload keep their authored contact points.
function createGlove(THREE, wrist, skinMeshes, geometries, materials) {
  const left = wrist.name.endsWith('_L');
  const group = new THREE.Group();
  group.name = left ? 'KestrelSupportGlove' : 'KestrelFiringGlove';
  wrist.add(group);
  const fabric = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .86});
  materials.add(fabric);
  const palmShell = new THREE.LatheGeometry([
    [0, -.049], [.022, -.047], [.029, -.034], [.037, -.013], [.040, .01],
    [.037, .028], [.033, .037], [0, .041]
  ].map(([radius, y]) => new THREE.Vector2(radius, y)), 24);
  const palmPositions = palmShell.getAttribute('position');
  const colors = new Float32Array(palmPositions.array.length);
  for (let i = 0; i < palmPositions.count; i++) {
    const x = palmPositions.getX(i), y = palmPositions.getY(i), z = palmPositions.getZ(i);
    // A flatter back of hand, with more volume toward the fingers than the cuff.
    const thickness = x * (.46 + .06 * THREE.MathUtils.smoothstep(y, -.04, .03));
    if (left) {
      const core = THREE.MathUtils.smoothstep(y, -.044, -.018)
        * (1 - THREE.MathUtils.smoothstep(y, .026, .041));
      const thumbSide = THREE.MathUtils.smoothstep(z, .004, .036) * core;
      const knuckle = THREE.MathUtils.smoothstep(y, .012, .039);
      palmPositions.setXYZ(i, y - .012 + knuckle * .004,
        -thickness * 1.64 - .004 - thumbSide * .007, z - .002 + thumbSide * .009);
    }
    else palmPositions.setXYZ(i, thickness - .004, y - .003, z + .001);
    const panel = THREE.MathUtils.smoothstep(x, .014, .028)
      * THREE.MathUtils.smoothstep(y, -.035, -.020)
      * (1 - THREE.MathUtils.smoothstep(y, .025, .036));
    const warp = 1 + .055 * Math.sin(y * 340 + z * 265);
    const seam = 1 - .24 * Math.exp(-((y + .031) ** 2) / .000015);
    colors.set([(.181 - panel * .041) * warp * seam, (.136 - panel * .030) * warp * seam,
      (.080 - panel * .014) * warp * seam], i * 3);
  }
  const palmRest = palmPositions.array.slice();
  const palmContact = new Float32Array(palmRest.length / 3 * 2);
  for (let i = 0; i < palmPositions.count; i++) {
    const x = palmPositions.getX(i), z = palmPositions.getZ(i);
    const edge = THREE.MathUtils.smoothstep(z, .014, .051);
    const middle = THREE.MathUtils.smoothstep(x, -.027, -.003)
      * (1 - THREE.MathUtils.smoothstep(x, .017, .035));
    const heel = THREE.MathUtils.smoothstep(x, -.056, -.030)
      * (1 - THREE.MathUtils.smoothstep(x, .012, .039));
    palmContact[i * 2] = edge * middle * .6;
    palmContact[i * 2 + 1] = heel;
  }
  const palmWeb = new THREE.Vector3();
  const liftPalm = new THREE.Vector3();
  const openPalm = new THREE.Vector3();
  const inverseTurn = new THREE.Quaternion();
  const thumbJoint = wrist.getObjectByName('thumb_2_L');
  palmShell.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  palmShell.computeVertexNormals();
  const palm = new THREE.Mesh(palmShell, fabric);
  geometries.add(palmShell);
  group.add(palm);
  const thumbWebGeometry = new THREE.SphereGeometry(1, 16, 12);
  const webColor = new Float32Array(thumbWebGeometry.getAttribute('position').count * 3);
  for (let i = 0; i < webColor.length; i += 3) webColor.set([.099, .086, .063], i);
  thumbWebGeometry.setAttribute('color', new THREE.BufferAttribute(webColor, 3));
  const thumbWeb = new THREE.Mesh(thumbWebGeometry, fabric);
  geometries.add(thumbWebGeometry);
  group.add(thumbWeb);
  const thumbRoot = new THREE.Vector3(left ? -.006 : -.012, left ? -.004 : -.005, .023);
  const thumbEnd = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  const segments = 16, sides = 10;
  const ring = Array.from({length: sides}, (_, i) => {
    const angle = i * 2 * Math.PI / sides;
    return [Math.cos(angle), Math.sin(angle)];
  });
  const index = [];
  for (let j = 0; j < segments; j++) {
    for (let k = 0; k < sides; k++) {
      const a = j * sides + k, b = j * sides + (k + 1) % sides;
      index.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }

  for (let k = 1; k < sides - 1; k++) {
    index.push(0, k + 1, k);
    index.push(segments * sides, segments * sides + k, segments * sides + k + 1);
  }

  const digits = [];
  for (const [name, radius, tipLength] of [
    ['thumb', left ? .0125 : .014, left ? .015 : .018], ['index', .012, left ? .023 : .016], ['middle', .0125, .023],
    ['ring', .0115, .022], ['pinky', .010, .019]
  ]) {
    const joints = [1, 2, 3].map(i => wrist.getObjectByName(name + '_' + i + '_' + (left ? 'L' : 'R')));
    if (joints.some(joint => !joint)) throw new Error('Kestrel glove is missing finger joints');
    const positions = new THREE.BufferAttribute(new Float32Array((segments + 1) * sides * 3), 3)
      .setUsage(THREE.DynamicDrawUsage);
    const colors = new Float32Array(positions.array.length);
    for (let j = 0; j <= segments; j++) {
      for (let k = 0; k < sides; k++) {
        const pad = THREE.MathUtils.smoothstep(ring[k][0], -.2, .85);
        const seam = j === 11 ? .77 : j === 6 ? .86 : 1;
        colors.set([(.156 - .048 * pad) * seam, (.118 - .037 * pad) * seam, (.071 - .023 * pad) * seam],
          (j * sides + k) * 3);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(index);
    geometry.setAttribute('position', positions);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const mesh = new THREE.Mesh(geometry, fabric);
    mesh.frustumCulled = false;
    group.add(mesh);
    geometries.add(geometry);
    const curve = new THREE.CatmullRomCurve3(Array.from({length: 5}, () => new THREE.Vector3()),
      false, 'catmullrom', .42);
    digits.push({name, radius, tipLength, joints, positions, geometry, curve});
  }

  const inverse = new THREE.Matrix4();
  const centers = Array.from({length: segments + 1}, () => new THREE.Vector3());
  const tangent = new THREE.Vector3(), normal = new THREE.Vector3(), binormal = new THREE.Vector3();
  const previous = new THREE.Vector3(), transport = new THREE.Quaternion();
  const span = new THREE.Vector3();

  function fit(handguardWeight = 0) {
    wrist.updateWorldMatrix(true, true);
    inverse.copy(wrist.matrixWorld).invert();
    if (left) {
      // On the bare handguard the palm flattens into the grip and fills the space behind
      // the thumb. Ease back to its relaxed shape when the hand moves to the magazine.
      thumbWeb.visible = handguardWeight < .98;
      palmWeb.setFromMatrixPosition(thumbJoint.matrixWorld).applyMatrix4(inverse);
      inverseTurn.copy(wrist.quaternion).invert();
      liftPalm.set(0, .018 * handguardWeight, 0).applyQuaternion(inverseTurn);
      openPalm.set(-.006 * handguardWeight, 0, 0).applyQuaternion(inverseTurn);
      for (let i = 0; i < palmPositions.count; i++) {
        const x = palmRest[i * 3], y = palmRest[i * 3 + 1], z = palmRest[i * 3 + 2];
        const w = palmContact[i * 2] * handguardWeight;
        const heel = palmContact[i * 2 + 1];
        const pad = THREE.MathUtils.smoothstep(x, -.047, .018);
        const shapedX = x + (palmWeb.x - x) * w + liftPalm.x * pad + openPalm.x * heel;
        const shapedY = y + (palmWeb.y - y) * w + liftPalm.y * pad + openPalm.y * heel;
        const shapedZ = z + (palmWeb.z - z) * w + liftPalm.z * pad + openPalm.z * heel;
        const cushion = handguardWeight * THREE.MathUtils.smoothstep(shapedX, -.060, -.010)
          * (1 - THREE.MathUtils.smoothstep(shapedX, .020, .040));
        palmPositions.setXYZ(i, shapedX, shapedY * (1 + .24 * cushion), shapedZ * (1 + .113 * cushion));
      }
      palmPositions.needsUpdate = true;
      palmShell.computeVertexNormals();
    }
    for (const {name, radius, tipLength, joints, positions, geometry, curve} of digits) {
      const p = curve.points;
      for (let i = 0; i < joints.length; i++) p[i + 1].setFromMatrixPosition(joints[i].matrixWorld).applyMatrix4(inverse);
      p[0].copy(p[1]).lerp(p[2], -.48);
      if (name === 'thumb') {
        p[0].lerp(span.set(left ? -.005 : 0, left ? THREE.MathUtils.lerp(.006, -.006, handguardWeight) : -.015,
          THREE.MathUtils.lerp(.018, .027, handguardWeight)), .7);
        thumbEnd.lerpVectors(p[1], p[2], .42);
        tangent.subVectors(thumbEnd, thumbRoot);
        thumbWeb.position.lerpVectors(thumbRoot, thumbEnd, .5);
        const webVolume = 1 - handguardWeight * .45;
        thumbWeb.scale.set(.016 * webVolume, tangent.length() * .62, .018 * webVolume);
        thumbWeb.quaternion.setFromUnitVectors(up, tangent.normalize());
      }
      p[4].set(0, tipLength, 0).applyMatrix4(joints[2].matrixWorld).applyMatrix4(inverse);
      for (let j = 0; j <= segments; j++) curve.getPoint(j / segments, centers[j]);

      for (let j = 0; j <= segments; j++) {
        const t = j / segments;
        tangent.subVectors(centers[Math.min(j + 1, segments)], centers[Math.max(0, j - 1)]).normalize();
        if (j === 0) {
          normal.set(left ? 0 : 1, left ? 1 : 0, 0);
          normal.addScaledVector(tangent, -tangent.dot(normal));
          if (normal.lengthSq() < .02) normal.set(0, 0, 1).addScaledVector(tangent, -tangent.z);
          normal.normalize();
        } else {
          normal.applyQuaternion(transport.setFromUnitVectors(previous, tangent));
        }
        binormal.crossVectors(tangent, normal).normalize();
        previous.copy(tangent);
        const taper = 1 - .27 * t;
        const roundTip = Math.sqrt(Math.max(.002, 1 - THREE.MathUtils.smoothstep(t, .85, 1)));
        const knuckle = 1 + .11 * Math.exp(-((j - 5) ** 2) / 3) + .07 * Math.exp(-((j - 9) ** 2) / 2);
        const root = .76 + .24 * THREE.MathUtils.smoothstep(t, 0, .23);
        const r = radius * root * taper * roundTip * knuckle;
        const center = centers[j];
        for (let k = 0; k < sides; k++) {
          const [a, b] = ring[k];
          positions.setXYZ(j * sides + k,
            center.x + r * (normal.x * a * .86 + binormal.x * b),
            center.y + r * (normal.y * a * .86 + binormal.y * b),
            center.z + r * (normal.z * a * .86 + binormal.z * b));
        }
      }
      positions.needsUpdate = true;
      geometry.computeVertexNormals();
    }
  }

  fit();
  for (const mesh of skinMeshes) mesh.visible = false;
  return fit;
}

export function createViewmodelProbe({THREE, worldCanvas, asset}) {
  const magazine = asset.getObjectByName('Magazine');
  const supportWrist = asset.getObjectByName('wrist_L');
  const firingWrist = asset.getObjectByName('wrist_R');
  const supportGrip = asset.getObjectByName('Grip_L');
  const supportElbow = asset.getObjectByName('elbow_L');
  const originalSleeve = asset.getObjectByName('Woven_sleeve_L');
  const originalCuff = asset.getObjectByName('Woven_sleeve_L_1');
  const foregrip = asset.getObjectByName('Foregrip');
  const sight = asset.getObjectByName('Sight');
  const muzzle = asset.getObjectByName('Muzzle');
  if (!magazine || !supportWrist || !firingWrist || !supportGrip || !supportElbow || !originalSleeve || !originalCuff || !foregrip || !sight || !muzzle || !asset.getObjectByName('HandRig_R')) {
    throw new Error('Kestrel viewmodel is missing required nodes');
  }
  const magazineRest = magazine.position.clone();
  const magazineScale = magazine.scale.y;
  const wristRest = supportWrist.position.clone();
  const wristTurn = supportWrist.quaternion.clone();
  const handguardWrist = new THREE.Vector3(-.059, -.064, -.272);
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
    thumb_1_L: [-.055563, -.005593, -.510342, .858157],
    thumb_2_L: [-.169400, -.172061, .177911, .953964],
    thumb_3_L: [-.070373, -.346586, .023957, .935068],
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
  let sleeve, cuff, fitSupportGlove;
  let fittedHandguard, fittedReach;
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
    const gloveShells = wrist => {
      const meshes = [];
      wrist.parent.traverse(object => {
        if (object.isSkinnedMesh && object.material.name.startsWith('Glove ')
          && !object.name.startsWith('Woven_sleeve')) meshes.push(object);
      });
      return meshes;
    };
    fitSupportGlove = createGlove(THREE, supportWrist, gloveShells(supportWrist), geometries, materials);
    createGlove(THREE, firingWrist, gloveShells(firingWrist), geometries, materials);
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
    if (fittedHandguard !== handguardHold || fittedReach !== reach) {
      fitSupportGlove(handguardHold ? 1 - reach : 0);
      fittedHandguard = handguardHold;
      fittedReach = reach;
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
