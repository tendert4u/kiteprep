# Splits each cut-out tutor avatar (<id>.webp from tools/cut-avatars.py) into a body layer and a waving-hand layer, so the hand
# can rock at the wrist, and finds the eyes so the page can draw blinking eyelids over them.
# Writes <id>-body.webp and <id>-hand.webp and prints the eye/lid/wrist numbers (in the 200x240 frame) that
# assets/js/crew.js uses as PARTS. Usage (needs Pillow and NumPy):
#   python3 tools/cut-avatars.py tools/tutors-source.webp /tmp/tutors && python3 tools/avatar-parts.py /tmp/tutors
import json, sys, numpy as np
from PIL import Image
SRC, D = sys.argv[1], 'assets/img/tutors'
# rough eye centres (canvas px) to start the search from, and each hoodie colour (to find the cuff)
GUESS = {'pip': ((114, 171), (194, 171)), 'amara': ((117, 172), (199, 172)), 'kai': ((119, 174), (199, 174)),
         'aisha': ((115, 171), (196, 171)), 'rosa': ((118, 172), (200, 172))}
TOP = {'pip': '#3B5BDB', 'amara': '#E8553A', 'kai': '#0E9488', 'aisha': '#5B55D6', 'rosa': '#E0661F'}

def label(mask):
    # 4-connected components without SciPy
    h, w = mask.shape; lab = np.zeros((h, w), int); n = 0
    for y0, x0 in zip(*np.nonzero(mask)):
        if lab[y0, x0]: continue
        n += 1; st = [(y0, x0)]; lab[y0, x0] = n
        while st:
            y, x = st.pop()
            for yy, xx in ((y+1, x), (y-1, x), (y, x+1), (y, x-1)):
                if 0 <= yy < h and 0 <= xx < w and mask[yy, xx] and not lab[yy, xx]:
                    lab[yy, xx] = n; st.append((yy, xx))
    return lab

out = {}
for n, eyes in GUESS.items():
    im = Image.open(f'{SRC}/{n}.webp').convert('RGBA'); a = np.array(im).astype(float); H, W = a.shape[:2]
    rgb, al = a[..., :3], a[..., 3]; lum = rgb.mean(2); sat = rgb.max(2) - rgb.min(2)
    # skin: the nose bridge between the eyes
    mx, my = (eyes[0][0] + eyes[1][0]) // 2, (eyes[0][1] + eyes[1][1]) // 2
    skin = rgb[my-3:my+3, mx-3:mx+3].reshape(-1, 3).mean(0)
    lids = []
    for cx, cy in eyes:
        box = np.zeros((H, W), bool); box[cy-19:cy+19, cx-24:cx+24] = True
        m = box & (((lum > 205) & (sat < 45)) | (lum < 95))
        lab = label(m); k = lab[cy, cx] or np.bincount(lab[m]).argmax(); ys, xs = np.nonzero(lab == k)
        x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
        lids.append([round((x0 + x1) / 2 * 200 / W, 1), round((y0 + y1) / 2 * 240 / H, 1),
                     round((x1 - x0) / 2 * 200 / W + 1.6, 1), round((y1 - y0) / 2 * 240 / H + 1.4, 1)])
    # the cuff: hoodie-coloured pixels on the right, below the shoulder line of the raised arm
    tc = np.array([int(TOP[n][i:i+2], 16) for i in (1, 3, 5)], float)
    right = np.zeros((H, W), bool); right[:, int(W * .74):] = True
    dt, ds = np.linalg.norm(rgb - tc, axis=2), np.linalg.norm(rgb - skin, axis=2)
    sleeve = right & (al > 200) & (dt < 95) & (dt < ds - 25); sleeve[:int(H * .5)] = False
    wy = np.nonzero(sleeve.sum(1) >= 12)[0].min()  # first row with a solid band of hoodie colour
    region = right & (al > 8); region[wy + 2:] = False
    skinny = region & (ds < 95)
    # seed on the palm: the most skin-filled column just above the cuff, then grow through skin-coloured pixels
    band = skinny[wy - 30:wy - 8]; band[:, :int(W * .8)] = False; sx = band.sum(0).argmax()
    sy = wy - 30 + np.nonzero(band[:, sx])[0][len(np.nonzero(band[:, sx])[0]) // 2]
    lab = label(skinny); hand = lab == lab[sy, sx]
    for _ in range(3):  # take in the soft anti-aliased rim
        g = hand.copy(); g[1:] |= hand[:-1]; g[:-1] |= hand[1:]; g[:, 1:] |= hand[:, :-1]; g[:, :-1] |= hand[:, 1:]
        hand = g & region
    # feather a little so the cut edge at the cuff stays hidden under the sleeve
    hl = a.copy(); hl[..., 3] = np.where(hand, al, 0)
    bl = a.copy(); bl[..., 3] = np.where(hand, 0, al)
    Image.fromarray(hl.astype(np.uint8)).save(f'{D}/{n}-hand.webp', quality=90, method=6)
    Image.fromarray(bl.astype(np.uint8)).save(f'{D}/{n}-body.webp', quality=90, method=6)
    hx = np.nonzero(hand[wy])[0]; px = hx.mean() if len(hx) else np.nonzero(hand)[1].mean()
    out[n] = {'lids': lids, 'skin': '#%02X%02X%02X' % tuple(int(v) for v in skin),
              'wrist': [round(px * 200 / W, 1), round(wy * 240 / H, 1)]}
print(json.dumps(out))
