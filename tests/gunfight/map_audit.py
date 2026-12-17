#!/usr/bin/env python3
"""Gunfight maps: nothing floating, no invisible colliders, no ghosts (tools/audit_map.py) and no z-fighting
(tools/zfight.py). Exit 1 on any finding."""
import json, os, subprocess, sys, tempfile
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
MAPS = ['saltworks']
out = os.path.join(tempfile.mkdtemp(), 'audit.json')
subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'audit_map.py'), '--json', out, *MAPS], check=True, stdout=subprocess.DEVNULL)
r = json.load(open(out)); fails = []
for m in MAPS:
    fl = r[m]['floating']; inv = [x for x in r[m]['invisible'] if not x['edge']]; gh = r[m].get('ghosts', [])
    if r[m]['visuals'] == 0: fails.append(f'{m}: no geometry captured')
    if fl: fails.append(f'{m}: {len(fl)} floating, e.g. {fl[0]}')
    if inv: fails.append(f'{m}: {len(inv)} invisible colliders, e.g. {inv[0]}')
    if gh: fails.append(f'{m}: {len(gh)} ghosts, e.g. {gh[0]}')
zf = subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'zfight.py'), *MAPS], capture_output=True, text=True).stdout
for line in zf.splitlines():
    if line.startswith('==') and ' 0 fighting pairs' not in line: fails.append('z-fighting: ' + line.strip('= '))
print('gunfight map_audit:', 'FAIL\n  ' + '\n  '.join(fails) if fails else 'ok (' + ', '.join(MAPS) + ')')
sys.exit(1 if fails else 0)
