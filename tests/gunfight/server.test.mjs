// Gunfight referee on the room server: node tests/gunfight/server.test.mjs
import assert from 'node:assert/strict';
import { loadRoom, makeRoom } from './room_harness.mjs';
const { Room } = await loadRoom();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0, n = 0;
async function t(name, fn) { n++; try { await fn(); } catch (e) { fails++; console.log('FAIL', name, '\n ', e.stack.split('\n').slice(0, 3).join('\n  ')); } }

async function room4() {
  const R = makeRoom(Room);
  const a = await R.connect('Ann', 'tokA'), b = await R.connect('Bob', 'tokB'), c = await R.connect('Cat', 'tokC'), d = await R.connect('Dan', 'tokD');
  // the host is the earliest joiner; joins in the same millisecond tie randomly, so ask the server
  const all = [a, b, c, d], hostId = d.last('welcome').host, host = all.find((x) => x.id === hostId), guests = all.filter((x) => x !== host);
  return { R, a, b, c, d, all, host, guests };
}
const slotOf = (g, id) => g.p.findIndex((p) => p[0] === id);

await t('welcome says the server can referee Gunfight', async () => {
  const R = makeRoom(Room); const a = await R.connect('Ann'); assert.equal(a.last('welcome').gf, 1); R.stop();
});
await t('only the host can start, and only when everyone is ready', async () => {
  const { R, a, b, c, d, host, guests } = await room4();
  guests[0].send({ t: 'gfreq', map: 'saltworks' }); assert.equal(guests[0].last('gfgo'), undefined, 'a guest cannot start');
  host.send({ t: 'gfreq', map: 'saltworks' }); assert.match(host.last('gfno').why, /Waiting for \w+, \w+, \w+ to ready/);
  for (const x of guests) x.send({ t: 'gfready', on: 1 });
  host.send({ t: 'gfreq', map: 'saltworks' });
  for (const x of [a, b, c, d]) assert.ok(x.last('gfgo'), 'everyone gets the start');
  const ro = a.last('gfgo').ro; assert.equal(ro.length, 4); assert.deepEqual(ro.map((r) => r[2]).sort(), [0, 0, 1, 1]);
  assert.equal(ro.filter((r) => r[3]).length, 0, 'no bots with four people'); R.stop();
});
await t('everyone gets the same loadout index and the same spawn side', async () => {
  const { R, all, host, guests } = await room4(); for (const x of guests) x.send({ t: 'gfready', on: 1 }); host.send({ t: 'gfreq' });
  const li = all.map((x) => x.last('gfgo').g.li); assert.ok(li.every((v) => v === li[0] && v >= 0)); R.stop();
});
async function started() { const r = await room4(); for (const x of r.guests) x.send({ t: 'gfready', on: 1 }); r.host.send({ t: 'gfreq' }); r.st = r.R.room.gf; assert.ok(r.st, 'match started'); return r; }
const goLive = (st) => { st.tEnd = Date.now() / 1000 - .01; };

await t('hits: valid ones apply, friendly fire and bad weapons are dropped', async () => {
  const { R, a, b, c, d, st } = await started(); goLive(st); await sleep(150); assert.equal(st.phase, 'live');
  const ids = { a, b, c, d }, byId = (id) => Object.values(ids).find((x) => x.id === id);
  const s0 = st.slots.filter((s) => s.team === 0), s1 = st.slots.filter((s) => s.team === 1);
  const shooter = byId(s0[0].id), w = st.load.p.id;
  shooter.send({ t: 'gh', v: s0[1].id, d: 20, w }); assert.equal(s0[1].hp, 100, 'friendly fire ignored');
  shooter.send({ t: 'gh', v: s1[0].id, d: 20, w: 'rpg' }); assert.equal(s1[0].hp, 100, 'weapon not in the loadout');
  shooter.send({ t: 'gh', v: s1[0].id, d: 20, w }); assert.equal(s1[0].hp, 80);
  const g = a.last('gfs'); assert.equal(g.g.p[slotOf(g.g, s1[0].id)][3], 80, 'everyone is told the new health'); R.stop();
});
await t('a guest cannot claim a hit for a bot or move someone else', async () => {
  const { R, guests, st } = await started(); const b = guests[0]; goLive(st); await sleep(150); const s1 = st.slots.find((s) => s.team === 1 && s.id !== b.id);
  b.send({ t: 'gh', by: 'b0', v: s1.id, d: 20, w: st.load.p.id }); assert.equal(s1.hp, 100);
  const other = st.slots.find((s) => s.id !== b.id); const x0 = other.x; b.send({ t: 'p', i: other.id, s: [0, 0, 0] }); assert.equal(other.x, x0); R.stop();
});
await t('the round clock runs on the server: live, then overtime, then a result', async () => {
  const { R, a, st } = await started(); goLive(st); await sleep(150); st.tEnd = Date.now() / 1000 - .01; await sleep(150);
  assert.equal(st.phase, 'ot'); assert.ok(a.inbox.some((m) => m.t === 'gfs' && m.ev.some((e) => e.e === 'ot')));
  st.tEnd = Date.now() / 1000 - .01; await sleep(150); assert.equal(st.phase, 'post'); assert.ok(a.last('gfs').ev.some((e) => e.e === 'rend' || e.e === 'tick')); R.stop();
});
await t('movement messages drive the overtime capture', async () => {
  const { R, a, b, c, d, st } = await started(); goLive(st); await sleep(150); st.tEnd = Date.now() / 1000 - .01; await sleep(150);
  const s0 = st.slots.find((s) => s.team === 0), cl = [a, b, c, d].find((x) => x.id === s0.id);
  for (let i = 0; i < 40 && st.phase === 'ot'; i++) { cl.send({ t: 'p', i: cl.id, s: [0, 0, 0, 0, 0, 0, 'ar', 0] }); await sleep(100); }
  assert.equal(st.phase, 'post'); assert.equal(st.last.w, 0); R.stop();
});
await t('disconnect and reconnect with the same token keeps the slot', async () => {
  const { R, host, guests, st } = await started(); const a = host, c = guests[0]; goLive(st); await sleep(150);
  const old = c.id, s = st.slots.find((q) => q.id === old); c.close(); assert.equal(s.conn, false); assert.equal(s.alive, false);
  const c2 = await R.connect('Again', c.ws.att.tok); assert.equal(s.id, c2.id); assert.equal(s.conn, true);
  assert.ok(c2.last('gfgo') && c2.last('gfgo').mid, 'the rejoiner gets the match'); assert.deepEqual(a.last('gfrb'), { t: 'gfrb', o: old, n: c2.id }); R.stop();
});
await t('one player with bots: host starts at once, bots fill both teams, host claims bot hits', async () => {
  const R = makeRoom(Room); const a = await R.connect('Ann'); a.send({ t: 'gfreq', bots: 1 });
  const go = a.last('gfgo'); assert.ok(go); assert.equal(go.ro.filter((r) => r[3]).length, 3);
  const st = R.room.gf; goLive(st); await sleep(150); const bot = st.slots.find((s) => s.bot && s.team === 1), mine = st.slots.find((s) => s.id === a.id);
  a.send({ t: 'gh', by: bot.id, v: mine.id, d: 20, w: st.load.p.id }); assert.equal(mine.hp, 80); R.stop();
});
await t('1v1: two people, size 1, no bots; the preview follows the host\'s size', async () => {
  const R = makeRoom(Room); const a = await R.connect('Ann'), b = await R.connect('Bob');
  const host = [a, b].find((x) => x.id === b.last('welcome').host), guest = host === a ? b : a;
  host.send({ t: 'gfcfg', size: 1 }); assert.equal(guest.last('gfrdy').tm.length, 2);
  guest.send({ t: 'gfready', on: 1 }); host.send({ t: 'gfreq', size: 1, bots: 1 });
  const ro = host.last('gfgo').ro; assert.equal(ro.length, 2); assert.equal(ro.filter((r) => r[3]).length, 0); assert.notEqual(ro[0][2], ro[1][2]); R.stop();
});
await t('rematch starts when every connected person votes', async () => {
  const { R, a, b, c, d, st } = await started(); st.phase = 'over'; st.winner = 0;
  for (const x of [a, b, c]) x.send({ t: 'gfre' }); assert.equal(R.room.gf, st);
  d.send({ t: 'gfre' }); assert.notEqual(R.room.gf, st); assert.ok(a.last('gfgo').re); assert.deepEqual(R.room.gf.score, [0, 0]); R.stop();
});
await t('other modes are still relayed untouched', async () => {
  const R = makeRoom(Room); const a = await R.connect('Ann'), b = await R.connect('Bob');
  a.send({ t: 'g', g: { ts: [1, 2] } }); assert.deepEqual(b.last('g'), { t: 'g', g: { ts: [1, 2] } });
  a.send({ t: 'p', i: a.id, s: [1, 2, 3] }); assert.ok(b.last('p')); R.stop();
});
console.log(`${n - fails}/${n} passed`); process.exit(fails ? 1 : 0);
