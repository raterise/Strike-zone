#!/usr/bin/env python3
"""Every map: nothing floating in the air, and no invisible collider (something that blocks you and your bullets
with nothing drawn there). Uses tools/audit_map.py. Exit 1 on any finding."""
import json, os, subprocess, sys, tempfile
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
MAPS = ['forest', 'mall', 'ashfall6', 'yard6', 'ashfall', 'yard', 'neon', 'aegean', 'meridian']
out = os.path.join(tempfile.mkdtemp(), 'audit.json')
subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'audit_map.py'), '--json', out, *MAPS], check=True, stdout=subprocess.DEVNULL)
r = json.load(open(out)); fails = []
for m in MAPS:
    fl = r[m]['floating']; inv = [x for x in r[m]['invisible'] if not x['edge']]
    if r[m]['visuals'] == 0: fails.append(f'{m}: no geometry captured')
    if fl: fails.append(f'{m}: {len(fl)} floating, e.g. {fl[0]}')
    if inv: fails.append(f'{m}: {len(inv)} invisible colliders, e.g. {inv[0]}')
print('map_audit:', 'FAIL\n  ' + '\n  '.join(fails) if fails else 'ok (' + ', '.join(MAPS) + ')')
sys.exit(1 if fails else 0)
