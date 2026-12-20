/* ================= Ultra: Mall (genMall3) =================
   Mood: an overcast grey day just after rain. No rain falls (no streaks, no ripples) but the floors are damp, water stands
   where the roof is open or broken, and it drips. The power is mostly dead: daylight through the atrium, the breaches and the
   entrances does most of the lighting (the bake's daylight bounce), with a few surviving fittings. Visual only: nothing in
   this file adds or moves a collider or a spawn. Random choices use uR (U_SEED), never prnd/PR, so the map's own random
   sequence (and everything placed with it) is unchanged. */

/* the lamps: genMall3 calls glow(x,y,z,s,c) in plan coordinates. On Ultra each kind gets a real fitting and only some work */
function mallUGlow(a,g,glow0,X,Z){const W=112,on=(x,z,k)=>{const q=Math.min(x,W-x);return((Math.round(q*7)+Math.round(z*3))%k+k)%k===0};
  return function(x,y,z,s,c){const wx=X(x),wz=Z(z);
    /* emergency bulkheads under the balconies (red): a yellowed polycarbonate box; about one pair in three still lit, on battery */
    if(c[0]>2.3&&c[1]<.6){const lit=on(x,z,3),hw=.2,hd=.09;uBox(a,wx-hw,y+.06,wz-hd,wx+hw,y+.19,wz+hd,[.6,.58,.52],33,'t');
      if(lit)box(g,wx,y+.035,wz,2*hw-.04,.05,2*hd-.03,[2.1,.32,.24]);else uBox(a,wx-hw+.02,y+.01,wz-hd+.015,wx+hw-.02,y+.06,wz+hd-.015,[.34,.1,.08],33,'t');return}
    /* the bus fire's embers: the rain has put them out */
    if(c[0]>2.1&&c[1]<1&&c[2]<.5)return;
    /* fluorescent fittings in the roof strip: the working ones are a single tired tube, a little green */
    if(c[2]>=c[0]&&y>8)return box(g,wx,y+.02,wz,2.1,.04,.07,[1.85,2.05,1.9]);
    /* wall lamps (spawn ends, the dock): a floodlight housing; on the dock every other one is dead */
    if(y>4.4&&y<5){const lit=c[2]>1.6||on(x,z,2);if(lit){uLamp(a,g,wx,y,wz);return}
      const K2=[.17,.17,.18],w=.26,d=.18;uBox(a,wx-w,y+.03,wz-d,wx+w,y+.15,wz+d,K2,33);uBox(a,wx-w+.03,y,wz-d+.03,wx+w-.03,y+.03,wz+d-.03,[.24,.24,.22],33,'t');return}
    return glow0(x,y,z,s,c)}}

/* the light bake: on Ultra Mall bakes its own lamps and daylight bounce (other presets keep what they had) */
{const base=PROTO_MAPS.mall,baked=lightsRecord(base);PROTO_MAPS.mall=function(){return gUltra()?baked.apply(this,arguments):base.apply(this,arguments)}}

/* time of day: overcast, the cloud low and even; the sun only a soft glow behind it (faint, soft-edged shadows); a cool damp
   haze; the daylight bounce carries the interior. wet: the ground is wet but it is not raining */
{const pe=protoEnvs;protoEnvs=function(){pe();
  if(!ENVS.mall_u)ENVS.mall_u={sky:[.56,.59,.62],zen:[.38,.42,.47],fog:[.5,.52,.54],sun:[.14,.14,.14],amb:[.68,.7,.74],fd:.006,halo:[.66,.66,.64],
    cloud:2,bloom:.1,bounce:.9,lightK:.9,shaft:0,wet:.5,skym:1}}}
