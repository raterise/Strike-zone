/* First-person arms dressed as the Veteran, in the player's skin.
   The authored arms (M4 pack) are a bare forearm with an olive fingerless glove. The Veteran wears a digital-camo exo sleeve
   and full-finger gloves (charcoal back, grey-tan fingers), so in the shader:
     forearm       -> the Veteran's own sleeve camo (chars/fp_sleeve.jpg, cut from his colour sheet chars/vet_a.jpg)
     hand, fingers -> glove fabric, shaded by the skin texture's own detail
     glove         -> charcoal
   then the same palette recolour the third-person model uses (b_engine.js, uSkOn block), with the palette from SKC.fpSkin(),
   so Woodland, Arctic, Night Ops and the team defaults match the body other players see.
   Sleeve vs hand comes from the skinning weights: anything driven by the arm and forearm bones is sleeve.
   The hands and gloves stay the rig's own, dressed this way: every grip and reload was posed around them.
   The forearms are the Veteran's own (vetArms below): his sleeves and arm armour cut from his model by
   tools/chars/build_fparms.py (chars/vet_fp.sza, .jpg, _nm.jpg), fitted to this rig's arms and bound to its skeleton, so every
   first-person animation drives them. Once they load, the rig's bare forearm is cut away (uHideArm) and the sleeve tucks into
   the glove cuff. Until then, or if they fail, the painted sleeve above shows.
   Off with ?chars=old (SKC.on false): the arms stay as authored. */
const ARM_BONE = /^(Left|Right)(Arm|ForeArm)$/;
const RECOLOUR = `
uniform float uSkOn, uSkG, uSkPOn, uSkBE, uSkBS; uniform vec3 uSk0, uSk1, uSk2, uSkBC; uniform sampler2D uSkPat;
float skGlow = 0., skShine = 0.;
vec3 skinRecolourP(vec3 c, vec2 uv, float usePat) {
  if (uSkOn < .5) return c;
  float L = (c.r + c.g + c.b) / 3., mx = max(c.r, max(c.g, c.b)), sa = mx > 0. ? (mx - min(c.r, min(c.g, c.b))) / mx : 0.;
  float k = clamp((L - .16) / .14, 0., 1.) * clamp((.32 - sa) / .12, 0., 1.);
  bool pat = usePat > .5 && uSkPOn > .5;
  vec3 pz = pat ? texture2D(uSkPat, uv).rgb : vec3(0.);
  float t = pat ? pz.r : pow(clamp((L - .12) / .7, 0., 1.), uSkG);
  vec3 sc = t < .5 ? mix(uSk0, uSk1, t * 2.) : mix(uSk1, uSk2, t * 2. - 1.);
  c = mix(c, sc, k);
  // full skin sheets (Rare and up), as on the body (b_engine.js): green = grime, blue = paint that can glow and shine
  if (pat && uSkPOn > 1.5) { pz.b = clamp((pz.b - .07) * 1.08, 0., 1.); c *= pz.g; c = mix(c, uSkBC * clamp(.45 + L * 1.8, .3, 1.25), pz.b); skGlow = pz.b * uSkBE; skShine = pz.b * uSkBS; }
  return c;
}
vec3 skinRecolour(vec3 c) { return skinRecolourP(c, vec2(0.), 0.); }`;

export function dressArms(THREE, meshes) {
  const skc = typeof SKC !== 'undefined' ? SKC : null;
  if (!skc || !skc.on || !skc.fpSkin) return null;
  const sleeve = new THREE.TextureLoader().load('chars/fp_sleeve.jpg');
  sleeve.colorSpace = THREE.SRGBColorSpace;
  sleeve.wrapS = sleeve.wrapT = THREE.MirroredRepeatWrapping;
  sleeve.anisotropy = 4;
  const U = {
    uSkOn: {value: 0}, uSkG: {value: 1}, uSkPOn: {value: 0}, uSkBE: {value: 0}, uSkBS: {value: 0},
    uSkBC: {value: new THREE.Vector3()}, uSkPat: {value: null},
    uSk0: {value: new THREE.Vector3()}, uSk1: {value: new THREE.Vector3()}, uSk2: {value: new THREE.Vector3()},
    uSleeve: {value: sleeve}, uSleeveK: {value: new THREE.Vector2(5, 5)}, uHideArm: {value: 0}
  };
  const pats = {};
  const sleevePat = id => {
    if (pats[id] !== undefined) return pats[id];
    pats[id] = null;
    new THREE.TextureLoader().load('chars/fppat_' + id + '.jpg', t => { t.flipY = false; t.anisotropy = 8; t.needsUpdate = true; pats[id] = t; lastFrame = -1; },
      undefined, () => console.warn('sleeve pattern', id));
    return null;
  };
  let lastFrame = -1;
  const refresh = () => {
    const f = typeof SKF !== 'undefined' ? SKF : performance.now();
    if (f === lastFrame) return; lastFrame = f;
    const sk = skc.fpSkin();
    if (!sk || !sk.p) { U.uSkOn.value = 0; return; }
    U.uSkOn.value = 1; U.uSkG.value = sk.g;
    U.uSk0.value.fromArray(sk.p[0]); U.uSk1.value.fromArray(sk.p[1]); U.uSk2.value.fromArray(sk.p[2]);
    // patterned skins: the sleeve's own sheet (chars/fppat_<id>.jpg, same layout as chars/vet_fp.jpg), loaded when first worn
    const pt = sk.pat ? sleevePat(sk.pat) : null;
    U.uSkPOn.value = pt ? (sk.rgb ? 2 : 1) : 0; U.uSkPat.value = pt;
    if (pt && sk.rgb) { U.uSkBC.value.fromArray(sk.bc); U.uSkBE.value = sk.be; U.uSkBS.value = sk.bs; }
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
      sh.fragmentShader = (hand ? 'varying float vArm;\nuniform sampler2D uSleeve; uniform vec2 uSleeveK; uniform float uHideArm;\n' : '') + RECOLOUR + '\n' +
        sh.fragmentShader.replace('#include <map_fragment>', `${hand ? 'if (uHideArm > .5 && vArm > .5) discard;   // the Veteran\'s own sleeve is drawn here instead' : ''}
#include <map_fragment>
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
  const hand = meshes.find(m => /Hand/.test(m.material && m.material.name || ''));
  if (hand) vetArms(THREE, hand, meshes, U, refresh).catch(e => console.warn('Veteran first-person arms unavailable', e));
  return U;
}

async function vetArms(THREE, hand, authored, U, refresh) {
  const buf = await fetch('chars/vet_fp.sza').then(r => { if (!r.ok) throw new Error('vet_fp.sza ' + r.status); return r.arrayBuffer(); });
  const dv = new DataView(buf);
  if (String.fromCharCode(...new Uint8Array(buf, 0, 4)) !== 'SZA1') throw new Error('not an SZA1 file');
  const hl = dv.getUint32(4, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
  let o = 8 + hl; const take = (T, n) => { const a = new T(buf, o, n); o += n * T.BYTES_PER_ELEMENT; return a; };
  const V = h.V, pos = take(Float32Array, V * 3), nrm = take(Float32Array, V * 3), uv = take(Float32Array, V * 2);
  const jo = take(Uint8Array, V * 4), we = take(Float32Array, V * 4), idx = take(Uint16Array, h.I);
  const bones = hand.skeleton.bones, byName = new Map(bones.map((b, i) => [b.name, i]));
  const map = h.bones.map(n => byName.has(n) ? byName.get(n) : -1);
  const ji = new Uint16Array(V * 4);
  for (let i = 0; i < V * 4; i++) { const m = map[jo[i]]; if (m < 0 && we[i] > 0) throw new Error('rig has no bone ' + h.bones[jo[i]]); ji[i] = Math.max(0, m); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(ji, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(we, 4)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const tl = new THREE.TextureLoader();
  const [col, nm] = await Promise.all(['chars/vet_fp.jpg', 'chars/vet_fp_nm.jpg'].map(u => tl.loadAsync(u)));
  col.colorSpace = THREE.SRGBColorSpace; col.anisotropy = nm.anisotropy = 8; col.flipY = nm.flipY = false;
  const m = new THREE.MeshStandardMaterial({map: col, normalMap: nm, roughness: .72, metalness: .05, side: THREE.DoubleSide});
  m.name = 'VeteranArms';
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = RECOLOUR + '\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  diffuseColor.rgb = pow(skinRecolourP(pow(max(diffuseColor.rgb, 0.), vec3(1. / 2.2)), vMapUv, 1.), vec3(2.2));`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = mix(roughnessFactor, .16, skShine);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
  metalnessFactor = mix(metalnessFactor, .85, skShine);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += pow(uSkBC, vec3(2.2)) * skGlow;`);
  };
  m.customProgramCacheKey = () => 'szArmV';
  const mesh = new THREE.SkinnedMesh(g, m);
  mesh.name = 'VeteranArms'; mesh.frustumCulled = false;
  let ctx = null;
  mesh.onBeforeRender = (renderer, scene, camera) => { refresh(); ctx = {renderer, scene, camera}; };
  hand.parent.add(mesh);
  mesh.bind(hand.skeleton, hand.bindMatrix);
  U.uHideArm.value = 1;   // the rig's hands and gloves stay; only their bare forearm makes way
  // dev: SZ_FPARMS.use('authored') / use('vet') flips between the rig's own arms and these, to compare poses
  // and SZ_FPARMS.shot(yaw, pitch, zoom) renders the current first-person pose from an orbiting camera (a PNG data URL), to check
  // hands against the gun from the side
  globalThis.SZ_FPARMS = {mesh, use: w => { mesh.visible = w !== 'authored'; U.uHideArm.value = w === 'authored' ? 0 : 1; },
    shot(yaw = 0, pitch = 0, zoom = 1, W = 640, H = 480, at = 'Right') {
      if (!ctx) return null;
      const {renderer, scene, camera} = ctx, bone = n => hand.skeleton.bones.find(b => b.name === n);
      const t = new THREE.Vector3();
      if (at === 'both') t.addVectors(bone('RightHand').getWorldPosition(new THREE.Vector3()), bone('LeftHand').getWorldPosition(new THREE.Vector3())).multiplyScalar(.5);
      else bone(at + 'Hand').getWorldPosition(t);
      const cam = new THREE.PerspectiveCamera(30, W / H, .01, 20);
      const back = camera.getWorldPosition(new THREE.Vector3()).sub(t), d = back.length() * 1.6 / zoom;
      const q = camera.getWorldQuaternion(new THREE.Quaternion()), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q), right = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
      back.normalize().applyAxisAngle(up, yaw); back.applyAxisAngle(right, -pitch);
      cam.position.copy(t).addScaledVector(back, d); cam.up.copy(up); cam.lookAt(t); cam.updateMatrixWorld();
      const rt = new THREE.WebGLRenderTarget(W, H, {samples: 4}); rt.texture.colorSpace = THREE.SRGBColorSpace;
      const prevT = renderer.getRenderTarget(), prevC = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha();
      renderer.setRenderTarget(rt); renderer.setClearColor(0x3a4048, 1); renderer.clear(); globalThis.SZ_HANDLIFE?.apply(camera); renderer.render(scene, cam); globalThis.SZ_HANDLIFE?.restore();
      const px = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
      renderer.setRenderTarget(prevT); renderer.setClearColor(prevC, prevA); rt.dispose();
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), im = g.createImageData(W, H);
      for (let y = 0; y < H; y++) im.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
      g.putImageData(im, 0, 0); return cv.toDataURL('image/png');
    }};
  return mesh;
}
