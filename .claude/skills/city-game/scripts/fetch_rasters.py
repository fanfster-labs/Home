#!/usr/bin/env python3
"""Step 2: elevation, satellite colour and building heights for the box saved by fetch_city.py.

  python fetch_rasters.py --raw RAWDIR [--far 10000] [--date 2026-06-01/2026-08-31]

Writes RAWDIR/{dem,far_dem,rgb,far_rgb,bh}.npy. Every array is (row = south, col = east) in local metres.
Sources: Mapzen/AWS Terrain Tiles; Copernicus Sentinel-2 L2A COGs (needs earth-search, else --s2 URL-prefix or
--mgrs tile search on S3); Google Open Buildings 2.5D Temporal (heights, CC BY 4.0; Latin America, Africa, S/SE Asia).
Needs: numpy pillow rasterio pyproj
"""
import argparse, io, json, math, os, pickle, re, urllib.request as U
from concurrent.futures import ThreadPoolExecutor
import numpy as np, rasterio, pyproj
from rasterio.vrt import WarpedVRT
from rasterio.transform import from_origin
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('--raw', required=True); ap.add_argument('--far', type=float, default=10000)
ap.add_argument('--years', default='2026,2025'); ap.add_argument('--months', default='6,7,8,5,9,4')
ap.add_argument('--s2', help='full S3 prefix of one Sentinel-2 scene, to skip the search')
ap.add_argument('--skip', default='')
a = ap.parse_args(); M = pickle.load(open(f'{a.raw}/meta.pkl', 'rb')); lat, lon, S = M['lat'], M['lon'], M['size']
KX = 111320 * math.cos(math.radians(lat)); KY = 110574
get = lambda u: U.urlopen(u, timeout=60).read()
if os.environ.get('SSL_CERT_FILE'): os.environ.setdefault('CURL_CA_BUNDLE', os.environ['SSL_CERT_FILE'])
os.environ.setdefault('GDAL_DISABLE_READDIR_ON_OPEN', 'EMPTY_DIR'); os.environ['AWS_NO_SIGN_REQUEST'] = 'YES'

def dem(size, n, z):
    """n x n heights on a square of `size` metres, sampled bilinearly from terrarium tiles."""
    N = 2 ** z * 256; g = np.linspace(-size / 2, size / 2, n)
    px = (lon + g / KX + 180) / 360 * N; la = np.radians(lat - g / KY)
    py = (1 - np.arcsinh(np.tan(la)) / math.pi) / 2 * N
    x0, x1, y0, y1 = int(px[0]) // 256, int(px[-1] + 1) // 256, int(py[0]) // 256, int(py[-1] + 1) // 256
    big = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256))
    def one(t):
        i, j = t; im = np.asarray(Image.open(io.BytesIO(get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{i}/{j}.png'))).convert('RGB')).astype(float)
        big[(j - y0) * 256:(j - y0 + 1) * 256, (i - x0) * 256:(i - x0 + 1) * 256] = im[..., 0] * 256 + im[..., 1] + im[..., 2] / 256 - 32768
    with ThreadPoolExecutor(8) as ex: list(ex.map(one, [(i, j) for i in range(x0, x1 + 1) for j in range(y0, y1 + 1)]))
    X, Y = np.meshgrid(px - x0 * 256 - .5, py - y0 * 256 - .5); X = np.clip(X, 0, big.shape[1] - 2); Y = np.clip(Y, 0, big.shape[0] - 2)
    i, j = X.astype(int), Y.astype(int); u, v = X - i, Y - j
    return (big[j, i] * (1 - u) + big[j, i + 1] * u) * (1 - v) + (big[j + 1, i] * (1 - u) + big[j + 1, i + 1] * u) * v

LOCAL = f'+proj=eqc +lat_ts={lat} +lat_0={lat} +lon_0={lon} +datum=WGS84 +units=m'  # local metres, close to the 1:1 game frame
def warp(path, size, n, bands, method):
    with rasterio.open(path) as src, WarpedVRT(src, crs=LOCAL, transform=from_origin(-size / 2, size / 2, size / n, size / n), width=n, height=n, resampling=method) as v: return v.read(bands)

if 'dem' not in a.skip:
    np.save(f'{a.raw}/dem.npy', dem(S, 171, 14)); np.save(f'{a.raw}/far_dem.npy', dem(a.far, 81, 11)); print('dem ok')

if 'bh' not in a.skip:
    utm = (32700 if lat < 0 else 32600) + int((lon + 180) // 6) + 1; tr = pyproj.Transformer.from_crs(4326, utm, always_xy=True)
    c = [tr.transform(lon + sx * S / 2 / KX, lat + sy * S / 2 / KY) for sx in (-1, 1) for sy in (-1, 1)]
    X0, X1, Y0, Y1 = min(p[0] for p in c), max(p[0] for p in c), min(p[1] for p in c), max(p[1] for p in c)
    B = 'https://storage.googleapis.com/open-buildings-temporal-data/'
    L = json.loads(get(f'https://storage.googleapis.com/storage/v1/b/open-buildings-temporal-data/o?fields=items(name)&maxResults=900&matchGlob=v1/manifests/*_EPSG_{utm}_2023_06_30.json')).get('items', [])
    H = np.zeros((int(S / 2),) * 2, np.float32)
    def srcs(it):
        m = json.loads(get(B + it['name'])); o = []
        for t in m['tilesets']:
            for s in t['sources']:
                f, d = s.get('affineTransform'), s.get('dimensions')
                if f and f['translateX'] < X1 and f['translateX'] + d['width'] * f['scaleX'] > X0 and f['translateY'] > Y0 and f['translateY'] + d['height'] * f['scaleY'] < Y1:
                    o += [(m['uriPrefix'] + u).replace('gs://open-buildings-temporal-data/', B) for u in s['uris']]
        return o
    with ThreadPoolExecutor(8) as ex: tiles = sorted({u for o in ex.map(srcs, L) for u in o})
    print('height tiles', tiles)
    for u in tiles:
        with rasterio.open('/vsicurl/' + u) as s: print(s.count, s.descriptions, s.dtypes); names = s.descriptions
        k = next((i + 1 for i, d in enumerate(names) if d and 'height' in d), 2)
        v = warp('/vsicurl/' + u, S, H.shape[0], k, rasterio.enums.Resampling.average); H = np.maximum(H, np.nan_to_num(v))
    np.save(f'{a.raw}/bh.npy', H); print('heights', H.max(), (H > 3).mean())

if 'rgb' not in a.skip:
    B = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/'; import string
    if a.s2: best = [a.s2]
    else:
        z = int((lon + 180) // 6) + 1; band = 'CDEFGHJKLMNPQRSTUVWX'[int((lat + 80) // 8)]
        x, y = pyproj.Transformer.from_crs(4326, (32700 if lat < 0 else 32600) + z, always_xy=True).transform(lon, lat)
        col = ['ABCDEFGH', 'JKLMNPQR', 'STUVWXYZ'][(z - 1) % 3][int(x // 1e5) - 1]; row = 'ABCDEFGHJKLMNPQRSTUV'[(int(y // 1e5) + (5 if z % 2 == 0 else 0)) % 20]
        cand = []
        for yr in a.years.split(','):
            for mo in a.months.split(','):
                p = f'sentinel-s2-l2a-cogs/{z}/{band}/{col}{row}/{yr}/{mo}/'
                for q in re.findall(r'<Prefix>([^<]+_L2A/)</Prefix>', get(f'{B}?list-type=2&delimiter=/&prefix={p}').decode()): cand.append(q)
        print('scenes', len(cand)); best = []
        def score(q):  # cloud share inside our own box, from the scene classification layer
            try: v = warp('/vsicurl/' + B + q + 'SCL.tif', a.far, 200, 1, rasterio.enums.Resampling.nearest); return ((np.isin(v, [0, 1, 3, 8, 9, 10])).mean(), q)
            except Exception: return (9, q)
        with ThreadPoolExecutor(8) as ex: sc = sorted(ex.map(score, cand[:60]))
        print(sc[:4]); best = [q for s, q in sc[:1]]
    M['s2'] = best[0]; pickle.dump(M, open(f'{a.raw}/meta.pkl', 'wb'))
    for name, size, n in (('rgb', S, 680), ('far_rgb', a.far, 768)):
        np.save(f'{a.raw}/{name}.npy', np.moveaxis(warp('/vsicurl/' + B + best[0] + 'TCI.tif', size, n, [1, 2, 3], rasterio.enums.Resampling.cubic), 0, 2))
    np.save(f'{a.raw}/nir.npy', np.stack([warp('/vsicurl/' + B + best[0] + b + '.tif', S, 340, 1, rasterio.enums.Resampling.average) for b in ('B08', 'B04')]))
    print('satellite', best[0])
