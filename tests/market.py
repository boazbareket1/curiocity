"""השוק, בין שני חברים בכפר אחד וכפר שני. python3 tests/market.py <כתובת> [תיקיית צילומים] [תיקיית node_modules עם firebase]
עם node_modules הבדיקה רצה מול אמולטור Firebase, בלי זה מול ההדגמה המקומית."""
import base64, os, sys
from playwright.sync_api import sync_playwright
U = sys.argv[1]; S = sys.argv[2] if len(sys.argv) > 2 else ''; NM = sys.argv[3] if len(sys.argv) > 3 else ''; bad = 0
INIT = """window.CURIOCITY_FIREBASE={apiKey:'k',projectId:'demo-curio',databaseURL:'https://demo-curio-default-rtdb.firebaseio.com'};window.CURIOCITY_EMULATOR=(U,D,a,d)=>{U.connectAuthEmulator(a,'http://127.0.0.1:9099',{disableWarnings:true});D.connectDatabaseEmulator(d,'127.0.0.1',9000)}"""
def check(t, ok):
    global bad; bad += not ok; print('עבר ' if ok else 'נכשל', t, flush=True)
with sync_playwright() as p:
    b = p.chromium.launch(); er = []
    def sdk(r): n = r.request.url.split('/')[-1].split('?')[0]; r.fulfill(path=f'{NM}/firebase/{n}', content_type='text/javascript')
    new = lambda: b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, device_scale_factor=2)
    shared = new()
    def page(name, h):
        g = (new() if NM else shared).new_page(); g.set_default_timeout(9000); g.on('pageerror', lambda e: er.append(str(e))); g.on('console', lambda m: er.append(m.text) if m.type in ('warning', 'error') and 'ERR_' not in m.text else None)
        if NM: g.route('https://www.gstatic.com/**', sdk); g.add_init_script(INIT)
        g.goto(U + '?h=' + h + ('' if NM else '&demo=1')); g.fill('#name', name); g.click('#go'); g.wait_for_function('window.__curio?.self', timeout=20000); g.wait_for_selector('#veil', state='hidden'); return g
    tail = os.urandom(3).hex().translate(str.maketrans('01', 'xy')); V, W = 'mbcdefghijkmnpqrst' + tail, 'nbcdefghijkmnpqrst' + tail
    btn = lambda g, t: g.locator('#sheet button', has_text=t).first; text = lambda g: g.inner_text('#sbody'); has = lambda g, t: g.wait_for_function('t=>document.getElementById("sheet").innerText.includes(t)', arg=t)
    shot = lambda g, n: S and (g.wait_for_timeout(450), g.screenshot(path=f'{S}/{n}.png'))
    def market(g): g.evaluate('__curio.app.teleport("market")'); g.wait_for_function('__curio.world.roomId==="market"'); g.wait_for_selector('#veil', state='hidden'); g.wait_for_timeout(300)
    def stall(g, i): g.evaluate('document.getElementById("sheet").close()'); g.evaluate(f'document.querySelectorAll(".spot.stall")[{i}].click()'); g.wait_for_selector('#sheet[open]')
    A = page('דנה', V); B = page('יואב', V); C = page('נועם', W)
    A.evaluate("[...document.querySelectorAll('.spot')].find(s=>s.textContent==='שוק הכפר').click()"); A.wait_for_function('__curio.world.roomId==="market"'); A.wait_for_selector('#veil', state='hidden'); check('נגיעה בשלט בכניסה מובילה לשוק', True); [market(g) for g in (B, C)]
    check('שמונה דוכנים, ושלוש דוגמאות', A.locator('.spot.stall').count() == 8 and A.locator('.spot.stall:not(.free)').count() == 3); shot(A, 'market')
    stall(A, 4); has(A, 'דוגמה'); shot(A, 'example'); btn(A, 'לכל השוק').click(); check('כל השוק מציג את הדוגמאות', A.locator('.goods li').count() == 3); btn(A, 'לסגור') if 0 else None
    stall(B, 1); btn(B, 'לפתוח כאן דוכן משלי').click(); B.locator('#sheet .main').click(); check('דוכן בלי שם נעצר', 'כתבו שם' in text(B)); B.fill('[name=name]', 'הספרייה של יואב'); B.fill('[name=about]', 'קראתם? תעבירו הלאה.'); B.fill('[name=contact]', '050-000-0000'); shot(B, 'setup'); B.locator('#sheet .main').click(); has(B, 'הדלפק עוד ריק')
    A.wait_for_function("document.querySelectorAll('.spot.stall')[1].innerText.includes('הספרייה של יואב')"); check('חברה רואה את הדוכן, והדוגמאות נעלמו', A.locator('.spot.stall:not(.free)').count() == 1)
    btn(B, 'להניח משהו').click(); shot(B, 'kinds'); btn(B, 'למכירה').click(); B.fill('[name=name]', 'ספר בישול'); B.fill('[name=price]', 'הרבה'); B.locator('#sheet .main').click(); check('מחיר שאינו מספר נעצר', 'במספרים' in text(B)); B.fill('[name=price]', '35'); B.fill('[name=about]', '<img src=x onerror=alert(1)>'); B.set_input_files('[name=file]', 'assets/stream/small.webp'); B.locator('#sheet .main').click(); has(B, 'כך זה ייראה'); shot(B, 'preview')
    check('קוד מוצג כטקסט', B.locator('.sample img').count() == 1); check('לפני פרסום אף אחד לא רואה', A.evaluate("document.querySelectorAll('.wares i').length") == 0); btn(B, 'לתקן').click(); check('חזרה לתיקון שומרת הכול', B.input_value('[name=price]') == '35' and B.locator('.pasted img').is_visible()); B.fill('[name=about]', 'במצב מצוין, כמעט חדש.'); B.locator('#sheet .main').click(); btn(B, 'להניח בדוכן').click(); B.wait_for_selector('.goods li')
    btn(B, 'להניח משהו').click(); btn(B, 'כלי להתנסות').click(); B.fill('[name=name]', 'מטרונום'); B.fill('[name=url]', 'javascript:alert(1)'); B.locator('#sheet .main').click(); check('קישור לא בטוח נעצר', 'https' in B.inner_text('#sheet .err')); B.fill('[name=url]', 'example.com/metronome'); B.fill('[name=about]', 'בואו לתרגל קצב.'); B.locator('#sheet .main').click(); btn(B, 'להניח בדוכן').click(); B.wait_for_function("document.querySelectorAll('.goods li').length===2")
    stall(A, 1); A.wait_for_selector('.goods .pic img'); check('החברה רואה שני פריטים ותמונה', A.locator('.goods li').count() == 2 and '₪35' in text(A).replace('\u2066', '')); shot(A, 'stall'); check('ולא יכולה לערוך', A.locator('#sheet button', has_text='להניח משהו').count() == 0)
    A.evaluate('window.open=u=>{window.__went=u}'); A.locator('.goods button', has_text='מטרונום').click(); check('כתובת האתר מוצגת לפני המעבר', 'example.com' in text(A)); shot(A, 'tool'); btn(A, 'בואו לנסות').click(); check('הכפתור פותח את הכלי', A.evaluate('window.__went') == 'https://example.com/metronome')
    check('פרטי הקשר לא מוצגים לפני לחיצה', '050' not in text(A)); btn(A, 'ליצור קשר').click(); has(A, '050-000-0000'); check('אחרי לחיצה יש וואטסאפ', A.locator('.reach a').first.get_attribute('href') == 'https://wa.me/972500000000'); shot(A, 'contact')
    A.evaluate('document.getElementById("sheet").close();__curio.app.market()'); A.click('.chips [value=sell]'); check('סינון לפי סוג', A.locator('.goods li').count() == 1); A.click('.chips [value=""]'); A.fill('#sheet input', 'קצב'); check('חיפוש לפי מילה', A.locator('.goods li').count() == 1 and 'מטרונום' in text(A)); shot(A, 'browse'); A.fill('#sheet input', 'פיל'); check('אין תוצאות', 'לא מצאנו' in text(A))
    stall(C, 1); C.wait_for_timeout(400); check('כפר אחר לא רואה את הדוכן', 'יואב' not in text(C))
    # עריכה, דיווח והסרה
    stall(B, 1); B.locator('.goods button', has_text='ספר בישול').click(); btn(B, 'לערוך').click(); B.fill('[name=price]', '30'); B.locator('#sheet .main').click(); btn(B, 'לשמור').click(); stall(A, 1); has(A, '30'); A.wait_for_selector('.goods .pic img'); check('עריכה נשמרת והתמונה נשארת', A.locator('.goods li').count() == 2)
    if NM:
        D = page('רות', V); market(D); D.wait_for_timeout(300); stall(D, 1); D.locator('.goods button', has_text='מטרונום').click(); btn(D, 'לדווח').click(); stall(A, 1); has(A, 'דיווח אחד'); check('בעלת הכפר רואה דיווח', True)
        deny = lambda g, js: g.evaluate(f"{js}.then(()=>false,()=>true)"); n = len(er); check('השרת חוסם מחיקה של חבר', deny(D, "__curio.net.removeGood('s1','i0')")); check('והשתלטות על הדוכן', deny(D, "__curio.net.openStall('s1',{name:'x',by:__curio.net.uid,byName:'x',t:1},'x')")); del er[n:]
    stall(A, 1); A.locator('.goods button', has_text='מטרונום').click(); btn(A, 'להסיר מהדוכן').click(); btn(A, 'להסיר').click(); A.wait_for_function("document.querySelectorAll('.goods li').length===1"); check('בעלת הכפר מסירה פריט', True)
    stall(B, 2); check('דוכן אחד לכל אחד', 'כבר יש לכם דוכן' in text(B)); btn(B, 'לדוכן שלי').click(); btn(B, 'לסגור את הדוכן').click(); btn(B, 'לסגור').click(); A.wait_for_function("document.querySelectorAll('.spot.stall:not(.free)').length===3"); check('סוגרים דוכן, והדוגמאות חוזרות', True)
    A.evaluate('document.getElementById("sheet").close()'); A.set_viewport_size({'width': 1500, 'height': 918}); A.wait_for_timeout(1500); A.evaluate('__curio.world.sit("s0")'); A.wait_for_timeout(5000); shot(A, 'desk')
    check('אין שגיאות', not er); print(er[:5]); b.close()
sys.exit(bad)
