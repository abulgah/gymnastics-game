# Fetches the free (CC0) Poly Haven files the gym uses. python3 -I tools/fetch.py client/assets
import json, subprocess, sys, os
out = sys.argv[1]; get = lambda u: subprocess.run(['curl', '-s', '-m', '50', u], capture_output=True).stdout
for name in ('wrestling_gym',): u = json.loads(get('https://api.polyhaven.com/files/' + name))['hdri']['1k']['hdr']['url']; open(f'{out}/{name}.hdr', 'wb').write(get(u))
for name in ('fabric_leather_02', 'terry_cloth', 'wood_floor', 'box_profile_metal_sheet'):
    d = json.loads(get('https://api.polyhaven.com/files/' + name))
    for kind, key in (('diff', 'Diffuse'), ('nor', 'nor_gl'), ('arm', 'arm')):
        if key in d: open(f'{out}/{name}_{kind}.jpg', 'wb').write(get(d[key]['1k']['jpg']['url']))
# The props, whole, for tools/props.py (kept out of the repository)
for name in ('SchoolChair_01', 'boombox', 'metal_stool_02', 'korean_fire_extinguisher_01', 'cardboard_box_01', 'Megaphone_01', 'metal_trash_can', 'medical_box', 'modular_airduct_circular_01',
             'plastic_crate_01', 'plastic_crate_02', 'WetFloorSign_01', 'clipboard', 'metal_toolbox', 'medical_tape', 'industrial_storage_cart', 'painted_wooden_bench', 'plastic_bottle_gallon', 'measuring_tape_01', 'worn_metal_rack'):
    d = json.loads(get('https://api.polyhaven.com/files/' + name))['gltf']['1k']['gltf']
    for path, url in [(name + '.gltf', d['url'])] + [(k, v['url']) for k, v in d['include'].items()]: to = os.path.join('assets-src/props', name, path); os.makedirs(os.path.dirname(to), exist_ok=True); open(to, 'wb').write(get(url))
# The photos tools/surfaces.py draws the floor, walls and mats with (kept out of the repository)
os.makedirs('assets-src/surfaces', exist_ok=True)
for name in ('white_maple_veneer', 'beige_wall_001', 'painted_plaster_wall', 'leather_white'):
    d = json.loads(get('https://api.polyhaven.com/files/' + name))
    for key in ('Diffuse', 'nor_gl', 'Rough'):
        if key in d: open(f'assets-src/surfaces/{name}_{key}.jpg', 'wb').write(get(d[key]['2k']['jpg']['url']))
