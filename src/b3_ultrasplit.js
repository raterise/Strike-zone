/* ================= Ultra: one small shader per material, and noise read from a texture =================
   The world shader handles every material, so each pixel drags the code for all of them along. For the maps in ULS.maps the
   Ultra map mesh is drawn with cut-down copies of the same source instead: the material number and the preset switches are
   constants, so the compiler drops everything that material never runs. The value noise is read from a texture the GPU fills
   once with the very same hash (one read instead of four sines), so every stain and crack stays where it was.
   Copies compile in the background; until one is ready (or if it fails) its triangles use the full shader. Other presets,
   other maps, characters, guns and props never come through here. */
const ULS={maps:{yard6:1},N:1024,off:false,mesh:null,ib:null,groups:[],progs:new Map(),rec:null,nz:undefined,
  par:gl.getExtension('KHR_parallel_shader_compile'),u32:gl.getExtension('OES_element_index_uint'),max:14};
/* effective material of a vertex: same decoding as the vertex shader (neon and wind codes) */
function ulsMat(m){if(m>99999.5)return 0;if(m>99.5)m-=Math.floor(m/100)*100;return Math.floor(m+.5)}
/* called by mkChunked with the final vertex order: index lists grouped by material, then by map square */
function ulsBuild(mesh,v){if(ULS.ib){gl.deleteBuffer(ULS.ib);ULS.ib=null}ULS.mesh=null;ULS.groups=[];
  if(ULS.off||!ULS.u32||!DERIV||!gUltra()||!ULS.maps[MAPID])return;
  const nt=mesh.n/3,mt=new Uint8Array(nt),area=new Map();
  for(let t=0;t<nt;t++){const o=t*30,m=mt[t]=ulsMat(v[o+9]),ax=v[o+10]-v[o],ay=v[o+11]-v[o+1],az=v[o+12]-v[o+2],bx=v[o+20]-v[o],by=v[o+21]-v[o+1],bz=v[o+22]-v[o+2];
    const far=Math.max(Math.abs(v[o]),Math.abs(v[o+2]))>90;area.set(m,(area.get(m)||0)+(far?0:Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)/2))}
  /* the materials that cover most of the map get their own shader; the rest share one. Decals (31) are cut out, so they go last */
  const big=[...area.keys()].filter(m=>m!==31).sort((a,b)=>area.get(b)-area.get(a)).slice(0,ULS.max),keys=[...big.sort((a,b)=>a-b),-1];if(area.has(31))keys.push(31);
  const slot=new Map(keys.map((k,i)=>[k,i])),cnt=keys.map(()=>0),of=t=>slot.has(mt[t])?slot.get(mt[t]):slot.get(-1);
  for(let t=0;t<nt;t++)cnt[of(t)]++;const pos=[];let s=0;for(const c of cnt){pos.push(s);s+=c}
  const idx=new Uint32Array(nt*3),groups=keys.map(k=>({k,r:[]})),at=pos.slice();
  mesh.chunks.forEach((c,ci)=>{const from=at.slice();for(let t=c.f/3,e=(c.f+c.c)/3;t<e;t++){const g=of(t),d=at[g]++*3;idx[d]=t*3;idx[d+1]=t*3+1;idx[d+2]=t*3+2}
    for(let g=0;g<groups.length;g++)if(at[g]>from[g])groups[g].r.push(ci,from[g]*3,(at[g]-from[g])*3)});
  ULS.ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ULS.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
  const rules=new Set(((TEXMAPS[texKey(MAPID)]||{}).r||[]).map(r=>r[0]));
  ulsNoise();for(const g of groups)if(g.r.length)g.p=ulsProg(g.k,g.k>=0&&!rules.has(g.k));
  ULS.groups=groups.filter(g=>g.r.length);ULS.mesh=mesh}
/* 1024x1024 lattice of the shader's own hash; each texel holds a cell's four corners. Filled by the GPU that will use it */
function ulsNoise(){if(ULS.nz!==undefined)return;ULS.nz=null;if(gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)<13)return;
  const N=ULS.N,fb0=gl.getParameter(gl.FRAMEBUFFER_BINDING),vp=gl.getParameter(gl.VIEWPORT),on=[gl.DEPTH_TEST,gl.CULL_FACE,gl.BLEND,gl.SCISSOR_TEST].filter(k=>gl.isEnabled(k)),au=gl.getParameter(gl.ACTIVE_TEXTURE),p0=gl.getParameter(gl.CURRENT_PROGRAM);
  const t=gl.createTexture(),fb=gl.createFramebuffer(),q=gl.createBuffer(),p=gl.createProgram();let ok=false;
  try{const f=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT);if(!f||f.precision<23)throw 'no highp';
    gl.attachShader(p,sh(gl.VERTEX_SHADER,'attribute vec2 aP;void main(){gl_Position=vec4(aP,0.,1.);}'));
    gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`precision highp float;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 w(vec2 i){i=mod(i,${N}.);return i-step(${N/2}.,i)*${N}.;}void main(){vec2 i=floor(gl_FragCoord.xy);gl_FragColor=vec4(h(w(i)),h(w(i+vec2(1.,0.))),h(w(i+vec2(0.,1.))),h(w(i+1.)));}`));
    gl.bindAttribLocation(p,A.P,'aP');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw gl.getProgramInfoLog(p);
    gl.activeTexture(gl.TEXTURE12);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const[k,x]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_2D,k,x);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw 'noise target';
    for(const k of on)gl.disable(k);gl.viewport(0,0,N,N);gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const ex=[A.N,A.C,A.M];for(const i of ex)gl.disableVertexAttribArray(i);gl.vertexAttribPointer(A.P,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);for(const i of ex)gl.enableVertexAttribArray(i);ok=true}
  catch(e){console.warn('Ultra noise texture off',e)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb0);gl.viewport(vp[0],vp[1],vp[2],vp[3]);for(const k of on)gl.enable(k);gl.activeTexture(au);gl.useProgram(p0);gl.deleteFramebuffer(fb);gl.deleteBuffer(q);gl.deleteProgram(p);
  if(ok)ULS.nz=t;else gl.deleteTexture(t)}
/* start compiling a copy (k: material, -1 = everything without its own); its status is only asked for once the driver says it's done */
function ulsProg(k,noRule){const id=k+(noRule?'n':'');let P=ULS.progs.get(id);if(P)return P;P={k,ready:false,bad:false};ULS.progs.set(id,P);
  let d='#define UVAR 1\n#define uUl 1.\n#define uMode 0.\n#define uEm 0.\n#define uDetail 1.\n#define uTherm 0.\n#define uHot 0.\n#define ISCH false\n#define MNSW 1\n#define uNzOn 0.\n#define uSmOn 0.\n#define ISDEC '+(k===31)+'\n';
  if(ULS.nz)d+='#define NTEX '+ULS.N+'.\n';if(noRule)d+='#define NORULE 1\n';if(k>=0)d+='#define vM '+k+'.\n';
  const src=FS.replace('//@VAR',()=>d).replace('//@MAT',()=>k>=0?'#define m '+k+'.':'');
  const mk=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o};
  P.p=gl.createProgram();P.vs=mk(gl.VERTEX_SHADER,VS);P.fs=mk(gl.FRAGMENT_SHADER,src);gl.attachShader(P.p,P.vs);gl.attachShader(P.p,P.fs);
  for(const[i,n]of[[A.P,'aP'],[A.N,'aN'],[A.C,'aC'],[A.M,'aM'],[AJ,'aJ'],[AW,'aW']])if(i>=0)gl.bindAttribLocation(P.p,i,n);gl.linkProgram(P.p);return P}
/* the full shader's uniform values are remembered as they are set (reading them back from the GPU would stall), then handed to each copy */
function ulsRecord(){if(ULS.rec)return;const rec=ULS.rec=new Map(),SZ={[gl.FLOAT]:1,[gl.FLOAT_VEC2]:2,[gl.FLOAT_VEC3]:3,[gl.FLOAT_VEC4]:4,[gl.FLOAT_MAT4]:16},skip=new Set(['uB','uSkin','uM','uTint','uPC']);
  for(let i=0,n=gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(prog,i),nm=a.name.replace('[0]',''),z=SZ[a.type];if(!z||skip.has(nm)||!U[nm])continue;
    const r={z,ty:a.type,d:new Float32Array(z*a.size),v:1};for(let j=0;j<a.size;j++){const x=gl.getUniform(prog,a.size>1?gl.getUniformLocation(prog,nm+'['+j+']'):U[nm]);r.d.set(typeof x==='number'?[x]:x,j*z)}rec.set(nm,r);U[nm]._r=r}
  const put=(r,a)=>{const d=r.d;let ch=false;for(let i=0,n=Math.min(a.length,d.length);i<n;i++){const x=Math.fround(a[i]);if(d[i]!==x){d[i]=x;ch=true}}if(ch)r.v++};
  for(const f of['uniform1f','uniform2f','uniform3f','uniform4f']){const o=gl[f].bind(gl);gl[f]=(l,...a)=>{if(l&&l._r)put(l._r,a);o(l,...a)}}
  for(const f of['uniform1fv','uniform2fv','uniform3fv','uniform4fv']){const o=gl[f].bind(gl);gl[f]=(l,a)=>{if(l&&l._r)put(l._r,a);o(l,a)}}
  {const o=gl.uniformMatrix4fv.bind(gl);gl.uniformMatrix4fv=(l,t,a)=>{if(l&&l._r)put(l._r,a);o(l,t,a)}}}
function ulsFinish(P){if(!gl.getProgramParameter(P.p,gl.LINK_STATUS)){P.bad=true;console.warn('Ultra shader copy '+P.k+' failed, using the full one',gl.getShaderInfoLog(P.fs),gl.getProgramInfoLog(P.p));gl.deleteProgram(P.p);return}
  gl.deleteShader(P.vs);gl.deleteShader(P.fs);gl.useProgram(P.p);P.u=[];
  const S1={uShS:0,uShD:1,uAO:2,uLT:3,uTA:6,uTN:7,uDec:5,uProp:8,uProp2:9,uCh:CHU,uChN:CHNU,uNz:12,uSkPat:13,uNzS:14,uNzM:15,uSkM:4};
  for(let i=0,n=gl.getProgramParameter(P.p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(P.p,i),nm=a.name.replace('[0]',''),l=gl.getUniformLocation(P.p,nm);
    if(nm in S1)gl.uniform1i(l,S1[nm]);else if(nm==='uM')gl.uniformMatrix4fv(l,false,I4);else if(nm==='uTint')gl.uniform3f(l,1,1,1);
    else{const r=ULS.rec.get(nm);if(r)P.u.push({l,r,v:0,n:r.z*a.size})}}
  P.ready=true}
function ulsUse(P){gl.useProgram(P.p);for(const u of P.u){const r=u.r;if(u.v===r.v)continue;u.v=r.v;const d=u.n===r.d.length?r.d:r.d.subarray(0,u.n);
  if(r.z===1)gl.uniform1fv(u.l,d);else if(r.z===2)gl.uniform2fv(u.l,d);else if(r.z===3)gl.uniform3fv(u.l,d);else if(r.z===4)gl.uniform4fv(u.l,d);else gl.uniformMatrix4fv(u.l,false,d)}}
/* draws the map; false = not for this mesh or view (thermal scope, other preset): the caller draws it the usual way */
function ulsDraw(m,vp){if(ULS.off||m!==ULS.mesh||!m||!gUltra()||(typeof thermalPass!=='undefined'&&thermalPass)||(PERF&&(PERF.noCull||PERF.noSplit)))return false;
  ulsRecord();let one=false;for(const g of ULS.groups){const P=g.p;if(P.ready||P.bad)continue;if(ULS.par?gl.getProgramParameter(P.p,ULS.par.COMPLETION_STATUS_KHR):!one){one=true;ulsFinish(P)}}
  const F=frustum(vp),vis=m.chunks.map(c=>boxVisible(F,c.mn,c.mx));for(const v of vis)if(v)CHUNKS_DRAWN++;
  gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.vertexAttribPointer(A.P,3,gl.FLOAT,false,40,0);gl.vertexAttribPointer(A.N,3,gl.FLOAT,false,40,12);gl.vertexAttribPointer(A.C,3,gl.FLOAT,false,40,24);gl.vertexAttribPointer(A.M,1,gl.FLOAT,false,40,36);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ULS.ib);
  for(const g of ULS.groups){let set=false,f=-1,n=0;const r=g.r,go=()=>{if(!n)return;if(!set){set=true;if(g.p.ready)ulsUse(g.p);else gl.useProgram(prog)}gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,f*4);n=0};
    /* neighbouring visible squares sit next to each other in the list: one draw call for the run */
    for(let i=0;i<r.length;i+=3){if(!vis[r[i]])continue;if(n&&f+n===r[i+1])n+=r[i+2];else{go();f=r[i+1];n=r[i+2]}}go()}
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);gl.useProgram(prog);return true}
