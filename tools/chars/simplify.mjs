// Reduce a mesh part's triangle count, keeping UV seams intact (seams are open borders, which are locked).
// node simplify.mjs in.json out.bin   in.json: {pos:"file.f32", idx:"file.u32", ratio, error}
// Needs: npm i --no-save meshoptimizer@0.22  (not a game dependency)
import fs from 'node:fs';import{MeshoptSimplifier as S}from'meshoptimizer';
const a=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));await S.ready;
const rd=(f,T)=>{const b=fs.readFileSync(f);return new T(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))};const pos=rd(a.pos,Float32Array),idx=rd(a.idx,Uint32Array);
const tgt=Math.floor(idx.length*a.ratio/3)*3;
/* free: borders may move (far meshes; texture seams are still kept closed, the simplifier matches them by position) */
/* sloppy (shadow meshes): ignores topology and seams, for a mesh whose texture never shows */
const[out,err]=a.sloppy&&S.simplifySloppy?S.simplifySloppy(idx,pos,3,null,tgt,a.error):S.simplify(idx,pos,3,tgt,a.error,a.free?[]:['LockBorder']);
fs.writeFileSync(process.argv[3],Buffer.from(out.buffer,out.byteOffset,out.byteLength));console.error(`  ${idx.length/3} -> ${out.length/3} tris (err ${err.toFixed(4)})`);
