"""Local stand-in for the Cloudflare room relay (server/src/index.js), for automated multiplayer tests.

Behaviour mirrored from the Room Durable Object:
- one room per code (4-8 letters/digits, upper-cased), 12 players max; the 13th gets {t:'full'} and is closed
- welcome {id, host, peers} to the newcomer, join {id, name} to everyone else
- host = the longest-connected player; leave {id, host} to the rest when someone goes
- every text message is relayed unchanged to the other players; text over 16000 chars is dropped
- names are cleaned to [A-Za-z0-9_ -], 16 chars
- GET / and /health answer "Strike Zone server OK"; other GETs serve the repo (so tests can load the page)
Not mirrored: Cloudflare hibernation, websocket close codes beyond 'full', per-colo latency.
"""
import asyncio, base64, hashlib, json, os, random, re, struct, threading, time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
MAX_PLAYERS = 12
MIME = {'.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png'}


class Peer:
    pass


class Relay:
    def __init__(self):
        self.rooms = {}
        self.log = []  # (code, event, id)

    async def send(self, w, text):
        b = text.encode(); h = bytearray([0x81]); n = len(b)
        if n < 126: h.append(n)
        elif n < 65536: h.append(126); h += struct.pack('>H', n)
        else: h.append(127); h += struct.pack('>Q', n)
        try: w.write(bytes(h) + b); await w.drain()
        except Exception: pass

    async def close_ws(self, w, code=1000):
        try: w.write(bytes([0x88, 2]) + struct.pack('>H', code)); await w.drain(); w.close()
        except Exception: pass

    async def frame(self, r):
        h = await r.readexactly(2); op = h[0] & 15; m = h[1] & 128; n = h[1] & 127
        if n == 126: n = struct.unpack('>H', await r.readexactly(2))[0]
        elif n == 127: n = struct.unpack('>Q', await r.readexactly(8))[0]
        mask = await r.readexactly(4) if m else b'\0\0\0\0'
        d = bytearray(await r.readexactly(n))
        for i in range(n): d[i] ^= mask[i % 4]
        return op, bytes(d)

    def host_of(self, L):
        L = [p for p in L if not p.gone]
        return min(L, key=lambda p: p.joined).id if L else None

    async def handle(self, r, w):
        try: req = await r.readuntil(b'\r\n\r\n')
        except Exception: w.close(); return
        lines = req.decode('latin1').split('\r\n'); path = lines[0].split(' ')[1]
        hd = {l.split(':', 1)[0].lower(): l.split(':', 1)[1].strip() for l in lines[1:] if ':' in l}
        route = path.split('?')[0]
        if hd.get('upgrade', '').lower() != 'websocket':
            if route in ('/', '/health'): body, ct, st = b'Strike Zone server OK', 'text/plain', '200 OK'
            else:
                f = os.path.normpath(os.path.join(ROOT, route.lstrip('/')))
                if f.startswith(ROOT) and os.path.isfile(f): body, ct, st = open(f, 'rb').read(), MIME.get(os.path.splitext(f)[1], 'application/octet-stream'), '200 OK'
                else: body, ct, st = b'Not found', 'text/plain', '404 Not Found'
            w.write(f'HTTP/1.1 {st}\r\nContent-Type: {ct}\r\nAccess-Control-Allow-Origin: *\r\nCache-Control: no-store\r\nContent-Length: {len(body)}\r\nConnection: close\r\n\r\n'.encode() + body)
            try: await w.drain()
            except Exception: pass
            w.close(); return
        m = re.match(r'^/room/([A-Za-z0-9]{4,8})$', route)
        if not m:
            w.write(b'HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n'); w.close(); return
        key = hd['sec-websocket-key']
        acc = base64.b64encode(hashlib.sha1((key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').encode()).digest()).decode()
        w.write(('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + acc + '\r\n\r\n').encode()); await w.drain()
        code = m.group(1).upper(); q = dict(x.split('=', 1) for x in path.split('?', 1)[1].split('&')) if '?' in path else {}
        from urllib.parse import unquote
        name = re.sub(r'[^\w \-]', '', unquote(q.get('name', 'Player')))[:16] or 'Player'
        L = self.rooms.setdefault(code, [])
        if len([p for p in L if not p.gone]) >= MAX_PLAYERS:
            await self.send(w, json.dumps({'t': 'full'})); await self.close_ws(w, 4000); self.log.append((code, 'full', None)); return
        p = Peer(); p.w = w; p.id = ''.join(random.choice('abcdef0123456789') for _ in range(6)); p.name = name; p.joined = time.time() + random.random() * 1e-6; p.gone = False
        L.append(p); self.log.append((code, 'join', p.id))
        await self.send(w, json.dumps({'t': 'welcome', 'id': p.id, 'host': self.host_of(L), 'peers': [{'id': o.id, 'name': o.name} for o in L if o is not p and not o.gone]}))
        for o in L:
            if o is not p and not o.gone: await self.send(o.w, json.dumps({'t': 'join', 'id': p.id, 'name': name}))
        try:
            while True:
                op, d = await self.frame(r)
                if op == 8: break
                if op != 1: continue
                t = d.decode()
                if len(t) > 16000: continue
                for o in L:
                    if o is not p and not o.gone: await self.send(o.w, t)
        except Exception: pass
        p.gone = True; L.remove(p); self.log.append((code, 'leave', p.id))
        for o in L: await self.send(o.w, json.dumps({'t': 'leave', 'id': p.id, 'host': self.host_of(L)}))


def start(port=0):
    """run the relay on a background thread; returns (relay, port, stop)"""
    rel = Relay(); loop = asyncio.new_event_loop(); ready = threading.Event(); box = {}

    def run():
        asyncio.set_event_loop(loop)
        srv = loop.run_until_complete(asyncio.start_server(rel.handle, '127.0.0.1', port))
        box['port'] = srv.sockets[0].getsockname()[1]; box['srv'] = srv; ready.set(); loop.run_forever()
    threading.Thread(target=run, daemon=True).start(); ready.wait(10)

    def stop():
        loop.call_soon_threadsafe(loop.stop)
    return rel, box['port'], stop


if __name__ == '__main__':
    import sys
    rel, port, _ = start(int(sys.argv[1]) if len(sys.argv) > 1 else 8787)
    print(f'mock relay on http://127.0.0.1:{port}  (open /index.html?relay=ws://127.0.0.1:{port})', flush=True)
    threading.Event().wait()
