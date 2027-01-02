"""הפנים של מבני הכניסה, מתוך צילומי הבתים: תאורה אחרת, הדפסי צמחים במסגרות ולוח נייר. python3 tools/rooms_inside.py
כדי להחליף בצילום מקורי: לשמור צילום 2576x1449 בשם assets/<חדר>/scene.webp ו-small.webp ברוחב 480, ולעדכן את הרשומה ב-data/rooms.js."""
import os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H = 2576, 1449; K = W / 1500; rng = np.random.default_rng(4); yy, xx = np.mgrid[0:H, 0:W] / K
load = lambda n: Image.open(f'assets/{n}/scene.webp').convert('RGB')
hut = [[323.2, 207.3, 111.8, 135.1], [488.0, 191.0, 61.7, 81.5], [607.3, 235.8, 95.5, 133.3], [748.8, 210.8, 47.7, 72.8], [846.1, 252.7, 55.3, 90.3], [493.8, 340.1, 56.5, 74.5], [753.5, 341.2, 45.4, 68.7]]
pav = [[574.1, 343.6, 53.0, 75.7], [660.3, 338.3, 30.3, 36.7], [720.9, 355.2, 57.6, 69.3], [807.1, 334.2, 49.5, 39.6], [886.8, 340.1, 40.2, 62.9], [657.4, 409.9, 34.9, 51.2], [808.8, 406.4, 43.1, 59.4], [604.4, 446.6, 25.6, 32.0], [888.6, 430.9, 23.9, 36.1]]
def paper(w, h, tone=(233, 222, 196)):
    n = rng.normal(0, 3.2, (h, w, 1)) + np.array(Image.fromarray((rng.random((h // 24 + 2, w // 24 + 2)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC))[..., None] / 255 * 12 - 6
    return Image.fromarray(np.clip(np.array(tone) + n, 0, 255).astype('uint8'))
def prints(im, frames, seed=0): # הדפסי צמחים בתוך המסגרות שבצילום, עם הצל והאור של הקיר שמאחוריהם
    kinds = ['fern', 'heart', 'banana', 'palm']
    for i, (x, y, w, h) in enumerate(frames):
        b = [round(v * K) for v in (x - 1, y - 1, w + 2, h + 2)]; p = paper(b[2], b[3]); l = Image.open(f'assets/leaves/{kinds[(i + seed) % 4]}.webp').convert('RGBA').rotate([0, 18, -14, 8][(i + seed) % 4], expand=True, resample=Image.BICUBIC)
        l = l.crop(l.getbbox()); k = min(b[2] * .74 / l.width, b[3] * .78 / l.height); l = l.resize((max(1, int(l.width * k)), max(1, int(l.height * k))), Image.LANCZOS); p.paste(l, ((b[2] - l.width) // 2, (b[3] - l.height) // 2), l)
        under = np.array(im.crop((b[0], b[1], b[0] + b[2], b[1] + b[3])).convert('L').filter(ImageFilter.GaussianBlur(26))).astype(float); light = np.clip(under / 150, .5, 1.12)[..., None]
        a = np.array(p).astype(float) * light; e = np.minimum(np.minimum(*np.ogrid[0:b[3], 0:b[2]]), 9) / 9; a *= (.68 + .32 * e)[..., None]; im.paste(Image.fromarray(np.clip(a, 0, 255).astype('uint8')), (b[0], b[1]))
    return im
def sheet(im, x, y, w, h, lines): # גיליון נייר גדול על הקיר
    b = [round(v * K) for v in (x, y, w, h)]; m = Image.new('L', (W, H)); ImageDraw.Draw(m).rectangle((b[0] + 5, b[1] + 9, b[0] + b[2] + 7, b[1] + b[3] + 13), fill=150); im = Image.composite(Image.new('RGB', (W, H), (30, 17, 8)), im, m.filter(ImageFilter.GaussianBlur(7)))
    p = paper(b[2], b[3], (190, 176, 146)); d = ImageDraw.Draw(p)
    for i in range(lines): t = b[3] * (.36 + i * .15); d.line([(b[2] * .14, t), (b[2] * (.86 - .2 * (i % 3) / 2), t + 1)], fill=(122, 92, 62), width=3)
    im.paste(p, (b[0], b[1])); d = ImageDraw.Draw(im)
    for cy in (b[1], b[1] + b[3]): d.rounded_rectangle((b[0] - 9, cy - 7, b[0] + b[2] + 9, cy + 7), 7, fill=(92, 56, 32)); d.line((b[0] - 5, cy - 4, b[0] + b[2] + 5, cy - 4), fill=(142, 96, 58), width=2)
    return im
def relight(im, ambient, lamps, lift=1.): # ambient: צבע האור הכללי. lamps: מוקדי אור חמים (x, y, טווח, עוצמה)
    a = (np.array(im).astype(np.float32) / 255) ** 2.2; L = np.zeros((H, W, 3), np.float32) + np.array(ambient, np.float32)
    for x, y, r, s in lamps: L += (s * np.exp(-(((xx - x) / r) ** 2 + ((yy - y) / (r * .8)) ** 2)))[..., None] * np.array([1., .68, .36], np.float32)
    return Image.fromarray((np.clip(a * L * lift, 0, 1) ** (1 / 2.2) * 255).astype('uint8'))
def bulbs(im, lamps): # נורות קטנות: ליבה בהירה והילה
    g = np.zeros((H, W), np.float32)
    for x, y, r in lamps: d = np.hypot(xx - x, yy - y); g += np.exp(-(d / r) ** 2) * 1.5 + .34 * np.exp(-d / (r * 4))
    return Image.fromarray(np.clip(np.array(im) + g[..., None] * np.array([255, 196, 112]), 0, 255).astype('uint8'))
def string(im, pts, n, sag):
    d = ImageDraw.Draw(im); out = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        c = [(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)) for t in np.linspace(0, 1, 40)]; d.line([(x * K, y * K) for x, y in c], fill=(38, 26, 16), width=3); out += [(x, y + 4, 4) for x, y in c[3::max(1, 40 // n)]]
    return im, out
def save(im, n):
    os.makedirs(f'assets/{n}', exist_ok=True); im.save(f'assets/{n}/scene.webp', quality=81, method=6); im.resize((480, 270), Image.LANCZOS).save(f'assets/{n}/small.webp', quality=82, method=6)
flip = lambda im: im.transpose(Image.FLIP_LEFT_RIGHT)
# המועדון: ערב, שרשראות אור
im = prints(load('pavilion'), [f for i, f in enumerate(pav) if i not in (3, 4, 6, 8)], 1); im = sheet(im, 800, 330, 140, 146, 4); pts = [(0, 150), (265, 205), (525, 262), (750, 268), (975, 262), (1235, 205), (1500, 140)]
im = relight(im, (.07, .11, .2), [(265, 180, 130, .7), (750, 340, 215, .95), (1235, 180, 130, .7), (754, 700, 330, .85)]); im, l = string(im, pts, 7, 24); save(bulbs(im, l), 'club')
# חדר הישיבות: אותה סוכה מהצד השני, בוקר, ולוחות נייר על הקיר
im = flip(load('pavilion')); im = sheet(im, 556, 322, 172, 178, 4); im = sheet(im, 772, 322, 172, 178, 4); save(relight(im, (1.1, 1.06, .98), []), 'team')
# מרחב הטיפולים: בוקר רך
save(relight(prints(flip(load('hut')), [[1500 - x - w, y, w, h] for x, y, w, h in hut], 0), (1.34, 1.3, 1.24), []), 'healing')
# חדר הטיפול: שעת ערב שקטה
im = relight(prints(load('hut'), hut, 2), (.2, .22, .32), [(620, 300, 330, .55), (760, 600, 420, .75)]); save(im, 'therapy')
