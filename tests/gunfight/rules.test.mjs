// Gunfight rules engine tests: node tests/gunfight/rules.test.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const GFR = require('../../src/d33_gf_rules.js');

let fails = 0, n = 0;
function t(name, fn) { n++; try { fn(); } catch (e) { fails++; console.log('FAIL', name, '\n ', e.message); } }
const people = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }, { id: 'd', name: 'D' }];
function mk(seed = 5) { const R = GFR.assign(people, 2); return GFR.create({ roster: R, now: 0, seed, map: 'saltworks' }); }
const live = st => { const ev = GFR.step(st, st.tEnd + .01); assert.equal(st.phase, 'live'); return ev; };
const slot = (st, id) => st.slots.find(s => s.id === id);
const g = (st, now, s, v, d, w) => GFR.hit(st, now, { s: s.s, v: v.s, d, w: w || st.load.p.id, k: 'g' });
// kill with a token bucket that refills: one shot per second at the weapon's per-hit cap
function kill(st, now, s, v) { let k = 0; while (v.alive && k < 200) { const cap = GFR.CAP[st.load.p.id][0]; g(st, now + k * .6, s, v, Math.min(cap, v.hp)); k++; } assert.ok(!v.alive, 'victim should be dead'); return now + k * .6; }

t('teams are 2v2, people alternate, bots fill', () => {
  const R = GFR.assign(people.slice(0, 3), 2, ['Rook']);
  assert.equal(R.length, 4); assert.deepEqual(R.map(r => r.team).sort(), [0, 0, 1, 1]); assert.equal(R.filter(r => r.bot).length, 1);
  assert.equal(GFR.assign(people.concat([{ id: 'e', name: 'E' }]), 2).filter(r => !r.bot).length, 4, 'extra people are not given a slot');
});
t('round 1 starts with a countdown plus loadout reveal, then 40 s live', () => {
  const st = mk(); assert.equal(st.phase, 'count'); assert.equal(st.tEnd, GFR.CFG.countT + GFR.CFG.revealT);
  live(st); assert.equal(st.tEnd - st.t0, 40);
});
t('no hits count during the countdown', () => { const st = mk(); assert.equal(g(st, 1, st.slots[0], st.slots[1], 20), null); });
t('friendly fire is off', () => { const st = mk(); live(st); const [a, b] = st.slots.filter(s => s.team === 0); assert.equal(g(st, 6, a, b, 20), null); });
t('eliminating both enemies wins the round at once', () => {
  const st = mk(); live(st); const A = st.slots.find(s => s.team === 0), [e1, e2] = st.slots.filter(s => s.team === 1);
  let now = kill(st, 6, A, e1); now = kill(st, now, A, e2); GFR.step(st, now);
  assert.equal(st.phase, 'post'); assert.deepEqual(st.score, [1, 0]); assert.equal(st.last.w, 0);
});
t('a trade (both teams out together) is a draw', () => {
  const st = mk(); live(st); const [a1, a2] = st.slots.filter(s => s.team === 0), [b1, b2] = st.slots.filter(s => s.team === 1);
  let now = kill(st, 6, a1, b1); now = kill(st, now, b2, a2); // 1v1 left: a1 vs b2
  const cap = GFR.CAP[st.load.p.id][0];
  // a1 kills b2, and b2's last shot (fired before dying) lands within the trade window
  b2.hp = cap * .5; a1.hp = cap * .5; const t0 = now + 2;
  g(st, t0, a1, b2, cap); g(st, t0 + .1, b2, a1, cap); GFR.step(st, t0 + .1);
  assert.equal(st.last.w, -1); assert.deepEqual(st.score, [0, 0]);
});
t('a shot after the trade window is rejected', () => {
  const st = mk(); live(st); const [a1] = st.slots.filter(s => s.team === 0), [b1] = st.slots.filter(s => s.team === 1);
  const now = kill(st, 6, a1, b1); assert.equal(g(st, now + .5, b1, a1, 10), null);
});
t('time out starts 10 s overtime with the flag', () => {
  const st = mk(); live(st); GFR.step(st, st.tEnd + .01); assert.equal(st.phase, 'ot'); assert.ok(st.obj.on); assert.equal(st.tEnd - st.t0, 10);
});
function toOT(st) { live(st); GFR.step(st, st.tEnd + .01); return st.t0; }
const O = GFR.MAPS.saltworks.obj;
t('standing on the flag alone captures it in 3 s and wins', () => {
  const st = mk(); let now = toOT(st); const a = st.slots.find(s => s.team === 0);
  GFR.setPos(st, a.s, O.x, 0, O.z);
  for (let i = 0; i < 40 && st.phase === 'ot'; i++) { now += .1; GFR.step(st, now); }
  assert.equal(st.phase, 'post'); assert.equal(st.last.w, 0); assert.match(st.last.why, /Captured/);
});
t('an enemy on the flag stops the capture (contested)', () => {
  const st = mk(); let now = toOT(st); const a = st.slots.find(s => s.team === 0), b = st.slots.find(s => s.team === 1);
  GFR.setPos(st, a.s, O.x, 0, O.z); for (let i = 0; i < 10; i++) { now += .1; GFR.step(st, now); }
  const p0 = st.obj.prog; assert.ok(p0 > .2 && p0 < .5, 'some progress ' + p0);
  GFR.setPos(st, b.s, O.x + 1, 0, O.z); for (let i = 0; i < 30; i++) { now += .1; GFR.step(st, now); }
  assert.ok(st.obj.contest); assert.equal(st.obj.prog, p0, 'progress frozen while contested'); assert.equal(st.phase, 'ot');
});
t('a dead enemy does not contest', () => {
  const st = mk(); let now = toOT(st); const a = st.slots.find(s => s.team === 0), b = st.slots.find(s => s.team === 1);
  GFR.setPos(st, a.s, O.x, 0, O.z); GFR.setPos(st, b.s, O.x, 0, O.z); b.alive = false;
  for (let i = 0; i < 40 && st.phase === 'ot'; i++) { now += .1; GFR.step(st, now); } assert.equal(st.last && st.last.w, 0);
});
t('overtime runs out: more health wins', () => {
  const st = mk(); toOT(st); const b = st.slots.find(s => s.team === 1); b.hp = 60; GFR.step(st, st.tEnd + .01);
  assert.equal(st.last.w, 0); assert.match(st.last.why, /health/);
});
t('overtime runs out level on health: draw', () => { const st = mk(); toOT(st); GFR.step(st, st.tEnd + .01); assert.equal(st.last.w, -1); assert.deepEqual(st.score, [0, 0]); });
t('loadouts change every two rounds; sides swap every two', () => {
  const st = mk(9); const L = [], S = [];
  for (let r = 1; r <= 6; r++) { L.push(st.loadI); S.push(st.side); toOT(st); GFR.step(st, st.tEnd + .01); GFR.step(st, st.tEnd + .01); }
  assert.equal(L[0], L[1]); assert.equal(L[2], L[3]); assert.equal(L[4], L[5]); assert.notEqual(L[1], L[2]); assert.notEqual(L[3], L[4]);
  assert.deepEqual(S, [0, 0, 1, 1, 0, 0]);
});
t('spawns: teams start at opposite ends and swap', () => {
  const st = mk(); const a = st.slots.find(s => s.team === 0); const z1 = a.z; toOT(st); GFR.step(st, st.tEnd + .01); GFR.step(st, st.tEnd + .01);
  toOT(st); GFR.step(st, st.tEnd + .01); GFR.step(st, st.tEnd + .01); assert.equal(st.round, 3); assert.equal(Math.sign(a.z), -Math.sign(z1));
});
t('first to six wins the match', () => {
  const st = mk(); let now = 0;
  for (let r = 0; r < 6; r++) { live(st); const A = st.slots.find(s => s.team === 0); for (const e of st.slots.filter(s => s.team === 1)) now = kill(st, st.t0 + 1, A, e); GFR.step(st, now); GFR.step(st, st.tEnd + .01); }
  assert.equal(st.phase, 'over'); assert.equal(st.winner, 0); assert.deepEqual(st.score, [6, 0]);
});
t('everyone starts each round on full health', () => {
  const st = mk(); live(st); const [a] = st.slots.filter(s => s.team === 0), [b] = st.slots.filter(s => s.team === 1); g(st, 6, a, b, 20);
  GFR.step(st, st.tEnd + .01); GFR.step(st, st.tEnd + .01); GFR.step(st, st.tEnd + .01); assert.equal(st.round, 2); assert.ok(st.slots.every(s => s.hp === 100 && s.alive));
});
t('cheats: wrong weapon, too much damage, too fast', () => {
  const st = mk(); live(st); const [a] = st.slots.filter(s => s.team === 0), [b] = st.slots.filter(s => s.team === 1);
  const other = Object.keys(GFR.CAP).find(w => w !== st.load.p.id && w !== st.load.s.id);
  assert.equal(g(st, 6, a, b, 10, other), null, 'weapon not in the loadout');
  assert.equal(g(st, 6, a, b, GFR.CAP[st.load.p.id][0] * 1.5), null, 'over the damage cap');
  let ok = 0; for (let i = 0; i < 100; i++) if (g(st, 6.001, a, b, 1)) ok++; // 100 hits in a millisecond
  assert.ok(ok < 100, 'rate limited'); assert.equal(GFR.hit(st, 7, { s: a.s, v: b.s, d: 200, k: 'm' }), null, 'melee cap');
});
t('a disconnect during the round eliminates that player; the team forfeits after 20 s gone', () => {
  const st = mk(); live(st); const [b1, b2] = st.slots.filter(s => s.team === 1);
  GFR.setConn(st, b1.s, false, 6); assert.ok(!b1.alive); GFR.setConn(st, b2.s, false, 6); GFR.step(st, 6.1);
  assert.equal(st.last.w, 0, 'round goes to the side still there'); GFR.step(st, 30); assert.equal(st.phase, 'over'); assert.equal(st.winner, 0);
});
t('a player who reconnects plays again next round', () => {
  const st = mk(); live(st); const b1 = st.slots.find(s => s.team === 1); GFR.setConn(st, b1.s, false, 6); GFR.setConn(st, b1.s, true, 7);
  assert.ok(!b1.alive); const A = st.slots.find(s => s.team === 0); let now = 7; for (const e of st.slots.filter(s => s.team === 1 && s.alive)) now = kill(st, now, A, e);
  GFR.step(st, now); GFR.step(st, st.tEnd + .01); assert.ok(b1.alive && b1.hp === 100);
});
t('snapshots are small', () => { const st = mk(); assert.ok(JSON.stringify(GFR.snap(st, 1)).length < 400); });
t('restart keeps teams and gives a fresh match', () => { const st = mk(); st.score = [3, 2]; const n2 = GFR.restart(st, 50); assert.deepEqual(n2.score, [0, 0]); assert.deepEqual(n2.slots.map(s => s.team), st.slots.map(s => s.team)); });
t('1v1: one each side, solo spawn in the middle of the bay, a kill ends the round', () => {
  const R = GFR.assign([{ id: 'a', name: 'A' }], 1, ['Rook']); assert.equal(R.length, 2); assert.deepEqual(R.map(r => r.team).sort(), [0, 1]);
  const st = GFR.create({ roster: R, now: 0, seed: 3, map: 'saltworks', cfg: { size: 1 } });
  assert.equal(st.slots[0].x, 0); assert.equal(st.slots[1].x, 0); assert.ok(st.slots[0].z * st.slots[1].z < 0);
  live(st); kill(st, 6, st.slots[0], st.slots[1]); GFR.step(st, 20); assert.equal(st.last.w, st.slots[0].team);
  // sides still swap on round 3
  for (let r = 0; r < 2; r++) { GFR.step(st, st.tEnd + .01); if (st.phase === 'count') { toOT(st); GFR.step(st, st.tEnd + .01); } }
  assert.equal(st.round, 3); assert.equal(st.side, 1); assert.ok(st.slots[0].z > 0, 'team 0 starts at the south end after the swap');
});
console.log(`${n - fails}/${n} passed`); process.exit(fails ? 1 : 0);
