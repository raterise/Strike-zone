/* ================= Akimbo: two guns, hip fire only ================= */
ATTS.under.akimbo={n:'AKIMBO',d:'A second gun in your other hand. Double the ammo and a faster combined fire rate. Hip fire only, and no optics.',only:['smg','pis'],fx:{akimbo:1}};
const AKIMBO_SEC=['pis','rev','mpis','bpis','shorty'];
/* sidearms take one attachment: akimbo. Akimbo and optics can't go together */
{const _ok=attOk;attOk=(wid,slot,a)=>{if(a==='akimbo'){if(slot!=='under')return false;return BASE(wid)==='smg'&&wid!=='smg4'||AKIMBO_SEC.includes(wid)}
  if(SIDEARMS.includes(wid))return false;return _ok(wid,slot,a)}}
/* an optic and akimbo on the same class: whichever was picked last wins */
function akimboClash(att,slot,val){if(!att)return null;if(slot==='under'&&val==='akimbo'&&att.optic){delete att.optic;return'Optic removed · akimbo can’t use optics'}if(slot==='optic'&&val&&att.under==='akimbo'){delete att.under;return'Akimbo removed · it can’t use optics'}return null}
{const _d=deriveWS;deriveWS=function(id,att,perks){let a=att;if(att&&att.under==='akimbo'&&attOk(id,'under','akimbo')&&att.optic){a=Object.assign({},att);delete a.optic}
  const o=_d(id,a,perks);if(!o||!a||a.under!=='akimbo'||!attOk(id,'under','akimbo'))return o;o.akimbo=1;o.mag=o.mag*2;o.res=o.res*2;o.rps*=1.6;o.hip*=1.2;o.rl*=1.35;o.spd*=.98;o.scopeAtt=0;return o}}
/* the second gun: drawn in the left hand, mirrored position */
function drawAkimboVM(c,gx,gy,gz,ry,rx){const gm2=modelM(-gx-.03,gy,gz+.02,-ry,rx,.75);gl.uniform3fv(U.uTint,[1,1,1]);gl.uniformMatrix4fv(U.uM,false,gm2);draw(gunMeshFor(c));const mm=magMeshFor(c);if(mm)draw(mm);drawAtts(c,gm2);
  gl.uniformMatrix4fv(U.uM,false,mul(gm2,modelM(0,-.12,.18,0,.3)));{const om=opMesh(opOf(me));draw(om&&om.hand||M.hand)}
  if(flashT>0&&akimboSide){gl.uniform1f(U.uEm,1);gl.uniformMatrix4fv(U.uM,false,mul(gm2,modelM(0,GUNM[c.id]&&GUNM[c.id].muzzle?GUNM[c.id].muzzle[1]:0,muzzleZ(c),R(0,6),0,.12)));draw(M.flash);gl.uniform1f(U.uEm,0)}}
let akimboSide=0;
