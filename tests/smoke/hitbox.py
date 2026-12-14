#!/usr/bin/env python3
"""Smoke: no gap that looks passable but isn't (0.15-0.72 m between colliders), and no way to end up inside a wall,
stair or object, on every map. See tools/hitbox_audit.py."""
import json, os, subprocess, sys, tempfile
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
MAPS = ['forest', 'mall', 'ashfall6', 'yard6', 'ashfall', 'yard', 'neon', 'aegean']
out = tempfile.mktemp(suffix='.json')
subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'hitbox_audit.py'), *MAPS, '--secs', '30', '--json', out], check=True, stdout=subprocess.DEVNULL)
r = json.load(open(out)); bad = []
for m, v in r.items():
    for g in v['gaps']: bad.append((m, 'gap', g['gap'], g['at'], g.get('sa', ''), g.get('sb', '')))
    for g in v['glitch']: bad.append((m, 'glitch', g.get('n'), g.get('at'), g.get('src', ''), g.get('box')))
for b in bad: print('  ', *b)
print('hitbox:', 'FAIL' if bad else 'ok', f"({', '.join(MAPS)})")
sys.exit(1 if bad else 0)
