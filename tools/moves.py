# Recorded movement (Carnegie Mellon motion library) turned into joint rotations for our gymnast.
# python3 -I tools/moves.py FOLDER_OF_BVH   writes client/models/moves.json (how she looks) and shared/steps.js (where each move takes her).
import sys, json, base64, numpy as np
ROOT = __file__.rsplit('/tools/', 1)[0]; RATE = 30; LEG = 0.80  # her leg, hip joint to ankle
# name: file, from, to (seconds), speed, which way counts as forward ('go': where she travels, 'face': where her hips point), mirror
CLIPS = json.load(open(ROOT + '/tools/moves.list.json'))
def load(path, want):
    L = open(path, errors='ignore').read().split('\n'); J = []; st = []; i = 0; ch = 0
    while not L[i].startswith('MOTION'):
        p = L[i].split()
        if p and p[0] in ('ROOT', 'JOINT'): J.append({'n': p[1], 'p': st[-1] if st else -1}); cur = len(J) - 1
        elif p and p[0] == 'End': J.append({'n': J[cur]['n'] + '_end', 'p': cur}); cur = len(J) - 1
        elif p and p[0] == '{': st.append(cur)
        elif p and p[0] == '}': st.pop()
        elif p and p[0] == 'OFFSET': J[cur]['o'] = np.array([float(x) for x in p[1:]])
        elif p and p[0] == 'CHANNELS': J[cur]['c'] = p[2:]; J[cur]['i'] = ch; ch += int(p[1])
        i += 1
    ft = float(L[i + 2].split()[-1]); A = [l for l in L[i + 3:] if l.strip()]; a, b, sp = want; t = np.arange(a, b, sp / RATE); idx = np.clip(np.round(t / ft).astype(int) + 1, 1, len(A) - 1); F = np.array([[float(x) for x in A[k].split()] for k in [0, *idx]]); N = len(F)
    def R(ax, d):
        a = np.radians(d); c, s = np.cos(a), np.sin(a); o = np.ones(N); z = np.zeros(N); return np.moveaxis(np.array({'X': [[o, z, z], [z, c, -s], [z, s, c]], 'Y': [[c, z, s], [z, o, z], [-s, z, c]], 'Z': [[c, -s, z], [s, c, z], [z, z, o]]}[ax]), 2, 0)
    P, M = {}, {}
    for j in J:
        m = np.repeat(np.eye(3)[None], N, 0); t = np.repeat(j['o'][None], N, 0).copy()
        for k, c in enumerate(j.get('c', [])):
            v = F[:, j['i'] + k]
            if 'position' in c: t[:, 'XYZ'.index(c[0])] = v
            else: m = m @ R(c[0], v)
        if j['p'] < 0: P[j['n']], M[j['n']] = t, m
        else: q = J[j['p']]['n']; P[j['n']] = P[q] + np.einsum('nij,nj->ni', M[q], t); M[j['n']] = M[q] @ m
    return P, M
def quat(m):  # matrices to x, y, z, w, kept on one side so neighbours blend
    out = []
    for r in m:
        t = np.trace(r); K = np.array([[r[0, 0] - r[1, 1] - r[2, 2], 0, 0, 0], [r[0, 1] + r[1, 0], r[1, 1] - r[0, 0] - r[2, 2], 0, 0], [r[0, 2] + r[2, 0], r[1, 2] + r[2, 1], r[2, 2] - r[0, 0] - r[1, 1], 0], [r[2, 1] - r[1, 2], r[0, 2] - r[2, 0], r[1, 0] - r[0, 1], t]]) / 3; w, v = np.linalg.eigh(K); q = v[:, -1]
        if out and q @ out[-1] < 0: q = -q
        out.append(q)
    return np.array(out)
def turn(a, b):  # smallest rotation taking direction a to b
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + k + k @ k / (1 + c)
def yaw(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
SRC = {'spine': 'LowerBack', 'chest': 'Spine1', 'neck': 'Neck', 'head': 'Head'}; LIMB = {'arm': ('Arm', 'ForeArm'), 'fore': ('ForeArm', 'Hand'), 'leg': ('UpLeg', 'Leg'), 'shin': ('Leg', 'Foot')}; BONES = ['spine', 'chest', 'neck', 'head'] + [b + s for b in ('arm', 'fore', 'leg', 'shin', 'foot') for s in 'LR']; DOWN = np.array([0, -1., 0])
looks, steps = {}, {}
for name, c in CLIPS.items():
    P, M = load(f'{sys.argv[1]}/{c["file"]}.bvh', (c['from'], c['to'], c.get('speed', 1))); T = {k: m[0].T for k, m in M.items()}; G = {k: m[1:] @ T[k] for k, m in M.items()}; X = {k: p[1:] for k, p in P.items()}; X0 = {k: p[0] for k, p in P.items()}
    k = LEG / np.linalg.norm(X0['LeftFoot'] - X0['LeftUpLeg']) if np.linalg.norm(X0['LeftFoot'] - X0['LeftUpLeg']) else 1; low = np.minimum(X['LeftToeBase'][:, 1], X['RightToeBase'][:, 1]); H = G['Hips']; f0 = H[:, :, 2]; pos = X['Hips'] * k; face = np.unwrap(np.arctan2(f0[:, 0], f0[:, 2]))
    go = pos[-1] - pos[0]; head = np.arctan2(go[0], go[2]) if c.get('ahead') == 'go' else face[0] + np.radians(c.get('aim', 0)); U = yaw(-head); H = U @ H; pos = (pos - pos[0] * [1, 0, 1]) @ U.T; pos[:, 1] -= np.percentile(low, 8) * k
    fr = {'body': H}; inv = np.transpose(H, (0, 2, 1))
    for b, s in SRC.items(): fr[b] = inv @ (U @ G[s])
    for s, n in (('L', 'Left'), ('R', 'Right')):
        for b, (p, q) in LIMB.items(): d = X0[n + q] - X0[n + p]; fr[b + s] = inv @ (U @ G[n + p]) @ turn(DOWN, d)
        fr['foot' + s] = inv @ (U @ G[n + 'Foot'])
    if c.get('mirror'):
        S = np.diag([-1., 1, 1]); old = dict(fr)
        for b in old: fr[b[:-1] + ('R' if b[-1] == 'L' else 'L') if b[-1] in 'LR' and b != 'body' else b] = S @ old[b] @ S
        pos = pos * [-1, 1, 1]
    f = fr['body'][:, :, 2]; face = np.unwrap(np.arctan2(f[:, 0], f[:, 2])); q = np.stack([quat(fr[b]) for b in ['body', *BONES]], 1); n = len(q)
    looks[name] = {'n': n, 'y': [round(float(v), 3) for v in pos[:, 1]], 'q': base64.b64encode(np.round(q * 32767).astype('<i2').tobytes()).decode()}
    steps[name] = {'name': c['name'], 'kind': c['kind'], 'time': round((n - 1) / RATE, 3), 'x': [round(float(v), 3) for v in pos[::3, 0]], 'z': [round(float(v), 3) for v in pos[::3, 2]], 'turn': [round(float(v), 3) for v in face[::3]], 'high': round(float(pos[:, 1].max()), 2)}
    legs = [np.degrees(np.arccos(np.clip(fr['legL'][i][:, 1] @ fr['legR'][i][:, 1], -1, 1))) for i in range(n)]; print(f"{name:10} {n / RATE:4.1f}s  travels {np.hypot(*(pos[-1] - pos[0])[[0, 2]]):.2f} m  turns {np.degrees(face[-1] - face[0]):5.0f}  legs {max(legs):.0f}  high {pos[:, 1].max():.2f}", file=sys.stderr)
json.dump({'rate': RATE, 'bones': BONES, 'clips': looks}, open(ROOT + '/client/models/moves.json', 'w'), separators=(',', ':'))
open(ROOT + '/shared/steps.js', 'w').write('// Where each recorded move takes her: metres and radians from where it starts, ten times a second. Made by tools/moves.py from the Carnegie Mellon motion library (mocap.cs.cmu.edu, free to use).\nexport const STEPS = ' + json.dumps(steps, separators=(',', ':')) + ';\n')
