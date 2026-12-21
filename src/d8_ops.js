/* ================= Operators: all built like the Veteran, re-themed ================= */
const OPAPI=(()=>{
/* ================= OPERATORS v2: the veteran build, re-themed ================= */
const SKN2=[.62,.5,.42];
function opV2(T){const P=T.pants||[.3,.29,.24],P2=T.pants2||P.map(v=>v*.82),SH=T.shirt||[.36,.33,.27],DK=T.dark||[.11,.1,.09],BT=T.boot||[.2,.15,.11],SK=T.skin||SKN2,GR=T.gear||[.36,.32,.24];
  const L=[],TO=[],H=[],AR=[],BAND=[];
  /* leg */
  box(L,0,-.47,0,.2,.47,.22,P);box(L,0,-.84,0,.18,.4,.2,P2);box(L,0,-.55,-.115,.16,.13,.045,T.knee||DK);box(L,-.105,-.38,0,.02,.12,.12,P2);box(L,0,-.85,-.03,(T.bigShoes?.26:.21),.13,T.bigShoes?.5:.31,BT);box(L,0,-.86,-.03,T.bigShoes?.27:.22,.03,T.bigShoes?.51:.32,DK);box(L,0,-.06,0,.21,.06,.23,T.belt||DK);
  /* torso */
  box(TO,0,.74,0,.42,.18,.26,P);box(TO,0,.84,0,.44,.06,.28,T.belt||DK);box(TO,0,.9,0,.44,.48,.26,SH);box(TO,0,1.36,0,.15,.1,.15,T.neck||SK);
  for(const s of[-1,1]){box(TO,s*.27,1.12,0,.14,.26,.22,T.sleeve||SH);box(TO,s*.29,1.27,0,.16,.06,.24,(T.sleeve||SH).map(v=>v*.85))}
  if(T.pack!==false){box(TO,0,.92,.18,.36,.4,.13,GR);box(TO,0,1.06,.25,.3,.16,.04,GR.map(v=>v*.85));box(TO,0,.94,.25,.3,.08,.035,DK);for(const s of[-1,1])box(TO,s*.13,.9,.13,.04,.45,.03,DK)}
  if(T.vest){const V=T.vest;box(TO,0,.92,0,.48,.4,.32,V);box(TO,0,1.31,0,.38,.05,.3,V.map(v=>v*.85));for(const x of[-.13,0,.13]){box(TO,x,.93,-.165,.11,.15,.05,V.map(v=>v*.8));box(TO,x,1.07,-.19,.1,.02,.01,V.map(v=>v*.6))}}
  for(const s of[-1,1])box(BAND,s*.27,1.24,0,.15,.05,.23,[1,1,1]);
  T.torso&&T.torso(TO,DK);
  /* head (origin at 1.42) */
  box(H,0,0,0,.27,.3,.28,T.face||SK);if(T.headBase!==false){box(H,0,.13,-.142,.22,.08,.01,SK)}
  T.head&&T.head(H,DK);
  /* arms */
  const SL=T.sleeve||SH,GLV=T.glove||[.15,.13,.11];box(AR,.2,-.12,-.1,.12,.13,.22,SL);box(AR,.15,-.1,-.3,.1,.1,.2,SL.map(v=>v*.9));box(AR,.11,-.09,-.43,.095,.095,.08,GLV);
  box(AR,-.2,-.1,-.12,.12,.13,.24,SL);box(AR,-.13,-.07,-.36,.1,.1,.24,SL.map(v=>v*.9));box(AR,-.06,-.05,-.52,.095,.095,.08,GLV);
  T.arms&&T.arms(AR);
  return{leg:L,torso:TO,head:H,arms:AR,band:BAND}}
const W=[.92,.92,.9],Y=[.85,.68,.12],YH=Y,K=[.07,.07,.075];
const THEMES={
 vet:{n:'VETERAN',vest:[.32,.34,.26],head:(a,D)=>{const OL=[.3,.32,.24],GL=[.5,.75,.85];box(a,0,-.03,-.15,.2,.15,.06,D);box(a,0,-.01,-.2,.09,.09,.07,[.34,.33,.3]);box(a,-.07,.12,-.16,.085,.07,.03,D);box(a,.07,.12,-.16,.085,.07,.03,D);box(a,-.07,.128,-.177,.065,.052,.005,GL);box(a,.07,.128,-.177,.065,.052,.005,GL);box(a,0,.19,0,.33,.15,.35,OL);box(a,0,.18,0,.37,.035,.39,OL.map(v=>v*.85));box(a,0,.33,0,.26,.04,.28,OL)}},
 clown:{n:'BOZO',pants:[.75,.15,.14],pants2:[.2,.4,.85],shirt:Y,sleeve:[.2,.55,.25],boot:[.85,.12,.12],bigShoes:1,glove:W,face:[.95,.93,.9],pack:false,belt:[.95,.6,.1],
   torso:(a,D)=>{for(const[x,y,c]of[[-.12,1.2,[.9,.2,.3]],[.1,1.05,[.2,.5,.95]],[-.05,.98,[.3,.8,.35]],[.12,1.28,[.95,.3,.6]]])box(a,x,y,-.135,.07,.07,.02,c);for(let i=0;i<10;i++){const an=i/10*6.283;box(a,Math.sin(an)*.17,1.36,Math.cos(an)*.15,.09,.05,.09,i%2?W:[.9,.2,.3],null,an)}for(const y of[1.25,1.12,.99])box(a,0,y,-.14,.035,.035,.02,[.2,.45,.95])},
   head:(a,D)=>{box(a,0,.11,-.15,.06,.06,.06,[.95,.1,.1]);box(a,0,.03,-.142,.14,.035,.01,[.85,.12,.18]);for(const s of[-1,1]){box(a,s*.07,.15,-.142,.05,.05,.008,[.15,.25,.6]);box(a,s*.07,.21,-.142,.016,.03,.008,[.15,.25,.6])}
     const HC=[[.95,.35,.1],[.95,.6,.1],[.3,.75,.95],[.95,.3,.55]];for(let i=0;i<14;i++){const an=i/14*6.283,r=.17;box(a,Math.sin(an)*r,.2+(i%3)*.03,Math.cos(an)*r*.9+.02,.1,.11,.1,HC[i%4],null,an)}box(a,0,.3,.02,.2,.07,.2,HC[0])}},
 police:{n:'OFFICER',pants:[.1,.12,.2],shirt:[.14,.18,.32],sleeve:[.14,.18,.32],vest:[.1,.11,.14],pack:false,belt:[.06,.06,.07],glove:[.08,.08,.08],
   torso:(a,D)=>{box(a,-.13,1.12,-.178,.06,.07,.01,[.85,.7,.25]);box(a,0,1.0,-.18,.3,.045,.01,[.85,.85,.85]);for(const s of[-1,1])box(a,s*.2,.74,-.1,.06,.1,.06,D);box(a,.25,.66,0,.05,.18,.07,D);box(a,-.22,1.2,-.17,.05,.09,.04,D)},
   head:(a,D)=>{const N=[.1,.12,.22];box(a,0,.24,0,.3,.13,.3,N);box(a,0,.3,0,.34,.06,.34,N);box(a,0,.23,-.19,.29,.025,.12,K);box(a,0,.24,-.157,.29,.025,.01,[.85,.7,.25]);box(a,0,.27,-.16,.05,.05,.01,[.9,.75,.3]);box(a,0,.11,-.15,.22,.045,.02,K)}},
 knight:{n:'SIR CLANK',pants:[.5,.52,.56],pants2:[.42,.44,.48],shirt:[.58,.6,.64],sleeve:[.58,.6,.64],boot:[.42,.44,.48],glove:[.42,.44,.48],knee:[.7,.72,.76],pack:false,belt:[.35,.22,.12],face:[.58,.6,.64],neck:[.48,.5,.54],headBase:false,
   torso:(a,D)=>{box(a,0,.84,-.14,.34,.46,.02,[.7,.1,.1]);box(a,0,1.0,-.152,.05,.24,.01,[.9,.75,.2]);box(a,0,1.08,-.152,.18,.05,.01,[.9,.75,.2]);for(const s of[-1,1]){box(a,s*.3,1.26,0,.22,.1,.3,[.66,.68,.72]);box(a,s*.3,1.22,0,.24,.04,.32,[.5,.52,.56])}},
   head:(a,D)=>{const S=[.62,.64,.68];box(a,0,-.02,0,.3,.36,.3,S);box(a,0,.34,0,.24,.05,.24,S);box(a,0,.16,-.152,.22,.025,.01,K);for(let i=0;i<4;i++)box(a,-.06+i*.04,.03,-.152,.015,.06,.01,K);box(a,0,-.02,-.16,.04,.36,.02,S.map(v=>v*.85));for(let i=0;i<5;i++)box(a,0,.38+i*.04,.05+i*.035,.05,.05,.07,[.85,.12,.12])}},
 astro:{n:'APOLLO',pants:W,shirt:W,sleeve:W,boot:[.6,.6,.58],glove:[.7,.7,.68],knee:[.75,.75,.72],belt:[.55,.55,.55],face:W,headBase:false,gear:[.85,.85,.82],
   torso:(a,D)=>{box(a,0,1.02,-.15,.2,.14,.03,[.55,.55,.55]);box(a,-.05,1.08,-.168,.04,.03,.01,[.9,.4,.1]);box(a,.05,1.08,-.168,.04,.03,.01,[.2,.4,.9]);box(a,-.15,1.2,-.14,.08,.05,.01,[.2,.35,.8]);box(a,-.15,1.15,-.14,.08,.03,.01,[.9,.9,.9]);for(const s of[-1,1])beam(a,[s*.12,1.3,-.1],[s*.16,1.1,.16],.04,[.6,.6,.6])},
   head:(a,D)=>{box(a,0,-.05,0,.36,.4,.36,W);box(a,0,.02,-.17,.28,.24,.03,[.75,.55,.15]);box(a,0,.05,-.185,.22,.1,.005,[1,.85,.4]);box(a,0,.37,0,.2,.03,.2,W.map(v=>v*.85))}},
 chef:{n:'LE CHEF',pants:[.85,.85,.83],pants2:[.2,.2,.22],shirt:W,sleeve:W,pack:false,belt:[.8,.8,.78],glove:SKN2,
   torso:(a,D)=>{box(a,0,.6,-.15,.36,.62,.02,[.94,.94,.92]);box(a,0,1.0,-.152,.2,.02,.01,[.7,.7,.7]);for(const s of[-1,1])for(const y of[1.24,1.12,1.0])box(a,s*.08,y,-.14,.03,.03,.012,[.25,.25,.28]);box(a,0,1.36,-.06,.2,.06,.2,[.85,.15,.15]);box(a,-.15,.78,-.17,.08,.09,.015,[.95,.95,.95])},
   head:(a,D)=>{box(a,0,.3,0,.3,.06,.3,W);box(a,0,.36,0,.28,.18,.28,W);for(const[x,z]of[[-.09,-.08],[.09,-.08],[-.09,.08],[.09,.08],[0,0]])box(a,x,.5,z,.15,.09,.15,W);box(a,0,.08,-.152,.12,.025,.01,[.3,.18,.1]);for(const s of[-1,1])box(a,s*.075,.07,-.152,.06,.02,.01,[.3,.18,.1]);for(const s of[-1,1])box(a,s*.06,.15,-.145,.04,.03,.005,K)}},
 ninja:{n:'SHADOW',pants:[.08,.08,.09],shirt:[.1,.1,.11],sleeve:[.1,.1,.11],boot:[.06,.06,.07],glove:[.06,.06,.07],face:[.08,.08,.09],belt:[.6,.08,.1],knee:[.14,.14,.15],gear:[.12,.12,.13],headBase:false,
   torso:(a,D)=>{beam(a,[-.2,1.32,-.14],[.2,.84,-.14],.06,[.6,.08,.1]);beam(a,[-.15,.7,.16],[.2,1.5,.2],.035,[.3,.25,.2]);box(a,.2,1.46,.2,.04,.1,.04,[.6,.08,.1])},
   head:(a,D)=>{box(a,0,.12,-.145,.23,.06,.01,SKN2);for(const s of[-1,1])box(a,s*.06,.135,-.152,.04,.02,.005,K);box(a,0,.2,0,.29,.04,.3,[.6,.08,.1]);box(a,.04,.18,.17,.04,.04,.1,[.6,.08,.1]);box(a,.06,.12,.24,.035,.09,.03,[.6,.08,.1])}},
 cowboy:{n:'DUSTY',pants:[.22,.3,.48],pants2:[.2,.27,.44],shirt:[.72,.32,.24],sleeve:[.72,.32,.24],vest:[.4,.27,.15],boot:[.35,.22,.12],glove:[.5,.35,.2],belt:[.3,.2,.12],pack:false,
   torso:(a,D)=>{box(a,0,.84,-.142,.1,.07,.01,[.9,.75,.3]);box(a,0,1.32,-.12,.18,.08,.04,[.75,.12,.12]);box(a,.24,.62,.0,.08,.2,.08,[.35,.22,.12]);box(a,.24,.7,-.03,.03,.14,.03,[.5,.51,.53])},
   head:(a,D)=>{const B=[.45,.3,.17];box(a,0,.21,0,.5,.025,.46,B);box(a,0,.23,0,.26,.13,.26,B);box(a,0,.33,0,.22,.03,.22,B.map(v=>v*.85));box(a,0,.235,0,.27,.03,.27,[.2,.13,.08]);box(a,0,-.04,-.15,.22,.06,.02,[.75,.12,.12]);box(a,0,.03,-.143,.12,.02,.01,[.35,.22,.12])}},
 hazmat:{n:'BIOHAZARD',pants:Y,shirt:Y,sleeve:Y,boot:[.1,.1,.1],glove:[.1,.1,.1],knee:[.7,.58,.1],belt:[.12,.12,.12],face:Y,headBase:false,gear:[.85,.85,.82],
   torso:(a,D)=>{box(a,0,1.0,-.14,.12,.12,.01,[.1,.1,.1]);box(a,0,1.03,-.147,.06,.06,.005,YH);for(const s of[-1,1])beam(a,[s*.1,.82,.24],[s*.1,1.32,.24],.1,[.8,.8,.78]);box(a,0,.76,-.14,.3,.04,.01,[.1,.1,.1])},
   head:(a,D)=>{box(a,0,-.03,0,.33,.38,.33,Y);box(a,0,.06,-.17,.24,.14,.02,[.2,.32,.35]);box(a,0,-.06,-.19,.12,.08,.06,[.18,.18,.19]);for(const s of[-1,1]){beam(a,[s*.06,-.04,-.21],[s*.12,-.08,-.27],.07,[.25,.25,.26])}box(a,0,.35,0,.12,.03,.12,Y.map(v=>v*.8))}},
 skeleton:{n:'BONES',pants:[.07,.07,.08],shirt:[.08,.08,.09],sleeve:[.08,.08,.09],boot:[.06,.06,.06],glove:[.9,.88,.8],face:[.9,.88,.8],neck:[.9,.88,.8],belt:[.05,.05,.05],knee:[.9,.88,.8],pack:false,headBase:false,
   torso:(a,D)=>{const B=[.9,.88,.8];box(a,0,.92,-.14,.04,.44,.01,B);for(let i=0;i<4;i++)box(a,0,1.24-i*.08,-.14,.32-i*.03,.03,.01,B);box(a,0,.76,-.14,.26,.05,.01,B)},
   head:(a,D)=>{for(const s of[-1,1])box(a,s*.065,.1,-.142,.07,.07,.01,K);box(a,0,.04,-.142,.04,.04,.01,K);for(let i=0;i<5;i++)box(a,-.08+i*.04,-.07,-.142,.025,.05,.01,i%2?K:[.9,.88,.8]);box(a,0,-.12,-.03,.22,.06,.22,[.85,.83,.75])}}};
THEMES.vet.headBase=false;
THEMES.soldier={n:'RECON',pants:[.3,.33,.22],pants2:[.26,.29,.19],shirt:[.34,.37,.25],sleeve:[.32,.35,.24],vest:[.22,.25,.17],gear:[.3,.33,.22],glove:[.12,.12,.1],
  head:(a,D)=>{const H=[.3,.34,.22];box(a,0,.06,-.142,.22,.05,.01,[.25,.3,.18]);for(const s of[-1,1])box(a,s*.06,.16,-.142,.05,.02,.006,K);box(a,0,.21,0,.31,.1,.31,H);box(a,0,.2,0,.46,.02,.46,H.map(v=>v*.85));box(a,0,.29,0,.24,.03,.24,H);box(a,0,.23,0,.32,.03,.32,[.18,.2,.13])}};
/* the Veteran is the only operator: the old blocky ones (Recon, Bozo, Officer, Sir Clank and the rest) were retired with the new
   characters. Their THEMES stay only for the ?chars=old fallback. Looks now come from skins (d39_chars.js SKINS) */
const OP_IDS=['vet'];try{if(S.op&&S.op!=='vet'){S.op='vet';save()}}catch(e){}
const OPS={};for(const k of OP_IDS)OPS[k]={n:THEMES[k].n};
const OP_DESC={vet:'The original Strike Zone grunt.',soldier:'Boonie hat, face paint, light kit.',clown:'Big shoes. Bigger hair.',police:'Peaked cap, badge and duty belt.',knight:'Full plate, visor and a red plume.',astro:'Gold visor and life support.',chef:'Tall toque, buttoned whites, apron.',ninja:'Black wrap, red sash, sword on the back.',cowboy:'Wide hat, bandana, holster.',hazmat:'Sealed suit, twin-filter gas mask.',skeleton:'Mostly bones.'};
/* first-person hand in the operator's glove and sleeve colours */
function handOf(T){const SH=T.sleeve||T.shirt||[.36,.33,.27],GV=T.glove||[.15,.13,.11],SKc=T.skin||SKN2,a=[];
  box(a,0,-.045,-.13,.09,.09,.1,GV);box(a,0,-.035,-.17,.095,.03,.03,GV.map(v=>v*.8));box(a,0,-.04,-.04,.08,.08,.06,T.wrist||GV.map(v=>v*.9));box(a,0,-.06,.01,.125,.12,.04,SH.map(v=>v*.75));box(a,0,-.06,.03,.12,.12,.2,SH);return a}
const OPM={};
function opMesh(id){if(!THEMES[id])id='vet';if(!OPM[id]){const T=THEMES[id],r=opV2(T);OPM[id]={leg:mkVBO(r.leg),torso:mkVBO(r.torso),head:mkVBO(r.head),arms:mkVBO(r.arms),band:mkVBO(r.band),hand:mkVBO(handOf(T))}}return OPM[id]}
const opOf=p=>'vet';
return{OPS,OP_IDS,OP_DESC,opMesh,opOf}})();
const{OPS,OP_IDS,OP_DESC,opMesh,opOf}=OPAPI;
