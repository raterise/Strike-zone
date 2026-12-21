// Read Mixamo animation FBX files ("Without Skin") and write their clips as JSON for build_char.py --clips.
// node tools/chars/fbx_clips.mjs OUT.json A.fbx B.fbx ...
// Uses three's FBXLoader (three is in the game's package.json; run `npm i three@0.180.0` in tools/chars if the copy in the repo is partial).
import fs from 'node:fs'; import path from 'node:path';
globalThis.self = globalThis;
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
const out = { clips: [] };
for (const f of process.argv.slice(3)) {
  const b = fs.readFileSync(f); const o = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
  let hipsY = null; o.traverse(n => { if (n.isBone && /Hips$/.test(n.name)) hipsY = n.position.y });
  for (const c of o.animations) {
    const tracks = {};
    for (const t of c.tracks) { const [bone, prop] = t.name.split('.'); if (prop !== 'quaternion' && !(prop === 'position' && /Hips$/.test(bone))) continue;
      (tracks[bone] ||= {})[prop === 'quaternion' ? 'r' : 't'] = { times: Array.from(t.times), values: Array.from(t.values, v => +v.toFixed(5)) } }
    out.clips.push({ name: path.basename(f, '.fbx'), duration: c.duration, hipsRestY: hipsY, tracks });
  }
  console.error(`${path.basename(f)}: ${c0(o)} s`);
}
function c0(o) { return o.animations[0].duration.toFixed(2) }
fs.writeFileSync(process.argv[2], JSON.stringify(out));
