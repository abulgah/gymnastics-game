# Fetches the free (CC0) Poly Haven files the gym uses. python3 -I tools/fetch.py client/assets
import json, subprocess, sys, os
out = sys.argv[1]; get = lambda u: subprocess.run(['curl', '-s', '-m', '50', u], capture_output=True).stdout
for name in ('wrestling_gym',): u = json.loads(get('https://api.polyhaven.com/files/' + name))['hdri']['1k']['hdr']['url']; open(f'{out}/{name}.hdr', 'wb').write(get(u))
for name in ('fabric_leather_02', 'terry_cloth', 'wood_floor'):
    d = json.loads(get('https://api.polyhaven.com/files/' + name))
    for kind, key in (('diff', 'Diffuse'), ('nor', 'nor_gl'), ('arm', 'arm')):
        if key in d: open(f'{out}/{name}_{kind}.jpg', 'wb').write(get(d[key]['1k']['jpg']['url']))
