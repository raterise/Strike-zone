/* Map audit, run in the page (tools/look/audit.py): builds one map with recorders on box/ncyl and reports
   1. walkThrough: solid-looking boxes at body height that no collider covers (players and bullets pass through)
   2. invisible: colliders with nothing drawn where they stand (invisible walls)
   3. zfight: visible triangles lying in the same plane, facing the same way and overlapping (they flicker) */
window.mapAudit = function (id) {
  const rec = [], cyl = [];
  const _box = box, _ncyl = ncyl, _mc = mkChunked;
  let statArr = null;
  box = function (a, x, y, z, sx, sy, sz, c, ct, ry) { rec.push({a, x, y, z, sx, sy, sz, c, ry: ry || 0}); return _box.apply(this, arguments); };
  ncyl = function (a, p, q, r1, r2, c) { const r = Math.max(r1, r2); cyl.push({a, x0: Math.min(p[0], q[0]) - r, x1: Math.max(p[0], q[0]) + r, y0: Math.min(p[1], q[1]) - r, y1: Math.max(p[1], q[1]) + r, z0: Math.min(p[2], q[2]) - r, z1: Math.max(p[2], q[2]) + r, r}); return _ncyl.apply(this, arguments); };
  mkChunked = function (arr) { const m = _mc(arr); if (!statArr) statArr = arr; return m; };
  const _mv = mkVBO, _gm = genMap, extra = []; let inMap = false; genMap = function () { inMap = true; try { return _gm.apply(this, arguments); } finally { inMap = false; } };
  mkVBO = function (arr) { if (inMap && arr && arr.length > 300) extra.push(arr); return _mv(arr); }; /* glow (signs) and sway (foliage) meshes */
  try { S.map = id; startMatch(true); } finally { box = _box; ncyl = _ncyl; mkChunked = _mc; mkVBO = _mv; genMap = _gm; }
  const st = rec.filter(r => r.a === statArr && !(r.c && r.c[0] + r.c[1] + r.c[2] > 2.5));
  const R = v => Math.round(v * 100) / 100;
  /* ---- 1. walk-through ---- */
  /* a point counts as blocked if a player's centre can't get there: inside a collider grown by most of the body radius */
  const covered = (x, y, z) => COLL.some(b => x > b.x0 - .3 && x < b.x1 + .3 && z > b.z0 - .3 && z < b.z1 + .3 && y > b.y0 - .05 && y < b.y1 + .05);
  const sp0 = SPAWNS[0];
  const reach = (r, fl) => { const co = Math.cos(r.ry), si = Math.sin(r.ry);
    for (const [u, v] of [[.5, 0], [-.5, 0], [0, .5], [0, -.5]]) { const lx = u * r.sx + Math.sign(u) * .55, lz = v * r.sz + Math.sign(v) * .55, px = r.x + lx * co + lz * si, pz = r.z - lx * si + lz * co;
      if (Math.abs(px) > MAP - .5 || Math.abs(pz) > MAP - .5 || (MAPOL && !dtInPoly(px, pz, MAPOL))) continue;
      if (blockedAt(px, pz, .3, fl + .45, fl + 1.6)) continue; if (navPath(sp0[0], sp0[1], px, pz, sp0[2] || 0, fl)) return true; } return false; };
  const walk = [];
  for (const r of st) {
    if (r.sy < .6 || Math.min(r.sx, r.sz) < .12 || Math.max(r.sx, r.sz) < .3) continue;
    const fl = floorAt(r.x, r.z, .05, r.y + .3);
    if (r.y - fl > 1.2 || r.y + r.sy - fl < .6) continue; /* not at body height above the floor it stands on */
    const co = Math.cos(r.ry), si = Math.sin(r.ry); let n = 0, hit = 0;
    for (const u of [-.35, 0, .35]) for (const v of [-.35, 0, .35]) for (const h of [.25, .6]) {
      const lx = u * r.sx, lz = v * r.sz, px = r.x + lx * co + lz * si, pz = r.z - lx * si + lz * co, py = Math.max(r.y, fl + .5) + (Math.min(r.y + r.sy, fl + 1.7) - Math.max(r.y, fl + .5)) * h * 1.6;
      n++; if (covered(px, py, pz)) hit++;
    }
    if (hit / n < .5 && reach(r, fl)) walk.push({x: R(r.x), y: R(r.y), z: R(r.z), sx: R(r.sx), sy: R(r.sy), sz: R(r.sz), ry: R(r.ry), c: r.c.map(R), cov: R(hit / n)});
  }
  /* ---- 2. invisible walls: colliders with no drawn triangle touching them (static mesh and glow mesh) ---- */
  const TB = [], cell = 4, grid = new Map();
  const addTris = arr => { for (let o = 0; o + 30 <= arr.length; o += 30) { let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
      for (let k = 0; k < 3; k++) { const X = arr[o + k * 10], Y = arr[o + k * 10 + 1], Z = arr[o + k * 10 + 2]; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); z0 = Math.min(z0, Z); z1 = Math.max(z1, Z); }
      const id = TB.length; TB.push([x0, x1, y0, y1, z0, z1]);
      for (let gx = Math.floor(x0 / cell); gx <= Math.floor(x1 / cell); gx++) for (let gz = Math.floor(z0 / cell); gz <= Math.floor(z1 / cell); gz++) { const k = gx + ',' + gz; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(id); } } };
  addTris(statArr); for (const r of rec) if (r.a !== statArr && !TB.__g) { TB.__g = r.a; }
  if (TB.__g) addTris(TB.__g);
  const inv = [];
  for (const b of COLL) {
    if (b.tur || b.crate || b.y1 - b.y0 < .3) continue;
    const e = .06; let found = false;
    for (let gx = Math.floor((b.x0 - e) / cell); gx <= Math.floor((b.x1 + e) / cell) && !found; gx++) for (let gz = Math.floor((b.z0 - e) / cell); gz <= Math.floor((b.z1 + e) / cell) && !found; gz++) {
      for (const id of grid.get(gx + ',' + gz) || []) { const t = TB[id]; if (t[1] > b.x0 - e && t[0] < b.x1 + e && t[3] > b.y0 + .15 && t[2] < b.y1 - .05 && t[5] > b.z0 - e && t[4] < b.z1 + e) { found = true; break; } } }
    if (!found) inv.push({x0: R(b.x0), x1: R(b.x1), y0: R(b.y0), y1: R(b.y1), z0: R(b.z0), z1: R(b.z1), nd: !!b.nd, edge: Math.max(Math.abs(b.x0), Math.abs(b.x1), Math.abs(b.z0), Math.abs(b.z1)) > MAP - 3});
  }
  /* ---- 3. z-fighting: coplanar, same-facing, overlapping triangles ---- */
  /* the static mesh plus the glow and sway meshes: a flush sign board fights the wall just like two boxes do */
  const A = statArr.concat(...extra), nt = A.length / 30, buckets = new Map();
  for (let t = 0; t < nt; t++) {
    const o = t * 30, P = k => [A[o + k * 10], A[o + k * 10 + 1], A[o + k * 10 + 2]], p = P(0), q = P(1), r = P(2);
    const e1 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], e2 = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const L = Math.hypot(...n); if (L < 4e-3) continue; /* slivers under ~2 mm^2 can't be seen */ n = n.map(v => v / L);
    const ax = Math.abs(n[0]) > .999 ? 0 : Math.abs(n[1]) > .999 ? 1 : Math.abs(n[2]) > .999 ? 2 : -1; if (ax < 0) continue; /* axis-aligned faces only: that's where boxes meet */
    const d = Math.round(p[ax] * 500), key = ax + ':' + Math.sign(n[ax]) + ':' + d;
    const u = (ax + 1) % 3, v = (ax + 2) % 3;
    const tri2 = [[p[u], p[v]], [q[u], q[v]], [r[u], r[v]]], col = [A[o + 6], A[o + 7], A[o + 8]];
    if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push({t: tri2, col, area: L / 2, c: [(p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3, (p[2] + q[2] + r[2]) / 3], m: A[o + 9]});
  }
  const sep = (A2, B2) => { for (const T of [A2, B2]) for (let i = 0; i < 3; i++) { const a = T[i], b = T[(i + 1) % 3], nx = b[1] - a[1], ny = a[0] - b[0];
      const pa = A2.map(p => p[0] * nx + p[1] * ny), pb = B2.map(p => p[0] * nx + p[1] * ny);
      if (Math.max(...pa) <= Math.min(...pb) + 1e-4 || Math.max(...pb) <= Math.min(...pa) + 1e-4) return true; } return false; };
  const zf = [];
  for (const [key, list] of buckets) {
    if (list.length < 2 || list.length > 4000) continue; if (key.startsWith('1:-1:') && Math.abs(+key.split(':')[2]) < 15) continue;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1], a.c[2] - b.c[2]) > 40) continue;
      if (!sep(a.t, b.t)) { const same = a.col.every((v, k) => Math.abs(v - b.col[k]) < .01) && a.m === b.m; zf.push({at: a.c.map(R), plane: key, same, ca: a.col.map(R), cb: b.col.map(R), ma: a.m, mb: b.m, ar: R(a.area), br: R(b.area)}); }
    }
  }
  /* group z-fight hits that are near each other */
  const groups = [];
  for (const z of zf) { const g = groups.find(g => g.plane === z.plane && Math.hypot(g.at[0] - z.at[0], g.at[1] - z.at[1], g.at[2] - z.at[2]) < 3); if (g) { g.n++; g.same = g.same && z.same; } else groups.push({...z, n: 1}); }
  return {map: id, boxes: st.length, colliders: COLL.length, walkThrough: walk, invisible: inv, zfight: groups.filter(g => !g.same).sort((a, b) => b.n - a.n), zfightSameColour: groups.filter(g => g.same).length};
};
