#!/usr/bin/env python3
"""Draw data.js as a labelled PNG to check the data and pick coordinates.  python preview_map.py data.js out.png [x z radius] [--places places.txt]"""
import sys, json, base64, math, re, numpy as np
from PIL import Image, ImageDraw
pl = sys.argv.pop(sys.argv.index('--places') + 1) if '--places' in sys.argv else None
A = [v for v in sys.argv if v != '--places']; D = json.loads(open(A[1]).read().split('export default ', 1)[1]); cx, cz, R = map(float, A[3:6]) if len(A) > 5 else (0, 0, D['size'] / 2)
W = 1500; k = W / 2 / R; im = Image.new('RGB', (W, W), '#dfe5d5'); d = ImageDraw.Draw(im); t = lambda x, z: ((x - cx) * k + W / 2, (z - cz) * k + W / 2)
pp = lambda p: [t(p[i], p[i + 1]) for i in range(0, len(p), 2)]
for w in D['water']: d.polygon(pp(w), fill='#5b93c9')
b = np.frombuffer(base64.b64decode(D['b']), '<i2').reshape(-1, 5)
for x, z, w, e, q in b:
    x, z, w, e = x / 10, z / 10, w / 10, e / 10
    if abs(x - cx) > R + 60 or abs(z - cz) > R + 60: continue
    an = (int(q) & 255) / 255 * math.pi - math.pi / 2; h = int(q) >> 8; c, s = math.cos(an), math.sin(an)
    d.polygon([t(x + u * w / 2 * c - v * e / 2 * s, z + u * w / 2 * s + v * e / 2 * c) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))], fill=('#c9b8a4' if h < 12 else '#c98a5a' if h < 30 else '#a33'))
for h, r, p in D['bp']: d.polygon(pp(p), fill='#b9a0c0')
C = dict(mw='#e892a2', tr='#f9b29c', pr='#fcd6a4', se='#f7fabf', te='#fff', rs='#fff', sv='#eee', pd='#ddddf8', cy='#88f')
for r in D['roads']:
    q = pp(r['p']); d.line(q, fill=C[r['k']], width=max(1, int(r['w'] * k)))
    if 'y' in r:
        for i, y in enumerate(r['y']):
            if y: d.ellipse([q[i][0] - 2, q[i][1] - 2, q[i][0] + 2, q[i][1] + 2], fill='#f0f')
for r in D['rails']: d.line(pp(r), fill='#333', width=1)
if D['train']: d.line(pp(D['train']), fill='#0a0', width=2)
if R < 900:
    seen = set()
    for r in D['roads']:
        n = D['names'][r.get('n', 0)]; m = len(r['p']) // 4 * 2; x, y = t(r['p'][m], r['p'][m + 1])
        if n and n not in seen and 0 < x < W and 0 < y < W: seen.add(n); d.text((x, y), n, fill='#036')
if pl:
    for l in open(pl):
        x, z, c, n = l.rstrip('\n').split('|', 3); x, z = t(float(x), float(z))
        if 0 < x < W and 0 < z < W and (n.startswith('BUILDING') or R < 250): d.text((x, z), n.replace('BUILDING ', '*'), fill='#a00')
im.save(A[2])
