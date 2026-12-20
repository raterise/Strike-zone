/* First-person arms and guns lit by the map, where the player stands, the way the world is lit on Ultra.
   The overlay used fixed studio lights, so the gun and gloves looked the same in a sunlit square, a dark corridor and under
   neon. Each frame this looks at the player's spot in the map, with the same ideas as the world shader's Ultra lighting
   (src/b_engine.js, uUl):
     sun   - warm, the map's sun colour, from the world's sun direction (turned into the view, so turning round moves the
             highlight across the gun); almost fully off when the sun is blocked (a ray from the eye towards the sun)
     sky   - the map's sky fill, cooler and bluer in shade (light and shade separate by colour, not just brightness), less beside
             walls and under a roof (rays out to the sides and straight up: the sky is part hidden there)
     lamps - the baked light of nearby lamps and signs (lightAt(), src/c8_lights.js), in their own colour, poured onto the gun
             and gloves from the camera side
   A fill from the camera side (where the old studio key was) carries the sky and lamp light, so metal facing away from the sun
   still reads. Everything eases over about a third of a second, so stepping into shade or under a sign fades rather than pops.
   The overlay is its own canvas over the world, so it also takes the world's Ultra grade (a little darker, less saturated, a
   touch more contrast) as a CSS filter on that canvas; see grade().
   Calibration: the map's default light (LIGHT, src/e_render.js) in open sun gives the old studio levels.
   Not used by the class preview in the menus: it keeps the studio lights. Dev: globalThis.__SL_OFF = true shows the studio
   lights in game, to compare; SZ_FPLIGHT holds the last reading. */
const SUN_W = [.45, .62, .64];                 // world sun direction (src/e_render.js uSun)
const REF_SUN = [1.2, .95, .7], REF_AMB = [.46, .45, .48];   // LIGHT's defaults: the studio levels are for these
const lum = c => .3 * c[0] + .59 * c[1] + .11 * c[2];
const SHADE_SUN = .05, WALL_SKY = .7, ROOF_SKY = .45, LAMP_GAIN = 2.6;
const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [.7, 0, .7], [-.7, 0, .7], [.7, 0, -.7], [-.7, 0, -.7]];

export function createSceneLight(THREE, hemi, sun) {
  const base = {hemi: hemi.intensity, sun: sun.intensity, sky: hemi.color.clone(), ground: hemi.groundColor.clone(), sunC: sun.color.clone()};
  const fill = new THREE.DirectionalLight(0xffeed9, 0); hemi.parent.add(fill, fill.target);
  const FILL = 1.1, FILL_DIR = new THREE.Vector3(-1, 2, 1.4).normalize();   // the old studio key's direction, in view space
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), cp0 = new THREE.Vector3(), sky = new THREE.Color(), cool = new THREE.Color(), lampC = new THREE.Color();
  const st = {sunVis: 1, skyVis: 1, lamp: [0, 0, 0], t: 0, init: false, side: 0, open: 1};
  const ease = (a, b, k) => a + (b - a) * k;
  const studio = () => {
    hemi.intensity = base.hemi; sun.intensity = base.sun; hemi.color.copy(base.sky); hemi.groundColor.copy(base.ground); sun.color.copy(base.sunC);
    fill.intensity = 0; sun.position.set(-1, 2, 1); sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld();
  };
  return {
    // the world's Ultra grade, for the overlay canvas (src/b_engine.js: lit*=.93, saturation .84, contrast 1.07)
    grade() { return !globalThis.__SL_OFF && typeof gUltra === 'function' && gUltra() ? 'brightness(.93) saturate(.84) contrast(1.07)' : ''; },
    update(camera) {
      const P = typeof me !== 'undefined' && me && !me.dead ? me : null;
      if (!P || globalThis.__SL_OFF || typeof LIGHT === 'undefined' || typeof rayWorld !== 'function') { studio(); st.init = false; return; }
      const now = performance.now(), dt = st.init ? Math.min(.1, (now - st.t) / 1000) : 1; st.t = now;
      const k = st.init ? 1 - Math.exp(-dt / .12) : 1; st.init = true;
      // what the player's spot sees: the sun, the sky straight up, and how much of the sky the walls around hide (one side
      // ray a frame, round the compass, so it costs one ray)
      const e = [P.x, (P.visY ?? P.y) + 1.5, P.z], L = Math.hypot(...SUN_W), d = SUN_W.map(x => x / L);
      const sunVis = rayWorld(e, d, 80).t >= 80 ? 1 : 0, skyVis = rayWorld(e, [0, 1, 0], 40).t >= 40 ? 1 : 0;
      const sd = SIDES[st.side = (st.side + 1) % SIDES.length], sideOpen = Math.min(1, rayWorld(e, sd, 6).t / 6);
      const lamp = typeof lightAt === 'function' ? lightAt(e[0], e[1], e[2]) : [0, 0, 0];
      st.sunVis = ease(st.sunVis, sunVis, k); st.skyVis = ease(st.skyVis, skyVis, k); st.open = ease(st.open, sideOpen, k * .35);
      for (let c = 0; c < 3; c++) st.lamp[c] = ease(st.lamp[c], lamp[c], k);
      const S = LIGHT.sun, A = LIGHT.amb;
      // sun: the map's warm colour and strength, almost gone in shade
      const sr = lum(S) / lum(REF_SUN), sm = Math.max(S[0], S[1], S[2], 1e-4), sv = SHADE_SUN + (1 - SHADE_SUN) * st.sunVis;
      sun.color.setRGB(S[0] / sm, S[1] / sm, S[2] / sm, THREE.SRGBColorSpace);
      sun.intensity = base.sun * Math.min(1.6, sr) * sv * 1.08;
      // sky: the map's fill, cooler in shade, less beside walls and under a roof
      const ar = lum(A) / lum(REF_AMB), am = Math.max(A[0], A[1], A[2], 1e-4);
      const skv = (ROOF_SKY + (1 - ROOF_SKY) * st.skyVis) * (WALL_SKY + (1 - WALL_SKY) * st.open);
      sky.setRGB(A[0] / am, A[1] / am, A[2] / am, THREE.SRGBColorSpace);
      const g = (sky.r + sky.g + sky.b) / 3; cool.setRGB(g * .82, g * .92, g * 1.12).lerp(sky, .45);   // the shader's `cool`
      sky.lerp(cool, 1 - st.sunVis * .6);
      hemi.color.copy(sky); hemi.groundColor.copy(sky).multiplyScalar(.4);
      hemi.intensity = base.hemi * Math.max(.12, Math.min(2.2, ar)) * skv * (.8 + .2 * sv);
      // lamps: their own colour, strength straight from the bake
      const ll = lum(st.lamp), lm = Math.max(st.lamp[0], st.lamp[1], st.lamp[2], 1e-4);
      lampC.setRGB(st.lamp[0] / lm, st.lamp[1] / lm, st.lamp[2] / lm, THREE.SRGBColorSpace);
      const lampI = Math.min(3.2, ll * LAMP_GAIN);
      // camera-side fill: some sky, plus the lamps in their colour
      const skyF = Math.max(.08, Math.min(1.6, ar)) * skv * (.4 + .35 * sv);
      fill.color.copy(sky).multiplyScalar(skyF).add(lampC.multiplyScalar(lampI));
      const fm = Math.max(fill.color.r, fill.color.g, fill.color.b, 1e-4);
      fill.intensity = FILL * fm; fill.color.multiplyScalar(1 / fm);
      // directions: the world's sun turned into the view (camera looks down -Z), then into the overlay camera's frame
      const yaw = typeof camY === 'number' ? camY : 0, pitch = typeof camP === 'number' ? camP : 0;
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const f = [-sy * cp, sp, -cy * cp], r = [cy, 0, -sy], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      v.set(d[0] * r[0] + d[1] * r[1] + d[2] * r[2], d[0] * u[0] + d[1] * u[1] + d[2] * u[2], -(d[0] * f[0] + d[1] * f[1] + d[2] * f[2]));
      camera.getWorldQuaternion(q); camera.getWorldPosition(cp0);
      v.applyQuaternion(q).multiplyScalar(3);
      sun.position.copy(cp0).add(v);
      sun.target.position.copy(cp0).add(new THREE.Vector3(0, 0, -.5).applyQuaternion(q)); sun.target.updateMatrixWorld();
      fill.position.copy(cp0).add(FILL_DIR.clone().applyQuaternion(q).multiplyScalar(3));
      fill.target.position.copy(sun.target.position); fill.target.updateMatrixWorld();
      globalThis.SZ_FPLIGHT = {sunVis: +st.sunVis.toFixed(2), skyVis: +st.skyVis.toFixed(2), open: +st.open.toFixed(2), lamp: st.lamp.map(x => +x.toFixed(2)),
        sun: +sun.intensity.toFixed(2), sky: +hemi.intensity.toFixed(2), fill: +fill.intensity.toFixed(2)};
    }
  };
}
