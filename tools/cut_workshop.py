"""סדנת היצירה: שומר את הצילום וגוזר את השולחנות, כדי שמי שיושב מאחוריהם ייראה מאחוריהם. python3 tools/cut_workshop.py <צילום>"""
import sys, io, json
from PIL import Image, ImageCms, ImageDraw, ImageFilter
im = Image.open(sys.argv[1])
if im.info.get('icc_profile'): im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(im.info['icc_profile'])), ImageCms.createProfile('sRGB'), outputMode='RGB')
im = im.convert('RGB'); assert im.size == (2576, 1449); im.save('assets/workshop/scene.webp', quality=81, method=6)
def ell(cx, cy, rx, ry): return ('e', cx, cy, rx, ry)
T = { # שם: (עומק, צורות בפיקסלים של הצילום)
 'wood': (590, [[(294,907),(640,845),(784,884),(785,898),(420,974),(296,921)], [(605,836),(639,836),(638,875),(607,875)]]),
 'clay': (605, [[(1817,899),(1935,854),(1980,856),(2306,923),(2306,937),(2196,994),(1818,912)], [(1972,836),(1997,836),(2003,865),(1998,890),(1970,890),(1965,865)], [(2044,853),(2076,853),(2084,885),(2076,914),(2044,914),(2036,885)]]),
 'music': (450, [[(780,696),(890,674),(1067,683),(1067,694),(858,730),(781,705)], [(826,652),(862,652),(860,700),(830,700)], [(873,668),(902,668),(900,698),(876,698)], [(966,643),(998,643),(995,678),(970,678)]]),
 'ideas': (450, [[(1510,684),(1600,676),(1808,694),(1807,705),(1725,727),(1510,694)], ell(1585,658,20,26), ell(1633,664,18,21)]),
 'plan': (690, [ell(1288,1084,287,102), ell(1288,1098,286,102), [(1406,960),(1430,990),(1430,1005),(1461,1010),(1461,1060),(1343,1060),(1343,994),(1384,985)]])}
S = 4; k = 1500 / 2576; out = []
for name, (z, shapes) in T.items():
    xs = [x for s in shapes for x in ((s[1] - s[3], s[1] + s[3]) if s[0] == 'e' else [p[0] for p in s])]; ys = [y for s in shapes for y in ((s[2] - s[4], s[2] + s[4]) if s[0] == 'e' else [p[1] for p in s])]
    b = (int(min(xs)) - 2, int(min(ys)) - 2, int(max(xs)) + 3, int(max(ys)) + 3); m = Image.new('L', ((b[2] - b[0]) * S, (b[3] - b[1]) * S)); d = ImageDraw.Draw(m)
    for s in shapes:
        if s[0] == 'e': d.ellipse([(s[1] - s[3] - b[0]) * S, (s[2] - s[4] - b[1]) * S, (s[1] + s[3] - b[0]) * S, (s[2] + s[4] - b[1]) * S], fill=255)
        else: d.polygon([((x - b[0]) * S, (y - b[1]) * S) for x, y in s], fill=255)
    c = im.crop(b); c.putalpha(m.resize(c.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(.7))); c.save(f'assets/workshop/{name}.webp', quality=86, method=6)
    out.append(f"{{ src: '{name}.webp', x: {b[0] * k:.1f}, y: {b[1] * k:.1f}, w: {(b[2] - b[0]) * k:.1f}, z: {z} }}")
print(', '.join(out))
