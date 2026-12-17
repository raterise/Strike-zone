// Local test server for online play: serves the game and runs the real room code (server/src/index.js) behind
// real WebSockets, so two browser windows on this computer can play Gunfight against each other without deploying.
//   node tests/gunfight/dev_server.mjs [port]
//   then open  http://localhost:PORT/index.html?server=http://localhost:PORT  in two windows and make a room.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRoom } from './room_harness.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const { Room } = await loadRoom();
const rooms = new Map();
function roomFor(code) {
  if (rooms.has(code)) return rooms.get(code);
  const list = [];
  const ctx = { acceptWebSocket(ws) { list.push(ws); }, getWebSockets() { return list.filter((w) => !w.closed); } };
  const r = { room: new Room(ctx, {}), ctx };
  rooms.set(code, r);
  return r;
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary', '.json': 'application/json' };
const http = createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/health') { res.writeHead(200, { 'Access-Control-Allow-Origin': '*' }); return res.end('Strike Zone server OK'); }
  const p = normalize(join(root, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)));
  if (!p.startsWith(root)) { res.writeHead(403); return res.end(); }
  try { const b = await readFile(p); res.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'application/octet-stream' }); res.end(b); }
  catch (e) { res.writeHead(404); res.end('not found'); }
});

function frame(text) {
  const d = Buffer.from(text), n = d.length;
  const h = n < 126 ? Buffer.from([0x81, n]) : n < 65536 ? Buffer.from([0x81, 126, n >> 8, n & 255]) : (() => { const b = Buffer.alloc(10); b[0] = 0x81; b[1] = 127; b.writeBigUInt64BE(BigInt(n), 2); return b; })();
  return Buffer.concat([h, d]);
}
http.on('upgrade', async (req, sock) => {
  const u = new URL(req.url, 'http://x'), m = u.pathname.match(/^\/room\/([A-Za-z0-9]{4,8})$/);
  if (!m) return sock.destroy();
  const key = req.headers['sec-websocket-key'];
  const accept = createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  const { room, ctx } = roomFor(m[1].toUpperCase());
  // run the room's fetch() and grab the server end of its socket pair
  let server; const orig = globalThis.WebSocketPair;
  globalThis.WebSocketPair = function () { const p = orig(); server = p[1]; server.onsend = (t) => { if (!sock.destroyed) sock.write(frame(t)); }; return p; };
  try { await room.fetch({ url: 'http://x' + req.url, headers: { get: () => 'websocket' } }); } finally { globalThis.WebSocketPair = orig; }
  let buf = Buffer.alloc(0), parts = [];
  const gone = () => { if (server.closed) return; server.closed = true; room.webSocketClose(server, 1000); };
  sock.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    for (;;) {
      if (buf.length < 2) return;
      const fin = buf[0] & 128, op = buf[0] & 15, masked = buf[1] & 128; let len = buf[1] & 127, o = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); o = 4; } else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); o = 10; }
      if (buf.length < o + (masked ? 4 : 0) + len) return;
      const mask = masked ? buf.subarray(o, o + 4) : null; o += masked ? 4 : 0;
      const data = Buffer.from(buf.subarray(o, o + len)); if (mask) for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
      buf = buf.subarray(o + len);
      if (op === 8) { gone(); sock.end(Buffer.from([0x88, 0])); return; }
      if (op === 9) { sock.write(Buffer.concat([Buffer.from([0x8a, data.length]), data])); continue; }
      if (op === 1 || op === 0) { parts.push(data); if (fin) { const t = Buffer.concat(parts).toString('utf8'); parts = []; room.webSocketMessage(server, t); } }
    }
  });
  sock.on('close', gone); sock.on('error', gone);
});
const port = +process.argv[2] || 0;
http.listen(port, '127.0.0.1', () => console.log(`PORT ${http.address().port}`));
