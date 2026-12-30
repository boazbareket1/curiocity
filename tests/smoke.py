"""בדיקת עשן: שני דפדפנים נכנסים לאותו בית, רואים ושומעים זה את זה.
הרצה: python3 -m http.server 8123 בתיקיית הפרויקט, ואז python3 tests/smoke.py"""
import os, sys
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/'
SHOTS = sys.argv[2] if len(sys.argv) > 2 else None
H = '?h=abcdefghijkmnpqrst23' + ('' if os.environ.get('INIT') else '&demo=1')
def check(name, ok): print(('עבר  ' if ok else 'נכשל ') + name); check.bad += not ok
check.bad = 0
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', *(['--use-file-for-fake-audio-capture=' + os.path.realpath(os.environ['VOICE_WAV'])] if os.environ.get('VOICE_WAV') else [])])
    c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, device_scale_factor=2, permissions=['microphone'], ignore_https_errors=True)
    errs = []; pages = []
    for nm in ('דנה', 'יואב'):
        g = c.new_page(); g.on('pageerror', lambda e: errs.append(str(e))); g.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_' not in m.text and 'Failed to load' not in m.text else None)
        if os.environ.get('INIT'): g.add_init_script(path=os.environ['INIT'])
        g.goto(URL + H); g.wait_for_timeout(600)
        if SHOTS and nm == 'דנה': g.screenshot(path=SHOTS + '/gate.png')
        g.fill('#name', nm); g.click('#go'); g.wait_for_selector('#game:not([hidden])'); g.wait_for_selector('#veil', state='hidden'); pages.append(g)
    A, B = pages; B.wait_for_timeout(1500)
    pid = B.evaluate('__curio.net.uid'); aid = A.evaluate('__curio.net.uid')
    peers = lambda g: g.evaluate('[...__curio.world.beings.keys()].filter(k=>!k.startsWith("bot"))')
    check('רואים זה את זה', pid in peers(A) and aid in peers(B))
    B.click('#mic'); B.wait_for_timeout(5000)
    check('חיבור קול', A.evaluate(f'__curio.voice.state("{pid}")') == 'connected')
    st = lambda g, i: g.evaluate(f'__curio.voice.stats("{i}")')
    top = lambda g, i: max(g.evaluate(f'__curio.voice.level("{i}")') or (g.wait_for_timeout(100) or 0) for _ in range(25))
    near = top(A, pid); check(f'שומעים מקרוב ({near:.3f})', near > .01)
    if SHOTS: A.screenshot(path=SHOTS + '/room.png')
    A.evaluate('__curio.world.goTo(955,540)'); A.wait_for_timeout(6500)
    check('פינת לחישה מזוהה', A.evaluate('__curio.world.zone') == 'c1')
    g1 = st(A, pid)['got']; A.wait_for_timeout(1500); g2 = st(A, pid)['got']
    check('הקול לא נשלח אל תוך פינת הלחישה', g2 - g1 < 5)
    check('בפינה לא שומעים את מי שבחוץ', top(A, pid) < .002)
    if SHOTS: A.screenshot(path=SHOTS + '/corner.png')
    A.evaluate('__curio.net.addObject({id:"oTest1",type:"note",x:1190,y:775,data:{text:"שלום <b>עולם</b>"},by:__curio.net.uid,byName:"דנה",t:1})'); B.wait_for_timeout(700)
    check('פתק מופיע אצל השני', B.locator('.obj.note').count() == 1)
    B.evaluate('__curio.world.sit("s1")'); A.evaluate('__curio.world.sit("s6")'); A.wait_for_timeout(9500)
    check('שניהם יושבים על כריות', A.evaluate('__curio.world.seat') == 's6' and B.evaluate('__curio.world.seat') == 's1')
    check('שניהם במעגל השיח', A.evaluate('__curio.world.zone') == 'circle' and B.evaluate('__curio.world.zone') == 'circle')
    check('במעגל שומעים זה את זה', top(A, pid) > .01)
    if SHOTS: A.screenshot(path=SHOTS + '/circle.png')
    A.evaluate('__curio.world.sit("s1")'); A.wait_for_timeout(400); check('כרית תפוסה נשמרת', A.evaluate('__curio.world.seat') == 's6')
    A.evaluate('document.querySelector(".obj.pod").click()'); A.wait_for_selector('#sheet[open]', timeout=15000); A.wait_for_timeout(500)
    if SHOTS: A.screenshot(path=SHOTS + '/pod.png')
    A.click('#sclose'); A.evaluate('__curio.app.teleport("clearing")'); A.wait_for_timeout(9000)
    check('הקול חוזר אחרי שיגור', A.evaluate(f'__curio.voice.state("{pid}")') == 'connected')
    A.evaluate(f'__curio.net.kick("{pid}")'); B.wait_for_timeout(900)
    check('הוצאה מהבית', B.locator('#gate').is_visible())
    if SHOTS: A.set_viewport_size({'width': 1280, 'height': 800}); A.wait_for_timeout(1500); A.evaluate('__curio.world.sit("s2")'); A.wait_for_timeout(6000); A.screenshot(path=SHOTS + '/desk.png')
    check('אין שגיאות', not errs); [print('  ', e) for e in errs[:8]]
    b.close()
sys.exit(check.bad)
