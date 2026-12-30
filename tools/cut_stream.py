"""הנחל: שומר את הצילום וגוזר ממנו את המעקה הקדמי של הגשר, כדי שילכו מאחוריו. python3 tools/cut_stream.py <צילום>"""
import sys, io
from PIL import Image, ImageCms, ImageDraw, ImageFilter
im = Image.open(sys.argv[1])
if im.info.get('icc_profile'): im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(im.info['icc_profile'])), ImageCms.createProfile('sRGB'), outputMode='RGB')
im = im.convert('RGB'); assert im.size == (2576, 1449); im.save('assets/stream/scene.webp', quality=82, method=6)
P = [ # קואורדינטות בתוך הגזרה של הגשר, מוגדלת פי 2, פינה ב-(920,720)
 [(352,234),(384,234),(384,460),(354,460)], [(671,189),(701,189),(700,405),(673,405)], [(960,151),(990,151),(988,345),(962,345)], [(1227,113),(1254,113),(1252,297),(1229,297)], [(1467,83),(1493,83),(1493,262),(1469,262)],
 [(300,264),(671,212),(960,170),(1227,134),(1467,101),(1467,120),(1227,155),(960,191),(671,233),(300,284)], [(300,344),(671,289),(960,241),(1227,202),(1467,172),(1467,191),(1227,217),(960,262),(671,308),(300,362)],
 [(368,335),(385,335),(425,458),(402,458)], [(686,290),(702,288),(742,402),(722,402)], [(976,245),(992,245),(1032,350),(1012,350)], [(1240,202),(1256,202),(1297,304),(1276,304)], [(1481,170),(1495,170),(1537,266),(1516,266)]]
S = 4; m = Image.new('L', (820 * S, 280 * S)); d = ImageDraw.Draw(m)
for p in P: d.polygon([(x * S / 2, y * S / 2) for x, y in p], fill=255)
m = m.resize((820, 280), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.6)); c = im.crop((920, 720, 1740, 1000)); c.putalpha(m); b = m.getbbox(); c.crop(b).save('assets/stream/rail.webp', quality=86, method=6)
k = 1500 / 2576; print('rail', round((920 + b[0]) * k, 1), round((720 + b[1]) * k, 1), round((b[2] - b[0]) * k, 1))
print('deck', [[round((920 + x / 2) * k), round((720 + y / 2) * k)] for x, y in [(50,425),(165,362),(520,318),(800,270),(1290,205),(1480,205),(1560,245),(1470,262),(960,348),(430,432),(200,495)]])
