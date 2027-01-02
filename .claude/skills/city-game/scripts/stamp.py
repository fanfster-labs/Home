#!/usr/bin/env python3
"""Run before every commit that changes a game in Adventure/: python3 .claude/skills/city-game/scripts/stamp.py
Browsers keep files for ten minutes, so a phone could mix an old engine with a new city and fail to start.
This puts ?v=<hash of all the game files> on every file the pages load, so that a release is always loaded whole."""
import hashlib, pathlib, re
A = pathlib.Path(__file__).resolve().parents[4] / 'Adventure'
code = sorted([*A.glob('*.html'), *A.glob('*/*.js'), *A.glob('*.js'), *A.glob('*/*.css')])
REF = re.compile(r"""(['"])(\.{1,2}/[\w./-]+\.(?:js|css|webp))(?:\?v=\w+)?\1""")
h = hashlib.sha256()
for f in [*code, *sorted(A.rglob('*.webp'))]:
    b = f.read_bytes()
    h.update(re.sub(rb'\?v=\w+', b'', b) if f in code else b)
v = h.hexdigest()[:8]
for f in code:
    if f.name.endswith('data.js'):
        continue
    s = f.read_text(encoding='utf-8')
    t = REF.sub(lambda m: f'{m[1]}{m[2]}?v={v}{m[1]}', s)
    if t != s:
        f.write_text(t, encoding='utf-8')
        print('stamped', f.relative_to(A), t.count('?v=' + v))
# the two Countryball games borrow the start screen of the cities
for f in (A.parent / 'Countryballs').glob('*.html'):
    s = f.read_text(encoding='utf-8')
    t = re.sub(r'(Adventure/city-engine/[\w.-]+\.js)\?v=\w+', lambda m: f'{m[1]}?v={v}', s)
    if t != s:
        f.write_text(t, encoding='utf-8')
        print('stamped', f.name)
print('version', v)
