"""שוק הכפר: שומר את הצילום וגוזר את הספסלים, כדי שמי שעומד מאחוריהם ייראה מאחוריהם. python3 tools/cut_market.py <צילום>
הקואורדינטות הן של החדר (רוחב 1500)."""
import os, sys
from PIL import Image, ImageDraw, ImageFilter
os.makedirs('assets/market', exist_ok=True); im = Image.open(sys.argv[1]).convert('RGB'); W = 2576; H = round(W * 844 / 1500); im = im.resize((W, H), Image.LANCZOS); im.save('assets/market/scene.webp', quality=72, method=6); im.resize((480, 270), Image.LANCZOS).save('assets/market/small.webp', quality=80, method=6)
T = {  # שם: (עומק, צורה)
    'bench-l': (760, [(100, 647), (165, 638), (290, 672), (288, 684), (272, 695), (264, 695), (271, 754), (252, 757), (243, 741), (232, 757), (215, 766), (203, 764), (207, 693), (176, 685), (178, 719), (160, 719), (152, 705), (140, 700), (120, 690), (119, 663), (101, 653)]),
    'bench-r': (756, [(1210, 663), (1330, 631), (1397, 642), (1396, 650), (1378, 657), (1386, 716), (1372, 718), (1362, 702), (1348, 701), (1340, 711), (1321, 709), (1323, 671), (1290, 683), (1295, 757), (1272, 752), (1258, 733), (1245, 745), (1227, 743), (1232, 685), (1211, 674)]),
}
k = W / 1500; S = 4
for name, (z, pts) in T.items():
    xs, ys = zip(*pts); b = [int(min(xs) * k) - 2, int(min(ys) * k) - 2, int(max(xs) * k) + 3, int(max(ys) * k) + 3]; m = Image.new('L', ((b[2] - b[0]) * S, (b[3] - b[1]) * S)); ImageDraw.Draw(m).polygon([((x * k - b[0]) * S, (y * k - b[1]) * S) for x, y in pts], fill=255)
    c = im.crop(b); c.putalpha(m.resize(c.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(.8))); c.save(f'assets/market/{name}.webp', quality=86, method=6)
    print(f"{{ src: '{name}.webp', x: {b[0] / k:.1f}, y: {b[1] / k:.1f}, w: {(b[2] - b[0]) / k:.1f}, z: {z} }}")
