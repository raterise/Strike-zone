/* First-person arms and guns lit by the map, where the player stands.
   The overlay used fixed studio lights, so the gun and gloves looked the same in a sunlit square, a dark corridor and under
   neon. Each frame this reads the game's own light at the player (gunLight() in src/e_render.js, kept in GUNL): the sun's
   colour, dimmed when the sun is blocked (a ray from the player towards the sun, eased so it fades as you step into shade), and
   the sky fill plus the baked light of nearby lamps and signs (lightAt(), src/c8_lights.js). The sun's direction is the
   world's, turned into the view, so turning round moves the highlight across the gun.
   A fill light stays where the old studio key was (above and to the left of the camera), tinted and scaled by the light around
   the player: the real sun is often behind you, and gun metal with no light in front of it reads as a black shape. Dim in dark
   corners, bright and coloured under lamps.
   Calibration: the map's default light (LIGHT, src/e_render.js) gives the old studio levels in a normal sunny spot; everything
   else is relative to it.
   Not used by the class preview in the menus (no GUNL there): it keeps the studio lights. */
const SUN_W = [.45, .62, .64];                 // world sun direction (src/e_render.js uSun)
const REF_SUN = [1.2, .95, .7], REF_AMB = [.46, .45, .48];   // LIGHT's defaults: the studio levels below are for these
const lum = c => .3 * c[0] + .59 * c[1] + .11 * c[2];

export function createSceneLight(THREE, hemi, sun) {
  const base = {hemi: hemi.intensity, sun: sun.intensity, sky: hemi.color.clone(), ground: hemi.groundColor.clone(), sunC: sun.color.clone()};
  const fill = new THREE.DirectionalLight(0xffeed9, 0); hemi.parent.add(fill, fill.target);
  const FILL = 1.5, FILL_DIR = new THREE.Vector3(-1, 2, 1.4).normalize();   // the old studio key's direction, in view space
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), tmp = new THREE.Color();
  return {
    update(camera) {
      const G = typeof GUNL !== 'undefined' && GUNL && !globalThis.__SL_OFF ? GUNL : null;   // __SL_OFF: dev, compare with the studio lights
      if (!G) { hemi.intensity = base.hemi; sun.intensity = base.sun; hemi.color.copy(base.sky); hemi.groundColor.copy(base.ground); sun.color.copy(base.sunC);
        fill.intensity = 0; sun.position.set(-1, 2, 1); sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld(); return; }
      // sun: colour and strength from the game, normalised so the colour stays a colour and the strength rides on intensity
      const sl = lum(G.sun), sr = sl / lum(REF_SUN), sm = Math.max(G.sun[0], G.sun[1], G.sun[2], 1e-4);
      sun.color.setRGB(G.sun[0] / sm, G.sun[1] / sm, G.sun[2] / sm, THREE.SRGBColorSpace).lerp(base.sunC, .25);
      sun.intensity = base.sun * Math.min(1.6, sr) * .8;
      // sky fill and lamps: the ambient's hue tints the sky side, darker underneath
      const al = lum(G.amb), ar = al / lum(REF_AMB), am = Math.max(G.amb[0], G.amb[1], G.amb[2], 1e-4);
      tmp.setRGB(G.amb[0] / am, G.amb[1] / am, G.amb[2] / am, THREE.SRGBColorSpace);
      hemi.color.copy(base.sky).lerp(tmp, .7);
      hemi.groundColor.copy(base.ground).lerp(tmp.multiplyScalar(.55), .5);
      hemi.intensity = base.hemi * Math.max(.18, Math.min(2.2, ar));
      // direction: the world's sun turned into the view (camera looks down -Z), then into the overlay camera's frame
      const yaw = typeof camY === 'number' ? camY : 0, pitch = typeof camP === 'number' ? camP : 0;
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const f = [-sy * cp, sp, -cy * cp], r = [cy, 0, -sy], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
      const L = Math.hypot(...SUN_W), d = SUN_W.map(x => x / L);
      v.set(d[0] * r[0] + d[1] * r[1] + d[2] * r[2], d[0] * u[0] + d[1] * u[1] + d[2] * u[2], -(d[0] * f[0] + d[1] * f[1] + d[2] * f[2]));
      v.applyQuaternion(camera.getWorldQuaternion(q)).multiplyScalar(3);
      sun.position.copy(camera.getWorldPosition(new THREE.Vector3())).add(v);
      sun.target.position.copy(camera.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3(0, 0, -.5).applyQuaternion(q));
      sun.target.updateMatrixWorld();
      // fill from the camera side: the light around the player (sky and lamps, plus a share of the sun) in its colour
      const fl = Math.max(.15, Math.min(1.8, ar * .7 + sr * .3));
      fill.color.copy(tmp.setRGB(G.amb[0] / am, G.amb[1] / am, G.amb[2] / am, THREE.SRGBColorSpace)).lerp(sun.color, .3);
      fill.intensity = FILL * fl;
      const cp0 = camera.getWorldPosition(new THREE.Vector3());
      fill.position.copy(cp0).add(FILL_DIR.clone().applyQuaternion(q).multiplyScalar(3));
      fill.target.position.copy(cp0).add(new THREE.Vector3(0, 0, -.5).applyQuaternion(q)); fill.target.updateMatrixWorld();
    }
  };
}
