// Turn a skinned character FBX (e.g. a Mixamo download "With Skin") into a plain .glb that build_char.py reads.
// node tools/chars/fbx_char.mjs IN.fbx OUT.glb [credit text]
// Vertices are welded (FBX meshes come unindexed), put in the skeleton's bind space (one skin for every part),
// UVs flipped to glTF's top-left origin, embedded textures kept as they are (build_char.py shrinks them into its atlas).
import fs from 'node:fs';
import * as THREE from 'three';
globalThis.self = globalThis; globalThis.window = globalThis;
const BLOBS = new Map(); let nb = 0;
URL.createObjectURL = blob => { const u = 'blob:fbx/' + (nb++); BLOBS.set(u, blob); return u };
THREE.TextureLoader.prototype.load = function (url) { const t = new THREE.Texture(); t.userData.url = url; return t };
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');

const [inp, outp, credit] = process.argv.slice(2);
const buf = fs.readFileSync(inp); const root = new FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
root.updateMatrixWorld(true);
const meshes = []; root.traverse(n => { if (n.isSkinnedMesh) meshes.push(n) });
if (!meshes.length) throw new Error('no skinned mesh in ' + inp);
const bones = meshes[0].skeleton.bones, boneIdx = new Map(bones.map((b, i) => [b, i]));

// glTF pieces
const bin = []; let blen = 0; const views = [], accs = [];
function addView(u8, target) { const pad = (4 - blen % 4) % 4; if (pad) { bin.push(new Uint8Array(pad)); blen += pad }
  views.push({ buffer: 0, byteOffset: blen, byteLength: u8.byteLength, ...(target ? { target } : {}) }); bin.push(u8); blen += u8.byteLength; return views.length - 1 }
function addAcc(arr, type, ctype, extra = {}) { const v = addView(new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength));
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[type]; accs.push({ bufferView: v, componentType: ctype, count: arr.length / n, type, ...extra }); return accs.length - 1 }

// nodes: 0 = root (the skeleton's parent world matrix), then one per bone
const nodes = [{ name: 'Root', matrix: Array.from((bones[0].parent || root).matrixWorld.elements), children: [] }];
bones.forEach(b => nodes.push({ name: b.name, translation: b.position.toArray(), rotation: b.quaternion.toArray(), scale: b.scale.toArray(), children: [] }));
bones.forEach((b, i) => { const p = boneIdx.get(b.parent); (p == null ? nodes[0] : nodes[p + 1]).children.push(i + 1) });
const ibm = new Float32Array(bones.length * 16); meshes[0].skeleton.boneInverses.forEach((m, i) => ibm.set(m.elements, i * 16));
const skin = { joints: bones.map((_, i) => i + 1), inverseBindMatrices: addAcc(ibm, 'MAT4', 5126) };

// materials and images
const materials = [], images = [], textures = [], matIndex = new Map();
function matOf(m) { if (matIndex.has(m)) return matIndex.get(m); const mat = { name: m.name || 'mat' + materials.length, pbrMetallicRoughness: {} };
  const blob = m.map && BLOBS.get(m.map.userData.url);
  if (blob) { const bytes = new Uint8Array(blobBytes.get(blob)); const sig = bytes[0] === 0x89 ? 'image/png' : 'image/jpeg';
    images.push({ bufferView: addView(bytes), mimeType: sig }); textures.push({ source: images.length - 1 }); mat.pbrMetallicRoughness.baseColorTexture = { index: textures.length - 1 } }
  else if (m.color) mat.pbrMetallicRoughness.baseColorFactor = [...m.color.toArray(), 1];
  materials.push(mat); matIndex.set(m, materials.length - 1); return materials.length - 1 }
const blobBytes = new Map(); for (const b of BLOBS.values()) blobBytes.set(b, await b.arrayBuffer());

// meshes: one primitive per material, welded, in bind space
const gmeshes = [], meshNodes = [];
for (const m of meshes) {
  const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const B = m.bindMatrix, NB = new THREE.Matrix3().getNormalMatrix(B), mats = [].concat(m.material), v = new THREE.Vector3(), nv = new THREE.Vector3();
  const groups = g.groups.length ? g.groups : [{ start: 0, count: g.index ? g.index.count : P.count, materialIndex: 0 }];
  const byMat = new Map(); for (const gr of groups) { const k = gr.materialIndex || 0; (byMat.get(k) || byMat.set(k, []).get(k)).push(gr) }
  const prims = [];
  for (const [mi, grs] of byMat) {
    const key = new Map(), pos = [], nrm = [], uv = [], ji = [], jw = [], idx = [];
    for (const gr of grs) for (let c = gr.start; c < gr.start + gr.count; c++) {
      const i = g.index ? g.index.getX(c) : c;
      v.fromBufferAttribute(P, i).applyMatrix4(B); nv.fromBufferAttribute(N, i).applyMatrix3(NB).normalize();
      const u = UV ? UV.getX(i) : 0, w = UV ? 1 - UV.getY(i) : 0;
      const j4 = [SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i)].map(b => boneIdx.get(m.skeleton.bones[b]) ?? 0), w4 = [SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i)];
      const k = [v.x, v.y, v.z, nv.x, nv.y, nv.z, u, w].map(x => x.toFixed(4)).join(',') + '|' + j4.join(',') + w4.map(x => x.toFixed(3)).join(',');
      let o = key.get(k);
      if (o == null) { o = pos.length / 3; key.set(k, o); pos.push(v.x, v.y, v.z); nrm.push(nv.x, nv.y, nv.z); uv.push(u, w); ji.push(...j4); const s = w4.reduce((a, b) => a + b, 0) || 1; jw.push(...w4.map(x => x / s)) }
      idx.push(o)
    }
    const P3 = new Float32Array(pos), mn = [0, 1, 2].map(k => Math.min(...P3.filter((_, i) => i % 3 === k))), mx = [0, 1, 2].map(k => Math.max(...P3.filter((_, i) => i % 3 === k)));
    prims.push({ attributes: { POSITION: addAcc(P3, 'VEC3', 5126, { min: mn, max: mx }), NORMAL: addAcc(new Float32Array(nrm), 'VEC3', 5126), TEXCOORD_0: addAcc(new Float32Array(uv), 'VEC2', 5126),
      JOINTS_0: addAcc(new Uint16Array(ji), 'VEC4', 5123), WEIGHTS_0: addAcc(new Float32Array(jw), 'VEC4', 5126) },
      indices: addAcc(new Uint32Array(idx), 'SCALAR', 5125), material: matOf(mats[mi]) });
    console.error(`  ${m.name} / ${mats[mi].name}: ${P.count / 3 | 0} source tris in all -> ${idx.length / 3} tris, ${pos.length / 3} welded verts`);
  }
  gmeshes.push({ name: m.name, primitives: prims }); nodes.push({ name: m.name, mesh: gmeshes.length - 1, skin: 0 }); meshNodes.push(nodes.length - 1);
}
const json = { asset: { version: '2.0', generator: 'strike-zone fbx_char.mjs', extras: { title: credit || inp.split('/').pop(), source: 'converted from ' + inp.split('/').pop() } },
  scene: 0, scenes: [{ nodes: [0, ...meshNodes] }], nodes, meshes: gmeshes, skins: [skin], materials, images, textures, samplers: [{}],
  accessors: accs, bufferViews: views, buffers: [{ byteLength: blen }] };
textures.forEach(t => t.sampler = 0);
let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)]);
const body = Buffer.concat(bin.map(u => Buffer.from(u.buffer, u.byteOffset, u.byteLength))); const bpad = Buffer.alloc((4 - body.length % 4) % 4);
const hdr = Buffer.alloc(12); hdr.writeUInt32LE(0x46546c67, 0); hdr.writeUInt32LE(2, 4); hdr.writeUInt32LE(12 + 8 + js.length + 8 + body.length + bpad.length, 8);
const ch = (len, type) => { const b = Buffer.alloc(8); b.writeUInt32LE(len, 0); b.writeUInt32LE(type, 4); return b };
fs.writeFileSync(outp, Buffer.concat([hdr, ch(js.length, 0x4e4f534a), js, ch(body.length + bpad.length, 0x004e4942), body, bpad]));
console.error(`wrote ${outp} (${(fs.statSync(outp).size / 1e6).toFixed(1)} MB), ${bones.length} bones, ${materials.length} materials`);
