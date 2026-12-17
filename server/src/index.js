// Strike Zone online server.
// Each room code maps to one Durable Object. The room keeps the list of connected players,
// relays every message to the other players, and picks a host (the longest-connected player).
// The host's browser runs the bots and the match rules; everyone else sends their own movement and shots.
//
// Gunfight is the exception: for a Gunfight match the room itself is the referee (see the gf* methods below).
// It assigns teams, picks loadouts and spawns, runs the round timers and overtime flag, applies every hit
// (after checking it) and keeps the score. Browsers only send movement and the hits they claim.
// Every other mode is relayed exactly as before.
import { DurableObject } from "cloudflare:workers";
import "../../src/d33_gf_rules.js";
const GFR = globalThis.GFR;

const MAX_PLAYERS = 12;
const CORS = { "Access-Control-Allow-Origin": "*" };
const BOT_NAMES = ["Rook", "Vex", "Havoc", "Kestrel", "Grim", "Nova"];
const now = () => Date.now() / 1000;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/" || url.pathname === "/health") {
      return new Response("Strike Zone server OK", { headers: CORS });
    }
    const m = url.pathname.match(/^\/room\/([A-Za-z0-9]{4,8})$/);
    if (!m) return new Response("Not found", { status: 404, headers: CORS });
    if (req.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected a websocket", { status: 426, headers: CORS });
    }
    const room = env.ROOMS.get(env.ROOMS.idFromName(m[1].toUpperCase()));
    return room.fetch(req);
  },
};

export class Room extends DurableObject {
  peers() {
    return this.ctx.getWebSockets().map((ws) => ({ ws, ...(ws.deserializeAttachment() || {}) })).filter((p) => p.id);
  }
  hostId(peers) {
    peers = peers || this.peers();
    let best = null;
    for (const p of peers) if (!best || p.joined < best.joined) best = p;
    return best ? best.id : null;
  }
  broadcast(text, except) {
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except) continue;
      try { ws.send(text); } catch (e) {}
    }
  }
  async fetch(req) {
    const url = new URL(req.url);
    const name = (url.searchParams.get("name") || "Player").replace(/[^\w \-]/g, "").slice(0, 16) || "Player";
    const tok = (url.searchParams.get("tok") || "").replace(/[^\w]/g, "").slice(0, 24);
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    const peers = this.peers();
    if (peers.length >= MAX_PLAYERS) {
      server.send(JSON.stringify({ t: "full" }));
      server.close(4000, "Room full");
      return new Response(null, { status: 101, webSocket: client });
    }
    const id = crypto.randomUUID().slice(0, 6);
    server.serializeAttachment({ id, name, tok, joined: Date.now() + Math.random() });
    const all = this.peers();
    server.send(JSON.stringify({ t: "welcome", id, host: this.hostId(all), gf: 1, peers: all.filter((p) => p.id !== id).map((p) => ({ id: p.id, name: p.name })) }));
    this.broadcast(JSON.stringify({ t: "join", id, name }), server);
    this.gfRejoin(server, id, tok);
    this.gfPreview();
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, msg) {
    if (typeof msg !== "string" || msg.length > 16000) return;
    // Gunfight messages are for the referee, not the other players.
    if (msg.startsWith('{"t":"g')) { if (this.gfMessage(ws, msg)) return; }
    else if (this.gf && (msg.startsWith('{"t":"p"') || msg.startsWith('{"t":"b"'))) this.gfMove(ws, msg);
    // Relay as-is to everyone else. Messages are small JSON strings sent by the game.
    this.broadcast(msg, ws);
  }
  async webSocketClose(ws, code) { this.left(ws); try { ws.close(1000, "bye"); } catch (e) {} }
  async webSocketError(ws) { this.left(ws); }
  left(ws) {
    const a = ws.deserializeAttachment() || {};
    if (!a.id || a.gone) return;
    ws.serializeAttachment({ ...a, gone: true, id: null });
    const rest = this.peers();
    this.broadcast(JSON.stringify({ t: "leave", id: a.id, host: this.hostId(rest) }), ws);
    if (this.ready) this.ready.delete(a.id);
    this.gfPreview();
    if (this.gf) {
      const s = this.gf.slots.find((q) => q.id === a.id && !q.bot);
      if (s) this.gfEvents(GFR.setConn(this.gf, s.s, false, now()));
      if (!rest.length) this.gfStop();
    }
  }

  // ---------------- Gunfight referee ----------------
  sendTo(id, o) { const p = this.peers().find((q) => q.id === id); if (p) try { p.ws.send(JSON.stringify(o)); } catch (e) {} }
  gfMessage(ws, msg) {
    let m; try { m = JSON.parse(msg); } catch (e) { return true; }
    const me = ws.deserializeAttachment() || {};
    if (!me.id) return true;
    const peers = this.peers(), host = this.hostId(peers);
    switch (m.t) {
      case "gfready": {
        this.ready = this.ready || new Set();
        if (m.on) this.ready.add(me.id); else this.ready.delete(me.id);
        this.gfPreview();
        return true;
      }
      case "gfcfg": { // the host changed the team size: update the lobby's team preview
        if (me.id !== host) return true;
        this.gfSize = Math.max(1, Math.min(3, m.size | 0 || 2)); this.gfPreview(); return true;
      }
      case "gfreq": { // the host starts a Gunfight match
        if (me.id !== host) return true;
        if (this.gf && this.gf.phase !== "over") return true;
        const ready = this.ready || new Set(), notReady = peers.filter((p) => p.id !== host && !ready.has(p.id));
        if (notReady.length) { this.sendTo(me.id, { t: "gfno", why: `Waiting for ${notReady.map((p) => p.name).join(", ")} to ready up` }); return true; }
        const people = peers.slice().sort((a, b) => a.joined - b.joined);
        const size = Math.max(1, Math.min(3, m.size | 0 || 2));
        const roster = GFR.assign(people.map((p) => ({ id: p.id, name: p.name })), size, BOT_NAMES);
        if (!m.bots && roster.some((r) => r.bot) && people.length < size * 2) {
          // without bots both teams need people
          if (roster.filter((r) => !r.bot && r.team === 0).length === 0 || roster.filter((r) => !r.bot && r.team === 1).length === 0) {
            this.sendTo(me.id, { t: "gfno", why: "Gunfight needs a player on each team (or turn bots on)" }); return true;
          }
        }
        const map = GFR.MAPS[m.map] ? m.map : GFR.MAP_IDS[0];
        const win = Math.max(3, Math.min(8, m.win | 0 || 6)), roundT = Math.max(30, Math.min(90, m.rt | 0 || 40));
        this.gf = GFR.create({ roster, now: now(), seed: (Math.random() * 2 ** 31) | 0, map, cfg: { size, win, roundT } });
        this.gfToks = Object.fromEntries(people.map((p) => [p.id, p.tok]));
        this.ready = new Set(); this.rematch = new Set();
        this.broadcast(JSON.stringify({ t: "gfgo", ro: this.gfRoster(), g: GFR.snap(this.gf, now()), ev: [{ e: "round", r: 1, load: this.gf.loadI, newLoad: true, side: 0 }] }));
        this.gfStartTick();
        return true;
      }
      case "gh": { // a hit claimed by a shooter (or by the host for one of its bots)
        const st = this.gf; if (!st) return true;
        let s;
        if (m.by) { if (me.id !== host) return true; s = st.slots.find((q) => q.id === m.by && q.bot); }
        else s = st.slots.find((q) => q.id === me.id);
        const v = st.slots.find((q) => q.id === m.v);
        if (!s || !v) return true;
        const ev = GFR.hit(st, now(), { s: s.s, v: v.s, d: +m.d, w: String(m.w || ""), k: m.k === "n" || m.k === "m" ? m.k : "g", hs: m.hs ? 1 : 0 });
        if (ev) this.gfEvents(ev.concat(GFR.step(st, now())));
        return true;
      }
      case "gfre": { // rematch vote: starts when every connected person has voted (the host's vote is enough on its own with bots only)
        const st = this.gf; if (!st || st.phase !== "over") return true;
        this.rematch = this.rematch || new Set(); this.rematch.add(me.id);
        const humans = st.slots.filter((q) => !q.bot && q.conn).map((q) => q.id);
        this.broadcast(JSON.stringify({ t: "gfrv", ids: [...this.rematch] }));
        if (humans.every((id) => this.rematch.has(id))) {
          this.gf = GFR.restart(st, now()); this.rematch = new Set();
          this.broadcast(JSON.stringify({ t: "gfgo", re: 1, ro: this.gfRoster(), g: GFR.snap(this.gf, now()), ev: [{ e: "round", r: 1, load: this.gf.loadI, newLoad: true, side: 0 }] }));
          this.gfStartTick();
        }
        return true;
      }
      case "gflobby": { // the host takes everyone back to the room's menu
        if (me.id !== host) return true;
        this.gfStop(); this.gf = null; this.broadcast(JSON.stringify({ t: "gfend" }));
        return true;
      }
    }
    return false; // not a Gunfight message: relay it
  }
  // who is ready, and the teams the server would pick right now (shown in the lobby before the start)
  gfPreview() {
    if (this.gf && this.gf.phase !== "over") return;
    const people = this.peers().sort((a, b) => a.joined - b.joined);
    const tm = GFR.assign(people.map((p) => ({ id: p.id, name: p.name })), this.gfSize || 2).filter((r) => !r.bot).map((r) => [r.id, r.team]);
    this.broadcast(JSON.stringify({ t: "gfrdy", ids: [...(this.ready || [])], tm }));
  }
  gfRoster() { return this.gf.slots.map((s) => [s.id, s.name, s.team, s.bot ? 1 : 0]); }
  // movement the game already sends ('p' for a person, 'b' for the host's bots): the referee needs it for the flag
  gfMove(ws, msg) {
    const st = this.gf; if (!st || st.phase === "over") return;
    let m; try { m = JSON.parse(msg); } catch (e) { return; }
    const me = ws.deserializeAttachment() || {};
    if (m.t === "p") {
      if (m.i !== me.id || !Array.isArray(m.s)) return; // you can only move yourself
      const s = st.slots.find((q) => q.id === me.id); if (s) GFR.setPos(st, s.s, +m.s[0], +m.s[1], +m.s[2]);
    } else if (m.t === "b" && me.id === this.hostId() && Array.isArray(m.b)) {
      for (const b of m.b) { const s = st.slots.find((q) => q.id === b[0] && q.bot); if (s) GFR.setPos(st, s.s, +b[1], +b[2], +b[3]); }
    }
  }
  gfEvents(ev) {
    if (!ev || !ev.length || !this.gf) return;
    this.broadcast(JSON.stringify({ t: "gfs", g: GFR.snap(this.gf, now()), ev }));
    this.gfLast = Date.now();
  }
  gfStartTick() {
    this.gfStop();
    this.gfLast = 0;
    this.gfTimer = setInterval(() => {
      const st = this.gf; if (!st) return this.gfStop();
      const ev = GFR.step(st, now());
      if (ev.length) this.gfEvents(ev);
      else if (Date.now() - this.gfLast > (st.phase === "ot" ? 150 : 400)) this.gfEvents([{ e: "tick" }]);
      if (st.phase === "over") this.gfStop();
    }, 100);
  }
  gfStop() { if (this.gfTimer) clearInterval(this.gfTimer); this.gfTimer = null; }
  // a player who dropped comes back with the same token: give them their slot back (they play from the next round)
  gfRejoin(ws, id, tok) {
    const st = this.gf; if (!st || !tok || !this.gfToks) return;
    const old = Object.keys(this.gfToks).find((k) => this.gfToks[k] === tok);
    const s = old && st.slots.find((q) => q.id === old && !q.bot && !q.conn);
    if (!s) return;
    delete this.gfToks[old]; this.gfToks[id] = tok; s.id = id;
    GFR.setConn(st, s.s, true, now());
    this.broadcast(JSON.stringify({ t: "gfrb", o: old, n: id }), ws);
    try { ws.send(JSON.stringify({ t: "gfgo", mid: 1, ro: this.gfRoster(), g: GFR.snap(st, now()), ev: [] })); } catch (e) {}
    if (st.phase !== "over" && !this.gfTimer) this.gfStartTick();
  }
}
