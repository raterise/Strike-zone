/* ================= Dead Mall: second palette (closed shop fronts, dock, cladding) and its light, for c19_mall3.js ================= */
/* surfaces: every colour gets the finish it would really have (unmapped colours fall back to concrete panels) */
const M2={FL:[.7,.67,.62],FL2:[.6,.57,.53],DIRT:[.42,.4,.36],SHUT:[.5,.51,.53],SHUT2:[.42,.43,.45],GRAF:[[.6,.24,.44],[.24,.5,.6],[.72,.6,.24],[.3,.55,.3]],
  out:[.27,.27,.28],dock:[.33,.33,.34],brk:[.5,.36,.29],clad:[.62,.61,.56],rend:[.68,.64,.57],col:[.64,.62,.58],
  /* closed shop fronts: faded render, brick, timber panelling, tiles, painted render, bare concrete */
  fac:[[.62,.55,.46],[.5,.35,.28],[.44,.34,.25],[.5,.56,.57],[.6,.48,.45],[.55,.54,.51]],facM:[10,1,6,2,10,2]};
(function(){const C=MC;for(const[c,m]of[[C.asph,3],[M2.out,3],[C.wall,10],[C.rack,5],[C.dark,5],[C.seat,0],[C.car1,7],[C.car2,7],[C.car3,7],[M2.SHUT,17],[M2.SHUT2,17],[M2.DIRT,4],
    [M2.brk,1],[M2.clad,16],[M2.rend,10],[M2.col,10],[C.shopA,7],[C.shopB,7],[C.shopC,7],[C.shopD,7],[C.shopE,7]])MATMAP.set(c,m);for(const g of M2.GRAF)MATMAP.set(g,0);M2.fac.forEach((c,i)=>MATMAP.set(c,M2.facM[i]))})();
{const pe=protoEnvs;protoEnvs=function(){pe();if(!ENVS.mall_old&&ENVS.mall){ENVS.mall_old=ENVS.mall;/* hazy afternoon: dimmer inside so the light through the broken roof stands out */
  ENVS.mall={sky:[.66,.68,.7],zen:[.42,.5,.62],fog:[.62,.6,.58],sun:[1.36,1.2,.98],amb:[.5,.5,.54],fd:.0032,halo:[1,.9,.76],cloud:1,bloom:.18,bounce:.38,shaft:.7}}}}
