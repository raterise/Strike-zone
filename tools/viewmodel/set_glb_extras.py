import json, struct, sys
src, dst, key, val = sys.argv[1], sys.argv[2], sys.argv[3], json.loads(sys.argv[4])
b = open(src, 'rb').read(); l = struct.unpack('<I', b[12:16])[0]
j = json.loads(b[20:20 + l]); rest = b[20 + l:]
j['scenes'][0].setdefault('extras', {})[key] = val
js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
out = b[:12] + struct.pack('<I', len(js)) + b'JSON' + js + rest
out = out[:8] + struct.pack('<I', len(out)) + out[12:]
open(dst, 'wb').write(out); print('ok', len(out))
