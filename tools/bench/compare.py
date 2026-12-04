#!/usr/bin/env python3
"""Compare two bench.py result files.

  python3 tools/bench/compare.py OLD.json NEW.json [--out report.md]

Draw calls, triangles and uploads are counts: a change there means the rendered work changed.
Frame times are wall-clock on a shared CPU, so they move between runs even with identical code;
changes inside the noise band (default ±15 %) are reported as noise, not regressions.
"""
import argparse, json, sys

ap = argparse.ArgumentParser(); ap.add_argument('old'); ap.add_argument('new'); ap.add_argument('--out'); ap.add_argument('--noise', type=float, default=15)
a = ap.parse_args()
O, N = json.load(open(a.old)), json.load(open(a.new))
L = []
pct = lambda o, n: (n - o) / o * 100 if o else 0.0
tag = lambda d: 'noise' if abs(d) <= a.noise else ('slower' if d > 0 else 'faster')

L += [f"# Benchmark comparison: `{O['commit'][:7]}` → `{N['commit'][:7]}`", '',
      '## Environment', '', '| | old | new |', '|---|---|---|']
for k, f in [('browser', lambda R: R['browser']), ('renderer', lambda R: R['env']['renderer']), ('CPU', lambda R: f"{R['host']['cpu']} ({R['host']['cores']})"),
             ('memory GB', lambda R: R['host']['mem_gb']), ('resolution', lambda R: R['resolution']), ('seed', lambda R: R['seed']), ('when', lambda R: R['when'])]:
    o, n = f(O), f(N); L.append(f"| {k} | {o} | {n}{'' if o == n or k == 'when' else ' **(differs)**'} |")
L += ['', f'Timing changes within ±{a.noise:.0f} % are treated as run-to-run noise on this shared CPU.', '',
      '## Startup (median of runs)', '', '| metric | old | new | change |', '|---|---|---|---|']
import statistics as st
def med(R, f): v = [f(s) for s in R['startup'] if f(s) is not None]; return st.median(v) if v else None
for k, f in [('first frame ms', lambda s: s['firstRaf']), ('DOMContentLoaded ms', lambda s: s['domContentLoaded']), ('page KB', lambda s: s['decodedKB']),
             ('GPU uploads at start MB', lambda s: s['uploadMBAtStart']), ('mapPreviews ms (sampled)', lambda s: s['sampledInclusiveMs']['mapPreviews']),
             ('buildMeshes ms (sampled)', lambda s: s['sampledInclusiveMs']['buildMeshes'])]:
    o, n = med(O, f), med(N, f); d = pct(o, n)
    L.append(f'| {k} | {o:.1f} | {n:.1f} | {d:+.1f}% ({"same" if o == n else tag(d) if "ms" in k else "changed"}) |')
L += ['', '## Map load (warm medians, ms)', '', '| map | genMap old→new | shadow bake old→new | startMatch old→new | colliders | static tris |', '|---|---|---|---|---|---|']
for m in N['mapLoad']:
    o, n = O['mapLoad'].get(m), N['mapLoad'][m]
    if not o: continue
    c = lambda k: f"{o[k]['median']:.0f} → {n[k]['median']:.0f} ({pct(o[k]['median'], n[k]['median']):+.0f}%)"
    L.append(f"| {m} | {c('gen')} | {c('shadowBake')} | {c('startMatch')} | {o['coll']} → {n['coll']} | {o['staticTris']:.0f} → {n['staticTris']:.0f} |")
L += ['', '## Frames', '', '| scenario | median old→new | p95 old→new | verdict | draws old→new | tris old→new | uploads/frame old→new |', '|---|---|---|---|---|---|---|']
flags = []
for k, n in N['frames'].items():
    o = O['frames'].get(k)
    if not o: continue
    dm = pct(o['total']['median'], n['total']['median'])
    dd = n['draws']['median'] - o['draws']['median']; dt = pct(o['tris']['median'], n['tris']['median'])
    work = 'same work' if abs(dd) <= 0.1 * max(1, o['draws']['median']) and abs(dt) <= 5 else 'work changed'
    if work == 'work changed': flags.append(k)
    L.append(f"| {k} | {o['total']['median']:.0f} → {n['total']['median']:.0f} ({dm:+.0f}%) | {o['total']['p95']:.0f} → {n['total']['p95']:.0f} | {tag(dm)}, {work} | {o['draws']['median']:.0f} → {n['draws']['median']:.0f} | {o['tris']['median']:.0f} → {n['tris']['median']:.0f} | {o['uploads']['median']:.0f} → {n['uploads']['median']:.0f} |")
allm = [pct(O['frames'][k]['total']['median'], N['frames'][k]['total']['median']) for k in N['frames'] if k in O['frames']]
L += ['', f"Median change across all {len(allm)} scenarios: {st.median(allm):+.1f}% (range {min(allm):+.0f}% to {max(allm):+.0f}%).",
      f"Scenarios where the rendered work (draw calls ±10 %, triangles ±5 %) changed: {', '.join(flags) if flags else 'none'}."]
out = '\n'.join(L) + '\n'
if a.out: open(a.out, 'w').write(out)
print(out)
