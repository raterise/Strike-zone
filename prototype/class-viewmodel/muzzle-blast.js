/* Muzzle blast for guns whose asset describes it (root.userData.muzzleBlast):
   volumetric flames (a teardrop-shaped volume whose edges fade with the viewing angle, with flickering noise)
   out of the muzzle and each brake port, a glowing core, sparks, a brief light on the gun, and smoke that leaves
   the ports and muzzle and drifts for about a second. Every shot is randomised.
   Positions are gun-local (metres, -z forward, y up); flames are parented to the gun root so they follow recoil,
   smoke and sparks live in the scene so they hang in the air. */

const FLAME_VERT = `
varying float vAlong; varying vec3 vPos; varying vec3 vNormalV; varying vec3 vViewV;
void main() {
  vAlong = uv.y; vPos = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNormalV = normalize(normalMatrix * normal); vViewV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;
const FLAME_FRAG = `
uniform float uSeed; uniform float uFade; uniform float uHeat;
varying float vAlong; varying vec3 vPos; varying vec3 vNormalV; varying vec3 vViewV;
float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
void main() {
  // Soft volume: bright where we look through the middle of the flame, fading to nothing at its silhouette.
  float facing = abs(dot(normalize(vNormalV), normalize(vViewV)));
  float body = pow(facing, 1.6);
  float n = noise(vPos * 9.0 + uSeed * 17.0) * .65 + noise(vPos * 23.0 - uSeed * 5.0) * .35;
  float along = smoothstep(0.0, .12, vAlong) * pow(1.0 - vAlong, 1.3);       // hot near the root, ragged at the tip
  float tongues = smoothstep(.25, .75, n + (1.0 - vAlong) * .55 - .2);
  float a = body * along * tongues * uFade;
  float hot = clamp(a * 1.6 + (1.0 - vAlong) * .35 * uHeat, 0.0, 1.0);
  vec3 col = mix(vec3(1.0, .38, .08), vec3(1.0, .78, .38), smoothstep(.15, .6, hot));
  col = mix(col, vec3(1.0, .97, .88), smoothstep(.65, 1.0, hot));
  gl_FragColor = vec4(col * a * 2.2, a);
}`;

function smokeTexture(THREE) {
  const w = 128, c = document.createElement('canvas'); c.width = c.height = w;
  const g = c.getContext('2d');
  for (let i = 0; i < 22; i++) {
    const x = w / 2 + (Math.random() - .5) * w * .38, y = w / 2 + (Math.random() - .5) * w * .38, r = w * (.12 + Math.random() * .18);
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(228,225,218,.3)'); grad.addColorStop(1, 'rgba(228,225,218,0)');
    g.fillStyle = grad; g.fillRect(0, 0, w, w);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

export function createMuzzleBlast(THREE, {root, spec, scene, geometries, materials}) {
  const muzzle = new THREE.Vector3().fromArray(spec.muzzle);
  const ports = (spec.ports || []).map(p => new THREE.Vector3().fromArray(p));
  const rnd = (a, b) => a + Math.random() * (b - a);

  // Flame volume: a lathe along +y, length 1, fat in the first third and tapering to a ragged tip.
  const profile = [];
  for (let i = 0; i <= 24; i++) {
    const v = i / 24, r = .2 * Math.pow(Math.sin(Math.PI * Math.pow(v, .62)), 1.15) + .015 * (1 - v);
    profile.push(new THREE.Vector2(Math.max(r, .002), v));
  }
  const flameGeo = new THREE.LatheGeometry(profile, 20); geometries?.add(flameGeo);
  const coreGeo = new THREE.SphereGeometry(1, 16, 12); geometries?.add(coreGeo);
  const flameMaterial = () => {
    const m = new THREE.ShaderMaterial({vertexShader: FLAME_VERT, fragmentShader: FLAME_FRAG, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: {uSeed: {value: 0}, uFade: {value: 1}, uHeat: {value: 1}}});
    materials?.add(m); return m;
  };
  const up = new THREE.Vector3(0, 1, 0);
  const group = new THREE.Group(); group.name = 'MuzzleBlast'; group.visible = false; root.add(group);
  const makeFlame = (at, dir) => {
    const holder = new THREE.Group(); holder.position.copy(at);
    holder.quaternion.setFromUnitVectors(up, dir.clone().normalize()); group.add(holder);
    // Two nested volumes: a tight hot one and a wider, fainter one.
    const inner = new THREE.Mesh(flameGeo, flameMaterial()), outer = new THREE.Mesh(flameGeo, flameMaterial());
    holder.add(inner, outer); return {holder, inner, outer};
  };
  const forward = makeFlame(muzzle, new THREE.Vector3(0, 0, -1));
  const jets = ports.map(p => makeFlame(p, new THREE.Vector3(Math.sign(p.x) || 1, .02, -.22)));
  const coreMat = flameMaterial(); coreMat.uniforms.uHeat.value = 2;
  const core = new THREE.Mesh(coreGeo, coreMat); core.position.copy(muzzle).add(new THREE.Vector3(0, 0, -.01)); group.add(core);

  // Sparks: short bright streaks thrown out of the ports and muzzle (scene space).
  const SPARKS = 14;
  const sparkPos = new Float32Array(SPARKS * 6), sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3)); geometries?.add(sparkGeo);
  const sparkMat = new THREE.LineBasicMaterial({color: 0xffc070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false});
  materials?.add(sparkMat);
  const sparkLines = new THREE.LineSegments(sparkGeo, sparkMat); sparkLines.frustumCulled = false; sparkLines.visible = false; scene.add(sparkLines);
  const sparks = Array.from({length: SPARKS}, () => ({start: new THREE.Vector3(), vel: new THREE.Vector3()}));

  // Brief light on the gun, gloves and nearby surfaces.
  const light = new THREE.PointLight(0xffb060, 0, .9, 2); light.position.copy(muzzle).add(new THREE.Vector3(0, .02, .06));
  root.add(light);

  // Smoke pool (scene space): puffs born at ports and muzzle on each shot.
  const smokeTex = smokeTexture(THREE), plane = new THREE.PlaneGeometry(1, 1); geometries?.add(plane);
  const smoke = [];
  for (let i = 0; i < 18; i++) {
    const mat = new THREE.MeshBasicMaterial({map: smokeTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false});
    materials?.add(mat);
    const m = new THREE.Mesh(plane, mat); m.visible = false; m.renderOrder = -1; scene.add(m);
    smoke.push({m, born: -1e9, life: 1, start: new THREE.Vector3(), vel: new THREE.Vector3(), spin: 0, size: .04});
  }
  let next = 0, lastFlash = false, lastShot = null, shotAt = -1e9, framesShown = 0, flameOn = false;
  const camQ = new THREE.Quaternion(), a = new THREE.Vector3(), b = new THREE.Vector3();

  function shoot(now) {
    shotAt = now;
    const s = spec.forward * rnd(.8, 1.15);
    for (const [flame, len, width] of [[forward, s, s * rnd(.55, .75)], ...jets.map(j => [j, spec.side * rnd(.75, 1.2), spec.side * rnd(.55, .8)])]) {
      flame.holder.rotateOnAxis(up, rnd(0, Math.PI * 2));                 // spin about its own axis: new noise silhouette
      flame.inner.scale.set(width * .55, len * .8, width * .55);
      flame.outer.scale.set(width, len, width);
      flame.inner.material.uniforms.uSeed.value = Math.random() * 100;
      flame.outer.material.uniforms.uSeed.value = Math.random() * 100;
    }
    core.scale.setScalar(spec.forward * rnd(.1, .14));
    coreMat.uniforms.uSeed.value = Math.random() * 100;
    root.updateMatrixWorld(true);
    const sources = [...ports, muzzle];
    sparks.forEach((sp, i) => {
      const at = sources[i % sources.length];
      sp.start.copy(at).applyMatrix4(root.matrixWorld);
      const dir = at === muzzle ? new THREE.Vector3(rnd(-.25, .25), rnd(-.1, .3), -1) : new THREE.Vector3(Math.sign(at.x), rnd(-.3, .5), rnd(-.6, .2));
      sp.vel.copy(dir.normalize()).transformDirection(root.matrixWorld).multiplyScalar(rnd(1.6, 3.2));
    });
    const spawn = (at, dir, speed) => {
      const puff = smoke[next]; next = (next + 1) % smoke.length;
      puff.start.copy(at).applyMatrix4(root.matrixWorld); puff.born = now; puff.life = rnd(.7, 1.1);
      puff.vel.copy(dir).transformDirection(root.matrixWorld).multiplyScalar(speed)
        .add(new THREE.Vector3(rnd(-.01, .01), rnd(.03, .05), rnd(-.02, .02)));
      puff.spin = rnd(-1, 1); puff.size = rnd(.035, .055); puff.m.rotation.z = Math.random() * 6.3; puff.m.visible = true;
    };
    for (const p of ports) spawn(p, new THREE.Vector3(Math.sign(p.x), 0, -.25).normalize(), rnd(.14, .24));
    spawn(muzzle, new THREE.Vector3(0, 0, -1), rnd(.2, .3));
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
      const t = now - shotAt, on = flameOn && (t < .06 || framesShown < 1);   // always at least one frame of flame
      if (on) framesShown++;
      group.visible = on;
      if (on) {
        const k = Math.max(.35, 1 - t / .06);
        for (const f of [forward, ...jets]) { f.inner.material.uniforms.uFade.value = k; f.outer.material.uniforms.uFade.value = k * .55; }
        coreMat.uniforms.uFade.value = k;
      }
      light.intensity = flameOn && (t < .07 || framesShown <= 1) ? 1.6 * Math.max(.3, 1 - t / .07) : 0;
      // Sparks fly for ~0.09 s as short streaks.
      sparkLines.visible = flameOn && t < .09;
      if (sparkLines.visible) {
        sparks.forEach((sp, i) => {
          a.copy(sp.start).addScaledVector(sp.vel, Math.max(0, t - .012)); b.copy(sp.start).addScaledVector(sp.vel, t + .006);
          sparkPos.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6);
        });
        sparkGeo.attributes.position.needsUpdate = true;
        sparkMat.opacity = 1 - t / .09;
      }
      // Smoke billboards toward the camera; it slows, expands a little, rises and fades.
      camera.getWorldQuaternion(camQ);
      for (const puff of smoke) {
        if (!puff.m.visible) continue;
        const age = now - puff.born, f = age / puff.life;
        if (f >= 1 || age < 0) { puff.m.visible = false; continue; }
        puff.m.position.copy(puff.start).addScaledVector(puff.vel, puff.life * (1 - (1 - f) ** 3) / 3);
        puff.m.quaternion.copy(camQ);
        puff.m.rotateZ(puff.spin * age);
        puff.m.scale.setScalar(puff.size * (1 + f * 2.2));
        puff.m.material.opacity = .6 * Math.sin(Math.min(1, f * 6) * Math.PI / 2) * (1 - f) ** 1.5;
      }
    },
    hide() { group.visible = false; sparkLines.visible = false; light.intensity = 0; for (const p of smoke) p.m.visible = false; }
  };
}
