"""מבני הכניסה ומרחב הטיפולים, בין ארבעה דפדפנים. python3 tests/healing.py <כתובת> [תיקיית צילומים] [תיקיית node_modules עם firebase]
עם node_modules הבדיקה רצה מול אמולטור Firebase, בלי זה מול ההדגמה המקומית."""
import os, sys
from playwright.sync_api import sync_playwright
U = sys.argv[1]; S = sys.argv[2] if len(sys.argv) > 2 else ''; NM = sys.argv[3] if len(sys.argv) > 3 else ''; bad = 0
INIT = """window.CURIOCITY_FIREBASE={apiKey:'k',projectId:'demo-curio',databaseURL:'https://demo-curio-default-rtdb.firebaseio.com'};window.CURIOCITY_EMULATOR=(U,D,a,d)=>{U.connectAuthEmulator(a,'http://127.0.0.1:9099',{disableWarnings:true});D.connectDatabaseEmulator(d,'127.0.0.1',9000)}"""
def check(t, ok):
    global bad; bad += not ok; print('עבר ' if ok else 'נכשל', t, flush=True)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required']); er = []
    def sdk(r): n = r.request.url.split('/')[-1].split('?')[0]; r.fulfill(path=f'{NM}/firebase/{n}', content_type='text/javascript')
    opt = dict(viewport={'width': 390, 'height': 844}, has_touch=True, device_scale_factor=2, permissions=['microphone']); ctx = b.new_context(**opt)
    def page(name, h):
        g = (b.new_context(**opt) if NM else ctx).new_page(); g.set_default_timeout(15000); g.on('pageerror', lambda e: er.append(name + str(e))); g.on('console', lambda m: er.append(name + m.text) if m.type in ('warning', 'error') and 'ERR_' not in m.text else None)
        if NM: g.route('https://www.gstatic.com/**', sdk); g.add_init_script(INIT)
        g.goto(U + '?h=' + h + ('' if NM else '&demo=1')); g.fill('#name', name); g.click('#go'); return g
    def inside(g): g.wait_for_function('window.__curio?.self'); g.wait_for_selector('#veil', state='hidden'); return g
    V = 'abcdefghijkmnpqrst' + os.urandom(3).hex().translate(str.maketrans('01', 'xy'))
    A = inside(page('בעלים', V)); R, C, X = [page(n, V) for n in ('רות', 'יואב', 'זר')]; [inside(g) for g in (R, C, X)]
    shot = lambda g, n: S and (g.wait_for_timeout(500), g.screenshot(path=f'{S}/{n}.png')); btn = lambda g, t: g.locator('#sheet button', has_text=t).first; text = lambda g: g.inner_text('#sheet')
    at = lambda g, r: (g.wait_for_function(f'__curio.world.roomId==="{r}"'), g.wait_for_selector('#veil', state='hidden'))
    # השלטים על המבנים
    A.set_viewport_size({'width': 1500, 'height': 918}); shot(A, 'signs'); A.wait_for_timeout(1500)
    for to, nm in (('club', 'מועדון'), ('team', 'ישיבות'), ('healing', 'טיפולים')):
        x = A.locator('.hang', has_text=nm).bounding_box(); A.mouse.click(x['x'] + x['width'] / 2, x['y'] + x['height'] / 2); at(A, to); check(f'לחיצה אחת על השלט נכנסת אל {to}', True); A.wait_for_timeout(900); shot(A, to)
        if to != 'healing': A.locator('.spot.board').first.click(); A.wait_for_selector('#sheet[open]'); check(f'לוח המקום נפתח ב-{to}', btn(A, 'לתלות מודעה').count() == 1); btn(A, 'לתלות מודעה').click(); A.fill('[name=text]', 'נפגשים ביום ה'); A.locator('#sheet .main').click(); A.wait_for_selector('.pins li'); A.click('#sclose'); A.evaluate('__curio.app.teleport("clearing")'); at(A, 'clearing')
    A.set_viewport_size({'width': 390, 'height': 844})
    # כרטיס, אישור, בקשה, תשובה
    R.evaluate('__curio.app.teleport("healing")'); at(R, 'healing'); R.wait_for_timeout(800); shot(R, 'healing-phone'); R.locator('.spot.healing').click(); btn(R, 'אני מטפל').click(); R.fill('[name=field]', 'טיפול בשיחה'); R.fill('[name=about]', 'עובדת סוציאלית קלינית.'); R.fill('[name=link]', 'http://x.y'); R.locator('#sheet .main').click(); check('קישור לא מאובטח נעצר', 'https' in R.inner_text('.err >> nth=-1')); R.fill('[name=link]', 'https://cal.example.com/ruth'); R.locator('#sheet .main').click(); R.wait_for_function("document.querySelector('#sheet').innerText.includes('מחכה לאישור')"); check('הכרטיס מחכה לאישור', True)
    C.evaluate('__curio.app.healing()'); C.wait_for_timeout(700); check('לפני אישור הכרטיס לא מוצג', 'רות' not in text(C)); A.evaluate('__curio.app.healing()'); btn(A, 'מחכים לאישור').click(); shot(A, 'approve'); btn(A, 'לאשר').click()
    C.wait_for_function("document.querySelector('#sheet').innerText.includes('רות')"); check('אחרי אישור הכרטיס מופיע מיד', True); btn(C, 'להכיר').click(); shot(C, 'healer'); btn(C, 'לבקש פגישה').click(); C.fill('[name=when]', 'יום שלישי אחר הצהריים'); C.fill('[name=back]', '050-000 0000'); shot(C, 'ask'); C.locator('#sheet .main').click(); C.wait_for_function("document.querySelector('#sheet').innerText.includes('מחכה לתשובה')")
    R.evaluate('__curio.app.healing()'); btn(R, 'בקשות שקיבלתי').click(); btn(R, 'לפתוח').click(); check('המטפלת רואה את הבקשה ופרטי הקשר', '050-000 0000' in text(R)); btn(R, 'לקבוע פגישה').click(); R.fill('[name=when]', 'יום שלישי בשעה 18:00'); R.fill('[name=zoom]', 'https://zoom.us/j/123'); shot(R, 'answer'); R.locator('#sheet .main').click(); C.wait_for_function("document.querySelector('#sheet').innerText.includes('18:00')"); shot(C, 'meeting'); check('המטופל רואה שעה, זום וחדר', btn(C, 'להצטרף לזום').count() == 1 and btn(C, 'להיכנס לחדר').count() == 1)
    for g, n in ((X, 'אדם אחר'), (A, 'בעל הכפר')): g.evaluate('__curio.app.healing()'); g.wait_for_timeout(300); check(f'{n} לא רואה פגישות', 'יואב' not in text(g) and '18:00' not in text(g)); g.click('#sclose')
    # החדר הפרטי
    btn(C, 'להיכנס לחדר').click(); at(C, 'therapy'); btn(R, 'להיכנס לחדר').click(); at(R, 'therapy'); C.wait_for_function('__curio.world.beings.size===2'); check('שניהם בחדר הטיפול', True); Z = C.evaluate('__curio.house')
    cid, rid = C.evaluate('__curio.net.uid'), R.evaluate('__curio.net.uid'); C.click('#mic'); R.click('#mic'); 
    try: C.wait_for_function(f'__curio.voice.state("{rid}")==="connected"', timeout=20000); ok = True
    except Exception: ok = False
    check('הקול מחובר', ok); got = 0
    for _ in range(25): got = max(got, C.evaluate(f'__curio.voice.level("{rid}")')); C.wait_for_timeout(100)
    check(f'שומעים זה את זה ({got:.3f})', got > .01); R.evaluate('__curio.world.sit("s1")'); C.evaluate('__curio.world.sit("s0")'); C.wait_for_timeout(3500); shot(C, 'therapy'); C.click('#invite'); C.wait_for_timeout(300); check('אין הזמנה לחדר הטיפול', not C.evaluate("document.getElementById('sheet').open"))
    check('בכפר לא רואים אותם', X.evaluate('__curio.world.beings.has("%s")' % cid) is False)
    for g, n in ((X, 'אדם אחר'), (A, 'בעל הכפר')): g.evaluate(f'__curio.go("{Z}")'); g.wait_for_function("document.getElementById('toast').innerText.includes('חדר טיפול פרטי')"); inside(g); check(f'{n} עם הכתובת של החדר נשאר בחוץ', g.evaluate('__curio.world.roomId') != 'therapy' and g.evaluate('__curio.house') == V)
    Y = page('קישור', Z); Y.wait_for_function("document.getElementById('err').innerText.includes('פרטי')"); check('גם כניסה ישירה בקישור נחסמת', Y.locator('#gate').is_visible())
    C.click('#leave'); at(C, 'healing'); check('היציאה חוזרת למרחב הטיפולים', C.evaluate('__curio.house') == V)
    R.click('#leave'); at(R, 'healing'); R.evaluate('__curio.app.healing()'); btn(R, 'הפגישות עם המטופלים').click(); btn(R, 'לפתוח').click(); btn(R, 'לבטל את הפגישה').click(); R.locator('#sheet .main').click(); R.wait_for_timeout(1200); C.evaluate(f'__curio.go("{Z}")'); C.wait_for_function("document.getElementById('toast').innerText.includes('חדר טיפול פרטי')"); inside(C); check('אחרי ביטול המטופל כבר לא נכנס לחדר', True); C.evaluate('__curio.app.healing()'); C.wait_for_timeout(500); check('והפגישה נמחקה גם אצלו', 'הפגישות שלי' not in text(C))
    check('אין שגיאות', not er); print(er[:6]); b.close()
sys.exit(bad)
