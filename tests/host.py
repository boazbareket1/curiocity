"""הבית כדף אישי: דף, הזמנה ישירה, מסך הגעה ובקשת פגישה. python3 tests/host.py <כתובת> [תיקיית צילומים] [node_modules עם firebase]
עם node_modules הבדיקה רצה מול אמולטור Firebase, בלי זה מול ההדגמה המקומית."""
import os, sys
from urllib.parse import unquote
from playwright.sync_api import sync_playwright
U = sys.argv[1]; S = sys.argv[2] if len(sys.argv) > 2 else ''; NM = sys.argv[3] if len(sys.argv) > 3 else ''; bad = 0; FACE = os.environ.get('FACE', 'assets/outside/lodge.webp')
INIT = """window.CURIOCITY_FIREBASE={apiKey:'k',projectId:'demo-curio',databaseURL:'https://demo-curio-default-rtdb.firebaseio.com'};window.CURIOCITY_EMULATOR=(U,D,a,d)=>{U.connectAuthEmulator(a,'http://127.0.0.1:9099',{disableWarnings:true});D.connectDatabaseEmulator(d,'127.0.0.1',9000)}"""
def check(t, ok):
    global bad; bad += not ok; print('עבר ' if ok else 'נכשל', t, flush=True)
with sync_playwright() as p:
    b = p.chromium.launch(); er = []; opt = dict(viewport={'width': 390, 'height': 844}, has_touch=True, device_scale_factor=2); ctx = b.new_context(**opt)
    def sdk(r): n = r.request.url.split('/')[-1].split('?')[0]; r.fulfill(path=f'{NM}/firebase/{n}', content_type='text/javascript')
    def page(h):
        g = (b.new_context(**opt) if NM else ctx).new_page(); g.set_default_timeout(20000); g.on('pageerror', lambda e: er.append(str(e))); g.on('console', lambda m: er.append(m.text) if m.type in ('warning', 'error') and 'ERR_' not in m.text else None)
        if NM: g.route('https://www.gstatic.com/**', sdk); g.add_init_script(INIT)
        g.goto(U + '?h=' + h + ('' if NM else '&demo=1')); return g
    def inside(g): g.wait_for_function('window.__curio?.self'); g.wait_for_selector('#veil', state='hidden'); return g
    shot = lambda g, n: S and (g.wait_for_timeout(700), g.screenshot(path=f'{S}/{n}.png')); btn = lambda g, t: g.locator('#sheet button', has_text=t).first; text = lambda g: g.inner_text('#sheet'); save = lambda g: g.locator('#sheet form .main').click()
    has = lambda g, t: g.wait_for_function('t => document.querySelector("#sheet").innerText.includes(t)', arg=t)
    V = 'abcdefghijkmnpqrst' + os.urandom(3).hex().translate(str.maketrans('01', 'xy'))
    A = page(V); A.wait_for_selector('#enter', state='visible'); check('קישור לכפר מגיע לטופס הרגיל', not A.locator('#landing').is_visible()); A.fill('#name', 'דנה'); A.click('#go'); inside(A); check('בכפר אין שלט של דף אישי', not A.locator('#host').is_visible())
    if NM: A.click('#invite'); btn(A, 'להזמין ישר לבית שלי').click(); check('בלי בית מציעים לבחור אחד', 'קודם בוחרים בית' in text(A)); btn(A, 'לבחור לעצמי').click()
    else: A.evaluate('__curio.app.homes()'); btn(A, 'לבחור לעצמי').click()
    btn(A, 'בית על עמודים').click(); btn(A, 'בקתת במבוק').click(); save(A); A.wait_for_function('__curio.world.roomId === "hut"'); A.wait_for_selector('#veil', state='hidden'); H = A.evaluate('__curio.house')
    A.wait_for_selector('#host'); shot(A, 'empty'); A.click('#host'); A.fill('[name=tag]', 'מלמדת קרמיקה, ואוהבת לארח'); A.fill('[name=about]', 'בסטודיו שלי לומדים לעבוד עם חומר, לאט ובידיים. מוזמנים לבוא עם שאלה, רעיון או סתם סקרנות.'); A.fill('[name=url]', 'http://x.y'); save(A); check('קישור לא מאובטח נעצר', 'https' in A.inner_text('#sheet .err')); A.fill('[name=url]', 'https://example.com/dana'); A.fill('[name=when]', 'ימי שלישי אחר הצהריים'); A.set_input_files('[name=file]', FACE); shot(A, 'edit'); save(A)
    has(A, 'לשלוח הזמנה'); A.wait_for_timeout(500); shot(A, 'page-owner'); check('הדף לא מופיע במדף', A.evaluate('__curio.homes.items.shared.length') == 0 and A.evaluate('__curio.host.card.title') == 'דנה')
    if NM:
        btn(A, 'לשלוח הזמנה').click(); A.wait_for_selector('.postcard img'); href = unquote(unquote(A.get_attribute('a.main', 'href'))); check('ההזמנה מובילה ישר לבית', 'h=' + H in href and 'לבית של דנה' in href); shot(A, 'invite')
        btn(A, 'להזמין לפגישה').click(); A.fill('[name=when]', 'יום שלישי, 18:00'); save(A); A.wait_for_selector('.postcard img'); check('המועד כתוב בהזמנה', '18:00' in unquote(unquote(A.get_attribute('a.main', 'href'))))
    A.click('#sclose')
    fresh = lambda: A.evaluate('localStorage.removeItem("curio-me")'); fresh(); B = page(H); # בהדגמה הלשוניות חולקות אחסון
    B.wait_for_selector('#landing'); shot(B, 'landing'); check('מסך ההגעה מציג את בעלת הבית', 'מלמדת קרמיקה' in B.inner_text('#landing') and not B.locator('#enter').is_visible())
    B.set_viewport_size({'width': 1400, 'height': 860}); shot(B, 'landing-desktop'); B.set_viewport_size({'width': 390, 'height': 844})
    B.locator('#landing button', has_text='לבקש פגישה').click(); B.fill('#name', 'יואב'); shot(B, 'name'); B.click('#go'); inside(B); check('נכנסים ישר לבית', B.evaluate('__curio.world.roomId') == 'hut'); B.wait_for_selector('#sheet [name=back]'); check('טופס הפגישה נפתח לבד', 'שלישי' in text(B)); B.fill('[name=when]', 'שלישי ב־17:00'); B.fill('[name=back]', '050-0000000'); shot(B, 'ask'); save(B); has(B, 'הבקשה נשלחה')
    A.wait_for_selector('#host b'); shot(A, 'request'); A.click('#host'); btn(A, 'בקשות לפגישה').click(); btn(A, 'לפתוח').click(); check('בעלת הבית רואה את הבקשה', '050-0000000' in text(A)); btn(A, 'לקבוע').click(); A.fill('[name=when]', 'יום שלישי, 17:00'); A.check('[name=room]'); shot(A, 'answer'); save(A); has(A, 'נקבע')
    has(B, '17:00'); btn(B, 'לחדר הפרטי').wait_for(); shot(B, 'meeting'); check('האורח מקבל תשובה', True)
    fresh(); C = page(H); C.locator('#landing .main').click(); C.fill('#name', 'זר'); C.click('#go')
    inside(C); C.wait_for_timeout(600); C.click('#host'); check('אורח אחר רואה את הדף ולא את הפגישה', 'מלמדת' in text(C) and '17:00' not in text(C) and btn(C, 'לערוך').count() == 0); C.click('#sclose')
    Z = A.evaluate('Object.values(__curio.host.data.inbox)[0].answer.room'); C.evaluate('z => { __curio.go(z); }', Z); C.wait_for_function("document.getElementById('toast').innerText.includes('חדר פרטי')"); check('ולא נכנס לחדר הפרטי', True)
    btn(B, 'לחדר הפרטי').click(); btn(A, 'לחדר הפרטי').click()
    for g in (A, B): g.wait_for_function('__curio.world.roomId === "therapy"'); g.wait_for_selector('#veil', state='hidden')
    B.wait_for_function('__curio.world.beings.size === 2'); check('שניהם נפגשים בחדר הפרטי', True); shot(B, 'room'); B.click('#leave'); B.wait_for_function('__curio.world.roomId === "hut"'); B.wait_for_selector('#veil', state='hidden'); check('יוצאים מהחדר חזרה לבית', B.evaluate('__curio.house') == H)
    A.click('#leave'); A.wait_for_function('__curio.world.roomId === "hut"'); A.wait_for_selector('#veil', state='hidden'); A.click('#host'); btn(A, 'לערוך').click(); check('העריכה שומרת את מה שנכתב', A.input_value('[name=when]') == 'ימי שלישי אחר הצהריים'); A.uncheck('[name=meet]'); save(A); has(A, 'לשלוח הזמנה'); C.wait_for_timeout(800); C.click('#host'); check('כיבוי הפגישות מסיר את הכפתור', btn(C, 'לבקש פגישה').count() == 0)
    check('אין שגיאות', not er); [print('  ', e[:300]) for e in er[:8]]; b.close()
sys.exit(bad)
