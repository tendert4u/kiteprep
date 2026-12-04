# Places the owner's high-resolution tutor avatars (one transparent image per tutor, tools/tutors-hd/<id>.webp) on the
# common canvas the site draws in a 200x240 frame, at twice the old resolution (672x806), all at the same scale and
# bottom-aligned so the tutors stay the same size as each other. Cleans the faint halo left round the cut-out.
# Then run tools/avatar-parts.py on the output folder to make the body, hand, jaw and mouth layers.
# Usage: python3 tools/fit-avatars.py tools/tutors-hd /tmp/tutors   (needs Pillow and NumPy)
import sys, numpy as np
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]
CW, CH, MARGIN = 672, 806, 6
ims = {n: Image.open(f'{SRC}/{n}.webp').convert('RGBA') for n in ['pip', 'amara', 'kai', 'aisha', 'rosa']}
def bbox(im):
    al = np.array(im)[..., 3]; ys, xs = np.nonzero(al > 128); return xs.min(), xs.max(), ys.min(), ys.max()
B = {n: bbox(im) for n, im in ims.items()}
# one scale for everyone: the largest that fits the widest and the tallest tutor
s = min(min((CW - 2 * MARGIN) / (x1 - x0 + 1) for x0, x1, y0, y1 in B.values()), min((CH - MARGIN) / (y1 - y0 + 1) for x0, x1, y0, y1 in B.values()))
for n, im in ims.items():
    a = np.array(im).astype(float); al = a[..., 3]
    al[al < 12] = 0; al[al >= 245] = 255  # drop the faint halo, make the solid figure fully opaque
    a[..., 3] = al; x0, x1, y0, y1 = B[n]
    crop = Image.fromarray(a.astype(np.uint8)).crop((x0, y0, x1 + 1, y1 + 1))
    w, h = round(crop.width * s), round(crop.height * s)
    crop = crop.resize((w, h), Image.LANCZOS)
    canvas = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    canvas.alpha_composite(crop, ((CW - w) // 2, CH - h))
    canvas.save(f'{OUT}/{n}.webp', lossless=True)
print('scale', round(s, 4))
