"""לוח המודעות וההצעות, בין שלושה דפדפנים. python3 tests/board.py <כתובת> [תיקיית צילומים] [תיקיית node_modules עם firebase]
עם node_modules הבדיקה רצה מול אמולטור Firebase, בלי זה מול ההדגמה המקומית."""
import json, os, sys, urllib.request
from playwright.sync_api import sync_playwright
U = sys.argv[1]; S = sys.argv[2] if len(sys.argv) > 2 else ''; NM = sys.argv[3] if len(sys.argv) > 3 else ''; bad = 0; KEEP = 'keeper@example.com'  # באמולטור טוענים כללים שבהם KEEPER_EMAIL הוחלף בכתובת הזאת
INIT = """window.CURIOCITY_FIREBASE={apiKey:'k',projectId:'demo-curio',databaseURL:'https://demo-curio-default-rtdb.firebaseio.com'};window.CURIOCITY_EMULATOR=(U,D,a,d)=>{U.connectAuthEmulator(a,'http://127.0.0.1:9099',{disableWarnings:true});D.connectDatabaseEmulator(d,'127.0.0.1',9000);window.__fb={U,a}}"""
if NM: urllib.request.build_opener(urllib.request.ProxyHandler({})).open(urllib.request.Request('http://127.0.0.1:9099/emulator/v1/projects/demo-curio/accounts', method='DELETE'))
def check(t, ok):
    global bad; bad += not ok; print('עבר ' if ok else 'נכשל', t)
with sync_playwright() as p:
    b = p.chromium.launch(); er = []
    def sdk(r): n = r.request.url.split('/')[-1].split('?')[0]; r.fulfill(path=f'{NM}/firebase/{n}', content_type='text/javascript')
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, device_scale_factor=2)
    def page(name, h, q='', c=None):
        g = (c or ctx).new_page(); g.set_default_timeout(8000); g.on('pageerror', lambda e: er.append(str(e))); g.on('console', lambda m: er.append(m.text) if m.type in ('warning', 'error') and 'ERR_' not in m.text else None)
        if NM: g.route('https://www.gstatic.com/**', sdk); g.add_init_script(INIT)
        g.goto(U + '?h=' + h + ('' if NM else '&demo=1') + q); g.fill('#name', name); g.click('#go'); g.wait_for_function('window.__curio?.self', timeout=20000); g.wait_for_selector('#veil', state='hidden'); return g
    tail = os.urandom(3).hex().translate(str.maketrans('01', 'xy')); V, W = 'abcdefghijkmnpqrst' + tail, 'zbcdefghijkmnpqrst' + tail
    new = (lambda: b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, device_scale_factor=2)) if NM else (lambda: ctx)
    A = page('דנה', V, c=new()); B = page('יואב', V, c=new()); C = page('נועם', W, c=new())
    btn = lambda g, t: g.locator('#sheet button', has_text=t).first; text = lambda g: g.inner_text('#sbody')
    shot = lambda g, n: S and (g.wait_for_timeout(400), g.screenshot(path=f'{S}/{n}.png'))
    shot(A, 'spawn'); A.evaluate('__curio.world.goTo(1215,712)'); A.wait_for_timeout(3500); shot(A, 'near')
    bx = A.locator('.obj.board').bounding_box(); A.touchscreen.tap(bx['x'] + bx['width'] / 2, bx['y'] + bx['height'] / 2); A.wait_for_selector('#sheet[open]'); check('נגיעה בלוח פותחת ארבעה תתי-לוחות', A.locator('.boards button').count() == 4); shot(A, 'boards')
    btn(A, 'הודעות ואירועים').click(); btn(A, 'לתלות מודעה').click(); A.fill('[name=text]', 'מפגש סביב האש ביום חמישי\nhttps://example.com/x'); A.locator('#sheet .main').click(); A.wait_for_selector('.pins li'); check('המודעה בלוח, והקישור נלחץ', A.locator('.pins a').get_attribute('href') == 'https://example.com/x'); shot(A, 'news')
    B.evaluate('__curio.app.boards()'); B.wait_for_function("document.querySelector('.boards')?.innerText.includes('מודעה אחת')"); btn(B, 'הודעות ואירועים').click(); check('חבר באותו כפר רואה אותה', 'יום חמישי' in text(B) and 'דנה' in text(B)); check('ולא יכול להסיר אותה', B.locator('.pins button').count() == 0)
    B.evaluate("__curio.net.addPost('news',{id:'bx1',text:'<img src=x onerror=alert(1)>',by:__curio.net.uid,byName:'יואב',t:Date.now()})"); A.wait_for_function("document.querySelectorAll('.pins li').length===2"); check('הלוח מתעדכן חי, וקוד מוצג כטקסט', A.locator('.pins img').count() == 0); check('בעלת הכפר יכולה להסיר כל מודעה', A.locator('.pins button').count() == 2)
    btn(A, 'לתלות מודעה').click(); A.fill('[name=text]', 'טיוטה'); B.evaluate("__curio.net.removePost('news','bx1')"); A.wait_for_timeout(600); check('עדכון לא מוחק טיוטה', A.input_value('[name=text]') == 'טיוטה'); btn(A, 'לסגור') if 0 else A.click('#sclose')
    A.evaluate('__curio.app.boards()'); btn(A, 'הודעות ואירועים').click(); A.locator('.pins button').first.click(); btn(A, 'להסיר').click(); A.wait_for_function("document.querySelector('#sbody').innerText.includes('עוד אין הודעות')"); check('מסירים מודעה', True)
    C.evaluate('__curio.app.boards()'); C.wait_for_timeout(400); check('כפר אחר לא רואה את המודעות', 'מודעה אחת' not in text(C))
    btn(C, 'הצעות לשיפור').click(); C.wait_for_selector('.suggest'); go = C.locator('.suggest .main'); err = lambda: C.inner_text('.suggest .err'); go.click(); check('הצעה ריקה נעצרת', 'כתבו' in err()); C.fill('.suggest textarea', 'להוסיף גן ירק ליד הנחל'); go.click(); check('חייבים לבחור אם לדבר', 'בחרו אם' in err())
    check('דרכי התקשורת מוסתרות עד שבוחרים כן', not C.is_visible('text=איך נוח לכם לתקשר?')); C.check('[value=yes]'); go.click(); check('ואז בוחרים איך', 'איך נוח' in err()); C.check('[value=whatsapp]'); C.fill('[name=detail]', '12'); go.click(); check('מספר חלקי נעצר', 'טלפון מלא' in err()); C.fill('[name=detail]', '050-000 0000'); shot(C, 'suggest')
    go.click(); C.wait_for_function("document.getElementById('stitle').innerText==='תודה'"); check('ההצעה נשלחה', True)
    B.evaluate('__curio.app.boards()'); btn(B, 'הצעות לשיפור').click(); B.wait_for_selector('.suggest'); B.fill('.suggest textarea', 'עוד כריות'); B.check('[value=no]'); B.locator('.suggest .main').click(); B.wait_for_function("document.getElementById('stitle').innerText==='תודה'"); btn(B, 'לכל הלוחות').click(); btn(B, 'הצעות לשיפור').click(); B.wait_for_selector('.pins'); check('השולח רואה רק את שלו', 'עוד כריות' in text(B) and 'גן ירק' not in text(B)); check('חבר לא מקבל את כל ההצעות', B.evaluate('__curio.net.allIdeas()') is None)
    if NM:
        cred = lambda mail: f"(async()=>{{const {{U,a}}=window.__fb;await U.linkWithCredential(a.currentUser,U.GoogleAuthProvider.credential('{json.dumps(dict(sub=mail, email=mail, email_verified=True))}'));await a.currentUser.getIdToken(true)}})()"
        B.evaluate(cred('friend@example.com')); check('חשבון Google של חבר לא פותח את התיבה', B.evaluate('__curio.net.allIdeas()') is None); A.evaluate(cred(KEEP))
    else: A.evaluate("localStorage.setItem('curio-keeper',JSON.stringify(__curio.net.uid))")
    A.click('#sclose') if A.evaluate("document.getElementById('sheet').open") else None
    A.evaluate('__curio.app.boards()'); btn(A, 'הצעות לשיפור').click(); A.wait_for_selector('.pins'); t = text(A); check('מנהל הכפר מקבל הצעות משני הכפרים', 'גן ירק' in t and 'עוד כריות' in t and 'בלי המשך שיחה' in t); check('קישור ישיר לוואטסאפ', A.locator('.pins a').first.get_attribute('href') == 'https://wa.me/972500000000'); shot(A, 'inbox')
    n = A.locator('.pins li').count(); A.locator('.pins li button').first.click(); btn(A, 'להסיר').click(); A.wait_for_function(f"document.querySelectorAll('.pins li').length==={n - 1}"); check('מנהל הכפר מסיר הצעה', True)
    if S:
        D = b.new_context(viewport={'width': 1400, 'height': 860}).new_page(); D.goto(U + '?demo=1'); D.fill('#name', 'דנה'); D.click('#go'); D.wait_for_selector('#veil', state='hidden', timeout=20000); D.wait_for_timeout(1500); D.screenshot(path=S + '/desk.png')
    er = [e for e in er if 'permission_denied' not in e.lower()]; check('אין שגיאות', not er); print(er[:4]); b.close()
sys.exit(bad)
