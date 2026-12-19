/* Muzzle blast for guns whose asset describes it (root.userData.muzzleBlast):
   a hot core, a short star-shaped forward flash, flame jets out of each brake port, a brief light on the gun,
   and smoke that leaves the ports and muzzle and drifts for about a second. Every shot is randomised.
   Positions are gun-local (metres, -z forward, y up); everything is parented to the gun root so it follows recoil. */

function flameTexture(THREE, kind) {
  const w = 256, h = kind === 'jet' ? 96 : 256;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (kind === 'jet') {
    // A flame lying along +x from the left edge: hot root, licking tongues, ragged tip.
    for (let i = 0; i < 46; i++) {
      const len = w * (.45 + Math.random() * .55), y = h / 2 + (Math.random() - .5) * h * .34 * (len / w);
      const grad = g.createLinearGradient(0, 0, len, 0);
      grad.addColorStop(0, 'rgba(255,250,225,.55)'); grad.addColorStop(.25, 'rgba(255,205,110,.38)');
      grad.addColorStop(.6, 'rgba(255,130,40,.18)'); grad.addColorStop(1, 'rgba(255,90,20,0)');
      g.fillStyle = grad; g.beginPath(); g.moveTo(0, h / 2 - 5); g.quadraticCurveTo(len * .5, y - 7 - Math.random() * 10, len, y);
      g.quadraticCurveTo(len * .5, y + 7 + Math.random() * 10, 0, h / 2 + 5); g.fill();
    }
  } else if (kind === 'star') {
    // Four to six uneven petals around a white core, seen from behind the muzzle.
    g.translate(w / 2, h / 2);
    const petals = 5;
    for (let p = 0; p < petals * 3; p++) {
      const a = (p % petals) / petals * Math.PI * 2 + (Math.random() - .5) * .5, len = w * (.22 + Math.random() * .26);
      const grad = g.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
      grad.addColorStop(0, 'rgba(255,245,215,.5)'); grad.addColorStop(.5, 'rgba(255,170,70,.25)'); grad.addColorStop(1, 'rgba(255,110,30,0)');
      g.fillStyle = grad; g.beginPath(); g.moveTo(Math.cos(a + 1.3) * 9, Math.sin(a + 1.3) * 9);
      g.lineTo(Math.cos(a) * len, Math.sin(a) * len); g.lineTo(Math.cos(a - 1.3) * 9, Math.sin(a - 1.3) * 9); g.fill();
    }
    const core = g.createRadialGradient(0, 0, 0, 0, 0, w * .2);
    core.addColorStop(0, 'rgba(255,255,240,1)'); core.addColorStop(.4, 'rgba(255,215,130,.7)'); core.addColorStop(1, 'rgba(255,140,40,0)');
    g.fillStyle = core; g.beginPath(); g.arc(0, 0, w * .2, 0, Math.PI * 2); g.fill();
  } else {
    // Soft smoke puff with a little lumpy noise.
    for (let i = 0; i < 26; i++) {
      const x = w / 2 + (Math.random() - .5) * w * .4, y = h / 2 + (Math.random() - .5) * h * .4, r = w * (.12 + Math.random() * .2);
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(228,225,218,.32)'); grad.addColorStop(1, 'rgba(228,225,218,0)');
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMuzzleBlast(THREE, {root, spec, scene, geometries, materials}) {
  const muzzle = new THREE.Vector3().fromArray(spec.muzzle);
  const ports = (spec.ports || []).map(p => new THREE.Vector3().fromArray(p));
  const add = (blend, map, opacity = 1) => {
    const m = new THREE.MeshBasicMaterial({map, transparent: true, opacity, depthWrite: false,
      blending: blend === 'add' ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide, toneMapped: false});
    materials?.add(m); return m;
  };
  const jetTex = flameTexture(THREE, 'jet'), starTex = flameTexture(THREE, 'star'), smokeTex = flameTexture(THREE, 'smoke');
  const plane = new THREE.PlaneGeometry(1, 1); geometries?.add(plane);
  // Jet geometry: the plane's left edge at the origin so it grows outward from the port.
  const jetPlane = new THREE.PlaneGeometry(1, 1).translate(.5, 0, 0); geometries?.add(jetPlane);

  const group = new THREE.Group(); group.name = 'MuzzleBlast'; group.visible = false; root.add(group);
  // Forward flash: a star facing back at the shooter plus two crossed flames along the bore.
  const star = new THREE.Mesh(plane, add('add', starTex)); star.position.copy(muzzle); group.add(star);
  const forward = [0, Math.PI / 2].map(roll => {
    const m = new THREE.Mesh(jetPlane, add('add', jetTex));
    m.position.copy(muzzle); m.rotation.set(roll, Math.PI / 2, 0, 'YXZ'); group.add(m); return m;   // roll about the flame's length, then +x -> -z
  });
  // Side jets: two crossed planes per port, pointing out of the brake along +-x, a little forward.
  const jets = ports.map(p => {
    const side = Math.sign(p.x) || 1;
    const holder = new THREE.Group(); holder.position.copy(p); holder.rotation.y = side > 0 ? .18 : Math.PI - .18; group.add(holder);
    const planes = [0, Math.PI / 2].map(roll => {
      const m = new THREE.Mesh(jetPlane, add('add', jetTex)); m.rotation.x = roll; holder.add(m); return m;
    });
    return {holder, planes};
  });
  // Brief light on the gun, gloves and nearby surfaces.
  const light = new THREE.PointLight(0xffb060, 0, .9, 2); light.position.copy(muzzle).add(new THREE.Vector3(0, .02, .06));
  root.add(light);
  // Smoke pool: puffs born at ports and muzzle on each shot.
  const smoke = [];
  for (let i = 0; i < 18; i++) {
    // Smoke lives in the scene (camera space), so it hangs in the air instead of following the gun's recoil.
    const m = new THREE.Mesh(plane, add('normal', smokeTex, 0)); m.visible = false; m.renderOrder = -1; scene.add(m);
    smoke.push({m, born: -1e9, life: 1, start: new THREE.Vector3(), vel: new THREE.Vector3(), spin: 0, size: .05});
  }
  let next = 0, lastFlash = false, lastShot = null, shotAt = -1e9, framesShown = 0, flameOn = false;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const camQ = new THREE.Quaternion();

  function shoot(now) {
    shotAt = now;
    star.rotation.z = Math.random() * Math.PI * 2;
    const s = spec.forward * rnd(.75, 1.15); star.scale.setScalar(s * rnd(.45, .6));
    for (const m of forward) m.scale.set(s * rnd(.8, 1.2), s * rnd(.28, .42), 1);
    for (const {holder, planes} of jets) {
      holder.rotation.z = rnd(-.15, .15);
      const len = spec.side * rnd(.75, 1.2);
      for (const m of planes) m.scale.set(len, len * rnd(.38, .55), 1);
    }
    root.updateMatrixWorld(true);
    const spawn = (at, dir, speed) => {
      const puff = smoke[next]; next = (next + 1) % smoke.length;
      puff.start.copy(at).applyMatrix4(root.matrixWorld); puff.born = now; puff.life = rnd(.75, 1.25);
      puff.vel.copy(dir).transformDirection(root.matrixWorld).multiplyScalar(speed)
        .add(new THREE.Vector3(rnd(-.01, .01), rnd(.03, .06), rnd(-.02, .02)));
      puff.spin = rnd(-1, 1); puff.size = rnd(.07, .11); puff.m.rotation.z = Math.random() * 6.3; puff.m.visible = true;
    };
    for (const p of ports) spawn(p, new THREE.Vector3(Math.sign(p.x), 0, -.25).normalize(), rnd(.18, .32));
    spawn(muzzle, new THREE.Vector3(0, 0, -1), rnd(.25, .4));
  }

  return {
    group,
    update(pose, camera) {
      const now = (pose.now ?? performance.now()) / 1000;
      // A new shot is a change of pose.shotId (robust at low frame rates); pose.flash is the fallback.
      // pose.silent (suppressor / no-flash ammo) gives smoke only.
      const newShot = pose.shotId !== undefined ? (pose.shotId !== lastShot && lastShot !== null) : (pose.flash && !lastFlash);
      if (pose.shotId !== undefined) lastShot = pose.shotId;
      lastFlash = !!pose.flash;
      if (newShot) { shoot(now); framesShown = 0; flameOn = !pose.silent; }
      const t = now - shotAt, on = flameOn && (t < .055 || framesShown < 1);   // always at least one frame of flame
      if (on) framesShown++;
      group.visible = on;
      if (on) {
        const k = 1 - t / .055;
        for (const mesh of [star, ...forward, ...jets.flatMap(j => j.planes)]) mesh.material.opacity = Math.min(1, .35 + k);
      }
      light.intensity = flameOn && (t < .07 || framesShown <= 1) ? 1.6 * Math.max(.3, 1 - t / .07) : 0;
      // Smoke billboards toward the camera; it slows, expands, rises and fades.
      camera.getWorldQuaternion(camQ);
      for (const puff of smoke) {
        if (!puff.m.visible) continue;
        const age = now - puff.born, f = age / puff.life;
        if (f >= 1 || age < 0) { puff.m.visible = false; continue; }
        puff.m.position.copy(puff.start).addScaledVector(puff.vel, puff.life * (1 - (1 - f) ** 3) / 3);
        puff.m.quaternion.copy(camQ);
        puff.m.rotateZ(puff.spin * age);
        puff.m.scale.setScalar(puff.size * (1 + f * 3.2));
        puff.m.material.opacity = .8 * Math.sin(Math.min(1, f * 6) * Math.PI / 2) * (1 - f) ** 1.5;
      }
    },
    hide() { group.visible = false; light.intensity = 0; for (const p of smoke) p.m.visible = false; }
  };
}
