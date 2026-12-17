// Runs the real Cloudflare room code (server/src/index.js) in Node, with small stand-ins for the Durable Object
// runtime. Used by the server tests and by dev_server.mjs (a local server for testing online Gunfight).
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');

class FakeSocket {
  constructor() { this.att = null; this.closed = false; this.peer = null; this.onsend = null; }
  send(t) { if (this.closed) throw new Error('closed'); if (this.onsend) this.onsend(t); }
  serializeAttachment(a) { this.att = JSON.parse(JSON.stringify(a)); }
  deserializeAttachment() { return this.att; }
  close() { this.closed = true; }
}

export async function loadRoom() {
  let src = readFileSync(join(root, 'server', 'src', 'index.js'), 'utf8');
  src = src.replace('import { DurableObject } from "cloudflare:workers";', 'class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }')
    .replace('import "../../src/d33_gf_rules.js";', `import ${JSON.stringify(pathToFileURL(join(root, 'src', 'd33_gf_rules.js')).href)};`);
  const dir = mkdtempSync(join(tmpdir(), 'szroom-')), f = join(dir, 'room.mjs');
  writeFileSync(f, src);
  globalThis.WebSocketPair = function () { const a = new FakeSocket(), b = new FakeSocket(); a.peer = b; b.peer = a; return { 0: a, 1: b }; };
  // the Workers runtime allows status 101 with a webSocket; Node's Response does not
  globalThis.Response = class { constructor(body, init) { this.body = body; Object.assign(this, init || {}); } };
  return import(pathToFileURL(f).href);
}

// One room. connect(name, tok) returns a client: {id, inbox, send(obj), close()}
export function makeRoom(Room) {
  const list = [];
  const ctx = { acceptWebSocket(ws) { list.push(ws); }, getWebSockets() { return list.filter((w) => !w.closed); } };
  const room = new Room(ctx, {});
  return {
    room,
    async connect(name, tok, onmsg) {
      const c = { inbox: [], id: null };
      const req = { url: `http://x/room/ABCD?name=${encodeURIComponent(name)}${tok ? '&tok=' + tok : ''}`, headers: { get: () => 'websocket' } };
      const origPair = globalThis.WebSocketPair;
      let server;
      globalThis.WebSocketPair = function () { const p = origPair(); server = p[1]; return p; };
      // what the server sends to its end goes to this client
      const hook = (ws) => { ws.onsend = (t) => { const m = JSON.parse(t); if (m.t === 'welcome') c.id = m.id; c.inbox.push(m); if (onmsg) onmsg(t); }; };
      const accept = ctx.acceptWebSocket; ctx.acceptWebSocket = (ws) => { hook(ws); accept(ws); };
      await room.fetch(req);
      ctx.acceptWebSocket = accept; globalThis.WebSocketPair = origPair;
      c.ws = server;
      c.send = (o) => room.webSocketMessage(server, typeof o === 'string' ? o : JSON.stringify(o));
      c.close = () => { server.closed = true; room.webSocketClose(server, 1000); };
      c.last = (t) => [...c.inbox].reverse().find((m) => m.t === t);
      return c;
    },
    stop() { room.gfStop && room.gfStop(); },
  };
}
