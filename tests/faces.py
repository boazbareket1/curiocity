"""תמונת המשתמש כראש הדמות, בין שני דפדפנים. python3 tests/faces.py <כתובת> <קובץ תמונה> [תיקיית צילומים] [תיקיית node_modules עם firebase]
עם node_modules הבדיקה רצה מול אמולטור Firebase, בלי זה מול ההדגמה המקומית."""
import os, sys
from playwright.sync_api import sync_playwright
U, PIC = sys.argv[1:3]; S = sys.argv[3] if len(sys.argv) > 3 else ''; NM = sys.argv[4] if len(sys.argv) > 4 else ''; bad = 0
INIT = """window.CURIOCITY_FIREBASE={apiKey:'k',projectId:'demo-curio',databaseURL:'https://demo-curio-default-rtdb.firebaseio.com'};window.CURIOCITY_EMULATOR=(U,D,a,d)=>{U.connectAuthEmulator(a,'http://127.0.0.1:9099',{disableWarnings:true});D.connectDatabaseEmulator(d,'127.0.0.1',9000)}"""
def check(t, ok):
    global bad; bad += not ok; print('עבר ' if ok else 'נכשל', t)
with sync_playwright() as p:
    b = p.chromium.launch(); er = []; new = lambda: b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, device_scale_factor=2); one = new()
    H = 'abcdefghijkmnpqrst' + os.urandom(3).hex().translate(str.maketrans('01', 'xy'))
    def sdk(r): n = r.request.url.split('/')[-1].split('?')[0]; r.fulfill(path=f'{NM}/firebase/{n}', content_type='text/javascript')
    def gate(h=H):
        g = (new() if NM else one).new_page(); g.set_default_timeout(9000); g.on('pageerror', lambda e: er.append(str(e))); g.on('console', lambda m: er.append(m.text) if m.type in ('warning', 'error') and 'ERR_' not in m.text else None)
        if NM: g.route('https://www.gstatic.com/**', sdk); g.add_init_script(INIT)
        g.goto(U + '?h=' + h + ('' if NM else '&demo=1')); return g
    def enter(g, name): g.fill('#name', name); g.click('#go'); g.wait_for_function('window.__curio?.self', timeout=20000); g.wait_for_selector('#veil', state='hidden')
    shot = lambda g, n: S and (g.wait_for_timeout(500), g.screenshot(path=f'{S}/{n}.png'))
    btn = lambda g, t: g.locator('#sheet button', has_text=t).first
    seen = lambda g: g.locator('.being:not(.me) .face img').count(); wait = lambda g, n: g.wait_for_function(f"document.querySelectorAll('.being:not(.me) .face img').length==={n}")
    A = gate(); enter(A, 'דנה'); check('בלי תמונה הדמות רגילה', A.locator('.me .art>img.body').count() == 1)
    B = gate(); shot(B, 'gate-before'); B.click('#face'); shot(B, 'choose'); B.set_input_files('[name=face]', PIC); B.wait_for_selector('.crop canvas')
    px = lambda: B.evaluate("document.querySelector('.crop canvas').toDataURL()"); one0 = px(); bx = B.locator('.crop canvas').bounding_box(); B.mouse.move(bx['x'] + 120, bx['y'] + 120); B.mouse.down(); B.mouse.move(bx['x'] + 120, bx['y'] + 90); B.mouse.up(); check('גרירה מזיזה את התמונה', px() != one0)
    B.evaluate("const z=document.querySelector('[name=zoom]');z.value=1.7;z.dispatchEvent(new Event('input'))"); shot(B, 'crop'); btn(B, 'זה הראש שלי').click(); check('התמונה היא הראש במסך הכניסה', B.locator('#mirror .face img').count() == 1); shot(B, 'gate')
    size = B.evaluate("JSON.parse(localStorage.getItem('curio-me')).face.length"); check(f'התמונה קטנה ({size})', 500 < size <= 28000)
    B.click('#face'); btn(B, 'להישאר בלי תמונה').click(); check('גם בכניסה אפשר להישאר בלי תמונה', B.locator('#mirror .face').count() == 0); B.click('#face'); btn(B, 'להציג את התמונה').click(); check('ולהציג שוב', B.locator('#mirror .face').count() == 1)
    enter(B, 'יואב'); wait(A, 1); check('החברה רואה את הראש', True); pid = B.evaluate('__curio.net.uid')
    B.evaluate('__curio.world.goTo(700,905)'); A.evaluate('__curio.world.goTo(820,905)'); A.wait_for_timeout(3500); shot(A, 'room')
    A.click('#who'); A.wait_for_selector('#plist .face'); shot(A, 'list'); btn(A, 'להסתיר תמונה').click(); wait(A, 0); B.wait_for_function("document.querySelectorAll('.me .face').length===0"); check('בעלת המקום מסתירה, ושניהם רואים דמות רגילה', True); check('התמונה עדיין שמורה במכשיר', B.evaluate("!!JSON.parse(localStorage.getItem('curio-me')).face"))
    btn(A, 'להחזיר תמונה').click(); wait(A, 1); check('ומחזירה', B.locator('.me .face').count() == 1); A.click('#sclose')
    B.click('#who'); B.wait_for_timeout(300); check('אורח לא יכול להסתיר', btn(B, 'להסתיר').count() == 0); btn(B, 'הפרופיל שלי').click(); btn(B, 'בלי תמונה').click(); B.click('.profile .main'); wait(A, 0); check('בוחרים בלי תמונה, והיא נשארת במכשיר', B.evaluate("(m=>!!m.face&&m.show===false)(JSON.parse(localStorage.getItem('curio-me')))")); B.click('#profile'); btn(B, 'עם התמונה שלי').click(); shot(B, 'profile-on'); B.click('.profile .main'); wait(A, 1); check('ומחזירים אותה בלי להעלות שוב', B.locator('.me .face').count() == 1); B.click('#profile'); btn(B, 'להחליף או למחוק').click(); btn(B, 'למחוק את התמונה').click(); wait(A, 0); B.wait_for_selector('.profile'); B.click('#sclose'); check('מסירים באמצע ביקור', B.locator('.me .art>img.body').count() == 1)
    B.click('#profile'); B.fill('.profile [name=name]', 'יואב החדש'); shot(B, 'profile'); btn(B, 'עם התמונה שלי').click(); B.set_input_files('[name=face]', PIC); btn(B, 'זה הראש שלי').click(); B.wait_for_selector('.profile'); check('אחרי התמונה חוזרים לפרופיל, והשם שהוקלד נשמר', B.input_value('.profile [name=name]') == 'יואב החדש'); shot(B, 'profile-photo'); B.click('.profile .skins button:nth-child(3)'); B.click('.profile .main'); wait(A, 1); A.wait_for_function("[...document.querySelectorAll('.being:not(.me) .tag')].some(t=>t.textContent==='יואב החדש')"); check('החברה רואה מיד את השם והצבע החדשים', A.evaluate(f"__curio.world.beings.get('{pid}').look.endsWith(':2')")); shot(B, 'after'); B.click('#profile'); B.fill('.profile [name=name]', ' '); B.click('.profile .main'); check('שם ריק נעצר', 'כתבו שם' in B.inner_text('.profile .err')); B.click('#sclose'); B.evaluate('__curio.app.teleport("stream")'); wait(A, 0); A.evaluate('__curio.app.teleport("stream")'); A.wait_for_function("__curio.world.roomId==='stream'"); wait(A, 1); check('הראש עובר איתנו למקום אחר', True)
    A.evaluate(f"window.left=0;window.offf=__curio.net.watchFace('{pid}',v=>window.left=v?1:2);0"); A.wait_for_function('window.left===1')
    B.close() if NM else B.evaluate("document.getElementById('leave').click()"); A.wait_for_function('window.left===2', timeout=15000); check('ביציאה התמונה נמחקת מהשרת', True)
    C = gate(); C.set_input_files('input[type=file]', []) if 0 else C.click('#face'); C.set_input_files('[name=face]', {'name': 'x.png', 'mimeType': 'image/png', 'buffer': b'nope'}); C.wait_for_timeout(500); check('קובץ פגום מקבל הסבר', 'אי אפשר לפתוח' in C.inner_text('#toast'))
    if S: # כל הדמויות עם ראש
        C.click('#sclose'); C.evaluate("""async u=>{const {beingHTML}=await import('./js/art.js');const c=document.createElement('div');c.style.cssText='position:fixed;inset:0;z-index:99;background:#5d7050;display:grid;grid-template-columns:repeat(3,1fr);direction:ltr';const f=u;for(let l=0;l<6;l++){const d=document.createElement('div');d.className='art';d.style.cssText='position:relative;left:0;top:0;--h:105px';d.innerHTML=beingHTML(l,l,f);c.append(d)}document.body.append(c)}""", A.evaluate("0") or __import__('builtins').str('data:image/png;base64,' + __import__('base64').b64encode(open(PIC, 'rb').read()).decode())); shot(C, 'looks')
    er = [e for e in er if 'permission_denied' not in e.lower()]; check('אין שגיאות', not er); print(er[:4]); b.close()
sys.exit(bad)
