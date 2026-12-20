/* First-person arms dressed as the Veteran, in the player's skin.
   The authored arms (M4 pack) are a bare forearm with an olive fingerless glove. The Veteran wears a digital-camo exo sleeve
   and full-finger gloves (charcoal back, grey-tan fingers), so in the shader:
     forearm       -> the Veteran's own sleeve camo (chars/fp_sleeve.jpg, cut from his colour sheet chars/vet_a.jpg)
     hand, fingers -> glove fabric, shaded by the skin texture's own detail
     glove         -> charcoal
   then the same palette recolour the third-person model uses (b_engine.js, uSkOn block), with the palette from SKC.fpSkin(),
   so Woodland, Arctic, Night Ops and the team defaults match the body other players see.
   Sleeve vs hand comes from the skinning weights: anything driven by the arm and forearm bones is sleeve.
   Off with ?chars=old (SKC.on false): the arms stay as authored. */
const ARM_BONE = /^(Left|Right)(Arm|ForeArm)$/;
const RECOLOUR = `
uniform float uSkOn, uSkG; uniform vec3 uSk0, uSk1, uSk2;
vec3 skinRecolour(vec3 c) {
  if (uSkOn < .5) return c;
  float L = (c.r + c.g + c.b) / 3., mx = max(c.r, max(c.g, c.b)), sa = mx > 0. ? (mx - min(c.r, min(c.g, c.b))) / mx : 0.;
  float k = clamp((L - .16) / .14, 0., 1.) * clamp((.32 - sa) / .12, 0., 1.);
  float t = pow(clamp((L - .12) / .7, 0., 1.), uSkG);
  vec3 sc = t < .5 ? mix(uSk0, uSk1, t * 2.) : mix(uSk1, uSk2, t * 2. - 1.);
  return mix(c, sc, k);
}`;

export function dressArms(THREE, meshes) {
  const skc = typeof SKC !== 'undefined' ? SKC : null;
  if (!skc || !skc.on || !skc.fpSkin) return null;
  const sleeve = new THREE.TextureLoader().load('chars/fp_sleeve.jpg');
  sleeve.colorSpace = THREE.SRGBColorSpace;
  sleeve.wrapS = sleeve.wrapT = THREE.MirroredRepeatWrapping;
  sleeve.anisotropy = 4;
  const U = {
    uSkOn: {value: 0}, uSkG: {value: 1},
    uSk0: {value: new THREE.Vector3()}, uSk1: {value: new THREE.Vector3()}, uSk2: {value: new THREE.Vector3()},
    uSleeve: {value: sleeve}, uSleeveK: {value: new THREE.Vector2(5, 5)}
  };
  let lastFrame = -1;
  const refresh = () => {
    const f = typeof SKF !== 'undefined' ? SKF : performance.now();
    if (f === lastFrame) return; lastFrame = f;
    const sk = skc.fpSkin();
    if (!sk || !sk.p) { U.uSkOn.value = 0; return; }
    U.uSkOn.value = 1; U.uSkG.value = sk.g;
    U.uSk0.value.fromArray(sk.p[0]); U.uSk1.value.fromArray(sk.p[1]); U.uSk2.value.fromArray(sk.p[2]);
  };
  for (const mesh of meshes) {
    const src = mesh.material, name = src && src.name || '';
    const hand = /Hand/.test(name), glove = /Glove/.test(name);
    if (!hand && !glove) continue;
    if (hand) {
      const g = mesh.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bones = mesh.skeleton.bones;
      const arm = bones.map(b => ARM_BONE.test(b.name) ? 1 : 0), a = new Float32Array(si.count);
      for (let v = 0; v < si.count; v++)
        a[v] = arm[si.getX(v)] * sw.getX(v) + arm[si.getY(v)] * sw.getY(v) + arm[si.getZ(v)] * sw.getZ(v) + arm[si.getW(v)] * sw.getW(v);
      g.setAttribute('aArm', new THREE.BufferAttribute(a, 1));
    }
    const m = src.clone();
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      if (hand) {
        sh.vertexShader = 'attribute float aArm;\nvarying float vArm;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvArm = aArm;');
      }
      sh.fragmentShader = (hand ? 'varying float vArm;\nuniform sampler2D uSleeve; uniform vec2 uSleeveK;\n' : '') + RECOLOUR + '\n' +
        sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{
  vec3 s = pow(max(diffuseColor.rgb, 0.), vec3(1. / 2.2));       // back to the colour sheet's own values
  float Ls = dot(s, vec3(1. / 3.));
  vec3 c;
  ${hand ? `
  float sl = smoothstep(.3, .7, vArm);
  vec3 fab = vec3(.35, .335, .30) * (.55 + .55 * Ls);            // glove fingers: the Veteran's grey-tan, skin detail as folds
  vec3 cam = pow(texture2D(uSleeve, vMapUv * uSleeveK).rgb, vec3(1. / 2.2)) * (.78 + .4 * Ls);
  c = mix(fab, cam, sl);
  c *= 1. - .45 * smoothstep(.25, .0, abs(vArm - .5));            // dark elastic cuff where sleeve meets glove` : `
  c = vec3(Ls) * vec3(.58, .58, .62);                             // olive glove -> the Veteran's charcoal`}
  diffuseColor.rgb = pow(skinRecolour(c), vec3(2.2));
}`);
    };
    m.customProgramCacheKey = () => 'szArm' + (hand ? 'H' : 'G');
    mesh.material = m;
    const prev = mesh.onBeforeRender;
    mesh.onBeforeRender = function () { refresh(); if (prev) prev.apply(this, arguments); };
  }
  refresh();
  return U;
}
