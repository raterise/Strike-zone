/* The preview build serves this module alongside the pinned Three.js modules. */
/* The optional sidearm asset (weapon id 'pis') shares the overlay, canvas and lights with the rifle. It is
   validated on its own: a missing or malformed sidearm asset only turns the sidearm path off. */
function prepareSidearm(THREE, root) {
  const nodes = {};
  for (const name of ['Sidearm', 'Sight', 'SightFront', 'Muzzle', 'MagazineRig', 'Magazine']) {
    nodes[name] = root.getObjectByName(name);
    if (!nodes[name]) throw new Error(`Sidearm viewmodel is missing ${name}`);
  }
  if (root.userData.weapon !== 'pis') throw new Error('Sidearm viewmodel is not authored for weapon pis');
  const flash = Array.isArray(root.userData.flash) && root.userData.flash.length === 3
    ? root.userData.flash : [0.034, 0.034, 0.056];
  return {
    root, rig: nodes.MagazineRig, magazine: nodes.Magazine, flashSize: flash,
    sightY: nodes.Sight.getWorldPosition(new THREE.Vector3()).y,
    muzzle: nodes.Muzzle.getWorldPosition(new THREE.Vector3())
  };
}

export function createViewmodelProbe({THREE, worldCanvas, asset, sidearm}) {
  const magazine = asset.getObjectByName('Magazine');
  const supportWrist = asset.getObjectByName('wrist_L');
  const supportGrip = asset.getObjectByName('Grip_L');
  const sight = asset.getObjectByName('Sight');
  const muzzle = asset.getObjectByName('Muzzle');
  if (!magazine || !supportWrist || !supportGrip || !sight || !muzzle || !asset.getObjectByName('HandRig_R')) {
    throw new Error('Kestrel viewmodel is missing required nodes');
  }
  const magazineRest = magazine.position.clone();
  const magazineScale = magazine.scale.y;
  const wristRest = supportWrist.position.clone();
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
  let side = null;
  if (sidearm) {
    try { side = prepareSidearm(THREE, sidearm); }
    catch (error) { console.warn('Three.js sidearm unavailable', error); }
  }
  const canvas = document.createElement('canvas');
  canvas.id = 'sz-three-viewmodel';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed', inset: '0', width: '100%', height: '100%',
    pointerEvents: 'none', zIndex: '1', display: 'none'
  });

  let renderer, scene, camera, model, flash, sideFlash, handOccluders;
  let lost = false, disposed = false, visible = false;
  let width, height;
  const geometries = new Set();
  const materials = new Set();
  const skeletons = new Set();
  for (const root of side ? [asset, side.root] : [asset]) {
    root.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) {
        for (const material of [].concat(object.material)) materials.add(material);
      }
      if (object.skeleton) skeletons.add(object.skeleton);
    });
  }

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
    if (side) {
      side.root.visible = false;
      model.add(side.root);
    }
    scene.add(new THREE.HemisphereLight(0xffeed9, 0x647383, 2));
    const light = new THREE.DirectionalLight(0xffeed9, 2.2);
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

    if (side) {
      const [fw, fh, fd] = side.flashSize;
      sideFlash = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, fd), new THREE.MeshBasicMaterial({color: 0xffc058}));
      geometries.add(sideFlash.geometry);
      materials.add(sideFlash.material);
      sideFlash.position.copy(side.muzzle);
      sideFlash.position.z -= fd / 2;
      sideFlash.rotation.z = Math.PI / 4;
      sideFlash.visible = false;
      model.add(sideFlash);

      // The sidearm keeps the legacy hands, which live in the world canvas. These depth-only copies of the
      // legacy hand boxes (colour writes off) stop the pistol drawing over the fists; the legacy hands show through.
      const handBoxes = [[0, -.045, -.13, .09, .09, .1], [0, -.035, -.17, .095, .03, .03], [0, -.04, -.04, .08, .08, .06],
        [0, -.06, .01, .125, .12, .04], [0, -.06, .03, .12, .12, .2]];
      const occluderMaterial = new THREE.MeshBasicMaterial({colorWrite: false});
      materials.add(occluderMaterial);
      handOccluders = [0, 1].map(() => {
        const group = new THREE.Group();
        group.matrixAutoUpdate = true;
        for (const [x, y, z, sx, sy, sz] of handBoxes) {
          const geometry = new THREE.BoxGeometry(sx, sy, sz);
          geometries.add(geometry);
          const mesh = new THREE.Mesh(geometry, occluderMaterial);
          mesh.position.set(x, y + sy / 2, z);
          mesh.renderOrder = -1;
          group.add(mesh);
        }
        group.rotation.x = .3;
        group.visible = false;
        model.add(group);
        return group;
      });
    }

    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    worldCanvas.insertAdjacentElement('afterend', canvas);
  } catch (error) {
    dispose();
    throw error;
  }

  function render(pose) {
    if (disposed || lost) return false;
    const pistol = pose.weapon === 'pis';
    if (pistol && !side) return false;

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
    // One weapon at a time: the other model and its flash are not drawn.
    asset.visible = !pistol;
    if (side) side.root.visible = pistol;
    flash.visible = false;
    if (sideFlash) sideFlash.visible = false;
    if (handOccluders) for (const group of handOccluders) group.visible = false;

    if (pistol) {
      // The sidearm is authored in the legacy gun space, so only the authored sight height needs matching.
      model.matrix.elements[13] += 0.75 * (pose.legacySightY - side.sightY) * pose.ads;
      model.matrixWorldNeedsUpdate = true;
      // Same magazine drop and visibility window as the legacy sidearm; the game still owns the timing.
      const t = pose.reloadProgress;
      const drop = t <= 0 ? 0
        : t < 0.3 ? -((t / 0.3) ** 2) * 0.5
          : t < 0.55 ? -0.5
            : t < 0.8 ? -0.5 * (1 - (t - 0.55) / 0.25) : 0;
      side.rig.position.set(0, drop * 0.9, drop * 0.05);
      side.rig.rotation.x = drop * -0.15;
      side.magazine.visible = !(t > 0.3 && t < 0.55);
      sideFlash.visible = pose.flash;
      // Same hand poses as the legacy draw: a fixed grip hand and a support hand that reaches for the magazine.
      const lh = t > 0.05 && t < 0.85 ? Math.sin((t - 0.05) / 0.8 * Math.PI) : 0;
      handOccluders[0].position.set(0, -.12, .18);
      handOccluders[1].position.set(-.02 - lh * .02, -.05 - lh * .22, -.28 + lh * .2);
      for (const group of handOccluders) group.visible = true;
    } else {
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
      // Translate the wrist joint so the sleeve deforms back to the fixed elbow.
      supportWrist.position.copy(wristRest)
        .addScaledVector(moveToMagazine, reach)
        .addScaledVector(magazineDrop, pull);
      for (const grip of magazineGrip) {
        grip.joint.position.lerpVectors(grip.restPosition, grip.position, reach);
        grip.joint.quaternion.slerpQuaternions(grip.restRotation, grip.rotation, reach);
      }
      flash.visible = pose.flash;
    }
    renderer.render(scene, camera);
    if (lost || renderer.getContext().isContextLost()) {
      show(false);
      return false;
    }
    show(true);
    return true;
  }

  return {render, hide: () => show(false), dispose, hasSidearm: !!side};
}
