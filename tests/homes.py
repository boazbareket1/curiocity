"""בדיקת הבתים: בחירת בית, תמונה, קישור, מגירה פרטית, ביקור ושיתוף. הרצה כמו smoke.py"""
import os, sys
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8123/'; SHOTS = sys.argv[2] if len(sys.argv) > 2 else None; INIT = os.environ.get('INIT')
H = '?h=abcdefghijkmnpqrh' + os.urandom(2).hex().translate(str.maketrans('01', 'xy')) + ('' if INIT else '&demo=1')
bad = 0
def check(n, ok):
    global bad; print(('עבר  ' if ok else 'נכשל ') + n); bad += not ok
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2); errs = []; P = []
    for nm in ('דנה', 'יואב'):
        g = c.new_page(); g.on('pageerror', lambda e: errs.append(str(e))); g.on('console', lambda m: errs.append(m.text) if m.type in ('error', 'warning') and 'ERR_' not in m.text and 'Failed to load' not in m.text else None)
        if INIT: g.add_init_script(path=INIT)
        g.goto(URL + H); g.fill('#name', nm); g.click('#go'); g.wait_for_timeout(500)
        if SHOTS and nm == 'דנה': g.wait_for_timeout(450); g.screenshot(path=SHOTS + '/leaves.png')
        g.wait_for_selector('#veil', state='hidden'); P.append(g)
    A, B = P; btn = lambda g, t: g.locator('#sheet button', has_text=t).first
    A.evaluate('__curio.app.homes()'); A.wait_for_selector('#sheet[open]'); btn(A, 'לבחור לעצמי בית').click()
    A.wait_for_timeout(700); check('ארבעה בתים לבחירה', A.locator('.pick-home button').count() == 4)
    if SHOTS: A.screenshot(path=SHOTS + '/pick.png')
    btn(A, 'בית על עמודים').click(); btn(A, 'בקתת במבוק').click(); A.locator('#sheet .main').click()
    if SHOTS: A.wait_for_timeout(2700); A.screenshot(path=SHOTS + '/arrive.png')
    A.wait_for_function('__curio.world.roomId === "hut"'); A.wait_for_selector('#veil', state='hidden'); A.wait_for_timeout(500); check('נכנסים לבית החדש', True)
    A.evaluate('document.querySelectorAll(".slot")[2].click()'); A.wait_for_selector('#sheet[open]'); A.fill('[name=title]', 'הכפר שלי'); A.set_input_files('[name=file]', 'assets/outside/lodge.webp'); A.locator('#sheet .main').click(); A.wait_for_selector('#sheet[open]', state='hidden'); A.wait_for_timeout(600)
    check('התמונה תלויה במסגרת', A.locator('.slot.full img').count() == 1)
    for place, t in (('להניח במדף', 'פודקאסט'), ('לשמור במגירה', 'סוד')):
        A.click('#add'); btn(A, place).click(); A.fill('[name=title]', t); A.fill('[name=url]', 'https://open.spotify.com/show/x'); A.locator('#sheet .main').click(); A.wait_for_selector('#sheet[open]', state='hidden'); A.wait_for_timeout(500)
    check('הקישור במדף', A.locator('.token img').count() == 1); check('המגירה אצל בעלת הבית', A.evaluate('__curio.homes.items.private.length') == 1)
    if SHOTS: A.evaluate('__curio.world.sit("s0")'); A.wait_for_timeout(4500); A.screenshot(path=SHOTS + '/home.png')
    B.evaluate('__curio.app.homes()'); B.wait_for_selector('.rows button'); B.locator('.rows button').first.click(); B.wait_for_function('__curio.world.roomId === "hut"'); B.wait_for_selector('#veil', state='hidden'); B.wait_for_timeout(900)
    aid = A.evaluate('__curio.net.uid'); check('האורח בבית ורואה את בעלת הבית', aid in B.evaluate('[...__curio.world.beings.keys()]'))
    check('האורח רואה קיר ומדף', B.locator('.slot.full').count() == 1 and B.locator('.token img').count() == 1); check('האורח לא רואה את המגירה', B.evaluate('__curio.homes.items.private.length') == 0)
    B.evaluate('document.querySelector(".slot.full").click()'); B.wait_for_selector('#sheet[open] .media img'); B.wait_for_timeout(500); check('התמונה הגדולה נפתחת', B.evaluate('document.querySelector(".media img").naturalWidth') > 700)
    if INIT:
        btn(B, 'לשתף').click(); B.wait_for_selector('.postcard img'); B.wait_for_timeout(300); check('הקישור מוביל לפריט', '%26i%3Di' in B.get_attribute('a.main', 'href'))
        if SHOTS: B.screenshot(path=SHOTS + '/share.png')
        btn(B, 'קוד לסריקה').click(); B.wait_for_selector('.qr svg'); check('קוד לסריקה', True)
    B.click('#sclose'); B.click('#leave'); B.locator('.pick-home button', has_text='מעגל האש').click(); B.wait_for_function('__curio.world.roomId === "clearing"'); B.wait_for_selector('#veil', state='hidden'); check('חזרה לכפר', B.evaluate('__curio.house') in H)
    A.evaluate('__curio.net.setMeta(__curio.house, { scene: "pavilion", out: "lodge", name: "הבית של דנה" })'); A.wait_for_function('__curio.world.roomId === "pavilion"'); A.wait_for_selector('#veil', state='hidden'); A.wait_for_timeout(700)
    check('התכנים עוברים לבית החדש', A.locator('.slot.full img').count() == 1)
    if SHOTS: A.set_viewport_size({'width': 1400, 'height': 860}); A.evaluate('__curio.world.sit("s2")'); A.wait_for_timeout(4500); A.screenshot(path=SHOTS + '/pav.png')
    check('אין שגיאות', not errs); [print('  ', e[:300]) for e in errs[:6]]; b.close()
sys.exit(bad)
