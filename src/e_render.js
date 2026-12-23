/* movement kick for the first-person camera: double jump = a quick push down and a nod as the thrusters fire, then
   back; dash = a roll away from the dash and the view trailing a few cm before it catches up. Snaps in, eases out.
   Off in ADS (scaled by 1-adsK). Returns the pitch offset; moves eye; sets camRoll */
let camRoll=0,speedWarp=[0,0,0];
function moveKick(p,eye){speedWarp=[0,0,0];const env=t=>t<0||t>.45?0:Math.sin(Math.min(1,t/.05)*Math.PI/2)*Math.exp(-t*8),k=1-(typeof adsK==='number'?adsK*.85:0);camRoll=0;
  if(p.dead)return 0;let pit=0;
  /* screen-edge speed warp: snaps in, fades over ~0.3 s */
  const wv=t=>t<0||t>.4?0:Math.min(1,t/.04)*Math.exp(-t*7);
  const dj=env(T-(p.djT??-9));if(dj){eye[1]-=.13*dj*k;pit-=.06*dj*k}{const w=wv(T-(p.djT??-9));if(w)speedWarp=[w*k,0,.6]}
  const da=env(T-(p.dashT??-9));if(da){const d=p.dashDir,yw=p.yaw;let ax=0,az=0;
    if(d==='l'||d==='r'){const sg=d==='l'?-1:1;camRoll=-sg*.08*da*k;ax=Math.cos(yw)*sg;az=-Math.sin(yw)*sg}else if(d==='f'||d==='b'){const sg=d==='f'?1:-1;pit-=.05*sg*da*k;ax=-Math.sin(yw)*sg;az=-Math.cos(yw)*sg}
    eye[0]-=ax*.12*da*k;eye[2]-=az*.12*da*k}
  {const w=wv(T-(p.dashT??-9));if(w){const d=p.dashDir;speedWarp=[w*k,d==='l'?-.8:d==='r'?.8:0,0]}}
  return pit}
/* ================= Meshes ================= */
const M={};
function buildMeshes(){let a;const P=[.3,.29,.24],P2=[.25,.24,.2],SH=[.36,.33,.27],SK=[.62,.5,.42],DK=[.11,.1,.09],BT=[.2,.15,.11],CV=[.36,.32,.24],OL=[.3,.32,.24],GL=[.5,.75,.85];
  /* leg: origin at the hip, extends down */
  a=[];box(a,0,-.47,0,.2,.47,.22,P);box(a,0,-.84,0,.18,.4,.2,P2);box(a,0,-.55,-.115,.16,.13,.045,DK);box(a,-.105,-.38,0,.02,.12,.12,P2);box(a,0,-.85,-.03,.21,.13,.31,BT);box(a,0,-.86,-.03,.22,.03,.32,DK);box(a,0,-.06,0,.21,.06,.23,DK);M.leg=mkVBO(a);
  /* torso: hips, shirt, shoulders, backpack, bedroll */
  a=[];box(a,0,.74,0,.42,.18,.26,P);box(a,0,.84,0,.44,.06,.28,DK);box(a,0,.9,0,.44,.48,.26,SH);box(a,0,1.36,0,.15,.1,.15,SK);
  for(const s of[-1,1]){box(a,s*.27,1.12,0,.14,.26,.22,SH);box(a,s*.29,1.27,0,.16,.06,.24,SH.map(v=>v*.85))}
  box(a,0,.92,.18,.36,.4,.13,CV);box(a,0,1.06,.25,.3,.16,.04,CV.map(v=>v*.85));box(a,0,.94,.25,.3,.08,.035,DK);for(const s of[-1,1])box(a,s*.13,.9,.13,.04,.45,.03,DK);
  box(a,0,1.34,.2,.42,.11,.11,[.3,.36,.28]);box(a,.2,.78,.12,.08,.14,.08,[.26,.3,.22]);M.torso=mkVBO(a);
  /* plate carrier: tinted with the player colour */
  a=[];box(a,0,.92,0,.48,.4,.32,[1,1,1]);box(a,0,1.31,0,.38,.05,.3,[.85,.85,.85]);for(const x of[-.13,0,.13]){box(a,x,.93,-.165,.11,.15,.05,[.8,.8,.8]);box(a,x,1.07,-.19,.1,.02,.01,[.6,.6,.6])}
  box(a,-.17,1.12,-.17,.08,.08,.04,[.75,.75,.75]);box(a,.2,1.2,-.12,.06,.13,.05,[.22,.22,.22]);box(a,.215,1.33,-.12,.012,.12,.012,[.15,.15,.15]);box(a,0,.95,.17,.44,.36,.02,[.9,.9,.9]);M.vest=mkVBO(a);
  /* head: balaclava, gas mask with filter, goggles, helmet with brim and mount */
  a=[];box(a,0,0,0,.27,.3,.28,[.24,.23,.2]);box(a,0,.13,-.142,.22,.08,.01,SK);box(a,0,-.03,-.15,.2,.15,.06,DK);box(a,0,-.01,-.2,.09,.09,.07,[.34,.33,.3]);box(a,0,.005,-.236,.07,.06,.005,DK);
  box(a,-.07,.12,-.16,.085,.07,.03,DK);box(a,.07,.12,-.16,.085,.07,.03,DK);box(a,-.07,.128,-.177,.065,.052,.005,GL);box(a,.07,.128,-.177,.065,.052,.005,GL);box(a,0,.13,0,.285,.03,.29,DK);
  box(a,0,.19,0,.33,.15,.35,OL);box(a,0,.18,0,.37,.035,.39,OL.map(v=>v*.85));box(a,0,.33,0,.26,.04,.28,OL);box(a,0,.25,-.18,.07,.06,.04,DK);for(const s of[-1,1])box(a,s*.17,.24,0,.02,.04,.14,DK);M.head=mkVBO(a);
  /* third-person arms holding the gun */
  a=[];box(a,.2,-.12,-.1,.12,.13,.22,SH);box(a,.15,-.1,-.3,.1,.1,.2,SH.map(v=>v*.9));box(a,.11,-.09,-.43,.095,.095,.08,DK);
  box(a,-.2,-.1,-.12,.12,.13,.24,SH);box(a,-.13,-.07,-.36,.1,.1,.24,SH.map(v=>v*.9));box(a,-.06,-.05,-.52,.095,.095,.08,DK);M.arms=mkVBO(a);
  for(const id in WEP){a=[];gunGeoV(a,id);{let zf=0,zb=0,yt=-1;for(let i=0;i<a.length;i+=10){zf=Math.min(zf,a[i+2]);zb=Math.max(zb,a[i+2]);if(a[i+2]<0&&a[i+2]>-.45)yt=Math.max(yt,a[i+1])}let ys=0,n=0;for(let i=0;i<a.length;i+=10)if(a[i+2]<zf+.06){ys+=a[i+1];n++}(window.GBB=window.GBB||{})[id]={zf,zb,yt,ym:n?ys/n:.02}}M['g_'+id]=mkVBO(a);a=[];magGeoV(a,id);M['m_'+id]=a.length?mkVBO(a):null}
  a=[];boxFlat(a,0,-.5,0,1,1,1,[1,1,1]);M.cube=mkVBO(a);
  {const K=[.12,.12,.13],G=[.3,.31,.3];a=[];for(let i=0;i<3;i++){const an=i/3*6.283;beam(a,[0,.95,0],[Math.sin(an)*.55,0,Math.cos(an)*.55],.05,K)}box(a,0,.85,0,.28,.16,.28,G);beam(a,[0,0,0],[0,.9,0],.06,K);M.turBase=mkVBO(a);
   a=[];box(a,0,-.12,0,.3,.26,.46,G);box(a,0,-.06,-.42,.07,.07,.5,K);box(a,0,-.06,-.7,.1,.1,.08,K);box(a,.17,-.12,.05,.06,.2,.22,[.2,.22,.18]);box(a,0,.13,.08,.16,.06,.16,K);M.turGun=mkVBO(a);
   const P=[.32,.33,.34],D=[.18,.18,.19];a=[];box(a,0,-.6,0,1.2,1.2,8,P);box(a,0,-.45,-4.4,.8,.8,1,P);box(a,0,-.2,-1.4,.7,.35,1.4,[.15,.2,.25]);box(a,0,-.35,0,11,.18,2,D);box(a,0,-.35,3.4,4,.14,1,D);box(a,0,.1,3.5,.18,1.4,1,D);for(const x of[-3,3])box(a,x,-.8,-.4,.6,.6,1.6,D);M.plane=mkVBO(a)}
  a=[];box(a,0,0,0,.42,.16,.3,[.24,.26,.2]);box(a,0,.16,-.03,.22,.04,.16,[.08,.08,.08]);box(a,-.08,.16,.09,.08,.03,.05,[.6,.1,.08]);for(const x of[-.12,0,.12])box(a,x,.03,.15,.06,.1,.02,[.5,.45,.3]);beam(a,[.15,.16,0],[.24,.42,.05],.012,[.1,.1,.1]);M.bomb=mkVBO(a);
  /* first-person hand: glove, wrist, cuff and sleeve */
  a=[];box(a,0,-.045,-.13,.09,.09,.1,[.15,.13,.11]);box(a,0,-.035,-.17,.095,.03,.03,[.12,.1,.09]);box(a,0,-.04,-.04,.08,.08,.06,SK);box(a,0,-.06,.01,.125,.12,.04,[.25,.24,.2]);box(a,0,-.06,.03,.12,.12,.2,SH);M.hand=mkVBO(a);
  a=[];boxFlat(a,0,-.5,0,1,1,1,[2,1.6,.8]);boxFlat(a,0,-.2,0,.4,.4,1.6,[2,1.8,1]);M.flash=mkVBO(a);if(typeof buildGuns2==='function')buildGuns2()}
/* variants reuse their class's base gun (so sights line up), recoloured and with their own parts */
const VAR={ar2:[1.3,1.18,.86],ar3:[.82,.88,1.05],smg2:[1.08,1.08,1.25],smg3:[1.32,1.16,.82],sg2:[.62,.62,.68],sg3:[1.18,1,.88],dmr2:[1.25,1.12,.84],snp2:[.8,1.02,.78]};
function tintFrom(a,i0,t){for(let i=i0;i<a.length;i+=10){const r=a[i+6],g=a[i+7],b=a[i+8];if(r+g+b>2.5)continue;a[i+6]=r*t[0];a[i+7]=g*t[1];a[i+8]=b*t[2]}}
function gunGeoV(a,id){const K=[.08,.08,.09],B=[.16,.16,.17],G=[.3,.3,.28],W=[.42,.3,.18];if(WEP[id].melee){(MELEE_GEO[id]||knifeGeo)(a);return}
  const i0=a.length;gunGeo(a,BASE(id));if(VAR[id])tintFrom(a,i0,VAR[id]);if(typeof GUN_EXTRA!=='undefined'&&GUN_EXTRA[id])GUN_EXTRA[id](a);
  if(id==='ar2'){box(a,0,.04,-.82,.034,.034,.18,G);box(a,0,.026,-.92,.06,.06,.1,K);box(a,0,-.06,.44,.07,.16,.05,K)}
  else if(id==='ar3'){box(a,0,-.12,-.34,.04,.12,.04,K);box(a,0,-.19,-.34,.05,.02,.06,K);for(const sx of[-1,1])box(a,sx*.042,.02,-.3,.006,.05,.22,[.55,.45,.2])}
  else if(id==='smg2'){box(a,0,.03,-.24,.05,.05,.04,K)}
  else if(id==='smg3'){box(a,0,.025,-.56,.07,.07,.26,K);for(let k=0;k<4;k++)box(a,0,.025,-.46-k*.06,.074,.074,.012,G)}
  else if(id==='sg2'){box(a,0,.07,.05,.04,.02,.2,K);box(a,.042,.0,-.1,.006,.05,.12,[.6,.12,.1])}
  else if(id==='sg3'){box(a,.045,.06,-.46,.04,.04,.6,G);box(a,.045,.01,-.4,.046,.046,.5,W);box(a,.02,-.005,-.42,.1,.072,.2,W)}
  else if(id==='dmr2'){box(a,0,.026,-.92,.062,.066,.07,K);box(a,0,-.12,-.42,.05,.1,.05,K)}
  else if(id==='snp2'){box(a,0,.03,-.86,.05,.05,.36,G);box(a,0,.02,-1.06,.09,.08,.12,K);for(const sx of[-1,1])beam(a,[sx*.03,-.03,-.62],[sx*.12,-.3,-.66],.02,K);box(a,0,-.04,.46,.07,.18,.04,K)}}
function knifeGeo(a){box(a,0,-.04,.04,.035,.05,.13,[.12,.11,.1]);for(let k=0;k<3;k++)box(a,0,-.043,.0+k*.04,.038,.054,.012,[.07,.07,.07]);box(a,0,-.06,-.03,.04,.09,.02,[.3,.3,.3]);
  box(a,0,-.035,-.2,.012,.045,.3,[.72,.74,.78]);box(a,0,-.012,-.2,.006,.012,.3,[.5,.52,.55]);beam(a,[0,-.035,-.35],[0,-.02,-.4],.012,[.72,.74,.78],.004)}
function magGeoV(a,id){if(WEP[id].melee)return;const B=[.16,.16,.17],K=[.08,.08,.09];
  if(id==='ar2'){box(a,0,-.15,-.07,.05,.16,.08,B);box(a,0,-.16,-.07,.056,.02,.086,K);return}
  if(id==='smg2'){box(a,0,-.3,-.06,.036,.32,.05,B);return}
  if(id==='sg2'){box(a,0,-.14,-.06,.05,.14,.09,B);box(a,0,-.15,-.06,.056,.02,.096,K);return}
  if(id==='sg3')return;if(id==='snp2'){box(a,0,-.1,-.06,.05,.1,.1,K);return}
  const i0=a.length;magGeo(a,BASE(id));if(VAR[id])tintFrom(a,i0,VAR[id])}
/* magazines are separate meshes so they can drop out during a reload */
function magGeo(a,id){const B=[.16,.16,.17],K=[.08,.08,.09],T=[.42,.36,.24];
  if(id==='ar'){beam(a,[0,.01,-.08],[0,-.13,-.06],.055,B);beam(a,[0,-.13,-.06],[0,-.23,-.01],.055,B);box(a,0,-.255,-.005,.06,.025,.07,K)}
  else if(id==='smg'){box(a,0,-.24,-.06,.038,.25,.055,B);box(a,0,-.255,-.06,.045,.02,.06,K)}
  else if(id==='dmr'){box(a,0,-.15,-.08,.05,.16,.09,T);box(a,0,-.16,-.08,.055,.02,.095,K)}
  else if(id==='pis'){box(a,0,-.165,.09,.04,.03,.055,K)}}
const SIGHT={ar:{y:.165,ret:1},smg:{y:.165,ret:1},sg:{y:.15},dmr:{y:.175,ret:1,scope:1},pis:{y:.108},kn:{y:.12}};const sightOf=id=>SIGHT[id]||SIGHT[BASE(id)];
function frameSight(a,z,cy,hw,hh,th,dp,c,bot){/* hollow rectangular window centred on (0,cy) */box(a,-hw-th/2,bot,z,th,cy+hh+th-bot,dp,c);box(a,hw+th/2,bot,z,th,cy+hh+th-bot,dp,c);box(a,0,cy+hh,z,hw*2+th*2,th,dp,c);box(a,0,bot,z,hw*2+th*2,cy-hh-bot,dp,c)}
function gunGeo(a,id){const B=[.16,.16,.17],G=[.3,.3,.28],W=[.42,.3,.18],K=[.08,.08,.09],RED=[2.6,.35,.2],T=[.42,.36,.24];
  const grip=(z,c)=>{beam(a,[0,-.01,z],[0,-.15,z+.045],.05,c||B);box(a,0,-.04,z-.075,.012,.012,.09,K);box(a,0,-.06,z-.06,.008,.035,.008,K)};
  if(id==='ar'){box(a,0,0,0,.065,.06,.3,B);box(a,0,.06,-.03,.07,.045,.4,G);box(a,.0355,.07,-.02,.003,.025,.07,K);box(a,0,.09,.16,.05,.012,.025,K);
    box(a,0,.005,-.36,.078,.09,.3,B);for(let k=0;k<4;k++)for(const sx of[-1,1])box(a,sx*.04,.035,-.25-k*.06,.003,.025,.035,K);box(a,0,.095,-.36,.03,.012,.3,K);for(let k=0;k<8;k++)box(a,0,.107,-.24-k*.035,.03,.006,.012,K);
    box(a,0,.04,-.62,.03,.03,.22,G);box(a,0,.028,-.76,.048,.054,.08,K);box(a,0,.05,-.5,.012,.05,.012,G);grip(.1);
    box(a,0,.03,.22,.036,.036,.16,K);box(a,0,-.02,.33,.06,.1,.18,B);box(a,0,.06,.31,.04,.03,.12,B);box(a,0,-.05,.42,.066,.14,.02,K);box(a,0,-.1,.36,.012,.012,.012,G)}
  else if(id==='smg'){box(a,0,0,0,.07,.11,.36,B);box(a,0,.03,-.26,.054,.054,.16,G);for(let k=0;k<3;k++)for(const sx of[-1,1])box(a,sx*.028,.045,-.21-k*.045,.003,.02,.02,K);
    box(a,0,.025,-.4,.04,.04,.12,K);box(a,0,-.1,-.2,.035,.1,.035,B);grip(.07);box(a,.036,.05,-.06,.003,.03,.08,K);box(a,-.04,.07,-.1,.015,.015,.04,G);
    for(const y of[.02,-.06])beam(a,[0,y,.18],[0,y,.38],.016,K);box(a,0,-.1,.37,.05,.15,.02,K)}
  else if(id==='sg'){box(a,0,0,0,.075,.1,.32,K);box(a,0,.06,-.46,.04,.04,.6,G);box(a,0,.01,-.4,.046,.046,.5,K);box(a,0,-.005,-.42,.072,.072,.2,W);for(let k=0;k<4;k++)box(a,0,-.006,-.35-k*.045,.074,.074,.01,W.map(v=>v*.7));
    box(a,0,.005,-.66,.05,.05,.02,G);box(a,.038,.04,-.02,.003,.035,.1,G);grip(.1,W);box(a,0,-.04,.27,.06,.11,.22,W);box(a,0,-.06,.385,.066,.14,.02,K);
    for(let k=0;k<4;k++)box(a,-.04,.0,-.06+k*.035,.012,.03,.022,[.6,.12,.1])}
  else if(id==='dmr'){box(a,0,0,-.05,.07,.1,.4,G);box(a,0,.01,-.42,.075,.08,.34,B);for(let k=0;k<5;k++)for(const sx of[-1,1])box(a,sx*.038,.03,-.3-k*.05,.003,.03,.025,K);
    box(a,0,.04,-.7,.03,.03,.3,G);box(a,0,.026,-.87,.052,.058,.09,K);for(const sx of[-1,1])box(a,sx*.027,.045,-.87,.004,.02,.05,[.02,.02,.02]);for(const sx of[-1,1])beam(a,[sx*.02,-.02,-.55],[sx*.02,-.02,-.3],.016,K);
    grip(.08);box(a,0,-.03,.3,.06,.12,.26,G);box(a,0,.09,.3,.05,.03,.18,B);box(a,0,-.05,.43,.066,.15,.02,K);box(a,.036,.06,-.02,.003,.02,.07,K);
    for(const z of[-.12,.1])box(a,0,.1,z,.03,.05,.03,K);box(a,0,.15,-.02,.05,.05,.38,K);box(a,0,.137,-.24,.076,.076,.08,K);box(a,0,.142,.2,.066,.066,.08,K);box(a,0,.142,-.282,.06,.066,.004,[.25,.4,.55]);box(a,.033,.165,-.02,.02,.02,.03,K);box(a,0,.2,-.02,.022,.02,.022,K)}
  else{box(a,0,.035,0,.05,.055,.22,[.22,.22,.23]);box(a,0,0,0,.048,.035,.2,B);beam(a,[0,0,.06],[0,-.14,.09],.048,B);box(a,0,-.035,-.02,.01,.01,.06,K);box(a,0,-.04,-.01,.007,.03,.007,K);
    for(let k=0;k<4;k++)for(const sx of[-1,1])box(a,sx*.0255,.05,.06+k*.012,.002,.035,.005,K);box(a,0,.05,-.112,.02,.02,.005,K);box(a,.026,.06,-.01,.002,.02,.05,K)}
  /* sights (unchanged so aiming lines up) */
  if(id==='ar'){box(a,0,.1,.06,.05,.012,.1,K);frameSight(a,.06,.165,.034,.038,.009,.03,K,.112);box(a,0,.162,.06,.0065,.0065,.004,RED)}
  else if(id==='smg'){box(a,0,.11,.02,.07,.012,.12,K);frameSight(a,.02,.165,.045,.03,.011,.07,K,.122);for(let k=0;k<14;k++){const t=k/14*6.283;box(a,Math.cos(t)*.0135,.165+Math.sin(t)*.0135-.00175,.02,.0035,.0035,.003,RED)}box(a,0,.1635,.02,.003,.003,.003,RED)}
  else if(id==='sg'){frameSight(a,-.02,.15,.03,.026,.007,.012,K,.1);box(a,0,.09,-.72,.009,.054,.009,K);box(a,0,.144,-.72,.012,.012,.012,[.5,2.4,.6])}
  else if(id==='pis'){for(const x of[-.017,.017])box(a,x,.09,.09,.013,.018,.014,K);box(a,0,.09,-.095,.008,.018,.008,K);box(a,0,.1,-.1,.005,.005,.002,[1.6,1.6,1.3])}}
/* ================= Camera & render ================= */
let VP=null,camE=[0,0,0],camY=0,camP=0,projV=null,specP=null;
const SKY=[.62,.5,.4],FOG=[.58,.48,.39],LIGHT={sun:[1.2,.95,.7],amb:[.46,.45,.48],fd:.0068};
const ENVS={aegean:{sky:[.5,.68,.9],fog:[.66,.77,.9],sun:[1.28,1.2,1.04],amb:[.5,.55,.64],fd:.0022,zen:[.22,.45,.84],halo:[.95,.9,.8],cloud:1,bloom:.16},def:{sky:[.62,.5,.4],fog:[.58,.48,.39],sun:[1.2,.95,.7],amb:[.46,.45,.48],fd:.0068},ashfall:{sky:[.62,.5,.4],fog:[.58,.48,.39],sun:[1.2,.95,.7],amb:[.46,.45,.48],fd:.0068,bounce:.5,lightK:0},neon:{sky:[.06,.05,.11],fog:[.11,.08,.18],sun:[.55,.56,.82],amb:[.66,.6,.86],fd:.01,exp:1.2,lightK:2.1,spawnLamps:1,signs:1}};
/* Ultra can give a map its own time of day (ENVS[id+'_u']) */
function envOf(id){return(gUltra()&&ENVS[id+'_u'])||ENVS[id]||ENVS.def}
function applyEnv(id){const E=envOf(id);setSunDir(E.sunDir);SKY.splice(0,3,...E.sky);FOG.splice(0,3,...E.fog);LIGHT.sun=E.sun;LIGHT.amb=E.amb;LIGHT.fd=E.fd;LIGHT.zen=E.zen||null;LIGHT.halo=E.halo||null;LIGHT.cloud=E.cloud||0;LIGHT.bloom=E.bloom!=null?E.bloom:null;LIGHT.exp=E.exp||1;LIGHT.aa=E.aa||0;LIGHT.shaft=E.shaft!=null?E.shaft:null;LIGHT.ssao=E.ssao!=null?E.ssao:null}
function setWorld(vp,eye){gl.uniformMatrix4fv(U.uVP,false,vp);if(typeof TEXA!=='undefined'){/* surface textures: High only (Medium keeps the cheaper procedural surfaces and never downloads them), and not in the thermal view, which recolours everything */const hi=gHi(),tk=texKey(MAPID);if(hi)texLoad(tk);gl.uniform1f(U.uTex,hi&&!thermalPass&&TEXA.ready&&TEXA.map===tk?1:0)}gl.uniform3fv(U.uCam,eye);gl.uniform3fv(U.uSun,SUN_ALT?SUN:[.45,.62,.64].map(v=>v/1.01));{const xk=FX.on?1:(LIGHT.exp||1);gl.uniform3fv(U.uSunC,LIGHT.sun.map(v=>v*xk));gl.uniform3fv(U.uAmb,LIGHT.amb.map(v=>v*xk))}gl.uniform3fv(U.uFog,FOG);gl.uniform3fv(U.uHalo,LIGHT.halo||[.9,.62,.38]);gl.uniform1f(U.uFogD,LIGHT.fd);gl.uniform1f(U.uTherm,typeof thermalPass!=='undefined'&&thermalPass?1:0);gl.uniform1f(U.uHot,0);gl.uniform1f(U.uEm,0);gl.uniform1f(U.uMode,0);gl.uniform1f(U.uDetail,S.gfx==='low'?0:1);
  /* point lights, up to 6 a frame (each is a per-pixel loop): fires (all presets; Low the 3 nearest) and, on Neon on Medium and High, the signs (reflections only).
     Fire glow is ~2% at 28 m. The last light picked fades out as it nears the next one in line, so nothing pops. */
  const rt=performance.now()/1000,fl=new Float32Array(24),fc=new Float32Array(24),lo=S.gfx==='low',FIREC=[1,.55,.22];
  const cand=FIRES.map(f=>({p:[f[0],f[1]+.3,f[2]],c:FIREC,w:1.5*(.8+.12*Math.sin(rt*17+f[0])+.08*Math.sin(rt*41+f[2]))}));
  if(!lo&&MAPID==='neon'&&typeof NEONL!=='undefined')for(const q of NEONL)cand.push(q);
  for(const q of cand)q.d=Math.hypot(q.p[0]-eye[0],q.p[2]-eye[2]);
  const nmax=lo?3:S.gfx==='medium'&&!FIRES.length?3:6,/* Medium: 3 reflections */fs=cand.filter(q=>q.d<28).sort((x,y)=>x.d-y.d),cut=fs.length>nmax?fs[nmax].d:28,use=fs.slice(0,nmax).sort((x,y)=>(y.c===FIREC)-(x.c===FIREC));/* fires first */
  use.forEach((q,i)=>{fl[i*4]=q.p[0];fl[i*4+1]=q.p[1];fl[i*4+2]=q.p[2];fl[i*4+3]=q.w*Math.min(1,(cut-q.d)/4);fc[i*4]=q.c[0];fc[i*4+1]=q.c[1];fc[i*4+2]=q.c[2]});
  gl.uniform4fv(U.uFL,fl);gl.uniform4fv(U.uFC,fc);gl.uniform1f(U.uNF,use.length);gl.uniform1f(U.uNFd,use.filter(q=>q.c===FIREC).length);gl.uniform1f(U.uFireOn,1);gl.uniform1f(U.uWet,!lo&&MAPID==='neon'?1:0);lightTexBind()}
/* ---------- the gun's light: the map's sun and ambient, the sun dimmed when the eye is out of the sun (indoors, in shade),
   and the baked local light (neon, indoor bounce) at the player. Smoothed so walking in and out of shade fades. ---------- */
let GUN_VIS=1,GUN_LOC=[0,0,0],GUNL=null;
function gunLight(){const e=me?[me.x,me.y+1.5,me.z]:[0,1.5,0],sd=SUN_ALT?SUN:[.45,.62,.64],L=Math.hypot(...sd),d=sd.map(v=>v/L);
  const vis=rayWorld(e,d,80).t>=80?1:0;GUN_VIS+=(vis-GUN_VIS)*.12;const lo=typeof lightAt==='function'?lightAt(e[0],e[1],e[2]):[0,0,0];
  const lm=(lo[0]+lo[1]+lo[2])/3*1.3,lq=lm>0?Math.min(1,.55/lm)*1.3:1;for(let c=0;c<3;c++)GUN_LOC[c]+=(lo[c]*lq-GUN_LOC[c])*.15;const sk=.3+.7*GUN_VIS;
  return{sun:LIGHT.sun.map(v=>v*sk),amb:LIGHT.amb.map((v,c)=>v*(.85+.15*GUN_VIS)+GUN_LOC[c]),vis:GUN_VIS}}
/* ---------- atmosphere: soft camera-facing particles batched into one buffer per colour ---------- */
const pbuf=gl.createBuffer();let ASH=null,ASHF=null,RAINF=null;
/* particle and tracer vertices go into reusable buffers (cleared each pass) instead of fresh lists every frame: Ashfall
   alone wrote about 78,000 numbers a frame into throwaway arrays, which the browser then had to clean up */
const PB={};function pbGet(k){const b=PB[k]||(PB[k]={f:new Float32Array(6000),n:0});b.n=0;return b}
function pbPush(b,x,y,z,nx,ny,nz,u,v,a){if(b.n+10>b.f.length){const g=new Float32Array(b.f.length*2);g.set(b.f);b.f=g}const f=b.f,n=b.n;f[n]=x;f[n+1]=y;f[n+2]=z;f[n+3]=nx;f[n+4]=ny;f[n+5]=nz;f[n+6]=u;f[n+7]=v;f[n+8]=a;f[n+9]=0;b.n=n+10}
function partPass(eye,yaw,pitch){const rt=performance.now()/1000,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),f=[-sy*cp,sp,-cy*cp],r=[cy,0,-sy],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
  const put=(arr,x,y,z,s,al,ang)=>{const ca=Math.cos(ang||0)*s,sa=Math.sin(ang||0)*s,R1=[r[0]*ca+u[0]*sa,r[1]*ca+u[1]*sa,r[2]*ca+u[2]*sa],U1=[u[0]*ca-r[0]*sa,u[1]*ca-r[1]*sa,u[2]*ca-r[2]*sa];
    const v=(i,j)=>{pbPush(arr,x+R1[0]*i+U1[0]*j,y+R1[1]*i+U1[1]*j,z+R1[2]*i+U1[2]*j,-f[0],-f[1],-f[2],(i+1)/2,(j+1)/2,al)};v(-1,-1);v(1,-1);v(1,1);v(-1,-1);v(1,1);v(-1,1)};
  const smoke=pbGet('smoke'),ash=pbGet('ash');
  for(const q of SMOKE){const dx=q.x-eye[0],dz=q.z-eye[2];if(q.h<20&&dx*dx+dz*dz>90*90)continue;for(let i=0;i<q.n;i++){const ag=(rt*q.r+i/q.n)%1,wind=ag*q.h*.35;
    put(smoke,q.x+wind+Math.sin(i*7.3+rt*.3)*q.s*.25,q.y+ag*q.h,q.z+wind*.4+Math.cos(i*3.1)*q.s*.2,q.s*(.35+ag*1.1),Math.min(1,ag*6)*(1-ag)*.62,i*1.7+rt*.1*(i%2?1:-1))}}
  const ash2=pbGet('ash2'),emb=pbGet('emb'),rain=pbGet('rain'),splash=pbGet('splash'),lo=S.gfx==='low',particleStep=lo?3:S.gfx==='medium'?2:1;
  if(MAPID==='ashfall'){/* Ashfall: it is always raining ash - light and dark flakes drifting on the wind, a few embers */
    if(!ASHF){ASHF=[];for(let i=0;i<1300;i++)ASHF.push([Math.random()*48,Math.random()*22,Math.random()*48,Math.random()*6.28,.05+Math.random()*.08,.55+Math.random()*.55,Math.random()])}
    const W=48,Hh=22;
    for(let ai=0;ai<ASHF.length;ai+=particleStep){const a=ASHF[ai],fall=rt*a[5],fl=Math.sin(rt*(1.2+a[6])+a[3]);
      const x=eye[0]+((a[0]+rt*.9+fl*.35-eye[0])%W+W*1.5)%W-W/2,y=eye[1]+((a[1]-fall-eye[1]+Hh/2)%Hh+Hh)%Hh-Hh/2,z=eye[2]+((a[2]+rt*.3+Math.cos(rt*.8+a[3])*.4-eye[2])%W+W*1.5)%W-W/2;
      if(y<0)continue;const d2=(x-eye[0])**2+(z-eye[2])**2+(y-eye[1])**2;if(d2<.7)continue;
      if(ai%37===0){if(!lo)put(emb,x,y,z,a[4]*.45,.55+.45*Math.sin(rt*9+ai),a[3])}else put(a[6]<.45?ash2:ash,x,y,z,a[4],.7+.25*a[6],a[3]+rt*(.5+a[6]))}}
  else if(MAPID==='neon'&&!lo&&typeof RAINR!=='undefined'&&RAINR){/* Neon: rain (Medium and High). Streaks fall in a box that follows the eye; a drop is
       drawn only above the highest surface in its 50 cm cell (RAINR), so it stops at canopies, signs and floors above. Small splashes on open street. */
    if(!RAINF){RAINF=[];for(let i=0;i<3600;i++)RAINF.push([Math.random()*26,Math.random()*16,Math.random()*26,10+Math.random()*4,Math.random()])}
    const W=26,Hh=16,R=RAINR,wx=-1.8,wz=.6;/* storm: heavy, wind-driven */
    for(let ai=0;ai<RAINF.length;ai+=particleStep){const a=RAINF[ai],x=eye[0]+((a[0]+rt*wx-eye[0])%W+W*1.5)%W-W/2,z=eye[2]+((a[2]+rt*wz-eye[2])%W+W*1.5)%W-W/2,
        y=eye[1]+((a[1]-rt*a[3]-eye[1]+Hh*.35)%Hh+Hh)%Hh-Hh*.35,L=.5+a[4]*.35,yb=y-L;
      if(yb<rainH(x,z))continue;const dx=x-eye[0],dz=z-eye[2],d2=dx*dx+dz*dz+(y-eye[1])**2;if(d2<.5)continue;
      const B=[x-wx*L/a[3],yb,z-wz*L/a[3]],A=[x,y,z],m=[(A[0]+B[0])/2-eye[0],(A[1]+B[1])/2-eye[1],(A[2]+B[2])/2-eye[2]],d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]];
      let sd=[d[1]*m[2]-d[2]*m[1],d[2]*m[0]-d[0]*m[2],d[0]*m[1]-d[1]*m[0]];const sl=Math.hypot(...sd);if(sl<1e-6)continue;const w=.008+Math.sqrt(d2)*.0009;sd=sd.map(v=>v/sl*w);
      const al=.36*Math.min(1,d2/4)*(1-Math.min(1,d2/(12*12))*.6)*(1+(typeof STORM!=='undefined'?STORM.f*1.5:0));/* lit up by the lightning */
      const v=(P,k,side)=>pbPush(rain,P[0]+sd[0]*side,P[1]+sd[1]*side,P[2]+sd[2]*side,0,1,0,k,(side+1)/2,al);v(A,0,-1);v(B,1,-1);v(B,1,1);v(A,0,-1);v(B,1,1);v(A,0,1)}
    /* splashes: each slot flashes for a moment at a spot that changes every cycle, only on open street */
    for(let i=0;i<(lo?0:S.gfx==='medium'?90:180);i++){const per=.42+(i%7)*.05,cyc=Math.floor((rt+i*.137)/per),ph=((rt+i*.137)/per)%1,h1=Math.sin(i*12.9898+cyc*78.233)*43758.5453,h2=Math.sin(i*39.346+cyc*11.135)*24634.6345;
      const x=eye[0]+((h1-Math.floor(h1))-.5)*22,z=eye[2]+((h2-Math.floor(h2))-.5)*22,gh=rainH(x,z);if(gh>.3||ph>.35)continue;
      put(splash,x,gh+.04+ph*.06,z,.05+ph*.12,(1-ph/.35)*.45,i)}}
  else if(MAPID!=='aegean'&&MAPID!=='yard'){if(!ASH){ASH=[];for(let i=0;i<220;i++)ASH.push([Math.random()*36,Math.random()*16,Math.random()*36,Math.random()*6.28,.025+Math.random()*.035])}
  for(let ai=0;ai<ASH.length;ai+=particleStep){const a=ASH[ai];const W=36,x=eye[0]+((a[0]+rt*.7-eye[0])%W+W*1.5)%W-W/2,y=eye[1]+((a[1]-rt*.55-eye[1]+8)%16+16)%16-8,z=eye[2]+((a[2]+rt*.25+Math.sin(rt*.6+a[3])*.6-eye[2])%W+W*1.5)%W-W/2;
    if(y<0)continue;/* Ultra Saltworks: a few faint motes of dust, not white flecks (they read as dots on the textures and stars in the sky) */if(MAPID==='saltworks'&&gUltra()){if(ai%4)continue;put(ash,x,y,z,a[4]*.8,.22,a[3]+rt);continue}put(ash,x,y,z,a[4],.85,a[3]+rt)}if(MAPID==='saltworks'&&gUltra())swDust(put,ash,rt,eye)}
  if(typeof smokeFill==='function')smokeFill(put,ash,rt);
  const fxL=typeof fxFill==='function'?fxFill(put,pbGet,eye):[];/* hit, impact, muzzle and explosion puffs (d40_fx.js): [buffer, colour] pairs */
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.uniform1f(U.uMode,1);gl.uniform3fv(U.uTint,[1,1,1]);gl.uniformMatrix4fv(U.uM,false,I4);
  for(const[arr,col]of[[smoke,[.2,.19,.18]],[ash,[.78,.75,.72]],[ash2,[.26,.25,.24]],[emb,[4.5,1.8,.5]],...fxL]){if(!arr.n)continue;gl.uniform3fv(U.uPC,col);gl.bindBuffer(gl.ARRAY_BUFFER,pbuf);gl.bufferData(gl.ARRAY_BUFFER,arr.f.subarray(0,arr.n),gl.DYNAMIC_DRAW);draw({b:pbuf,n:arr.n/10})}
  if(rain.n){gl.uniform1f(U.uMode,2);gl.uniform3fv(U.uPC,[.62,.66,.86]);gl.bindBuffer(gl.ARRAY_BUFFER,pbuf);gl.bufferData(gl.ARRAY_BUFFER,rain.f.subarray(0,rain.n),gl.DYNAMIC_DRAW);draw({b:pbuf,n:rain.n/10});gl.uniform1f(U.uMode,1)}
  if(typeof STORM!=='undefined'&&STORM.bolt&&MAPID==='neon'){/* lightning bolt: bright strips facing the eye; it flickers with the flash */
    const bo=pbGet('bolt'),fa=Math.min(1,STORM.f*1.3);for(const[A,B,wk]of STORM.bolt.segs){const d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],m=[(A[0]+B[0])/2-eye[0],(A[1]+B[1])/2-eye[1],(A[2]+B[2])/2-eye[2]];
      let sd=[d[1]*m[2]-d[2]*m[1],d[2]*m[0]-d[0]*m[2],d[0]*m[1]-d[1]*m[0]];const sl=Math.hypot(...sd);if(sl<1e-6)continue;sd=sd.map(v=>v/sl*3*wk);const al=fa*wk;
      const v=(P,k,side)=>pbPush(bo,P[0]+sd[0]*side,P[1]+sd[1]*side,P[2]+sd[2]*side,0,1,0,k,(side+1)/2,al);v(A,0,-1);v(B,1,-1);v(B,1,1);v(A,0,-1);v(B,1,1);v(A,0,1)}
    if(bo.n){gl.uniform1f(U.uMode,2);gl.uniform3fv(U.uPC,[3.4,3.4,4.4]);gl.bindBuffer(gl.ARRAY_BUFFER,pbuf);gl.bufferData(gl.ARRAY_BUFFER,bo.f.subarray(0,bo.n),gl.DYNAMIC_DRAW);draw({b:pbuf,n:bo.n/10});gl.uniform1f(U.uMode,1)}}
  if(splash.n){gl.uniform3fv(U.uPC,[.7,.74,.95]);gl.bindBuffer(gl.ARRAY_BUFFER,pbuf);gl.bufferData(gl.ARRAY_BUFFER,splash.f.subarray(0,splash.n),gl.DYNAMIC_DRAW);draw({b:pbuf,n:splash.n/10})}
  /* bullet tracers: drawn in the world with depth testing so walls hide them */
  const tr=pbGet('tr'),hv=typeof heavyTracersBegin==='function'?heavyTracersBegin(pbGet):null;for(const t of tracers){if(hv&&hv.take(t,eye))continue;const A=t.a,B=t.b,d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],m=[(A[0]+B[0])/2-eye[0],(A[1]+B[1])/2-eye[1],(A[2]+B[2])/2-eye[2]];
    let sd=[d[1]*m[2]-d[2]*m[1],d[2]*m[0]-d[0]*m[2],d[0]*m[1]-d[1]*m[0]];const sl=Math.hypot(...sd);if(sl<1e-6)continue;const w=.035;sd=sd.map(v=>v/sl*w);const al=Math.min(1,t.t*14);
    const v=(P,k,side)=>pbPush(tr,P[0]+sd[0]*side,P[1]+sd[1]*side,P[2]+sd[2]*side,0,1,0,k,(side+1)/2,al);v(A,0,-1);v(B,1,-1);v(B,1,1);v(A,0,-1);v(B,1,1);v(A,0,1)}
  if(tr.n){gl.uniform1f(U.uMode,2);gl.uniform3fv(U.uPC,[1,.86,.55]);gl.bindBuffer(gl.ARRAY_BUFFER,pbuf);gl.bufferData(gl.ARRAY_BUFFER,tr.f.subarray(0,tr.n),gl.DYNAMIC_DRAW);draw({b:pbuf,n:tr.n/10})}
  if(hv)hv.draw();
  gl.uniform1f(U.uMode,0);gl.depthMask(true);gl.enable(gl.CULL_FACE);gl.disable(gl.BLEND)}
function drawChar(p){const dead=p.dead,x=p.x,y=p.y,z=p.z,yaw=p.yaw,cr=p.crouch&&!dead&&!p.prone?.32:0,sp=Math.hypot(p.vx,p.vz),ph=(p.walk=(p.walk||0)+sp*.016*1.6),sw=dead?0:Math.sin(ph)*Math.min(1,sp/4)*.6;
  const hot=thermalPass&&me&&p!==me&&foe(me,p)&&!dead;if(hot)gl.uniform1f(U.uEm,1);if(!(FX.dU&&U.uM===FX.dU.uM))gl.uniform1f(U.uHot,hot?1:0);/* not in the shadow pass: its shader has no such value */const rx=dead?-1.45:0,by=y-cr,pr=hot?9:!dead&&p.prot>T?1.35+.35*Math.sin(performance.now()/70):1,W1=[pr,pr,pr*1.15];gl.uniform3fv(U.uTint,W1);
  /* prone: the whole body tips forward onto the ground about a point near the hips, centred on the player; head and arms
     tip back up so they look and aim forward */
  const pn=p.prone&&!dead,PR=pn?mul(modelM(x-Math.sin(yaw)*-.85,y+.2,z-Math.cos(yaw)*-.85,yaw,-1.45,1),mul(modelM(0,0,0,-yaw,0,1),modelM(-x,-y,-z,0,0,1))):null;
  const base=(px,py,pz,ry2,rx2)=>pn?mul(PR,modelM(px,py,pz,ry2,(rx2||0)+(py>y+1.1?1.45:0))):modelM(px,py,pz,ry2,rx2);
  const om=opMesh(opOf(p));if(om){if(dead){gl.uniformMatrix4fv(U.uM,false,modelM(x,y+.25,z,yaw,-1.5));draw(om.torso);gl.uniform3fv(U.uTint,p.col);draw(om.band);return}
    const co=Math.cos(yaw),si=Math.sin(yaw);for(const s of[-1,1]){const lx=x+s*.13*co,lz=z-s*.13*si;gl.uniformMatrix4fv(U.uM,false,base(lx,by+.85,lz,yaw,s*sw));draw(om.leg)}
    gl.uniformMatrix4fv(U.uM,false,base(x,by,z,yaw,0));draw(om.torso);gl.uniform3fv(U.uTint,pr>1?p.col.map(v=>v*pr):p.col);draw(om.band);gl.uniform3fv(U.uTint,W1);
    if(om.head){gl.uniformMatrix4fv(U.uM,false,base(x,by+1.42,z,yaw,p.pitch*.6));draw(om.head)}
    const up=base(x,by+1.24,z,yaw,p.pitch);gl.uniformMatrix4fv(U.uM,false,up);draw(om.arms);
    const gw=mul(up,modelM(.05,-.02,-.42,0,0));gl.uniformMatrix4fv(U.uM,false,gw);draw(gunMeshFor(curW(p)));draw(magMeshFor(curW(p)));drawAtts(curW(p),gw);if(WS(curW(p)).akimbo){const gw2=mul(up,modelM(-.22,-.02,-.4,0,0));gl.uniformMatrix4fv(U.uM,false,gw2);draw(gunMeshFor(curW(p)));const mm2=magMeshFor(curW(p));if(mm2)draw(mm2)};return}
  if(dead){const m=modelM(x,y+.25,z,yaw,-1.5);gl.uniformMatrix4fv(U.uM,false,m);draw(M.torso);gl.uniform3fv(U.uTint,p.col);draw(M.vest);return}
  const co=Math.cos(yaw),si=Math.sin(yaw);for(const s of[-1,1]){const lx=x+s*.13*co,lz=z-s*.13*si;gl.uniformMatrix4fv(U.uM,false,base(lx,by+.85,lz,yaw,s*sw));draw(M.leg)}
  gl.uniformMatrix4fv(U.uM,false,base(x,by,z,yaw,0));draw(M.torso);gl.uniform3fv(U.uTint,pr>1?p.col.map(v=>v*pr):p.col);draw(M.vest);gl.uniform3fv(U.uTint,W1);
  gl.uniformMatrix4fv(U.uM,false,base(x,by+1.42,z,yaw,p.pitch*.6));draw(M.head);
  const up=base(x,by+1.24,z,yaw,p.pitch);gl.uniformMatrix4fv(U.uM,false,up);draw(M.arms);
  const gw=mul(up,modelM(.05,-.02,-.42,0,0));gl.uniformMatrix4fv(U.uM,false,gw);draw(gunMeshFor(curW(p)));draw(magMeshFor(curW(p)));drawAtts(curW(p),gw);if(WS(curW(p)).akimbo){const gw2=mul(up,modelM(-.22,-.02,-.4,0,0));gl.uniformMatrix4fv(U.uM,false,gw2);draw(gunMeshFor(curW(p)));const mm2=magMeshFor(curW(p));if(mm2)draw(mm2)}}
function worldPass(vpX,eye,yaw,pitch,sv){
  setWorld(vpX,eye);gl.uniform3fv(U.uTint,[1,1,1]);gl.uniformMatrix4fv(U.uM,false,I4);if(FX.on)gl.uniform1f(U.uAOOn,1);{const zp=ZP&&!(PERF&&PERF.noPrepass);if(zp){gl.useProgram(ZP.p);gl.uniformMatrix4fv(ZP.vp,false,vpX);gl.uniformMatrix4fv(ZP.m,false,I4);if(ZP.wt&&typeof ALWT!=='undefined')gl.uniform2fv(ZP.wt,ALWT);gl.colorMask(false,false,false,false);drawCulled(staticMesh,vpX);gl.colorMask(true,true,true,true);gl.useProgram(prog);gl.depthFunc(gl.LEQUAL)}if(!ulsDraw(staticMesh,vpX))drawCulled(staticMesh,vpX);if(zp)gl.depthFunc(gl.LESS)}if(typeof drawDetail==='function')drawDetail(vpX,eye,false);gl.uniform1f(U.uAOOn,0);if(SKY_LATE){if(PERF)PERF.mark('sky');skyNow();setWorld(vpX,eye);gl.uniform3fv(U.uTint,[1,1,1]);gl.uniformMatrix4fv(U.uM,false,I4);if(PERF)PERF.mark('world')}drawDecals();gl.uniform1f(U.uEm,1);const fl=.85+Math.sin(T*23)*.1+Math.sin(T*7)*.08;gl.uniform3fv(U.uTint,[fl,fl,fl]);draw(glowMesh);drawSpinners();gl.uniform1f(U.uEm,0);
  if(state==='play'&&MODE===MODES.hp&&hillMesh[hill.i]){const st=hill.state,pu=.75+.25*Math.sin(performance.now()/180);gl.uniform1f(U.uEm,1);gl.uniformMatrix4fv(U.uM,false,I4);
    gl.uniform3fv(U.uTint,st==='ours'?[.35,.8,1.6]:st==='theirs'?[1.6,.45,.35]:st==='contested'?[1.6*pu,1.05*pu,.3]:[1,1,1]);draw(hillMesh[hill.i]);gl.uniform1f(U.uEm,0);gl.uniform3fv(U.uTint,[1,1,1])}
  if(state==='play'&&MODE.ctf)ctfDraw();
  if(state==='play'&&MODE.snd){gl.uniform1f(U.uEm,1);gl.uniformMatrix4fv(U.uM,false,I4);gl.uniform3fv(U.uTint,[1,1,1]);draw(siteMesh);gl.uniform1f(U.uEm,0);const B=snd.bomb;
    if(B&&!(B.carrier&&(B.carrier===me||B.carrier===specP))){let x=B.x,y=B.y,z=B.z,ry=0;if(B.carrier){const c=B.carrier;ry=c.yaw;x=c.x+Math.sin(c.yaw)*.26;z=c.z+Math.cos(c.yaw)*.26;y=c.y+(c.crouch?.6:.9)}
      gl.uniform3fv(U.uTint,[1,1,1]);gl.uniformMatrix4fv(U.uM,false,modelM(x,y,z,ry,0));draw(M.bomb);const bl=B.planted?(Math.sin(performance.now()/(B.timer<8?60:160))>0):(Math.floor(performance.now()/500)%2);
      if(bl){gl.uniform1f(U.uEm,1);gl.uniform3fv(U.uTint,B.planted?[2.2,.3,.2]:[.4,2.2,.4]);gl.uniformMatrix4fv(U.uM,false,modelM(x,y+.2,z,ry,0,.06));draw(M.cube);gl.uniform1f(U.uEm,0)}gl.uniform3fv(U.uTint,[1,1,1])}}
  if(state==='play'){for(const t of turrets){gl.uniform3fv(U.uTint,[1,1,1]);gl.uniformMatrix4fv(U.uM,false,modelM(t.x,t.y,t.z,0,0));draw(M.turBase);gl.uniformMatrix4fv(U.uM,false,modelM(t.x,t.y+1.15,t.z,t.yaw,t.pitch));draw(t.kind==='sam'&&SAM_M?SAM_M:M.turGun);
      gl.uniform1f(U.uEm,1);gl.uniform3fv(U.uTint,foe(me,t.owner)?[2,.4,.3]:[.4,1,2.2]);gl.uniformMatrix4fv(U.uM,false,modelM(t.x,t.y+1.32,t.z,t.yaw,0,.07));draw(M.cube);gl.uniform1f(U.uEm,0)}
    for(const r of runs){const pp=planePos(r);gl.uniform3fv(U.uTint,[1,1,1]);gl.uniformMatrix4fv(U.uM,false,modelM(pp[0],pp[1],pp[2],-r.a,0,1.3));draw(M.plane);const fx=Math.sin(r.a),fz=-Math.cos(r.a);
      for(const d of r.drops){const k=r.t-(d.t-1);if(k<0||k>=1||d.hit)continue;const bx=r.x+fx*d.u,bz=r.z+fz*d.u;gl.uniform3fv(U.uTint,[.15,.15,.15]);gl.uniformMatrix4fv(U.uM,false,modelM(bx,46-46*k*k,bz,-r.a,0,.4));draw(M.cube)}}gl.uniform3fv(U.uTint,[1,1,1]);streakDraw();if(typeof placeDraw==='function')placeDraw()}
  for(const p of players){if(p===me&&state==='play'&&!sv)continue;if(p===specP||p===kcHide)continue;if(p.dead&&(MODE.snd?false:p.respT<1.2))continue;drawChar(p);gl.uniform1f(U.uEm,0)}
  for(const n of nades){if((n.kind==='rocket'||n.kind==='bolt')&&drawProj(n))continue;gl.uniform3fv(U.uTint,[.25,.28,.2]);gl.uniformMatrix4fv(U.uM,false,modelM(n.x,n.y,n.z,T*8,T*5,.18));draw(M.cube)}
  for(const k of picks){gl.uniform3fv(U.uTint,[.35,.4,.22]);gl.uniformMatrix4fv(U.uM,false,modelM(k.x,k.y+.35+Math.sin(T*3)*.08,k.z,T*1.5,0,.45));draw(M.cube);gl.uniform1f(U.uEm,1);gl.uniform3fv(U.uTint,[1.2,1,.3]);gl.uniformMatrix4fv(U.uM,false,modelM(k.x,k.y+.62+Math.sin(T*3)*.08,k.z,T*1.5,0,.15));draw(M.cube);gl.uniform1f(U.uEm,0)}
  for(const q of parts){gl.uniform3fv(U.uTint,q.c);gl.uniformMatrix4fv(U.uM,false,modelM(q.x,q.y,q.z,q.x,0,q.s));draw(M.cube)}
  if(typeof glassPass==='function')glassPass(vpX,eye);partPass(eye,yaw,pitch);if(typeof rainPass==='function')rainPass(vpX,eye);}
function clearWorldTarget(r,g,b){gl.clearColor(r,g,b,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
function clearDefaultWorldTarget(){gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,C.width,C.height);clearWorldTarget(...SKY)}
function render(){specP=null;const W2=C.width,H2=C.height;
  if(!staticMesh){clearDefaultWorldTarget();threeViewmodel?.hide();return}let eye,yaw,pitch;
  if(state==='play'&&me){const rdt=Math.min(.05,(performance.now()-(window._rT||0))/1000);window._rT=performance.now();let cr=me.prone?.42:me.slideT>0?.92:me.crouch?1.05:1.6,eyeRate=16;if(typeof SKC!=='undefined'&&SKC.on){const e=SKC.eyeFor(me,cr);if(e){cr=e[0];eyeRate=e[1]}}/* skinned characters: dive arc, double-tap hold (d39_chars.js) */me.eyeH=lerp(me.eyeH||1.6,cr,1-Math.exp(-rdt*eyeRate));const sp=Math.hypot(me.vx,me.vz);me.visY=!(me.visY>-1e6)||Math.abs(me.y-me.visY)>1.4||me.dead?me.y:lerp(me.visY,me.y,1-Math.exp(-rdt*20));eye=[me.x+R(-shake,shake)*.15,me.visY+me.eyeH-landK*.13+R(-shake,shake)*.1+(me.ground?Math.sin(bob*2)*.035*Math.min(1,sp/5)*(1-adsK*.8):0),me.z];{const sw=scopeSway(me);yaw=me.yaw+sw[0];pitch=me.pitch+sw[1]+scopeKick()*adsK}{const k=moveKick(me,eye);pitch+=k}if(me.dead){eye=[me.x,me.y+.6,me.z];pitch=-.3;if(MODE.snd){const sp=specTarget();if(sp){specP=sp;const e2=eyeOf(sp);eye=[e2[0],e2[1]+.05,e2[2]];yaw=sp.yaw;pitch=sp.pitch}}}}
  else if(typeof menuCam==='function'&&(eye=menuCam())){yaw=eye.yaw;pitch=eye.pitch;eye=eye.eye}
  else{const t=performance.now()/9000,rr=Math.min(40,MAP*.9);eye=[Math.cos(t)*rr,MAP<40?9:14,Math.sin(t)*rr];yaw=Math.atan2(eye[0],eye[2]);pitch=-.22}
  const sv=streakView();if(sv){eye=sv.eye;yaw=sv.yaw;pitch=sv.pitch}const W0=me&&!me.dead?WS(curW(me)):WEP.ar,fov=sv?sv.fov:((S.fov+(state==='play'?fovK*5*(1-adsK):0))*Math.PI/180)/(1+((pipMode()?Math.min(W0.zoom,1.2):W0.zoom)-1)*adsK);projV=persp(fov,W2/H2,.12,420);VP=mul(projV,camRoll?mul(new Float32Array([Math.cos(camRoll),Math.sin(camRoll),0,0,-Math.sin(camRoll),Math.cos(camRoll),0,0,0,0,1,0,0,0,0,1]),viewM(eye,yaw,pitch)):viewM(eye,yaw,pitch));camE=eye;camY=yaw;camP=pitch;
  const thFull=state==='play'&&me&&!me.dead&&!sv&&(S.scopeMode==='full')&&adsK>.82&&!!WS(curW(me)).thermal;
  /* The post-processing pass overwrites the default framebuffer when FX is active. */
  if(PERF)PERF.mark('shadow');
  if(fxBegin(eye)){if(thFull)clearWorldTarget(.02,.03,.16);else{clearWorldTarget(...SKY);skyLater(yaw,pitch,fov);if(PERF&&PERF.skyFirst){if(PERF)PERF.mark('sky');skyNow()}}}
  else clearDefaultWorldTarget();
  if(PERF)PERF.mark('world');thermalPass=thFull;worldPass(VP,eye,yaw,pitch,sv);thermalPass=false;if(typeof fxHigh==='function'&&!thFull)fxHigh(VP,fov,W2/H2,eye);
  /* picture-in-picture scope: a second, zoomed render of the world inside the lens */
  {const pp=pipState(fov);if(pp){if(PERF)PERF.mark('scope');const th=!!WS(curW(me)).thermal,asp=th?THERM_ASP:1,vr=gl.getParameter(gl.VIEWPORT),w=vr[2],h=vr[3],r=Math.round(h*pp.r),rw=Math.round(r*asp),x0=Math.round(vr[0]+w/2-rw),y0=Math.round(vr[1]+h/2-r);
    gl.viewport(x0,y0,2*rw,2*r);gl.enable(gl.SCISSOR_TEST);gl.scissor(x0,y0,2*rw,2*r);if(th)gl.clearColor(.02,.03,.16,1);else gl.clearColor(SKY[0],SKY[1],SKY[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);if(FX.on&&!th)skyLater(yaw,pitch,pp.fov,1);
    thermalPass=th;worldPass(mul(persp(pp.fov,asp,.12,420),viewM(eye,yaw,pitch)),eye,yaw,pitch,sv);thermalPass=false;gl.disable(gl.SCISSOR_TEST);gl.viewport(vr[0],vr[1],vr[2],vr[3])}}
  /* viewmodel */
  if(state==='play'&&me&&!me.dead&&!sv){if(PERF)PERF.mark('gun');gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform1f(U.uFireOn,0);gl.uniform1f(U.uLTOn,0);{const G=GUNL=gunLight(),xk=FX.on?1:(LIGHT.exp||1);gl.uniform3fv(U.uSunC,G.sun.map(v=>v*xk));gl.uniform3fv(U.uAmb,G.amb.map(v=>v*xk))}gl.uniform1f(U.uShOn,0);gl.uniform1f(U.uHF,0);gl.uniform1f(U.uDetail,0);const pv=persp(60*Math.PI/180,W2/H2,.02,10);gl.uniformMatrix4fv(U.uVP,false,pv);gl.uniform3fv(U.uCam,[0,0,0]);gl.uniform1f(U.uFogD,0);
    const c=curW(me),sp=Math.hypot(me.vx,me.vz),sprint=(me.sprintK=lerp(me.sprintK||0,me.sprint&&!(T-(me.shotT||-9)<.45)&&!mouse.l?1:0,.25)),bx=Math.sin(bob)*.012*Math.min(1,sp/4)*(1-adsK),by=Math.abs(Math.cos(bob))*.012*Math.min(1,sp/4)*(1-adsK),rl=c.rl>0?Math.sin(Math.min(1,(WS(c).rl-c.rl)/WS(c).rl)*Math.PI):0;
    let viewmodelKick=recoil;
    if(usesVisualOnlyRecoil(c.id)&&!KC.on){
      // Faster pistols recover sooner so every shot can show a distinct kick.
      const stats=WS(c),recovery=Math.min(.24,.9/stats.rps);
      viewmodelKick=stats.rec*cl(1-(T-(c.visualKickAt??-1))/recovery,0,1)**2;
    }
    const ml=meleeT>0?Math.sin(meleeT/.35*Math.PI):0,gx=lerp(.2,0,adsK)+bx-ml*.12,gy=lerp(-.2,-.75*sightW(c).y,adsK)-by-rl*.1-sprint*.05,gz=lerp(-.62,sightW(c).ez||-.6,adsK)+viewmodelKick*.5-ml*.25,rx=viewmodelKick*1.4+rl*.6-sprint*.35,ry=sprint*.5;
    const kn=!!WEP[c.id].melee,gm=kn?modelM(.24+bx-ml*.1,-.24-by,-.5-ml*.32,.25-ml*.5,.15+ml*.4-sprint*.3,.95):modelM(gx,gy,gz,ry,rx,.75);const scoped=sightW(c).scope&&adsK>.82;
    const rp=c.rl>0?1-c.rl/WS(c).rl:0,mo=rp<=0||BASE(c.id)==='sg'&&c.id!=='sg2'?0:rp<.3?-((rp/.3)**2)*.5:rp<.55?-.5:rp<.8?-.5*(1-(rp-.55)/.25):0,hasMag=magMeshFor(c)&&!(rp>.3&&rp<.55);
    const lh=rp>.05&&rp<.85&&(BASE(c.id)!=='sg'||c.id==='sg2')?Math.sin((rp-.05)/.8*Math.PI):0;
    const flashing=flashT>0&&!kn&&!(WS(c).akimbo&&akimboSide);
    const useThree=renderThreeViewmodel(c,scoped,gm,W2/H2,mo,!!hasMag,lh,flashing);
    if(!useThree){
      gl.uniform3fv(U.uTint,[1,1,1]);gl.uniformMatrix4fv(U.uM,false,gm);
      if(!scoped){draw(gunMeshFor(c));drawAtts(c,gm);gl.uniformMatrix4fv(U.uM,false,gm)}
      if(hasMag&&!scoped){gl.uniformMatrix4fv(U.uM,false,mul(gm,modelM(0,mo*.9,mo*.05,0,mo*-.15)));draw(magMeshFor(c))}
      if(!scoped)for(const[hx,hy,hz]of(kn?[[.0,-.03,.18]]:[[.0,-.12,.18],[-.02-lh*.02,-.05-lh*.22,-.28+lh*.2]])){gl.uniformMatrix4fv(U.uM,false,mul(gm,modelM(hx,hy,hz,0,.3)));{const om=opMesh(opOf(me));draw(om&&om.hand||M.hand)}}
      if(WS(c).akimbo&&!kn&&!scoped)drawAkimboVM(c,gx,gy,gz,ry,rx);
    }
    if(flashing){
      const flashAngle=R(0,6);
      if(!useThree){gl.uniform1f(U.uEm,1);gl.uniform3fv(U.uTint,[1,1,1]);gl.uniformMatrix4fv(U.uM,false,mul(gm,modelM(0,GUNM[c.id]&&GUNM[c.id].muzzle?GUNM[c.id].muzzle[1]:0,muzzleZ(c),flashAngle,0,.12)));draw(M.flash);gl.uniform1f(U.uEm,0)}
    }
  }else{threeViewmodel?.hide();classViewmodel?.hide()}
  if(PERF)PERF.mark('post');fxEnd()}
function muzzleWorld(left){const f=dirOf(me.yaw,me.pitch),r=[Math.cos(me.yaw),0,-Math.sin(me.yaw)],e=camE,s=(1-adsK)*(left?-1.1:1);return[e[0]+f[0]*.9+r[0]*.22*s,e[1]+f[1]*.9-.16*Math.abs(s)-.05,e[2]+f[2]*.9+r[2]*.22*s]}
function project(p){const m=VP,w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];if(w<=.05)return null;return[((m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w*.5+.5)*OV.width,(1-((m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w*.5+.5))*OV.height]}
