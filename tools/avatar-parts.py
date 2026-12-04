# Splits each cut-out tutor avatar (<id>.webp from tools/cut-avatars.py) into a body layer and a waving-hand layer, so the hand
# can rock at the wrist, and finds the eyes so the page can draw blinking eyelids over them.
# Also cuts out the mouth (<id>-mouth.webp) and paints the face behind it with smooth skin (<id>-jaw.webp), so the
# mouth can open and close while a tutor talks.
# Writes <id>-body.webp and <id>-hand.webp and prints the eye/lid/wrist numbers (in the 200x240 frame) that
# assets/js/crew.js uses as PARTS. Usage (needs Pillow and NumPy):
#   python3 tools/fit-avatars.py tools/tutors-hd /tmp/tutors && python3 tools/avatar-parts.py /tmp/tutors
# Works at any canvas size with the 200x240 shape: pixel sizes below are for the original 336-wide canvas and are scaled.
import json, sys, numpy as np
from PIL import Image
SRC, D = sys.argv[1], 'assets/img/tutors'
# rough eye centres in the 200x240 frame to start the search from (refined to the pupils), and each hoodie colour (to find the cuff)
GUESS = {'pip': ((55.7, 100.4), (102.8, 100.4)), 'amara': ((64.6, 103.3), (110.6, 103.3)), 'kai': ((55.5, 100.0), (102.9, 100.0)),
         'aisha': ((58.5, 93.4), (103.5, 93.4)), 'rosa': ((62.7, 100.2), (109.3, 99.2))}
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
    sc = W / 336; K = lambda v: int(round(v * sc))
    # refine each guess to the centre of the dark pupil near it
    def pupil(gx, gy):
        cx, cy = int(gx * W / 200), int(gy * H / 240); r = K(16)
        win = lum[cy-r:cy+r, cx-r:cx+r] < 45; ys, xs = np.nonzero(win)
        return (int(cx - r + xs.mean()), int(cy - r + ys.mean())) if len(xs) else (cx, cy)
    eyes = [pupil(*e) for e in eyes]
    # skin: the nose bridge between the eyes
    mx, my = (eyes[0][0] + eyes[1][0]) // 2, (eyes[0][1] + eyes[1][1]) // 2
    # (sampled on the nose, just below the eyes, so glasses frames are not picked up)
    skin = np.median(rgb[my+K(10):my+K(16), mx-K(3):mx+K(3)].reshape(-1, 3), 0)
    lids = []
    for cx, cy in eyes:
        box = np.zeros((H, W), bool); box[cy-K(19):cy+K(19), cx-K(24):cx+K(24)] = True
        m = box & (((lum > 205) & (sat < 45)) | (lum < 95))
        lab = label(m); k = lab[cy, cx] or np.bincount(lab[m]).argmax(); ys, xs = np.nonzero(lab == k)
        x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
        lids.append([round((x0 + x1) / 2 * 200 / W, 1), round((y0 + y1) / 2 * 240 / H, 1),
                     round((x1 - x0) / 2 * 200 / W + 2.6, 1), round((y1 - y0) / 2 * 240 / H + 1.4, 1)])
    # the cuff: hoodie-coloured pixels on the right, below the shoulder line of the raised arm
    tc = np.array([int(TOP[n][i:i+2], 16) for i in (1, 3, 5)], float)
    right = np.zeros((H, W), bool); right[:, int(W * .64):] = True  # wide enough for the whole thumb; the hand is grown from the palm, so the ear is not taken
    dt, ds = np.linalg.norm(rgb - tc, axis=2), np.linalg.norm(rgb - skin, axis=2)
    cuffside = np.zeros((H, W), bool); cuffside[:, int(W * .74):] = True
    sleeve = cuffside & (al > 200) & (dt < 95) & (dt < ds - 25); sleeve[:int(H * .5)] = False
    wy = np.nonzero(sleeve.sum(1) >= K(12))[0].min()  # first row with a solid band of hoodie colour
    region = right & (al > 8); region[wy + 2:] = False
    skinny = region & (ds < 140)  # loose enough to take the shaded side of the thumb
    # seed on the palm: the most skin-filled column just above the cuff, then grow through skin-coloured pixels
    band = skinny[wy - K(30):wy - K(8)].copy(); band[:, :int(W * .8)] = False; sx = band.sum(0).argmax()
    sy = wy - K(30) + np.nonzero(band[:, sx])[0][len(np.nonzero(band[:, sx])[0]) // 2]
    lab = label(skinny); hand = lab == lab[sy, sx]
    for _ in range(K(3)):  # take in the soft anti-aliased rim
        g = hand.copy(); g[1:] |= hand[:-1]; g[:-1] |= hand[1:]; g[:, 1:] |= hand[:, :-1]; g[:, :-1] |= hand[:, 1:]
        hand = g & region
    # fill any holes left inside the hand (deep shading between thumb and palm), so no piece of it stays behind when it waves
    ys_, xs_ = np.nonzero(hand); hb = np.zeros((H, W), bool); hb[ys_.min():ys_.max() + 1, xs_.min():xs_.max() + 1] = True
    outside = label(hb & ~hand); edge = set(outside[ys_.min(), :][outside[ys_.min(), :] > 0]) | set(outside[ys_.max(), :][outside[ys_.max(), :] > 0]) | set(outside[:, xs_.min()][outside[:, xs_.min()] > 0]) | set(outside[:, xs_.max()][outside[:, xs_.max()] > 0])
    hand |= (outside > 0) & ~np.isin(outside, list(edge)) & region
    # feather a little so the cut edge at the cuff stays hidden under the sleeve
    hl = a.copy(); hl[..., 3] = np.where(hand, al, 0)
    bl = a.copy(); bl[..., 3] = np.where(hand, 0, al)
    Image.fromarray(hl.astype(np.uint8)).save(f'{D}/{n}-hand.webp', quality=90, method=6)
    Image.fromarray(bl.astype(np.uint8)).save(f'{D}/{n}-body.webp', quality=90, method=6)
    hx = np.nonzero(hand[wy])[0]; px = hx.mean() if len(hx) else np.nonzero(hand)[1].mean()
    # mouth: the non-skin pixels (lips, teeth, tongue) below the nose, between the eyes
    mcx, mcy = mx, my + K(52)
    box = np.zeros((H, W), bool); box[mcy-K(26):mcy+K(26), mcx-K(42):mcx+K(42)] = True
    mm = box & (al > 200) & (ds > 55)
    lab = label(mm); ks = np.bincount(lab[mm]); ks[0] = 0; mouth = lab == ks.argmax()
    def grow(m, k):
        for _ in range(k):
            g = m.copy(); g[1:] |= m[:-1]; g[:-1] |= m[1:]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]; m = g
        return m
    # fill each column between the top lip and the bottom lip, so the tongue (close to skin colour) comes too
    for x in np.nonzero(mouth.any(0))[0]:
        yy = np.nonzero(mouth[:, x])[0]; mouth[yy.min():yy.max() + 1, x] = True
    for y in np.nonzero(mouth.any(1))[0]:
        xx = np.nonzero(mouth[y])[0]; mouth[y, xx.min():xx.max() + 1] = True
    mouth = grow(mouth, K(3)); patch = grow(mouth, K(7))
    ys, xs = np.nonzero(mouth); my0, my1, mx0, mx1 = ys.min(), ys.max(), xs.min(), xs.max()
    # fill the patch from its edges inwards (repeated averaging), like skin stretched over a closed mouth
    fill = rgb.copy(); fill[patch] = skin
    py, px_ = np.nonzero(patch); Y0, Y1, X0, X1 = py.min() - 2, py.max() + 3, px_.min() - 2, px_.max() + 3
    sub_, pm = fill[Y0:Y1, X0:X1], patch[Y0:Y1, X0:X1]
    for _ in range(int(600 * sc * sc)):
        avg = (np.roll(sub_, 1, 0) + np.roll(sub_, -1, 0) + np.roll(sub_, 1, 1) + np.roll(sub_, -1, 1)) / 4
        sub_[pm] = avg[pm]
    jaw = np.zeros_like(a); jaw[..., :3] = fill; jaw[..., 3] = np.where(patch, 255, 0)
    mo = a.copy(); mo[..., 3] = np.where(mouth, al, 0)
    Image.fromarray(jaw.astype(np.uint8)).save(f'{D}/{n}-jaw.webp', quality=90, method=6)
    Image.fromarray(mo.astype(np.uint8)).save(f'{D}/{n}-mouth.webp', quality=90, method=6)
    out[n] = {'lids': lids, 'mouth': [round((mx0 + mx1) / 2 / W * 100, 2), round(my0 / H * 100, 2)], 'skin': '#%02X%02X%02X' % tuple(int(v) for v in skin),
              'wrist': [round(px * 200 / W, 1), round(wy * 240 / H, 1)]}
print(json.dumps(out))
