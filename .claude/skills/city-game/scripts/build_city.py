#!/usr/bin/env python3
"""Step 3: turn RAWDIR into the files the engine loads: data.js, ground.webp, far.webp.

  python build_city.py --raw RAWDIR --out Adventure/<city> --name "Osasco"

World frame: metres, origin = the --lat/--lon centre, +x east, +z south, y = metres above the lowest ground.
Needs: numpy pillow shapely
"""
import argparse, base64, heapq, json, math, os, pickle, re
from collections import defaultdict
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from shapely import affinity, STRtree, prepare
from shapely.ops import unary_union
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import substring

ap = argparse.ArgumentParser()
ap.add_argument('--raw', required=True); ap.add_argument('--out', required=True); ap.add_argument('--name', required=True)
ap.add_argument('--min-building', type=float, default=22, help='drop footprints smaller than this, m2')
ap.add_argument('--train', default='', help='x0,z0,x1,z1: the train runs between the tracks nearest to these two points, on the light rail if there is any (default: the longest railway run)')
ap.add_argument('--no-rail', default='', help='regex: names of railway lines to leave out, e.g. one still being built')
ap.add_argument('--no-road', default='', help='regex: names of service roads to leave out, e.g. a street only for trams')
ap.add_argument('--grade', type=float, default=.075, help='steepest ramp up to a viaduct')
ap.add_argument('--streams', action='store_true', help='also write the small streams, which the map only has as lines (for the countryside)')
ap.add_argument('--lot', action='append', default=[], help='x0,z0,x1,z1 of a car park to pave (repeat)')
ap.add_argument('--lawns', action='store_true', help='American suburb: the open ground between the houses is grass, only the brightest sand stays bare')
ap.add_argument('--rural', action='store_true', help='countryside: the ground keeps the satellite colours, and dark texture tells forest (1) and pine plantation (2) from pasture')
ap.add_argument('--lush', action='store_true', help='forest hills around the city: lift the nearly black green of the satellite image on the horizon to the green of the ground')
ap.add_argument('--drop', action='append', default=[], help='x,z: leave out the service road that passes within 3 m of this point, e.g. a railway track road that the map joins to a viaduct; repeat for more')
ap.add_argument('--lane', action='append', default=[], help='x0,z0,x1,z1,...: a dirt lane that the map does not have, from the nearest street (first point) to a farm or a yard; repeat for more')
a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
L = lambda n: pickle.load(open(f'{a.raw}/{n}.pkl', 'rb')) if os.path.exists(f'{a.raw}/{n}.pkl') else []
N = lambda n: np.load(f'{a.raw}/{n}.npy')
M = L('meta'); lat, lon, S = M['lat'], M['lon'], M['size']; HS = S / 2; BOX = box(-HS, -HS, HS, HS)
KX = 111320 * math.cos(math.radians(lat)); KY = 110574
loc = lambda g: affinity.affine_transform(g, [KX, 0, 0, -KY, -lon * KX, lat * KY])
b64 = lambda x: base64.b64encode(x.tobytes()).decode()
name = lambda r: ((r.get('names') or {}).get('primary')) or ''
r1 = lambda v: (lambda q: int(q) if q == int(q) else q)(round(float(v), 1))
flat = lambda pts: [r1(c) for p in pts for c in p[:2]]
polys = lambda g: [] if g.is_empty else [g] if g.geom_type == 'Polygon' else [p for p in getattr(g, 'geoms', []) if p.geom_type == 'Polygon']
lines = lambda g: [] if g.is_empty else [g] if g.geom_type == 'LineString' else [p for p in getattr(g, 'geoms', []) if p.geom_type == 'LineString']

# ---------------------------------------------------------------- ground
def blur(z, n):  # terrain tiles carry roofs and bridges as bumps: smooth them out
    k = np.array([1, 4, 6, 4, 1]) / 16
    for _ in range(n):
        for ax in (0, 1): z = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 2, 'edge'), k, 'valid'), ax, z)
    return z
dem = blur(N('dem'), 4); far = blur(N('far_dem'), 1); base = min(dem.min(), far.min()) - 6; dem -= base; far -= base
HN = dem.shape[0]
def ground(x, z):
    u, v = np.clip((np.asarray(x) + HS) / S * (HN - 1), 0, HN - 1.001), np.clip((np.asarray(z) + HS) / S * (HN - 1), 0, HN - 1.001)
    i, j = u.astype(int), v.astype(int); u, v = u - i, v - j
    return (dem[j, i] * (1 - u) + dem[j, i + 1] * u) * (1 - v) + (dem[j + 1, i] * (1 - u) + dem[j + 1, i + 1] * u) * v
g1 = lambda x, z: float(ground(x, z))

# ---------------------------------------------------------------- water
water = []
for w in L('water'):
    if w['class'] in ('swimming_pool',) or (w.get('level') or 0) < 0: continue
    for p in polys(loc(w['geometry']).buffer(0).intersection(BOX.buffer(60))):
        if p.area > 250: water.append(p.simplify(1.5))
steps, sloping = [], False   # the engine draws level water: a stream that runs downhill becomes a chain of short level pools
for p in water:
    e = np.array(p.exterior.coords); h = ground(e[:, 0], e[:, 1])
    if h.max() - h.min() < 8: steps.append(p); continue
    x0, y0, x1, y1 = p.bounds; T = 36
    for i in range(int((x1 - x0) // T) + 1):
        for j in range(int((y1 - y0) // T) + 1): steps += [q for q in polys(p.buffer(0).intersection(box(x0 + i * T, y0 + j * T, x0 + i * T + T, y0 + j * T + T))) if q.area > 40]
if len(steps) != len(water): sloping = True; print('sloping water cut into', len(steps), 'level pieces')
water = steps
wtree = STRtree(water) if water else None
wet = lambda g: wtree is not None and len(wtree.query(g, 'intersects')) > 0

# ---------------------------------------------------------------- roads: split at connectors, one graph
KIND = dict(motorway='mw', trunk='tr', primary='pr', secondary='se', tertiary='te', residential='rs', living_street='rs', unclassified='rs', service='sv', pedestrian='pd', cycleway='cy')
WIDE = dict(mw=(11, 11), tr=(9.5, 12), pr=(9, 12), se=(7.6, 10), te=(6.8, 8.6), rs=(5.8, 7), sv=(4, 4.6), pd=(8, 8), cy=(2.6, 2.6))
pts, adj, ident = [], defaultdict(list), {}
def node(x, z, key=None):
    if key is not None and key in ident: return ident[key]
    pts.append((x, z)); i = len(pts) - 1
    if key is not None: ident[key] = i
    return i
at = lambda fr, t: any(b[0] - 1e-6 <= t <= b[1] + 1e-6 for b in fr)
edges, rails = [], []; lvl = {}
for s in L('segment'):
    g = loc(s['geometry'])
    if g.length < 1: continue
    lv = [(q['value'], q['between'] or [0, 1]) for q in (s.get('level_rules') or [])]
    level = lambda t: max([v for v, b in lv if b[0] <= t <= b[1]], default=0)
    cs = sorted({(c['at'], c['connector_id']) for c in s['connectors']}); cs = [(max(0., min(1., t)), c) for t, c in cs]
    nm_ = ((s.get('names') or {}).get('primary') or '')
    if s['subtype'] == 'rail':
        if a.no_rail and re.search(a.no_rail, nm_): continue
        if s['class'] in ('standard_gauge', 'broad_gauge', 'narrow_gauge', 'light_rail', 'subway', 'tram', 'unknown') and any(level(t) >= 0 for t in (0, .1, .3, .5, .7, .9, 1)):
            rf = (s.get('rail_flags') or []) + [dict(values=['is_tunnel'], between=b) for v, b in lv if v < 0]; bad = {'is_abandoned', 'is_disused', 'is_under_construction'}
            if not any(bad & set(f['values']) and not f['between'] for f in rf) and not any('is_abandoned' in f['values'] for f in rf): rails.append((g, cs, rf, s['class']))
        continue
    k = KIND.get(s['class'])
    if k == 'sv' and a.no_road and re.search(a.no_road, nm_): continue
    if not k or (k == 'sv' and (g.length < 45 or not cs)): continue
    if k == 'sv' and any(g.distance(Point(*map(float, q.split(',')))) < 3 for q in a.drop): print('dropped a service road of', round(g.length), 'm'); continue
    fl = [f for f in (s.get('road_flags') or [])]; has = lambda n, t: any(n in f['values'] and at([f['between'] or [0, 1]], t) for f in fl)
    link = has('is_link', .5) or (k in ('mw', 'tr', 'pr') and has('is_link', .1))
    if any(level(t) < 0 for t in (.25, .5, .75)): continue
    ow = 0
    for r in (s.get('access_restrictions') or []):
        w = r.get('when') or {}
        if r['access_type'] == 'denied' and w.get('heading') and not w.get('mode') and not w.get('using') and not w.get('during'): ow = 1 if w['heading'] == 'backward' else -1
    w = 6 if link else WIDE[k][0 if ow else 1]
    if len(cs) < 2: cs = [(0., s['id'] + 'a'), (1., s['id'] + 'b')]
    if cs[0][0] > .001: cs.insert(0, (0., s['id'] + 'a'))
    if cs[-1][0] < .999: cs.append((1., s['id'] + 'b'))
    loose = lambda t: any(r['value'] in ('unpaved', 'dirt', 'gravel') and at([r['between'] or [0, 1]], t) for r in (s.get('road_surface') or []))
    for (t0, c0), (t1, c1) in zip(cs, cs[1:]):
        if t1 - t0 < 1e-6: continue
        e = substring(g, t0, t1, normalized=True)
        if e.geom_type != 'LineString' or not e.intersects(BOX): continue
        n = max(1, int(math.ceil(e.length / 12))); tt = sorted({i / n for i in range(n + 1)} | {e.project(Point(p), normalized=True) for p in e.coords})
        tt = [t for i, t in enumerate(tt) if i in (0, len(tt) - 1) or (t - tt[i - 1]) * e.length > .5]
        ids = []
        for t in tt:
            p = e.interpolate(t, normalized=True); key = c0 if t == 0 else c1 if t == 1 else None; i = node(p.x, p.y, key); f = t0 + t * (t1 - t0)
            if has('is_bridge', f): lvl[i] = max(lvl.get(i, 0), max(1, level(f)))
            if not ids or ids[-1] != i: ids.append(i)
        if len(ids) < 2: continue
        if ow < 0: ids.reverse()
        edges.append(dict(k=k, n=name(s), w=w, o=1 if ow else 0, l=int(link), d=int(loose((t0 + t1) / 2)), i=ids))
for q in a.lane:
    q = [float(v) for v in q.split(',')]; q = list(zip(q[::2], q[1::2])); j = min((i for e in edges for i in e['i']), key=lambda i: math.dist(pts[i], q[0])); print('lane joins a street', round(math.dist(pts[j], q[0]), 1), 'm away')
    for e in [e for e in edges if j in e['i'][1:-1]]: k = e['i'].index(j); edges.append({**e, 'i': e['i'][k:]}); e['i'] = e['i'][:k + 1]
    g = LineString([pts[j], *q[1:]]); n = max(1, math.ceil(g.length / 10)); edges.append(dict(k='sv', n='', w=4.4, o=0, l=0, d=1, i=[j] + [node(p.x, p.y) for p in (g.interpolate(t / n, normalized=True) for t in range(1, n + 1))]))
print('edges', len(edges), 'points', len(pts), 'bridge points', len(lvl))
P = np.array(pts); G0 = ground(P[:, 0], P[:, 1]); Y = G0.copy(); REQ = np.full(len(P), -1e9)
seg = []  # (LineString, i, j, level)
for e in edges:
    for i, j in zip(e['i'], e['i'][1:]):
        d = math.hypot(*(P[i] - P[j])); adj[i].append((j, d)); adj[j].append((i, d)); seg.append((i, j, min(lvl.get(i, 0), lvl.get(j, 0)) or (max(lvl.get(i, 0), lvl.get(j, 0)) if d > 40 else 0)))
LIGHT = ('light_rail', 'subway', 'tram')
sl = [LineString([P[i], P[j]]) for i, j, _ in seg]; stree = STRtree(sl)
rl = [LineString([p, q]) for g, *_ in rails for p, q in zip(g.coords, g.coords[1:])]; rtree = STRtree(rl) if rl else None
def relax():
    heap = [(-REQ[i], i) for i in range(len(P)) if REQ[i] > Y[i]]
    for _, i in heap: Y[i] = REQ[i]
    heapq.heapify(heap)
    while heap:
        y, i = heapq.heappop(heap); y = -y
        if y < Y[i] - 1e-6: continue
        for j, d in adj[i]:
            v = y - a.grade * d
            if v > Y[j] + .02: Y[j] = v; heapq.heappush(heap, (-v, j))
def span():  # a bridge never sags below the straight line between its two ends
    for e in edges:
        ii = e['i']; k = 0
        while k < len(ii):
            if ii[k] in lvl:
                m = k
                while m + 1 < len(ii) and ii[m + 1] in lvl: m += 1
                p, q = max(0, k - 1), min(len(ii) - 1, m + 1); D = [0]
                for u in range(p, q): D.append(D[-1] + math.hypot(*(P[ii[u]] - P[ii[u + 1]])))
                for u in range(k, m + 1): Y[ii[u]] = max(Y[ii[u]], Y[ii[p]] + (Y[ii[q]] - Y[ii[p]]) * D[u - p] / (D[-1] or 1))
                k = m + 1
            else: k += 1
for L0 in range(1, max(lvl.values(), default=0) + 1):
    span()
    for q, (i, j, l) in enumerate(seg):
        if l != L0: continue
        need = -1e9
        for m in stree.query(sl[q], 'crosses'):
            u, v, l2 = seg[m]
            if l2 < l and not {i, j} & {u, v}: need = max(need, max(Y[u], Y[v]) + 5.6)
        if rtree is not None and len(rtree.query(sl[q], 'intersects')): need = max(need, max(G0[i], G0[j]) + 6.4)
        if wet(sl[q]): need = max(need, max(G0[i], G0[j]) + 1.2)
        if need > -1e8: REQ[i] = max(REQ[i], need); REQ[j] = max(REQ[j], need)
    relax()
span()
up = [i for i in range(len(P)) if Y[i] > G0[i] + .05]
for _ in range(10):
    Z = Y.copy()
    for i in up:
        nb = adj[i]
        if len(nb) >= 2: Z[i] = max(REQ[i], G0[i], .5 * Y[i] + .5 * sum(Y[j] for j, _ in nb) / len(nb))
    Y = Z
RAISED = Y > G0 + .3
print('raised points', int(RAISED.sum()), 'highest', float((Y - G0).max()))

# ---------------------------------------------------------------- buildings
raw = []; bh = N('bh') if os.path.exists(f'{a.raw}/bh.npy') else None; nb = bh.shape[0] if bh is not None else 0
if bh is not None and bh.max() < 3: bh = None   # Open Buildings does not cover Europe or North America
KH = []                                          # there, unknown heights follow the neighbours that have one
for r in L('building'):
    if r.get('height') and r['height'] > 2.5 or r.get('num_floors'):
        c = loc(r['geometry']).centroid; KH.append((c.x, c.y, float(r.get('height') or r['num_floors'] * 3.)))
KH = np.array(KH) if KH else np.zeros((0, 3))
def guess(p):
    if p.area < 45: return 3.
    if len(KH) < 20: return 3.2 if p.area < 400 else 6.5
    d = np.hypot(KH[:, 0] - p.centroid.x, KH[:, 1] - p.centroid.y); i = np.argsort(d)[:7]
    return float(np.median(KH[i, 2])) if d[i[3]] < 150 else 6. if p.area > 90 else 3.2
def height(p, r):
    if r.get('height') and (bh is not None or r['height'] > 2.5): return float(r['height'] if bh is not None or r['height'] > 2 * (r.get('num_floors') or 0) else r['num_floors'] * 3.1)
    if r.get('num_floors'): return r['num_floors'] * 3.
    if bh is None: return guess(p)
    x0, y0, x1, y1 = p.bounds; X, Zz = np.meshgrid(np.linspace(x0, x1, 9)[1:-1], np.linspace(y0, y1, 9)[1:-1]); q = p.buffer(-1.2); q = p if q.is_empty else q
    v = [bh[min(nb - 1, max(0, int((z + HS) / S * nb))), min(nb - 1, max(0, int((x + HS) / S * nb)))] for x, z in zip(X.ravel(), Zz.ravel()) if q.contains(Point(x, z))]
    if not v: c = p.representative_point(); v = [bh[min(nb - 1, max(0, int((c.y + HS) / S * nb))), min(nb - 1, max(0, int((c.x + HS) / S * nb)))]]
    return float(np.percentile(v, 75))
for r in L('building'):
    for p in polys(loc(r['geometry']).buffer(0)):
        if p.area >= a.min_building and BOX.buffer(-6).contains(p.centroid): raw.append((p, r))
# streets always stay open: cut their corridor out of the footprints (old towns have houses built over the lanes)
lane = [sl[q].buffer(2 if e['k'] in ('sv', 'pd', 'cy') else 3.1 if e['k'] == 'rs' else min(4.5, e['w'] / 2 + .5)) for e, q0 in zip(edges, np.cumsum([0] + [len(e['i']) - 1 for e in edges])) for q in range(q0, q0 + len(e['i']) - 1) if not (RAISED[seg[q][0]] or RAISED[seg[q][1]])]
ntree = STRtree(lane); cutraw = []
for p, r in raw:
    hit = [lane[q] for q in ntree.query(p, 'intersects')]
    for c in (polys(p.difference(unary_union(hit)).buffer(-.05)) if hit else [p]):
        if c.area >= a.min_building: cutraw.append((c, r))
print('footprints cut for streets', sum(1 for p, _ in raw if len(ntree.query(p, 'intersects')))); raw = cutraw
raw.sort(key=lambda t: -t[0].area); btree = STRtree([p for p, _ in raw]); drop = set()
for i, (p, _) in enumerate(raw):  # footprints nested in a larger one
    if i in drop: continue
    for j in btree.query(p, 'intersects'):
        if j > i and j not in drop and raw[j][0].intersection(p).area > .5 * raw[j][0].area: drop.add(j)
lift = [q for q, (i, j, _) in enumerate(seg) if RAISED[i] or RAISED[j]]; ltree = STRtree([sl[q].buffer(4) for q in lift]) if lift else None
B, BP, blds = [], [], []
for i, (p, r) in enumerate(raw):
    if i in drop or wet(p.centroid): continue
    if ltree is not None and any(True for q in ltree.query(p.buffer(-1), 'intersects')): drop.add(i); continue  # under a ramp
    mr = p.minimum_rotated_rectangle
    if mr.geom_type != 'Polygon': continue
    c = list(mr.exterior.coords); w, d = math.dist(c[0], c[1]), math.dist(c[1], c[2]); an = math.atan2(c[1][1] - c[0][1], c[1][0] - c[0][0])
    h = max(2.8, height(p, r)); fill = p.area / mr.area; roofonly = r.get('class') == 'roof'
    if roofonly: h = min(h, 5.5)
    blds.append(p)
    if p.area > 260 and fill < .84:
        q = p.simplify(1.2); q = q if q.geom_type == 'Polygon' and q.is_valid else p
        BP.append([round(h * 2) / 2, int(roofonly), flat(list(Polygon(q.exterior).exterior.coords)[:-1])]); continue
    sc = min(1, math.sqrt(fill) + .03); m = mr.centroid; w *= sc; d *= sc
    if w < d: w, d, an = d, w, an + math.pi / 2   # side w lies along direction an
    an = (an + math.pi / 2) % math.pi - math.pi / 2
    u, v = np.array([math.cos(an), math.sin(an)]) * w / 2, np.array([-math.sin(an), math.cos(an)]) * d / 2; o = np.array([m.x, m.y])
    if len(ntree.query(Polygon([o + u + v, o - u + v, o - u - v, o + u - v]).buffer(-.1), 'intersects')):   # the box would block a street: keep the true outline
        q = p.simplify(.6); q = q if q.geom_type == 'Polygon' and q.is_valid else p
        BP.append([round(h * 2) / 2, int(roofonly), flat(list(Polygon(q.exterior).exterior.coords)[:-1])]); continue
    B.append((m.x, m.y, w, d, an, h, roofonly))
B.sort(key=lambda b: -b[2] * b[3]); n = len(B)
arr = np.zeros((n, 5), '<i2')
for i, b in enumerate(B): arr[i] = [round(b[0] * 10), round(b[1] * 10), round(b[2] * 10), round(b[3] * 10), (round((b[4] + math.pi / 2) / math.pi * 255) & 255) | (min(127, round(b[5])) << 8)]
tall = [[i, round(b[5])] for i, b in enumerate(B) if b[5] > 127]   # the packed height stops at 127 m
print('buildings', n, 'irregular', len(BP), 'towers over 25 m', sum(b[5] > 25 for b in B))

# ---------------------------------------------------------------- street width limited by the walls beside it
bt = STRtree(blds)
for e in edges:
    if e['k'] in ('mw', 'cy') or any(RAISED[i] for i in e['i']): continue
    d = sorted(blds[q].distance(Point(P[i])) for i in e['i'] for q in [bt.nearest(Point(P[i]))])
    if d: e['w'] = round(max(4.2 if e['k'] != 'sv' else 3.2, min(e['w'], 2 * d[len(d) // 4] - 2.2)), 1)
    if e['k'] == 'pd' and d: e['w'] = round(max(5, min(14, 2 * d[len(d) // 2] - 1)), 1)

# ---------------------------------------------------------------- merge chains through plain bends
deg = defaultdict(list)
for q, e in enumerate(edges):
    deg[e['i'][0]].append(q); deg[e['i'][-1]].append(q)
alive = [True] * len(edges); same = lambda x, y: all(x[k] == y[k] for k in ('k', 'n', 'o', 'l', 'd')) and abs(x['w'] - y['w']) < 1.6
for n0, qs in list(deg.items()):
    qs = deg[n0]
    if len(qs) != 2 or qs[0] == qs[1]: continue
    x, y = edges[qs[0]], edges[qs[1]]
    if not same(x, y) or len(x['i']) + len(y['i']) > 60: continue
    if x['i'][-1] == n0 and y['i'][0] == n0: ids = x['i'] + y['i'][1:]
    elif y['i'][-1] == n0 and x['i'][0] == n0: ids = y['i'] + x['i'][1:]
    elif x['o']: continue
    elif x['i'][-1] == n0: ids = x['i'] + y['i'][::-1][1:]
    else: ids = x['i'][::-1] + y['i'][1:]
    if ids[0] == ids[-1]: continue
    x['i'] = ids; x['w'] = min(x['w'], y['w']); alive[qs[1]] = False; o = [i for i in (y['i'][0], y['i'][-1]) if i != n0][0]
    deg[o] = [qs[0] if q == qs[1] else q for q in deg[o]]; deg[n0] = []
names, nid, roads, nodes = [''], {'': 0}, [], {}
for e, ok in zip(edges, alive):
    if not ok: continue
    ii = e['i']; up = any(RAISED[i] for i in ii)
    q = [(P[i][0], P[i][1]) for i in ii]
    if not up and e['k'] not in ('mw', 'tr'):   # streets stop at the edge: beyond it the coarse far relief does not match the ground
        c = LineString(q).intersection(box(14 - HS, 14 - HS, HS - 14, HS - 14))
        if c.is_empty: continue
        if c.geom_type == 'LineString' and c.length > 1: q = list(c.coords)
    if not up and len(q) > 2: q = list(LineString(q).simplify(.5).coords)
    if e['n'] not in nid: nid[e['n']] = len(names); names.append(e['n'])
    r = dict(k=e['k'], w=e['w'], a=nodes.setdefault(ii[0], len(nodes)), b=nodes.setdefault(ii[-1], len(nodes)), p=flat(q))
    if nid[e['n']]: r['n'] = nid[e['n']]
    if e['o']: r['o'] = 1
    if e['l']: r['l'] = 1
    if e['d']: r['d'] = 1   # unpaved
    if up: r['y'] = [r1(Y[i]) if RAISED[i] else 0 for i in ii]
    roads.append(r)
print('roads', len(roads), 'nodes', len(nodes), 'km', round(sum(LineString([P[i] for i in e['i']]).length for e, k in zip(edges, alive) if k) / 1000))

# ---------------------------------------------------------------- railway: every track, and the longest run for the train
RL, RY, rg, rp, under, over = [], [], defaultdict(list), {}, [], []   # RY: height of the bridge for tracks on one, else 0
for g, cs, rf, rc in rails:
    fl = lambda n, t: any(n in f['values'] and at([f['between'] or [0, 1]], t) for f in rf)
    cut = sorted({0., 1.} | {t for f in rf for t in (f['between'] or [])})
    for t0, t1 in zip(cut, cut[1:]):
        if t1 - t0 < 1e-6: continue
        e, m = substring(g, t0, t1, normalized=True), (t0 + t1) / 2
        if e.geom_type != 'LineString': continue
        if fl('is_tunnel', m) or fl('is_covered', m): under.append(e); continue
        if fl('is_bridge', m) and e.intersects(BOX):
            k = max(2, int(e.length / 10)); q = [e.interpolate(i / k, normalized=True) for i in range(k + 1)]; h0, h1 = g1(q[0].x, q[0].y), g1(q[-1].x, q[-1].y); ys = [h0 + (h1 - h0) * i / k for i in range(k + 1)]
            over.append((e, h0, h1)); RL.append(flat([(v.x, v.y) for v in q])); RY.append([r1(v) for v in ys]); continue
        for c in lines(e.intersection(BOX.buffer(120))): RL.append(flat(c.simplify(.3).coords)); RY.append(0)
    cs = ([] if cs and cs[0][0] < .001 else [(0., f'{g.coords[0]}')]) + cs; cs = cs + ([] if cs[-1][0] > .999 else [(1., f'{g.coords[-1]}')])
    for (t0, c0), (t1, c1) in zip(cs, cs[1:]):
        e = substring(g, t0, t1, normalized=True)
        if e.geom_type != 'LineString' or not e.intersects(BOX): continue
        if a.train and rc not in LIGHT and any(c[3] in LIGHT for c in rails): continue
        rg[c0].append((c1, e.length, e)); rg[c1].append((c0, e.length, e)); rp[c0] = e.coords[0]; rp[c1] = e.coords[-1]
train = []
if rg:
    def dij(s):
        D, pr, h = {s: 0}, {}, [(0, s)]
        while h:
            d, u = heapq.heappop(h)
            if d > D[u]: continue
            for v, l, e in rg[u]:
                if d + l < D.get(v, 1e18): D[v] = d + l; pr[v] = (u, e); heapq.heappush(h, (d + l, v))
        return D, pr
    left, best, path = set(rp), 0, []
    while left:  # the widest straight-through run among the separate track groups
        D, _ = dij(next(iter(left))); left -= set(D); s = next(iter(D))
        for _ in range(3): t = s; s = max(D, key=lambda c: math.dist(rp[c], rp[t]))
        if math.dist(rp[s], rp[t]) <= best: continue
        best = math.dist(rp[s], rp[t]); _, pr = dij(s); path = []
        while t in pr:
            u, e = pr[t]; c = list(e.coords); c = c if math.dist(c[0], rp[t]) < math.dist(c[-1], rp[t]) else c[::-1]; path += c[:-1]; t = u
    if a.train:   # between two given points, and only inside the map
        e0 = [float(v) for v in a.train.split(',')]; s, t = (min((c for c in rp if abs(rp[c][0]) < 4000 and abs(rp[c][1]) < 4000), key=lambda c: math.dist(rp[c], q)) for q in (e0[:2], e0[2:]))
        D, pr = dij(s); assert t in D, 'no track between the two ends of --train'; path = []
        while t in pr:
            u, e = pr[t]; c = list(e.coords); c = c if math.dist(c[0], rp[t]) < math.dist(c[-1], rp[t]) else c[::-1]; path += c[:-1]; t = u
        path = list(max(lines(LineString(path).intersection(BOX.buffer(80))), key=lambda l: l.length).coords)
    print('train run', round(LineString(path).length) if len(path) > 1 else 0, 'm')
    if len(path) > 2: train = flat(LineString(path).simplify(.3).coords)
trainY = []   # for lines with tunnels or bridges: one value per vertex, 0 = on the ground, -1 = in a tunnel, else the height
if train and (under or over):
    ln = LineString(path); m = int(ln.length / 8); q = [ln.interpolate(i / m, normalized=True) for i in range(m + 1)]; train = flat([(v.x, v.y) for v in q])
    for v in q:
        o = next((h0 + (h1 - h0) * e.project(v, normalized=True) for e, h0, h1 in over if e.distance(v) < .6), None)
        trainY.append(r1(o) if o else -1 if any(e.distance(v) < .6 for e in under) else 0)

# the bed of a sloping stream stays a grid cell away from the streets, or it would bite into them
if sloping:
    dry = STRtree([sl[q].buffer(12) for q in range(len(sl)) if not (RAISED[seg[q][0]] or RAISED[seg[q][1]])]); out = []
    for q in water:
        hit = [dry.geometries[k] for k in dry.query(q, 'intersects')]; out += [c for c in polys(q.difference(unary_union(hit)) if hit else q) if c.area > 40]
    water = out

# ---------------------------------------------------------------- land cover grid (10 m) and painted ground
nir, red = N('nir').astype(float) if os.path.exists(f'{a.raw}/nir.npy') else np.zeros((2, 340, 340)); CN = nir.shape[0]
nd = (nir - red) / (nir + red + 1e-6); land = L('land_use') + L('land')
PX = 2048; K = PX / S; tp = lambda p: [((x + HS) * K, (z + HS) * K) for x, z in p.coords]
img = Image.new('RGB', (PX, PX), '#a39d92'); dr = ImageDraw.Draw(img)
def paint(ps, c):
    for p in ps: dr.polygon(tp(p.exterior), fill=c)
nv = np.asarray(Image.fromarray(nd.astype(np.float32)).resize((PX, PX), Image.BICUBIC)); sat = Image.fromarray(N('rgb')).resize((PX, PX), Image.BICUBIC).filter(ImageFilter.GaussianBlur(6))
col = np.asarray(img).astype(float); st = np.asarray(sat).astype(float); col = col * .72 + st * .28 * 1.15
t = np.clip((nv - .28) / .25, 0, 1)[..., None]; green = np.stack([92 + 26 * (.8 - nv), 118 + 22 * (.8 - nv), 58 + 10 * (.8 - nv)], -1); col = col * (1 - t) + green * t
if a.lawns: w = .78 * (1 - t) * np.clip((205 - st.mean(2, keepdims=True)) / 40, .25, 1); col = col * (1 - w) + np.array([126, 156, 82]) * w
rs = np.random.default_rng(3); col += rs.normal(0, 5, (PX, PX, 1)); img = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)); dr = ImageDraw.Draw(img)
cls = np.zeros((CN, CN), np.uint8); cls[nd > .3] = 3; cls[nd > .52] = 1
if a.rural:
    rgb = N('rgb').astype(float); soft = lambda z, r: blur(z.astype(float), r * r)
    lum = soft(np.asarray(Image.fromarray(rgb.mean(2).astype(np.float32)).resize((CN, CN), Image.BOX)), 1); v = np.sort(lum[nd > .45]); hist, ed = np.histogram(v, 128); mid = (ed[1:] + ed[:-1]) / 2
    w0 = np.cumsum(hist); m0 = np.cumsum(hist * mid)
    with np.errstate(all='ignore'): cut = mid[np.nanargmax((m0[-1] * w0 / w0[-1] - m0) ** 2 / (w0 * (w0[-1] - w0)))]
    wood = (lum < cut) & (nd > .45); near = soft(nir * wood, 4) / (soft(wood.astype(float), 4) + 1e-6); cls[:] = 0; cls[nd > .3] = 3; cls[wood] = 1; cls[wood & (near < np.percentile(near[wood], 38))] = 2
    q = np.asarray(Image.fromarray(N('rgb')).resize((PX, PX), Image.BICUBIC)).astype(float); g = q.mean(2, keepdims=True); q = g + (q - g) * 1.12; lo, hi = np.percentile(q, 2), np.percentile(q, 98); q = 38 + (q - lo) / (hi - lo) * 132
    q[..., 2] *= .86; lum = q @ np.array([.3, .59, .11]); q = lum[..., None] + (q - lum[..., None]) * .66 + np.array([9, 5, 0]); img = Image.fromarray(np.clip(q + rs.normal(0, 4, (PX, PX, 1)), 0, 255).astype(np.uint8)); dr = ImageDraw.Draw(img); print('rural classes', np.bincount(cls.ravel()), 'cut', round(cut))
mask = Image.new('L', (CN, CN), 0); md = ImageDraw.Draw(mask); tc = lambda p: [((x + HS) / S * CN, (z + HS) / S * CN) for x, z in p.coords]
pitches, parks = [], []
for q in a.lot: q = [float(v) for v in q.split(',')]; paint([box(*q)], '#77777a')
C = dict(pitch='#5f9a48', stadium='#7f8a72', cemetery='#8f9a80', railway='#8b8075', golf_course='#79a653', construction='#a58d70', industrial='#96928a', fairway='#74ab4c', green='#93cf63', tee='#86bd58', bunker='#eadbb2')
order = ['cemetery', 'park', 'garden', 'pitch'] if a.rural else ['industrial', 'construction', 'railway', 'cemetery', 'golf_course', 'park', 'garden', 'grass', 'wood', 'forest', 'scrub', 'fairway', 'tee', 'green', 'bunker', 'stadium', 'pitch']
for want in order:
    for u in land:
        if u['class'] != want: continue
        for p in polys(loc(u['geometry']).buffer(0).intersection(BOX)):
            if p.area < 60: continue
            if want in C: paint([p], C[want])
            if want in ('park', 'garden', 'grass', 'wood', 'forest', 'scrub'):
                dr.polygon(tp(p.exterior), fill=dict(wood='#56703a', forest='#56703a', scrub='#7d8f55').get(want, '#79964f')); md.polygon(tc(p.exterior), fill=2 if want in ('wood', 'forest') else 1)
            if want == 'park' and p.area > 1500 and name(u): parks.append([r1(p.centroid.x), r1(p.centroid.y), r1(math.sqrt(p.area / math.pi)), name(u)])
            if want == 'pitch' and p.area > 150:
                c = list(p.minimum_rotated_rectangle.exterior.coords); w, d = math.dist(c[0], c[1]), math.dist(c[1], c[2]); an = math.atan2(c[1][1] - c[0][1], c[1][0] - c[0][0])
                if w < d: w, d, an = d, w, an + math.pi / 2
                pitches.append([r1(p.centroid.x), r1(p.centroid.y), r1(w), r1(d), round(an, 2)]); md.polygon(tc(p.exterior), fill=4)
m = np.asarray(mask); cls[(m == 1) & (cls == 0)] = 3; cls[m == 2] = 1; cls[m == 4] = 5
md2 = Image.new('L', (CN, CN), 0); d2 = ImageDraw.Draw(md2)
for w in water: d2.polygon(tc(w.exterior), fill=1); paint([w], '#5b6048')
cls[np.asarray(md2) == 1] = 6
img.save(f'{a.out}/ground.webp', quality=62, method=6)
fr = N('far_rgb').astype(np.uint8); hole = fr.sum(2) == 0
if hole.any(): fr = fr.copy(); src = np.array(fr[~hole]); fr[hole] = src[rs.integers(0, len(src), hole.sum())]
if a.lush:
    q = fr.astype(float); lum = q.mean(2); t = np.clip((75 - lum) / 30, 0, 1)[..., None] * (q[..., 1] >= q[..., 0] - 2)[..., None]; q = q * (1 - .8 * t) + .8 * t * (np.array([70, 100, 42]) + (lum[..., None] - 25) * .7); fr = np.clip(q, 0, 255).astype(np.uint8)
Image.fromarray(fr).filter(ImageFilter.GaussianBlur(.6)).save(f'{a.out}/far.webp', quality=52, method=6)

# ---------------------------------------------------------------- street furniture
inf = L('infrastructure'); pick = lambda *c: [[r1(g.x), r1(g.y)] for r in inf if r['class'] in c for g in [loc(r['geometry'])] if g.geom_type == 'Point' and BOX.contains(g)]
plat = [flat(p.exterior.coords[:-1]) if p.geom_type == 'Polygon' else flat(p.coords) for r in inf if r['class'] == 'platform' for p in [loc(r['geometry']).simplify(.5)] if p.geom_type in ('Polygon', 'LineString')]
if len(cls.ravel()) % 2: raise SystemExit('class grid must be even')
cf = cls.ravel(); FN = far.shape[0]; fsize = pickle.load(open(f'{a.raw}/meta.pkl', 'rb')).get('far', 10000)
out = dict(name=a.name, lat=lat, lon=lon, release=M['release'], s2=M.get('s2', ''), size=S, base=round(float(base), 1),
    hn=HN, h=b64(np.round(dem * 20).astype('<u2')), fn=FN, fsize=fsize, fh=b64(np.round(far * 20).astype('<u2')),
    cn=CN, cls=b64((cf[::2] << 4 | cf[1::2]).astype(np.uint8)), nb=n, b=b64(arr), bp=BP, names=names, nn=len(nodes), roads=roads,
    rails=RL, train=train, **(dict(tall=tall) if tall else {}), **(dict(railsY=RY) if over else {}), **(dict(trainY=trainY) if trainY else {}), platforms=plat, water=[flat(w.exterior.coords[:-1]) for w in water], pitches=pitches, parks=parks,
    signals=pick('traffic_signals'), crossings=pick('crossing'), bus=pick('bus_stop'), pylons=pick('power_tower'))
if a.streams: out['streams'] = [flat(c.simplify(1.5).coords) for w in L('water') if w['class'] in ('stream', 'river') and not (w.get('level') or 0) < 0 for c in lines(loc(w['geometry']).intersection(BOX.buffer(-30))) if c.length > 25]
head = f"/* {a.name} map data: Overture Maps Foundation {M['release']} (OpenStreetMap contributors, Microsoft, Google, TomTom; ODbL), Mapzen/AWS Terrain Tiles, {'' if bh is None else 'Google Open Buildings 2.5D Temporal (heights, CC BY 4.0), '}Copernicus Sentinel-2. Metres, origin = {lat},{lon}, +x east, +z south. Generated by .claude/skills/city-game/scripts/build_city.py: do not edit. */\n"
open(f'{a.out}/data.js', 'w').write(head + 'export default ' + json.dumps(out, separators=(',', ':'), ensure_ascii=False) + '\n')
# named places near the player are handy when writing missions
with open(f'{a.raw}/places.txt', 'w') as f:
    q = sorted((round(g.x), round(g.y), round(r['confidence'], 2), name(r)) for r in L('place') for g in [loc(r['geometry'])] if BOX.contains(g))
    q += [(round(p.centroid.x), round(p.centroid.y), round(p.area), 'BUILDING ' + name(r)) for p, r in raw if name(r)]
    f.write('\n'.join('|'.join(map(str, t)) for t in q))
for f in ('data.js', 'ground.webp', 'far.webp'): print(f, os.path.getsize(f'{a.out}/{f}') // 1024, 'KB')
