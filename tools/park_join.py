"""מרכיב את המתקנים (tools/park.py) על צילום קרחת היער בהיפוך, עם אובך לפי מרחק. python3 tools/park_join.py <תיקיית עבודה>"""
import os, sys, numpy as np
from PIL import Image, ImageFilter
T = sys.argv[1]; W, H = 2576, 1449
bg = np.asarray(Image.open('assets/glade/scene.webp').convert('RGB').transpose(Image.FLIP_LEFT_RIGHT), float) / 255
def over(bg, name, haze, hc=(.62, .62, .40), soft=.6):
    im = Image.open(f'{T}/{name}.png'); im = im.resize((W, H), Image.LANCZOS) if im.size != (W, H) else im; a = np.asarray(im.convert('RGBA').filter(ImageFilter.GaussianBlur(soft)), float) / 255; rgb, al = a[..., :3], a[..., 3:]; al = np.where(rgb.max(-1, keepdims=True) < .006, al * .74, al)  # הצל שעל הקרקע
    y = np.linspace(0, 1, H)[:, None, None]; hz = haze * np.clip(1.25 - y * 1.1, .3, 1); rgb = rgb * (1 - hz) + np.array(hc) * hz
    return bg * (1 - al) + rgb * al
im = over(bg, 'far', .26); im = over(im, 'bridge', .10); im = over(im, 'near', .0)
im = np.clip(im + np.random.default_rng(3).normal(0, .006, im.shape[:2])[..., None] * 1, 0, 1); im = Image.fromarray((im * 255).astype('uint8'))
os.makedirs('assets/park', exist_ok=True); im.save('assets/park/scene.webp', quality=82, method=6); im.resize((480, 270), Image.LANCZOS).save('assets/park/small.webp', quality=80); im.resize((1500, 844)).save(f'{T}/preview.png')
# החלקים שמסתירים את מי שמאחוריהם: נגזרים מהתמונה המוכנה לפי השקיפות של העיבוד
def alpha(n): i = Image.open(f'{T}/{n}.png').convert('RGBA'); a = np.asarray(i.resize((W, H), Image.LANCZOS) if i.size != (W, H) else i); return np.where(a[..., :3].max(-1) < 3, 0, a[..., 3])
K = W / 1500; A = {n: alpha(n) for n in ('near', 'far')}; out = []
for name, layer, (x0, y0, x1, y1), z in (('bench-a', 'near', (552, 668, 748, 735), 735), ('bench-b', 'near', (815, 655, 984, 746), 745), ('beam', 'near', (145, 655, 376, 756), 745), ('stump-a', 'near', (412, 670, 451, 714), 704), ('stump-b', 'near', (459, 645, 497, 699), 689), ('stump-c', 'near', (499, 642, 533, 680), 671), ('line', 'near', (155, 455, 399, 674), 668), ('tramp', 'near', (958, 668, 1216, 814), 752), ('cab-a', 'far', (338, 427, 377, 454), 472), ('cab-b', 'far', (301, 384, 339, 411), 472), ('cab-c', 'far', (570, 348, 608, 375), 472)):
    b = [round(v * K) for v in (x0, y0, x1, y1)]; a = A[layer].copy()
    if name == 'tramp': a[:round(699 * K), :round(986 * K)] = 0
    c = np.dstack([np.asarray(im), a])[b[1]:b[3], b[0]:b[2]]; Image.fromarray(c.astype('uint8'), 'RGBA').save(f'assets/park/{name}.webp', quality=82, method=6)
    out.append(f"{{ src: '{name}.webp', x: {b[0] / K:.1f}, y: {b[1] / K:.1f}, w: {(b[2] - b[0]) / K:.1f}, z: {z} }}")
print(', '.join(out))
