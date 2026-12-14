#!/usr/bin/env python3
"""Smoke: no large z-fighting (surfaces flickering against each other) inside the playable area of the maps, on High.
Fails when any one pair of builder calls fights over more than 1.5 m2 inside the map. See tools/zfight.py."""
import json, os, subprocess, sys, tempfile
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
MAPS = ['forest', 'mall', 'ashfall6', 'yard6', 'neon', 'aegean', 'yard']
out = tempfile.mktemp(suffix='.json')
subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'zfight.py'), *MAPS, '--json', out], check=True, stdout=subprocess.DEVNULL)
r = json.load(open(out)); bad = []
for m, v in r.items():
    for g in v['groups']:
        x, y, z = g['at']
        if abs(x) < 60 and abs(z) < 44 and g['area'] > 1.5: bad.append((m, g['area'], g['at'], g['src'][:160]))
for b in bad: print('  ', *b)
print('zfight:', 'FAIL' if bad else 'ok', f"({', '.join(MAPS)})")
sys.exit(1 if bad else 0)
