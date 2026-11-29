/* ================= Gun Game: a kill with every weapon on the ladder ================= */
MODES.gun={n:'GUN GAME',team:false,gun:true,lim:0,len:600,sub:'A kill with every weapon. First through the ladder wins'};
const GG=['pis','bpis','mpis','rev','smg','smg2','smg3','smg4','ar','ar2','ar3','ar4','lmg','lmg2','sg','sg3','snp2','xbow','rpg','kn'];
MODES.gun.lim=GG.length;
const ggName=i=>i>=GG.length?'WIN':GG[i]==='kn'?'THROWING KNIVES':WEP[GG[i]].n;
/* give a player the weapon for their place on the ladder */
function ggArm(p){const i=cl(p.gg||0,0,GG.length-1),id=GG[i];p.perks=[];p.ghost=p.cold=p.silent=false;p.tac='flash';p.tacs=0;p.blindT=p.stunT=0;
  if(id==='kn'){p.w=[mkWepL('kn',{},[])];p.lethal='knife';p.nades=2}else{p.w=[mkWepL(id,{},[]),mkWepL('kn',{},[])];p.lethal='frag';p.nades=0}p.wi=0;p.knT=0}
{const _al=applyLoadout;applyLoadout=function(p){if(MODE.gun){ggArm(p);if(p===me)me.op=OPS[S.op]?S.op:'soldier';return}return _al(p)}}
/* no class pick: straight into the 3-2-1, everyone at the bottom of the ladder */
{const _ps=preStart;preStart=function(quick=false){if(MODE.gun)for(const p of players){p.gg=0;p.ggk=0;if(!p.dead&&p.w)ggArm(p)}ggOn();_ps(quick);if(MODE.gun&&preT>PRE_COUNT){preT=PRE_COUNT;setTimeout(()=>{if(loadoutOpen)closeLoadout()},60)}}}
function ggOn(){for(const id of['dLoad','pLoad']){const e=$(id);if(e)e.style.display=MODE.gun?'none':''}document.body.classList.toggle('gungame',!!MODE.gun)}
{const _ol=openLoadout;openLoadout=function(){if(MODE.gun)return;return _ol()}}
{const _sc=streakCheck;streakCheck=function(p){if(MODE.gun)return;return _sc(p)}}
{const _nc=nukeCheck;nukeCheck=function(p){if(MODE.gun)return;return _nc(p)}}
/* every kill moves you up; a knife or melee kill also knocks the victim back one */
{const _kf=killFx;killFx=function(q,from,hs){const melee=KILL_MELEE;_kf(q,from,hs);if(!MODE.gun||!from||from===q||STREAK_DMG)return;
  q.ggk=0;if(melee&&GG_KNIFE&&(q.gg||0)>0){q.gg--;if(q===me)ann('SET BACK',`Knifed by ${from.name} · back to ${ggName(q.gg)}`,'#ff5a46')}
  from.ggk=(from.ggk||0)+1;if(from.ggk<GG_KPW){if(from===me)pop(`${from.ggk}/${GG_KPW} WITH ${ggName(from.gg||0)}`,'#ffb02e');return}from.ggk=0;
  from.gg=(from.gg||0)+1;if(from.gg>=GG.length)return;
  if(!from.dead&&(from===me||from.bot&&(!NET.on||NET.host)))ggArm(from);
  if(from===me){ann(from.gg===GG.length-1?'FINAL WEAPON':'WEAPON UP',`${from.gg+1}/${GG.length} · ${ggName(from.gg)}`,'#ffb02e');sfx('swap')}
  else if(from.gg===GG.length-1)ann(`${from.name.toUpperCase()} IS ON THE KNIVES`,'One kill from winning','#ff5a46')}}
/* online: the host's ladder is the truth; re-arm when it moves us */
function ggSync(p,g){if(g==null||!MODE.gun)return;const was=p.gg||0;p.gg=g;if(p===me&&g!==was&&!me.dead&&g<GG.length&&!(curW(me)&&curW(me).id===GG[g]))ggArm(me)}
/* throwing knives come back on the last step */
{const _u=update;update=function(dt){_u(dt);if(!MODE.gun||state!=='play')return;for(const p of players){if(p.dead||(p.gg||0)!==GG.length-1)continue;if((p.nades||0)<2){p.knT=(p.knT||0)+dt;if(p.knT>2.5){p.knT=0;p.nades++}}else p.knT=0}}}
function ggHud(){const i=cl(me.gg||0,0,GG.length-1),lead=players.reduce((a,p)=>(p.gg||0)>(a.gg||0)?p:a,me);
  return `<b>GUN GAME · ${i+1}/${GG.length}</b><span>${ggName(i)}</span><em>NEXT · ${ggName(i+1)}${lead!==me&&(lead.gg||0)>i?` · LEADER ${lead.name.toUpperCase()} ${(lead.gg||0)+1}`:''}</em>`}
