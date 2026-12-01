/* The preview build serves this module alongside the pinned Three.js modules. */
/* The optional gun-space assets share the overlay, canvas and lights with the rifle.
   Each is validated on its own: a missing or malformed asset only turns that weapon's Three.js path off. */
function prepareGun(THREE, root, weapon, rootName) {
  const nodes = {};
  const loaderNodes = weapon === 'sg' ? ['LoadPort', 'ShellRig'] : ['MagazineRig', 'Magazine'];
  for (const name of [rootName, 'Sight', 'SightFront', 'Muzzle', ...loaderNodes]) {
    nodes[name] = root.getObjectByName(name);
    if (!nodes[name]) throw new Error(`${weapon} viewmodel is missing ${name}`);
  }
  if (root.userData.weapon !== weapon) throw new Error(`Viewmodel asset is not authored for weapon ${weapon}`);
  const flash = Array.isArray(root.userData.flash) && root.userData.flash.length === 3
    ? root.userData.flash : [0.034, 0.034, 0.056];
  // Fraction of the flash length that sits beyond the muzzle (the default puts it entirely in front).
  const flashLead = typeof root.userData.flashLead === 'number' ? root.userData.flashLead : 0.5;
  // A short barrel can end behind the support fist; such a flash draws over the hands, as the legacy glow does.
  const flashOverHands = root.userData.flashOverHands === true;
  // Optional [standard, extended] magazine lengths: the extended magazine stretches the body and moves the base plate.
  const lengths = Array.isArray(root.userData.magazine) && root.userData.magazine.length === 2
    ? root.userData.magazine : null;
  return {
    weapon, root, rig: nodes.MagazineRig, magazine: nodes.Magazine, flashSize: flash, flashLead, flashOverHands, lengths,
    magazineBody: nodes.Magazine?.getObjectByName('MagazineBody'),
    magazinePlate: nodes.Magazine?.getObjectByName('MagazinePlate'),
    shell: nodes.ShellRig,
    port: nodes.LoadPort?.getWorldPosition(new THREE.Vector3()),
    sightY: nodes.Sight.getWorldPosition(new THREE.Vector3()).y,
    muzzle: nodes.Muzzle.getWorldPosition(new THREE.Vector3())
  };
}

export function createViewmodelProbe({THREE, worldCanvas, asset, sidearm, smg, shotgun}) {
  const magazine = asset.getObjectByName('Magazine');
  const supportWrist = asset.getObjectByName('wrist_L');
  const supportGrip = asset.getObjectByName('Grip_L');
  const sight = asset.getObjectByName('Sight');
  const muzzle = asset.getObjectByName('Muzzle');
  const rifle = asset.getObjectByName('Rifle');
  const gripWrist = asset.getObjectByName('wrist_R');
  if (!magazine || !supportWrist || !supportGrip || !sight || !muzzle || !rifle || !gripWrist) {
    throw new Error('Kestrel viewmodel is missing required nodes');
  }
  const magazineRest = magazine.position.clone();
  const magazineScale = magazine.scale.y;
  const wristRest = supportWrist.position.clone();
  const supportRotation = supportWrist.quaternion.clone();
  const gripRest = gripWrist.position.clone();
  const hornetSupport = new THREE.Vector3(-.026, -.094, -.342);
  const hornetSupportTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 1.05)
    .multiply(supportRotation);
  const hornetMagazine = new THREE.Vector3(-.052, -.23, -.17);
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
  const optional = new Map();
  for (const [source, id, name] of [[sidearm, 'pis', 'Sidearm'], [smg, 'smg', 'Hornet'], [shotgun, 'sg', 'Breacher']]) {
    if (!source) continue;
    try { optional.set(id, prepareGun(THREE, source, id, name)); }
    catch (error) { console.warn(`Three.js ${name} unavailable`, error); }
  }
  const guns = [...optional.values()];
  const canvas = document.createElement('canvas');
  canvas.id = 'sz-three-viewmodel';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed', inset: '0', width: '100%', height: '100%',
    pointerEvents: 'none', zIndex: '1', display: 'none'
  });

  let renderer, scene, camera, model, flash, rightHandOccluder, leftHandOccluder;
  let lost = false, disposed = false, visible = false;
  let width, height;
  const geometries = new Set();
  const materials = new Set();
  const skeletons = new Set();
  for (const root of [asset, ...guns.map(gun => gun.root)]) {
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
    for (const gun of guns) {
      gun.root.visible = false;
      model.add(gun.root);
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

    for (const gun of guns) {
      const [fw, fh, fd] = gun.flashSize;
      gun.flash = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, fd), new THREE.MeshBasicMaterial({color: 0xffc058}));
      geometries.add(gun.flash.geometry);
      materials.add(gun.flash.material);
      gun.flash.position.copy(gun.muzzle);
      gun.flash.position.z -= fd * gun.flashLead;
      gun.flash.rotation.z = Math.PI / 4;
      gun.flash.visible = false;
      if (gun.flashOverHands) {
        gun.flash.material.depthTest = false;
        gun.flash.renderOrder = 10;
      }
      model.add(gun.flash);
    }

    if (optional.has('pis') || optional.has('sg')) {
      // Match the legacy placeholder hands' depth.
      const handBoxes = [[0, -.045, -.13, .09, .09, .1], [0, -.035, -.17, .095, .03, .03], [0, -.04, -.04, .08, .08, .06],
        [0, -.06, .01, .125, .12, .04], [0, -.06, .03, .12, .12, .2]];
      const occluderMaterial = new THREE.MeshBasicMaterial({colorWrite: false});
      materials.add(occluderMaterial);
      const makeHandOccluder = () => {
        const group = new THREE.Group();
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
      };
      rightHandOccluder = makeHandOccluder();
      rightHandOccluder.position.set(0, -.12, .18);
      if (optional.has('sg')) {
        leftHandOccluder = makeHandOccluder();
        leftHandOccluder.position.set(-.02, -.05, -.28);
      }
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
    const gun = optional.get(pose.weapon);
    if (pose.weapon && pose.weapon !== 'ar' && !gun) return false;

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
    asset.visible = !gun || pose.weapon === 'smg';
    rifle.visible = !gun;
    for (const other of guns) {
      other.root.visible = other === gun;
      other.flash.visible = false;
    }
    flash.visible = false;
    if (rightHandOccluder) rightHandOccluder.visible = pose.weapon === 'pis' || pose.weapon === 'sg';
    if (leftHandOccluder) leftHandOccluder.visible = pose.weapon === 'sg';

    if (gun) {
      // The gun-space assets are authored in the legacy gun space, so only the authored sight height needs matching.
      model.matrix.elements[13] += 0.75 * (pose.legacySightY - gun.sightY) * pose.ads;
      model.matrixWorldNeedsUpdate = true;
      const t = pose.reloadProgress;
      let drop = 0;
      if (gun.rig) {
        // The game owns the reload timing. Match its detachable magazine motion.
        drop = t <= 0 ? 0
        : t < 0.3 ? -((t / 0.3) ** 2) * 0.5
          : t < 0.55 ? -0.5
            : t < 0.8 ? -0.5 * (1 - (t - 0.55) / 0.25) : 0;
        gun.rig.position.set(0, drop * 0.9, drop * 0.05);
        gun.rig.rotation.x = drop * -0.15;
        gun.magazine.visible = !(t > 0.3 && t < 0.55);
        if (gun.lengths && gun.magazineBody) {
          const [standard, extended] = gun.lengths;
          const stretch = pose.extendedMagazine ? extended / standard : 1;
          gun.magazineBody.scale.y = stretch;
          if (gun.magazinePlate) gun.magazinePlate.position.y = -(stretch - 1) * standard;
        }
      } else {
        // One visible insertion per round, inside the existing reload window.
        const loading = (t - .22) / .62;
        const cycle = (loading * pose.reloadRounds) % 1;
        gun.shell.visible = pose.reloadRounds > 0 && loading >= 0 && loading < 1 && cycle < .77;
        if (gun.shell.visible) {
          const insertion = THREE.MathUtils.smoothstep(cycle, 0, .77);
          gun.shell.position.copy(gun.port);
          gun.shell.position.x -= .06 * (1 - insertion);
          gun.shell.position.y += THREE.MathUtils.lerp(-.075, .012, insertion);
          gun.shell.position.z += THREE.MathUtils.lerp(.048, -.019, insertion);
          gun.shell.rotation.x = THREE.MathUtils.lerp(.74, 0, insertion);
        }
      }
      gun.flash.visible = pose.flash;
      if (pose.weapon === 'smg') {
        const reach = THREE.MathUtils.smoothstep(t, .05, .3)
          * (1 - THREE.MathUtils.smoothstep(t, .59, .88));
        gripWrist.position.copy(gripRest);
        gripWrist.position.x += .012;
        gripWrist.position.z -= .016;
        supportWrist.position.lerpVectors(hornetSupport, hornetMagazine, reach);
        supportWrist.position.y += drop * .3 * reach;
        supportWrist.quaternion.slerpQuaternions(hornetSupportTurn, supportRotation, reach);
        for (const hand of magazineGrip) {
          hand.joint.position.lerpVectors(hand.restPosition, hand.position, reach);
          hand.joint.quaternion.slerpQuaternions(hand.restRotation, hand.rotation, reach);
        }
      }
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
      gripWrist.position.copy(gripRest);
      supportWrist.quaternion.copy(supportRotation);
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

  return {
    render, hide: () => show(false), dispose,
    hasSidearm: optional.has('pis'), hasHornet: optional.has('smg'), hasBreacher: optional.has('sg')
  };
}
