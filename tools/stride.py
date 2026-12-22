# One stride of a recorded sprint as joint angles (Carnegie Mellon motion library, subject 9). python3 -I tools/stride.py 09_01.bvh > shared/stride.js
import sys, json, numpy as np
L = open(sys.argv[1]).read().split('\n'); J = []; st = []; i = 0; ch = 0
while not L[i].startswith('MOTION'):
    p = L[i].split()
    if p and p[0] in ('ROOT', 'JOINT'): J.append({'n': p[1], 'p': st[-1] if st else -1}); cur = len(J) - 1
    elif p and p[0] == 'End': J.append({'n': J[cur]['n'] + '_end', 'p': cur}); cur = len(J) - 1
    elif p and p[0] == '{': st.append(cur)
    elif p and p[0] == '}': st.pop()
    elif p and p[0] == 'OFFSET': J[cur]['o'] = np.array([float(x) for x in p[1:]])
    elif p and p[0] == 'CHANNELS': J[cur]['c'] = [x for x in p[2:]]; J[cur]['i'] = ch; ch += int(p[1])
    i += 1
F = np.array([[float(x) for x in l.split()] for l in L[i + 3:] if l.strip()])
def R(ax, d): a = np.radians(d); c, s = np.cos(a), np.sin(a); return np.array({'X': [[1, 0, 0], [0, c, -s], [0, s, c]], 'Y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'Z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax])
def fk(f):
    P, M = [], []
    for j in J:
        m = np.eye(3); t = j['o'].copy()
        for k, c in enumerate(j.get('c', [])):
            v = f[j['i'] + k]
            if 'position' in c: t = t * (k > 0) if k == 0 else t; t['XYZ'.index(c[0])] = v
            else: m = m @ R(c[0], v)
        if j['p'] < 0: P.append(t); M.append(m)
        else: P.append(P[j['p']] + M[j['p']] @ t); M.append(M[j['p']] @ m)
    return {j['n']: p for j, p in zip(J, P)}
X = [fk(f) for f in F[1:]]; v = X[-1]['Hips'] - X[0]['Hips']; v[1] = 0; fwd = v / np.linalg.norm(v); up = np.array([0, 1, 0]); side = np.cross(up, fwd); dg = np.degrees
def ang(a, b): return dg(np.arccos(np.clip(a @ b / np.linalg.norm(a) / np.linalg.norm(b), -1, 1)))
rows = []
for x in X:
    tr = x['Neck'] - x['Hips']; lean = dg(np.arctan2(tr @ fwd, tr @ up)); r = {'lean': lean, 'up': x['Hips'][1]}
    for s, n in (('L', 'Left'), ('R', 'Right')):
        t, k, a, toe = x[n + 'UpLeg'], x[n + 'Leg'], x[n + 'Foot'], x[n + 'ToeBase']; d = k - t; r['hip' + s] = dg(np.arctan2(d @ fwd, -d @ up)) + lean * .5; r['knee' + s] = ang(k - t, a - k); r['ank' + s] = ang(toe - a, -(a - k)) - 100
        u, e, w = x[n + 'Arm'], x[n + 'ForeArm'], x[n + 'Hand']; d = e - u; r['arm' + s] = dg(np.arctan2(d @ fwd, -d @ up)) + lean; r['elb' + s] = ang(e - u, w - e)
        d = e - u; r['armOut' + s] = abs(dg(np.arctan2(abs(d @ side), np.hypot(d @ fwd, d @ up))))
    rows.append(r)
# A stride: the two moments about 0.7 s apart where every joint matches best, starting at the highest left knee. Ends are eased together.
keys = [k for k in rows[0] if k not in ('up', 'lean')]; A = np.array([[r[k] for k in keys] for r in rows]); best = min(((np.abs(A[a] - A[a + g]).mean(), a, a + g) for g in range(62, 108) for a in range(3, len(A) - g - 3))); print('match', best, 'of', len(A), 'speed m/s', round(float(np.linalg.norm(v)) * .056444 / (len(X) / 120), 2), file=sys.stderr)
a, b = best[1:]; N = 24; out = {k: [round(float(np.interp(a + (b - a) * q / N, range(len(rows)), [r[k] for r in rows])), 4) for q in range(N)] for k in rows[0]}
for k in out:   # close the loop, then turn it so it starts at the left knee's highest point
    d = [r[k] for r in rows][b] - [r[k] for r in rows][a]; out[k] = [x - d * q / N for q, x in enumerate(out[k])]
z = int(np.argmax(out['hipL'])); out = {k: [round(float(x), 1 if k != 'up' else 3) for x in w[z:] + w[:z]] for k, w in out.items()}
u = np.array(out['up']) * .056444; out['up'] = [round(float(x), 3) for x in u - u.min()]
print('// One stride of a real sprint, as joint angles: made by tools/stride.py from the Carnegie Mellon motion library (mocap.cs.cmu.edu, free to use).\nexport const STRIDE = ' + json.dumps(out) + ';')
