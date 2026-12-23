# Turns MakeHuman's CC0 pictures into what the game needs: python3 tools/skin.py <makehuman checkout> <makehuman-data folder>
# Skin becomes detail only (how each spot differs from the average), so any skin tone can be laid over it. Only the head, hands and feet are ever read;
# everything the leotard and leggings cover is blanked first. Hair becomes strand detail, how see-through it is, and which way the strands run.
import sys, json, numpy as np, cv2
MH, A = sys.argv[1] + '/makehuman/data/', sys.argv[2]; OUT = 'client/assets/girl/'
VT, F, FT, g = [], [], [], ''
for l in open(MH + '3dobjs/base.obj'):
    p = l.split()
    if not p: continue
    if p[0] == 'vt': VT.append([float(x) for x in p[1:3]])
    elif p[0] == 'g': g = p[1]
    elif p[0] == 'f' and g == 'body': q = [x.split('/') for x in p[1:]]; F.append([int(x[0]) - 1 for x in q]); FT.append([int(x[1]) - 1 for x in q])
VT = np.array(VT); W = json.load(open(MH + 'rigs/default_weights.mhw'))['weights']; up = {k: v['parent'] for k, v in json.load(open(MH + 'rigs/default.mhskel'))['bones'].items()}
def under(b, t):
    while b:
        if b.startswith(t): return True
        b = up.get(b)
w = np.zeros(20000)
for b, l in W.items():
    k = under(b, 'neck') or b.startswith(('wrist', 'metacarpal', 'finger', 'foot', 'toe'))
    for i, x in l: w[i] += x * bool(k)
def seen(H):
    m = np.zeros((H, H), np.uint8)
    for f, t in zip(F, FT):
        if min(w[i] for i in f) > .12: cv2.fillPoly(m, [np.round(VT[t] * [H, -H] + [0, H]).astype(np.int32)], 255)
    return cv2.dilate(m, np.ones((5, 5), np.uint8))
def skin(name, out):
    im = cv2.imread(A + '/skins/textures/' + name)[..., :3]; m = seen(im.shape[0]); im[m == 0] = 0; H = im.shape[0]; lin = (im / 255.) ** 2.2
    cheek = lin[int(H * .42):int(H * .46), int(H * .87):int(H * .90)].reshape(-1, 3); base = np.median(cheek, 0); r = np.clip(lin / base, 0, 2); r[m == 0] = 1
    # Fill outwards from the edges so small copies of the picture don't pick up the blank.
    f, a = r.astype(np.float32), (m > 0).astype(np.float32); b, c = f * a[..., None], a.copy()
    for s in (3, 9, 27): bb, cc = cv2.GaussianBlur(f * a[..., None], (0, 0), s), cv2.GaussianBlur(a, (0, 0), s); z = c < .01; b[z] = (bb / np.maximum(cc, 1e-4)[..., None])[z]; c[z] = cc[z] > .003
    b[c < .01] = 1; cv2.imwrite(OUT + out, (np.sqrt(np.clip(b, 0, 2) / 2) * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88]); print(out, base)
skin('young_lightskinned_female_diffuse3.png', 'skin_a.jpg'); skin('young_darkskinned_female_diffuse.png', 'skin_b.jpg')
def shine(im): return cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
def hair(name, out, size):
    im = cv2.imread(A + name, -1); a = im[..., 3].astype(np.float32) / 255; L = shine(im[..., :3]); k = (a > .5).astype(np.float32); wide = cv2.GaussianBlur(L * k, (0, 0), 34) / np.maximum(cv2.GaussianBlur(k, (0, 0), 34), .02); mean = (L * k).sum() / k.sum()
    r = L / np.maximum(wide, .02) * (np.clip(wide, .02, 1) / mean) ** .22; r = np.where(k > 0, r, 1); r = np.clip(r, 0, 2.5)
    # Which way the strands run, from how the picture changes: across them it changes fast, along them hardly at all.
    G = cv2.GaussianBlur(L, (0, 0), 1); gx, gy = cv2.Sobel(G, cv2.CV_32F, 1, 0), cv2.Sobel(G, cv2.CV_32F, 0, 1); s = 9; xx, yy, xy = (cv2.GaussianBlur(q * k, (0, 0), s) for q in (gx * gx, gy * gy, gx * gy)); t = .5 * np.arctan2(2 * xy, xx - yy) + np.pi / 2; dx, dy = np.cos(2 * t), -np.sin(2 * t); sure = np.sqrt((xx - yy) ** 2 + 4 * xy ** 2) / np.maximum(xx + yy, 1e-6)
    o = np.stack([r / 2.5, dx * .5 + .5, dy * .5 + .5], 2); o = cv2.resize(o, (size, size), interpolation=cv2.INTER_AREA); al = cv2.resize(a, (size, size), interpolation=cv2.INTER_AREA)
    # blue: strands, green and red: direction, as twice the angle so that up and down count as the same. Alpha goes in a picture of its own, which packs far better.
    cv2.imwrite(OUT + out + '.jpg', (np.clip(np.stack([o[..., 0], o[..., 1], o[..., 2]], 2), 0, 1) * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 90]); cv2.imwrite(OUT + out + '_a.png', (al * 255).astype(np.uint8)); print(out, mean, sure[k > 0].mean())
hair('/hair/ponytail01/ponytail01_diffuse.png', 'hair', 2048)
for n, p in (('lash', '/eyelashes/eyelashes01/eyelashes01.png'), ('brow', '/eyebrows/eyebrow001/eyebrow001.png')): im = cv2.imread(A + p, -1); cv2.imwrite(OUT + n + '.png', cv2.resize(im[..., 3], (512, 512), interpolation=cv2.INTER_AREA))
# One eye, straight on. Inside the iris the picture is only light and dark, so any eye color works.
im = cv2.imread(A + '/eyes/materials/grey_eye.png', -1)[..., :3]; cx, cy, R = 723, 304, 116; h = int(R / .476); e = im[cy - h:cy + h, cx - h:cx + h]; e = cv2.resize(e, (512, 512), interpolation=cv2.INTER_AREA); y, x = np.mgrid[:512, :512]; d = np.hypot(x - 256, y - 256) / 256; cv2.imwrite(OUT + 'eye.jpg', e, [cv2.IMWRITE_JPEG_QUALITY, 92])
