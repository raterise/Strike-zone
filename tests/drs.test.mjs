import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../src/d22_res.js', import.meta.url),'utf8');
let now=0,resizes=0;
const ctx={gHi:()=>true,gUltra:()=>false,S:{gfx:'high'},state:'play',paused:false,document:{hidden:false},resize:()=>resizes++,performance:{now:()=>now}};
const f=new Function(...Object.keys(ctx),src+';return {DRS,drsTick}');
const {DRS,drsTick}=f(...Object.values(ctx));
const run=(ms,seconds)=>{for(let t=0;t<seconds*1000;t+=ms){now+=ms;drsTick(ms)}};
const log=[];
run(40,1); log.push(['after 1 s at 25 fps',DRS.scale.toFixed(2)]);
run(40,4); log.push(['after 5 s at 25 fps',DRS.scale.toFixed(2)]);
run(16.7,5); log.push(['5 s at 60 fps (inside the 8 s block)',DRS.scale.toFixed(2)]);
run(16.7,20); log.push(['25 s at 60 fps',DRS.scale.toFixed(2)]);
// a machine that only manages 60 fps up to 80%: above that frames are slow
const capped=()=>DRS.scale>.8?22:16.7; let changes=0,prev=DRS.scale;
for(let t=0;t<120000;){const ms=capped();now+=ms;t+=ms;drsTick(ms);if(DRS.scale!==prev){changes++;prev=DRS.scale}}
log.push(['2 min on a machine that tops out at 80%: final scale',DRS.scale.toFixed(2),'changes',changes]);
DRS.scale=.7;ctx.S.drs=false; // off
console.log(log.map(r=>r.join('  ')).join('\n'));
