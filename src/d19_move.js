/* ================= Movement polish: mantling, vaulting, double-tap sprint ================= */
/* look for a ledge in front: returns a mantle plan or null. Climbs onto tops 0.55-2.2 m above your feet; vaults thin waist-high cover */
function mantleTry(p,fx,fz,air){const H=p.y,r=.3;
  for(const d of[.55,.8]){const px=p.x+fx*d,pz=p.z+fz*d,top=floorAt(px,pz,.15,H+1.9),dh=top-H;
    if(dh<.55||dh>2.2||(air&&dh<.3))continue;
    /* a map-edge rail (flagged noMantle) is never a ledge: you can't climb onto it or vault it */
    {let nm=false;for(const i of cgRect(px-.4,px+.4,pz-.4,pz+.4,[])){const b=COLL[i];if(b.noMantle&&px>b.x0-.4&&px<b.x1+.4&&pz>b.z0-.4&&pz<b.z1+.4&&Math.abs(b.y1-top)<.12){nm=true;break}}if(nm)continue}
    /* something must actually stand in the way at body height */
    /* (or a ledge above your head within reach, like a balcony slab: grab it) */
    if(!blockedAt(p.x+fx*.45,p.z+fz*.45,.2,H+.45,air?top:Math.min(top,H+1.2)))continue;
    /* nothing overhead on the way up */
    if(blockedAt(p.x,p.z,.25,H+1.7,top+1.2))continue;
    /* vault: thin, low cover with open ground right behind it */
    if(dh<=1.3&&!air){for(const d2 of[1.7,2.1]){const vx=p.x+fx*d2,vz=p.z+fz*d2,f2=floorAt(vx,vz,.3,top-.2),mid=floorAt(p.x+fx*(d2-.4),p.z+fz*(d2-.4),.1,top+.1);
        if(Math.abs(f2-H)<.6&&mid<top-.3&&!blockedAt(vx,vz,r,f2+.45,f2+1.6))return{t:0,dur:.42,vault:1,x0:p.x,z0:p.z,y0:H,top,x1:vx,z1:vz,y1:f2,crouch:false}}}
    /* climb up: room to stand (or at least crouch) on top */
    for(const d3 of[d+.35,d+.6,d+.9,d+1.2]){const tx=p.x+fx*d3,tz=p.z+fz*d3;
      /* land only on floor that's really there under the body's centre (not the edge of a thin wall top) */
      if(Math.abs(floorAt(tx,tz,.05,top+.1)-top)>.08||Math.abs(floorAt(tx,tz,.2,top+.1)-top)>.08)continue;
      const stand=!blockedAt(tx,tz,r+.05,top+.05,top+1.75),crouch=!blockedAt(tx,tz,r+.05,top+.05,top+1.15);if(!crouch)continue;
      /* something low stands at the edge (a balcony wall, a rail): arc over it instead of passing through it */
      let hmax=top;for(let k=1;k<6;k++){const u=k/6*d3,qx=p.x+fx*u,qz=p.z+fz*u,C=cgRect(qx-.1,qx+.1,qz-.1,qz+.1,[]);for(const i of C){const b=COLL[i];/* only things standing on the ledge, not ceilings */
        if(qx>b.x0-.1&&qx<b.x1+.1&&qz>b.z0-.1&&qz<b.z1+.1&&b.y0<=top+.05&&b.y1>top+.15&&b.y1<=top+1.3)hmax=Math.max(hmax,b.y1)}}
      if(hmax>top+.15){if(blockedAt(p.x,p.z,.25,H+1.7,hmax+1.9))continue;return{t:0,dur:.5+dh*.08,vault:1,x0:p.x,z0:p.z,y0:H,top:hmax,x1:tx,z1:tz,y1:top,crouch:!stand}}
      return{t:0,dur:.22+dh*.16,vault:0,x0:p.x,z0:p.z,y0:H,top,x1:tx,z1:tz,y1:top,crouch:!stand}}}
  return null}
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
/* move along the mantle: up first, then over. Returns true while it is still running */
function mantleTick(p,dt){const m=p.mantle;m.t+=dt;const k=Math.min(1,m.t/m.dur);
  if(m.vault){const u=ease(k);p.x=m.x0+(m.x1-m.x0)*u;p.z=m.z0+(m.z1-m.z0)*u;const arc=Math.sin(k*Math.PI);const base=m.y0+(m.y1-m.y0)*u;p.y=base+(m.top+.15-base)*Math.min(1,arc*1.35)}
  else{const up=Math.min(1,k/.6),ov=Math.max(0,(k-.35)/.65);p.y=m.y0+(m.top-m.y0)*ease(up)+.04*Math.sin(up*Math.PI);const u=ease(ov)*.85+up*.15;p.x=m.x0+(m.x1-m.x0)*Math.min(1,u);p.z=m.z0+(m.z1-m.z0)*Math.min(1,u)}
  p.vy=0;p.ground=false;
  if(k>=1){p.y=m.y1;p.ground=true;const dx=m.x1-m.x0,dz=m.z1-m.z0,L=Math.hypot(dx,dz)||1,carry=m.vault?4.2:2.4;p.vx=dx/L*carry;p.vz=dz/L*carry;if(m.crouch)p.crouch=true;p.mantle=null;if(p===me)sfx('step');return false}
  return true}
/* double-tap forward to sprint (stays on until you let go of forward) */
let fwdTapT=-Infinity;
addEventListener('keydown',e=>{if(e.repeat||!playInputActive()||!me||!isK(e,'fwd'))return;const now=performance.now();if(now-fwdTapT<280)me.dsprint=true;fwdTapT=now},true);
