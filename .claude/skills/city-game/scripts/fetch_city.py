#!/usr/bin/env python3
"""Step 1: download raw open map data for a box around a city centre.

  python fetch_city.py --lat -23.53 --lon -46.77 --size 3400 --out RAWDIR [--release 2026-12-16.0]

Writes GeoJSON-like pickles for Overture layers (ODbL / CDLA), all anonymous HTTPS.
Needs: pyarrow shapely numpy
"""
import argparse, math, os, pickle, re, urllib.request
import pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.fs as pafs
from shapely import wkb

ap = argparse.ArgumentParser()
ap.add_argument('--lat', type=float, required=True); ap.add_argument('--lon', type=float, required=True)
ap.add_argument('--size', type=float, default=3400, help='side of the playable square, metres')
ap.add_argument('--out', required=True); ap.add_argument('--release')
ap.add_argument('--layers', default='building,segment,connector,place,water,land_use,land,infrastructure')
a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)

BUCKET = 'overturemaps-us-west-2'
if not a.release:
    x = urllib.request.urlopen(f'https://{BUCKET}.s3.amazonaws.com/?list-type=2&delimiter=/&prefix=release/').read().decode()
    a.release = sorted(re.findall(r'release/([\d.-]+)/', x))[-1]
print('release', a.release)
kw = dict(anonymous=True, region='us-west-2')
if os.environ.get('HTTPS_PROXY'): kw['proxy_options'] = os.environ['HTTPS_PROXY']
ca = os.environ.get('SSL_CERT_FILE') or os.environ.get('AWS_CA_BUNDLE')
if ca:
    try: pafs.S3FileSystem(tls_ca_file_path=ca, **kw); kw['tls_ca_file_path'] = ca
    except TypeError: pass
fs = pafs.S3FileSystem(**kw)
half = a.size / 2 + 150
dy = half / 110574; dx = half / (111320 * math.cos(math.radians(a.lat)))
W, E, S, N = a.lon - dx, a.lon + dx, a.lat - dy, a.lat + dy
THEME = dict(building='buildings', segment='transportation', connector='transportation', place='places',
             water='base', land_use='base', land='base', infrastructure='base')
COLS = dict(building=['height', 'num_floors', 'names', 'class', 'subtype', 'roof_shape'],
            segment=['subtype', 'class', 'names', 'road_surface', 'road_flags', 'rail_flags', 'level_rules', 'width_rules', 'connectors', 'access_restrictions', 'routes'],
            connector=[], place=['names', 'categories', 'confidence', 'addresses'],
            water=['names', 'subtype', 'class', 'level'], land_use=['names', 'subtype', 'class'],
            land=['names', 'subtype', 'class'], infrastructure=['names', 'subtype', 'class', 'height', 'level'])
for t in a.layers.split(','):
    d = ds.dataset(f'{BUCKET}/release/{a.release}/theme={THEME[t]}/type={t}/', filesystem=fs, format='parquet')
    b = lambda k: pc.field('bbox', k)
    f = (b('xmin') < E) & (b('xmax') > W) & (b('ymin') < N) & (b('ymax') > S)
    cols = ['id', 'geometry'] + [c for c in COLS[t] if c in d.schema.names]
    rows = d.to_table(columns=cols, filter=f).to_pylist()
    for r in rows: r['geometry'] = wkb.loads(r['geometry'])
    pickle.dump(rows, open(f'{a.out}/{t}.pkl', 'wb')); print(t, len(rows))
pickle.dump(dict(lat=a.lat, lon=a.lon, size=a.size, release=a.release), open(f'{a.out}/meta.pkl', 'wb'))
