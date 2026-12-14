/* The preview build serves this module alongside the pinned Three.js modules. */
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
  const handguardWrist = new THREE.Vector3(-.036, -.03, -.42);
  const handguardTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), .94)
    .multiply(wristTurn);
  const hipElbow = new THREE.Vector3(-.35, -.192, -.105);
  const aimElbow = new THREE.Vector3(-.29, -.226, -.14);
  const reloadElbow = new THREE.Vector3(-.32, -.34, .04);
  const shoulder = new THREE.Vector3(-.25, -.37, .29);
  const upAxis = new THREE.Vector3(0, 1, 0);
  const cuffOffset = new THREE.Vector3(-.023, -.024, -.021);
  const cuffCenter = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const cuffTurn = new THREE.Quaternion();
  const sleeveTurn = new THREE.Quaternion();
  const magazineGrip = [];
  supportWrist.traverse(joint => {
    const pose = joint.userData.magazineGripPose;
    if (!pose) return;
    const position = new THREE.Vector3().fromArray(pose.position);
    const rotation = new THREE.Quaternion().fromArray(pose.rotation);
    // Settle the support thumb against the handguard before blending into reload.
    const curl = joint.name.startsWith('thumb_') ? 0.85 : 0;
    magazineGrip.push({
      joint,
      restPosition: joint.position.clone().lerp(position, curl),
      restRotation: joint.quaternion.clone().slerp(rotation, curl),
      position,
      rotation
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
  let forearm, upperArm, elbow, cuff;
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
    sleeveMaterial.vertexColors = false;
    sleeveMaterial.color.setRGB(.071, .075, .060);
    const cuffMaterial = originalCuff.material.clone();
    cuffMaterial.vertexColors = false;
    cuffMaterial.color.setRGB(.019, .023, .018);
    materials.add(sleeveMaterial);
    materials.add(cuffMaterial);
    const sleeveProfile = [[.066, -.5], [.066, -.39], [.063, -.27], [.056, -.10],
      [.051, .08], [.045, .23], [.046, .28], [.041, .35], [.043, .40], [.039, .5]];
    const cuffProfile = [[0, -.055], [.041, -.055], [.042, -.046], [.037, -.005],
      [.034, .010], [.023, .024], [0, .032]];
    const profileGeometry = profile => new THREE.LatheGeometry(
      profile.map(([radius, y]) => new THREE.Vector2(radius, y)), 20
    );
    upperArm = new THREE.Mesh(new THREE.CylinderGeometry(.066, .085, 1, 16), sleeveMaterial);
    elbow = new THREE.Mesh(new THREE.SphereGeometry(.066, 16, 10), sleeveMaterial);
    forearm = new THREE.Mesh(profileGeometry(sleeveProfile), sleeveMaterial);
    cuff = new THREE.Mesh(profileGeometry(cuffProfile), cuffMaterial);
    for (const limb of [upperArm, elbow, forearm, cuff]) {
      geometries.add(limb.geometry);
      model.add(limb);
    }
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

    // Fit upper arm and forearm separately. The cuff bends toward the hand at the wrist.
    cuffCenter.copy(cuffOffset).applyQuaternion(supportWrist.quaternion).add(supportWrist.position);
    elbow.position.copy(supportElbow.position);
    direction.subVectors(elbow.position, shoulder);
    upperArm.position.lerpVectors(shoulder, elbow.position, .5);
    upperArm.scale.y = direction.length();
    upperArm.quaternion.setFromUnitVectors(upAxis, direction.normalize());
    direction.subVectors(cuffCenter, elbow.position);
    const forearmLength = direction.length();
    direction.normalize();
    forearm.position.lerpVectors(elbow.position, cuffCenter, .5).addScaledVector(direction, -.0175);
    forearm.scale.y = forearmLength - .035;
    sleeveTurn.setFromUnitVectors(upAxis, direction);
    forearm.quaternion.copy(sleeveTurn);
    cuff.position.copy(cuffCenter);
    cuffTurn.setFromUnitVectors(upAxis, direction.subVectors(supportWrist.position, cuffCenter).normalize());
    cuff.quaternion.slerpQuaternions(sleeveTurn, cuffTurn, .3);
    for (const grip of magazineGrip) {
      grip.joint.position.lerpVectors(grip.restPosition, grip.position, reach);
      grip.joint.quaternion.slerpQuaternions(grip.restRotation, grip.rotation, reach);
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
