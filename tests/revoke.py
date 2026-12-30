"""ביטול קישור מול שרת בדיקה: האורח יוצא ולא חוזר, הבעלים נשאר, ופתיחה מחדש עובדת. INIT=<init.js> python3 tests/revoke.py <כתובת> [צילום]"""
import os, sys
from playwright.sync_api import sync_playwright
U = sys.argv[1] + '?h=abcdefghijkmnp' + os.urandom(4).hex().translate(str.maketrans('01', 'xy')); bad = 0
def check(t, ok):
    global bad; bad += not ok; print('עבר ' if ok else 'נכשל', t)
with sync_playwright() as p:
    b = p.chromium.launch(); er = []; P = []
    def page(nm):
        c = b.new_context(viewport={'width': 390, 'height': 844}); g = c.new_page(); g.on('pageerror', lambda e: er.append(str(e))); g.add_init_script(path=os.environ['INIT']); g.goto(U); g.fill('#name', nm); return g
    def enter(g): g.click('#go'); g.wait_for_function('window.__curio?.self && document.querySelector("#veil").hidden', timeout=20000)
    A = page('דנה'); enter(A); B = page('יואב'); enter(B); A.wait_for_timeout(1500)
    check('שניהם בכפר', A.locator('#count').inner_text() == '2')
    B.click('#invite'); B.wait_for_selector('.postcard img'); check('לאורח אין כפתור ביטול', B.get_by_text('לבטל את הקישור').count() == 0); B.click('#sclose')
    A.click('#invite'); A.wait_for_selector('.postcard img'); A.wait_for_timeout(300)
    if len(sys.argv) > 2: A.screenshot(path=sys.argv[2])
    A.get_by_role('button', name='לבטל את הקישור').click(); A.wait_for_timeout(300)
    if len(sys.argv) > 2: A.screenshot(path=sys.argv[2].replace('.png', '2.png'))
    A.get_by_role('button', name='לבטל את הקישור').click(); B.wait_for_selector('#gate:not([hidden])', timeout=8000); check('האורח יצא עם הסבר', 'בוטל' in B.locator('#err').inner_text())
    B.click('#go'); B.wait_for_timeout(2500); check('האורח לא חוזר', B.locator('#gate').is_visible() and 'בוטל' in B.locator('#err').inner_text())
    C = page('חדש'); C.click('#go'); C.wait_for_timeout(3000); check('אורח חדש נחסם', C.locator('#gate').is_visible() and 'בוטל' in C.locator('#err').inner_text())
    A.wait_for_timeout(1500); check('הבעלים נשאר לבד', A.locator('#game').is_visible() and A.locator('#count').inner_text() == '1')
    A.click('#leave'); A.wait_for_timeout(500); enter(A); check('הבעלים יוצא וחוזר', True)
    A.click('#invite'); A.get_by_role('button', name='לפתוח את הקישור שוב').click(); A.wait_for_timeout(1200)
    D = page('אחרי'); enter(D); check('אחרי פתיחה מחדש נכנסים', D.locator('#game').is_visible()); check('אין שגיאות', not er); print(er[:4]); b.close()
sys.exit(bad)
