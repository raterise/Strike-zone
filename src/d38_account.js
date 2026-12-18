/* ================= ACCOUNTS, FRIENDS AND LOBBY INVITES (Supabase) =================
   Guests play exactly as before. Signing in (username + password) adds:
   - loadouts, settings, operator and name saved to the account and restored on any device
   - stats (matches, wins, kills, deaths) added after each match
   - friends: send a request by username, accept or decline, see who is online and where
   - invites: in an online room, INVITE next to a friend sends them a pop-up; JOIN takes them straight into the room
   Talks to Supabase over plain HTTPS (no library). Only the public (publishable) key is in the game; every table is
   locked by row-level security on the Supabase side, so a player can only read and change what the rules allow.
   Invites and presence are polled (every few seconds while signed in), so there is no live-connection cap to hit. */
const SB_URL='https://yafxadizgxzxtmyaadkb.supabase.co';
const SB_KEY='sb_publishable_lbFH1aLaPxk9YFsZtpTKyA_q0e6CESm';
const SB_MAIL='@players.example.com';/* Supabase sign-in needs an email: the game makes one from the username (never emailed) */
const AC_SYNC=['classes','cls','streaks','op','sens','fov','binds','invertY','padBinds','mcfg','vol','music','scopeMode','qp','prim','padSprint','padSens',
  'crouchMode','adsSens','sprintMode','padDz','padAdsSens','dmgNums','aimAssist','padRumble','padInvert','killcam','centerDot','autoRl','adsMode','xhair','best','mel','loCls','diff','bots','fill','mode','map'];
const AC={sess:null,me:null,friends:[],reqIn:[],reqOut:[],stats:null,lastSync:'',busy:false,open:false,tab:'friends',err:'',seenInv:{},toasts:[]};
try{AC.sess=JSON.parse(localStorage.getItem('szd_sess')||'null')}catch(e){}
const acSaveSess=()=>{try{AC.sess?localStorage.setItem('szd_sess',JSON.stringify(AC.sess)):localStorage.removeItem('szd_sess')}catch(e){}};
const acOn=()=>!!(AC.sess&&AC.sess.user);
const acUid=()=>AC.sess&&AC.sess.user&&AC.sess.user.id;

/* ---------- HTTP ---------- */
async function sbAuth(path,body){const r=await fetch(SB_URL+'/auth/v1/'+path,{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.msg||j.error_description||j.message||('Error '+r.status));return j}
function acTakeSession(j){if(!j||!j.access_token)return false;AC.sess={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:j.expires_at||(Date.now()/1000+(j.expires_in||3600)),user:{id:j.user.id}};acSaveSess();return true}
async function acToken(){if(!AC.sess)return null;if(AC.sess.expires_at-60<Date.now()/1000){
    try{acTakeSession(await sbAuth('token?grant_type=refresh_token',{refresh_token:AC.sess.refresh_token}))}catch(e){acSignOut(true);return null}}
  return AC.sess.access_token}
async function sb(path,opt={}){const t=await acToken();if(!t)throw new Error('Not signed in');
  const r=await fetch(SB_URL+'/rest/v1/'+path,{method:opt.method||'GET',headers:Object.assign({apikey:SB_KEY,Authorization:'Bearer '+t,'Content-Type':'application/json'},opt.prefer?{Prefer:opt.prefer}:{}),body:opt.body?JSON.stringify(opt.body):undefined});
  if(r.status===401){acSignOut(true);throw new Error('Signed out')}
  const txt=await r.text();let j=null;try{j=txt?JSON.parse(txt):null}catch(e){}
  if(!r.ok)throw new Error((j&&(j.message||j.hint))||('Error '+r.status));return j}

/* ---------- sign in / up / out ---------- */
const acUserOk=u=>/^[A-Za-z0-9_]{3,16}$/.test(u);
async function acSignUp(u,p){if(!acUserOk(u))throw new Error('Usernames are 3–16 letters, numbers or _');if(p.length<6)throw new Error('Passwords need at least 6 characters');
  const j=await sbAuth('signup',{email:u.toLowerCase()+SB_MAIL,password:p,data:{username:u.toLowerCase(),display_name:u}}).catch(e=>{
    if(/registered|exists/i.test(e.message))throw new Error('That username is taken');throw e});
  if(!acTakeSession(j))throw new Error('Accounts are not switched on yet (email confirmation is still on in Supabase)');await acStart(true)}
async function acSignIn(u,p){if(!acUserOk(u))throw new Error('Check your username');
  const j=await sbAuth('token?grant_type=password',{email:u.toLowerCase()+SB_MAIL,password:p}).catch(e=>{throw new Error(/invalid/i.test(e.message)?'Wrong username or password':e.message)});
  acTakeSession(j);await acStart(false)}
function acSignOut(quiet){if(AC.sess&&!quiet){const t=AC.sess.access_token;fetch(SB_URL+'/auth/v1/logout',{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+t}}).catch(()=>{})}
  AC.sess=null;AC.me=null;AC.friends=[];AC.reqIn=[];AC.reqOut=[];AC.stats=null;acSaveSess();acRender()}

/* ---------- saved data ---------- */
const acPick=()=>{const o={};for(const k of AC_SYNC)if(S[k]!==undefined)o[k]=S[k];return o};
async function acStart(fresh){const id=acUid();if(!id)return;
  const [pr,dt]=await Promise.all([sb(`profiles?id=eq.${id}&select=*`),sb(`player_data?user_id=eq.${id}&select=data`)]);
  AC.me=pr&&pr[0]||null;const remote=dt&&dt[0]&&dt[0].data||{};
  if(Object.keys(remote).length){for(const k of AC_SYNC)if(remote[k]!==undefined)S[k]=remote[k]}
  else await sb(`player_data?user_id=eq.${id}`,{method:'PATCH',body:{data:acPick(),updated_at:new Date().toISOString()}});/* first sign-in: this device's loadouts become the account's */
  if(AC.me)S.name=AC.me.display_name;save();AC.lastSync=JSON.stringify(acPick());
  try{applySettings()}catch(e){}try{renderMenu()}catch(e){}if($('nmIn'))$('nmIn').value=S.name||'';
  await Promise.all([acFriends(),acStats(),acPresence()]);acRender()}
async function acSync(){if(!acOn())return;const j=JSON.stringify(acPick());if(j===AC.lastSync)return;AC.lastSync=j;
  try{await sb(`player_data?user_id=eq.${acUid()}`,{method:'PATCH',body:{data:JSON.parse(j),updated_at:new Date().toISOString()}})}catch(e){AC.lastSync=''}}
async function acStats(){if(!acOn())return;const s=await sb(`stats?user_id=eq.${acUid()}&select=*`).catch(()=>null);AC.stats=s&&s[0]||AC.stats}

/* ---------- presence: where am I (friends see this) ---------- */
function acWhere(){if(NET.on&&NET.code)return{status:NET.inMatch||state==='play'?'match':'room',room_code:NET.code};return{status:state==='play'?'match':'menu',room_code:null}}
async function acPresence(){if(!acOn())return;const w=acWhere();
  await sb(`profiles?id=eq.${acUid()}`,{method:'PATCH',body:Object.assign(w,{last_seen:new Date().toISOString(),operator:S.op||null})}).catch(()=>{})}
const acOnline=p=>p&&p.last_seen&&Date.now()-Date.parse(p.last_seen)<75000;

/* ---------- friends ---------- */
const AC_P='id,username,display_name,status,room_code,last_seen,operator';
async function acFriends(){if(!acOn())return;const me=acUid();
  const rows=await sb(`friend_requests?select=id,status,from_id,to_id,a:profiles!friend_requests_from_id_fkey(${AC_P}),b:profiles!friend_requests_to_id_fkey(${AC_P})`).catch(()=>null);if(!rows)return;
  AC.friends=[];AC.reqIn=[];AC.reqOut=[];
  for(const r of rows){const other=r.from_id===me?r.b:r.a;if(!other)continue;const e={rid:r.id,p:other};
    if(r.status==='accepted')AC.friends.push(e);else if(r.to_id===me)AC.reqIn.push(e);else AC.reqOut.push(e)}
  AC.friends.sort((x,y)=>(acOnline(y.p)-acOnline(x.p))||x.p.display_name.localeCompare(y.p.display_name))}
async function acAddFriend(name){name=(name||'').trim().toLowerCase();if(!acUserOk(name))throw new Error('Type their username');
  const p=await sb(`profiles?username=eq.${encodeURIComponent(name)}&select=id,display_name`);if(!p||!p[0])throw new Error('No player called '+name);
  if(p[0].id===acUid())throw new Error("That's you");
  const have=AC.friends.concat(AC.reqOut,AC.reqIn).find(e=>e.p.id===p[0].id);if(have)throw new Error(AC.reqIn.includes(have)?'They already asked you: accept it below':'Already added');
  await sb('friend_requests',{method:'POST',body:{from_id:acUid(),to_id:p[0].id},prefer:'return=minimal'});await acFriends()}
async function acAccept(rid){await sb(`friend_requests?id=eq.${rid}`,{method:'PATCH',body:{status:'accepted'}});await acFriends()}
async function acRemove(rid){await sb(`friend_requests?id=eq.${rid}`,{method:'DELETE'});await acFriends()}

/* ---------- invites ---------- */
async function acInvite(uid){if(!(NET.on&&NET.code))throw new Error('Host or join a room first');
  await sb('invites',{method:'POST',body:{from_id:acUid(),to_id:uid,room_code:NET.code},prefer:'return=minimal'})}
async function acPollInvites(){if(!acOn())return;const since=new Date(Date.now()-120000).toISOString();
  const rows=await sb(`invites?to_id=eq.${acUid()}&created_at=gt.${since}&select=id,room_code,from:profiles!invites_from_id_fkey(display_name)&order=created_at.desc`).catch(()=>null);if(!rows)return;
  for(const r of rows){if(AC.seenInv[r.id])continue;AC.seenInv[r.id]=1;
    if(NET.on&&NET.code===r.room_code){sb(`invites?id=eq.${r.id}`,{method:'DELETE'}).catch(()=>{});continue}
    acToast(r)}}
function acToast(r){const box=acToastBox(),el=document.createElement('div');el.className='acToast';
  el.innerHTML=`<div><small>LOBBY INVITE</small><b>${esc3(r.from?r.from.display_name:'A friend')}</b> invited you to their room</div><button class="j">JOIN</button><button class="x" aria-label="Dismiss">✕</button>`;
  const kill=()=>{el.remove();sb(`invites?id=eq.${r.id}`,{method:'DELETE'}).catch(()=>{})};
  el.querySelector('.x').onclick=kill;
  el.querySelector('.j').onclick=()=>{if(state==='play'&&!confirm('Leave this match and join your friend?'))return;kill();acJoinRoom(r.room_code)};
  box.appendChild(el);sfx('swap');setTimeout(()=>{if(el.isConnected)kill()},60000)}
function acToastBox(){let b=$('acToasts');if(!b){b=document.createElement('div');b.id='acToasts';document.body.appendChild(b)}return b}
function acJoinRoom(code){if(!netEnabled())return;if(state==='play'||state==='over'){try{$('quit').onclick()}catch(e){}}
  S.name=S.name||(AC.me&&AC.me.display_name)||'Player';save();location.hash='room='+code;netConnect(code);showLobby()}

/* ---------- stats after each match ---------- */
let acOverSent=false;
function acMatchTick(){if(state==='play'){acOverSent=false;return}
  if(state==='over'&&!acOverSent&&acOn()&&typeof me!=='undefined'&&me){acOverSent=true;const won=/VICTORY/.test(($('oTitle')||{}).textContent||'');
    sb('rpc/add_match',{method:'POST',body:{p_kills:me.k|0,p_deaths:me.d|0,p_won:won}}).then(acStats).catch(()=>{})}}

/* ---------- loops ---------- */
let acT=0;
setInterval(()=>{if(!acOn()||document.hidden)return;acT++;acMatchTick();
  if(acT%3===0)acPollInvites();          /* every 6 s */
  if(acT%5===0)acSync();                 /* every 10 s, only if something changed */
  if(acT%15===0){acPresence();if(state!=='play')acFriends().then(acRender)}/* every 30 s */
},2000);
addEventListener('visibilitychange',()=>{if(!document.hidden&&acOn()){acPresence();acPollInvites()}});
/* room changes show up for friends straight away */
{const _nc=netConnect;netConnect=function(){const r=_nc.apply(this,arguments);setTimeout(acPresence,1500);return r}}
{const _nl=netLeave;netLeave=function(){const r=_nl.apply(this,arguments);setTimeout(acPresence,300);return r}}
/* signed in: the online name is the account name */
{const _nn=needName;needName=function(){if(acOn()&&AC.me){S.name=AC.me.display_name;save();return S.name}return _nn.apply(this,arguments)}}

/* ---------- UI: the account button (top right) and the panel ---------- */
const AC_CSS=`#acPanel{position:fixed;top:0;right:0;bottom:0;width:min(400px,100vw);z-index:8;background:#0b1118;border-left:1px solid #1f2c38;color:#e6edf3;font-family:Inter,Arial,sans-serif;display:flex;flex-direction:column;box-shadow:-20px 0 40px rgba(0,0,0,.45)}
#acPanel[hidden]{display:none}#acPanel *{box-sizing:border-box}
#acPanel button{font-family:'Chakra Petch',Arial,sans-serif;cursor:pointer;border-radius:0}
.acH{display:flex;align-items:center;justify-content:space-between;padding:20px 22px;border-bottom:1px solid #1f2c38}.acH b{font:700 20px 'Chakra Petch',Arial,sans-serif;letter-spacing:1px}
.acH button{background:none;border:1px solid #2a3a48;color:#e6edf3;width:38px;height:38px;font-size:16px}
.acB{padding:18px 22px;overflow:auto;flex:1;display:flex;flex-direction:column;gap:14px}
.acTabs{display:flex;gap:4px}.acTabs button{flex:1;padding:10px;background:transparent;border:1px solid #2a3a48;color:#9fb0c0;font-weight:600;font-size:14px;letter-spacing:1px}.acTabs button.on{background:#12303a;border-color:#4fd6e8;color:#e6edf3}
.acF{display:flex;flex-direction:column;gap:6px}.acF label{font:600 12px 'Chakra Petch',Arial,sans-serif;letter-spacing:2px;color:#8a9bab}
.acF input{background:#080c11;border:1px solid #2a3a48;color:#e6edf3;padding:12px;font:500 16px Inter,Arial,sans-serif;border-radius:0}.acF input:focus{outline:none;border-color:#4fd6e8}
.acGo{padding:14px;background:#4fd6e8;border:0;color:#071018;font-weight:700;font-size:16px;letter-spacing:1.5px}.acGo:disabled{opacity:.6}
.acSm{padding:8px 12px;background:transparent;border:1px solid #2a3a48;color:#e6edf3;font-weight:600;font-size:12px;letter-spacing:1px}.acSm:hover{border-color:#4fd6e8}.acSm.p{background:#4fd6e8;border-color:#4fd6e8;color:#071018}.acSm:disabled{opacity:.45;cursor:default}
.acErr{color:#ff8a7d;font-size:13px;min-height:1em;margin:0}.acNote{color:#8a9bab;font-size:13px;line-height:1.5;margin:0}
.acMe{display:flex;gap:12px;align-items:center}.acMe .av{width:48px;height:48px;border:1px solid #4fd6e8;color:#4fd6e8;display:grid;place-items:center;font:700 20px 'Chakra Petch',Arial,sans-serif}
.acMe b{display:block;font:700 20px 'Chakra Petch',Arial,sans-serif}.acMe small{color:#8a9bab;font-size:13px}
.acSt{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.acSt div{border:1px solid #1f2c38;padding:8px;text-align:center}.acSt b{display:block;font:700 18px 'Chakra Petch',Arial,sans-serif}.acSt span{font-size:11px;color:#8a9bab;letter-spacing:1px}
.acSec{font:600 12px 'Chakra Petch',Arial,sans-serif;letter-spacing:2px;color:#8a9bab;margin:6px 0 0;display:flex;justify-content:space-between}
.acRow{display:flex;align-items:center;gap:10px;padding:10px 12px;background:rgba(255,255,255,.03);border:1px solid #1a2530}
.acRow .dot{width:9px;height:9px;border-radius:50%;background:#3a4856;flex:none}.acRow .dot.on{background:#7fd47a}.acRow .dot.mt{background:#ffb02e}
.acRow .nm{flex:1;min-width:0}.acRow .nm b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.acRow .nm small{color:#8a9bab;font-size:12px}
.acAdd{display:flex;gap:6px}.acAdd input{flex:1;min-width:0;background:#080c11;border:1px solid #2a3a48;color:#e6edf3;padding:10px;font:500 15px Inter,Arial,sans-serif;border-radius:0}
.acFoot{padding:14px 22px;border-top:1px solid #1f2c38;display:flex;justify-content:space-between;align-items:center}
#menu.ng .ngme{cursor:pointer;position:relative}#menu.ng .ngme:hover{border-color:#4fd6e8}
.acBadge{position:absolute;top:-6px;right:-6px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#ff6a55;color:#fff;font:700 11px/18px Inter,Arial,sans-serif;text-align:center}
.acSub{font:600 11px 'Chakra Petch',Arial,sans-serif;letter-spacing:1px;color:#7fd47a}
#acToasts{position:fixed;top:18px;left:50%;transform:translateX(-50%);z-index:20;display:flex;flex-direction:column;gap:8px;pointer-events:none}
.acToast{pointer-events:auto;display:flex;align-items:center;gap:10px;background:#0b1118;border:1px solid #4fd6e8;box-shadow:0 10px 30px rgba(0,0,0,.5);padding:12px 12px 12px 16px;color:#e6edf3;font:500 15px Inter,Arial,sans-serif;min-width:340px}
.acToast small{display:block;font:600 11px 'Chakra Petch',Arial,sans-serif;letter-spacing:2px;color:#4fd6e8}.acToast>div{flex:1}
.acToast button{font:700 14px 'Chakra Petch',Arial,sans-serif;cursor:pointer;border-radius:0;padding:10px 16px}.acToast .j{background:#4fd6e8;border:0;color:#071018}.acToast .x{background:none;border:1px solid #2a3a48;color:#9fb0c0;padding:10px 12px}
.olbtn.acInv{border-color:#4fd6e8}`;
{const st=document.createElement('style');st.textContent=AC_CSS;document.head.appendChild(st)}
function acPanel(){let p=$('acPanel');if(p)return p;p=document.createElement('aside');p.id='acPanel';p.hidden=true;p.setAttribute('aria-label','Account');document.body.appendChild(p);
  p.addEventListener('click',acClick);p.addEventListener('submit',e=>{e.preventDefault();acSubmit(e.target)});
  p.addEventListener('keydown',e=>{e.stopPropagation();if(e.code==='Escape')acShow(false)});return p}
function acShow(on,tab){const p=acPanel();AC.open=on;if(tab)AC.tab=tab;AC.err='';p.hidden=!on;if(on){acRender();if(acOn())acFriends().then(acRender);const i=p.querySelector('input');if(i&&!acOn())i.focus()}}
function acSet(err){AC.err=err||'';const e=$('acErr');if(e)e.textContent=AC.err}
async function acSubmit(f){const a=f.dataset.f;if(AC.busy)return;AC.busy=true;acSet('');const g=n=>(f.querySelector(`[name=${n}]`)||{}).value||'';
  try{if(a==='in')await acSignIn(g('u').trim(),g('p'));
    else if(a==='up'){if(g('p')!==g('p2'))throw new Error("Passwords don't match");await acSignUp(g('u').trim(),g('p'))}
    else if(a==='add'){await acAddFriend(g('u'));f.reset();acSet('Request sent')}}
  catch(e){acSet(e.message)}finally{AC.busy=false;acRender()}}
async function acClick(e){const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;const a=b.dataset.a,v=b.dataset.v;
  try{if(a==='close')acShow(false);else if(a==='tab'){AC.tab=v;acSet('');acRender()}
    else if(a==='out'){acSignOut();acShow(true)}
    else if(a==='acc')await acAccept(v);else if(a==='rm')await acRemove(v);
    else if(a==='inv'){b.disabled=true;await acInvite(v);b.textContent='SENT';return}
    else if(a==='join'){acShow(false);acJoinRoom(v);return}
    acRender()}catch(err){acSet(err.message)}}
function acRender(){acBadge();const p=$('acPanel');if(!p||p.hidden)return;
  if(!acOn()){const up=AC.tab==='up';
    p.innerHTML=`<div class="acH"><b>ACCOUNT</b><button data-a="close" aria-label="Close">✕</button></div><div class="acB">
      <div class="acTabs"><button data-a="tab" data-v="in" class="${up?'':'on'}">SIGN IN</button><button data-a="tab" data-v="up" class="${up?'on':''}">CREATE ACCOUNT</button></div>
      <form class="acF" data-f="${up?'up':'in'}" autocomplete="on">
        <label for="acU">USERNAME</label><input id="acU" name="u" autocomplete="username" maxlength="16" required>
        <label for="acP">PASSWORD</label><input id="acP" name="p" type="password" autocomplete="${up?'new-password':'current-password'}" required>
        ${up?'<label for="acP2">CONFIRM PASSWORD</label><input id="acP2" name="p2" type="password" autocomplete="new-password" required>':''}
        <p class="acErr" id="acErr">${esc3(AC.err)}</p><button class="acGo" type="submit" ${AC.busy?'disabled':''}>${up?'CREATE ACCOUNT':'SIGN IN'}</button></form>
      <p class="acNote">You can keep playing as a guest. An account saves your loadouts, settings and stats to any device, and lets you add friends and invite them straight into your lobby.${up?' Your username is also your online name. There is no email, so keep your password somewhere safe.':''}</p></div>`;return}
  const M=AC.me||{display_name:S.name||'',username:''},st=AC.stats||{matches:0,wins:0,kills:0,deaths:0},kd=st.deaths?(st.kills/st.deaths).toFixed(2):String(st.kills);
  const inRoom=NET.on&&NET.code,where=f=>!acOnline(f)?'Offline':f.status==='match'?'In a match':f.status==='room'?'In a lobby':'In the menu';
  const fr=AC.friends.map(e=>{const f=e.p,on=acOnline(f);return `<div class="acRow"><i class="dot ${on?(f.status==='match'?'mt':'on'):''}"></i><div class="nm"><b>${esc3(f.display_name)}</b><small>${where(f)}</small></div>
      ${inRoom&&on?`<button class="acSm p" data-a="inv" data-v="${f.id}">INVITE</button>`:''}${!inRoom&&on&&f.room_code&&f.status==='room'?`<button class="acSm" data-a="join" data-v="${esc3(f.room_code)}">JOIN</button>`:''}
      <button class="acSm" data-a="rm" data-v="${e.rid}" title="Remove friend" aria-label="Remove ${esc3(f.display_name)}">✕</button></div>`}).join('')||'<p class="acNote">No friends yet. Add someone by their username.</p>';
  const rin=AC.reqIn.map(e=>`<div class="acRow"><div class="nm"><b>${esc3(e.p.display_name)}</b><small>wants to be friends</small></div><button class="acSm p" data-a="acc" data-v="${e.rid}">ACCEPT</button><button class="acSm" data-a="rm" data-v="${e.rid}">DECLINE</button></div>`).join('');
  const rout=AC.reqOut.map(e=>`<div class="acRow"><div class="nm"><b>${esc3(e.p.display_name)}</b><small>request sent</small></div><button class="acSm" data-a="rm" data-v="${e.rid}">CANCEL</button></div>`).join('');
  p.innerHTML=`<div class="acH"><b>PROFILE</b><button data-a="close" aria-label="Close">✕</button></div><div class="acB">
    <div class="acMe"><div class="av">${esc3((M.display_name||'?')[0].toUpperCase())}</div><div><b>${esc3(M.display_name)}</b><small>@${esc3(M.username)} · loadouts and settings saved</small></div></div>
    <div class="acSt"><div><b>${st.matches}</b><span>MATCHES</span></div><div><b>${st.wins}</b><span>WINS</span></div><div><b>${st.kills}</b><span>KILLS</span></div><div><b>${kd}</b><span>K/D</span></div></div>
    ${rin?`<p class="acSec">FRIEND REQUESTS</p>${rin}`:''}
    <p class="acSec">FRIENDS · ${AC.friends.filter(e=>acOnline(e.p)).length} ONLINE${inRoom?'<span class="acSub">YOU\'RE IN ROOM '+esc3(NET.code)+'</span>':''}</p>${fr}
    ${inRoom?'':'<p class="acNote">Host or join a room to invite friends into it.</p>'}
    <p class="acSec">ADD A FRIEND</p><form class="acAdd" data-f="add"><input name="u" placeholder="Their username" maxlength="16" aria-label="Friend's username" autocomplete="off"><button class="acSm p" type="submit">ADD</button></form>
    <p class="acErr" id="acErr">${esc3(AC.err)}</p>${rout?`<p class="acSec">SENT</p>${rout}`:''}</div>
    <div class="acFoot"><span class="acNote">Signed in</span><button class="acSm" data-a="out">SIGN OUT</button></div>`}
/* the name badge (top right of the menu) opens the panel and shows requests waiting */
function acBadge(){const m=document.querySelector('#menu .ngme');if(!m)return;if(!m.dataset.ac){m.dataset.ac=1;m.setAttribute('role','button');m.tabIndex=0;m.title='Account and friends';
    m.addEventListener('click',()=>acShow(true));m.addEventListener('keydown',e=>{if(e.code==='Enter'||e.code==='Space'){e.preventDefault();acShow(true)}})}
  let b=m.querySelector('.acBadge');const n=AC.reqIn.length;if(n&&!b){b=document.createElement('span');b.className='acBadge';m.appendChild(b)}if(b){if(n)b.textContent=n;else b.remove()}
  let t=m.querySelector('.acTag');if(!t){t=document.createElement('small');t.className='acTag acSub';const txt=$('ngName')&&$('ngName').parentElement;if(txt)txt.appendChild(t)}
  if(t){const on=AC.friends.filter(e=>acOnline(e.p)).length;t.textContent=acOn()?(on?`● ${on} FRIEND${on>1?'S':''} ONLINE`:'● SIGNED IN'):'SIGN IN ›';t.style.color=acOn()?'#7fd47a':'#4fd6e8'}}
{const _rm=renderMenu;renderMenu=function(){const r=_rm.apply(this,arguments);try{acBadge()}catch(e){}return r}}
/* online lobby: an INVITE FRIENDS button next to COPY INVITE */
{const _or=olRender;olRender=function(){_or.apply(this,arguments);const el=$('olb');if(!el||el.hidden)return;const c=el.querySelector('[data-a=copy]');
  if(c&&!el.querySelector('.acInv')){const b=document.createElement('button');b.className='olbtn acInv';b.type='button';b.textContent=acOn()?'INVITE FRIENDS':'SIGN IN TO INVITE FRIENDS';
    b.onclick=e=>{e.stopPropagation();acShow(true,'in')};c.before(b)}}}
/* keys typed in the panel must not drive the game or the menu shortcuts */
addEventListener('keydown',e=>{const p=$('acPanel');if(p&&!p.hidden&&p.contains(e.target))e.stopImmediatePropagation()},true);
if(acOn())setTimeout(()=>acStart(false).catch(()=>{}),400);
setTimeout(acBadge,0);
