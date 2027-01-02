"""המפה: מחפשים חבר לפי שם, מגיעים ישר או בדרך ההרפתקאות. python3 tests/map.py <כתובת> [תיקיית צילומים] [חלק: 1, 2 או 3]"""
import sys
from playwright.sync_api import sync_playwright
U = sys.argv[1]; S = sys.argv[2] if len(sys.argv) > 2 else ''; bad = 0; Q = '?demo=1&h=abcdefghijkmnpqrst23'; PART = sys.argv[3] if len(sys.argv) > 3 else '123'
def check(t, ok):
    global bad; bad += not ok; print('עבר ' if ok else 'נכשל', t)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']); c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, device_scale_factor=2); er = []
    def enter(n):
        g = c.new_page(); g.on('pageerror', lambda e: er.append(str(e))); g.on('response', lambda r: r.status >= 400 and er.append(r.url)); g.on('console', lambda m: er.append(m.text) if m.type in ('warning', 'error') else None)
        g.goto(U + Q); g.fill('#name', n); g.click('#go'); g.wait_for_function('window.__curio?.self'); still(g); return g
    still = lambda g: (g.wait_for_selector('#veil', state='hidden'), g.wait_for_timeout(200))
    shot = lambda g, n: S and (g.wait_for_timeout(700), g.screenshot(path=f'{S}/{n}.png'))
    def to(g, r): g.evaluate(f'__curio.app.teleport("{r}")'); g.wait_for_function(f'__curio.world.roomId==="{r}"', timeout=20000); still(g)
    room = lambda g: g.evaluate('__curio.world.roomId')
    def seek(g, q): g.click('#map'); g.wait_for_selector('.stop'); g.fill('#seek', q); g.wait_for_timeout(500)
    def near(g, i): return g.evaluate(f'(()=>{{const w=__curio.world,b=w.beings.get("{i}");return !!b&&Math.hypot(b.x-w.me.x,b.y-w.me.y)<110}})()')
    A = enter('דנה'); N = enter('יואב'); M = enter('יואב כהן'); nid = N.evaluate('__curio.net.uid'); to(N, 'tunnel'); to(M, 'stream'); A.bring_to_front()
    if '1' in PART:
        A.click('#map'); A.wait_for_selector('.stop'); A.wait_for_timeout(600); shot(A, 'map'); check('כל המקומות על המפה', A.locator('.stop').count() == A.evaluate("import('./data/rooms.js').then(m=>Object.values(m.places).filter(p=>m.rooms[p.room]).length)")); check('רואים דמויות במקומות אחרים', A.locator('.pin').count() >= 2)
        A.fill('#seek', 'יואב'); A.wait_for_timeout(500); shot(A, 'list'); check('שני אנשים עם אותו שם מופיעים שניהם', A.locator('.found-list li').count() == 2)
        A.fill('#seek', 'אין כזה'); A.wait_for_timeout(300); check('שם שלא נמצא', 'אין עכשיו' in A.inner_text('.found-list'))
        A.fill('#seek', 'יואב'); A.wait_for_timeout(300); A.locator('.found-list li', has_text='במנהרה').locator('button').click(); A.wait_for_selector('.ways'); shot(A, 'choose'); check('שתי דרכים', A.locator('.ways button').count() == 2)
        A.click('.straight'); A.wait_for_function('__curio.world.roomId==="tunnel"', timeout=20000); still(A)
        try: A.wait_for_function("document.querySelector('#toast').textContent.includes('הגעתם אל יואב')", timeout=15000)
        except Exception: pass
        shot(A, 'arrived'); check('הדרך הישרה מגיעה עד החבר', near(A, nid))
        to(A, 'clearing'); seek(A, 'יואב'); A.locator('.found-list li', has_text='במנהרה').locator('button').click(); A.click('.wander'); stops = []
        A.wait_for_selector('#quest:not([hidden])', timeout=20000); still(A); stops.append(room(A)); shot(A, 'stop')
        for _ in range(6): # בלי לגעת בכלום, עד ההגעה
            try: A.wait_for_function(f'__curio.world.roomId!=="{stops[-1]}"', timeout=30000)
            except Exception: break
            stops.append(room(A))
            if stops[-1] == 'tunnel': break
        still(A); A.wait_for_timeout(8000); print('מסלול:', stops); check('ההרפתקה עוברת בשתיים או שלוש תחנות', len(set(stops)) in (3, 4) and stops[-1] == 'tunnel'); check('ומגיעה עד החבר', near(A, nid) and A.locator('#quest').is_hidden())
    if '2' in PART:
        to(A, 'clearing'); seek(A, 'יואב'); A.locator('.found-list li', has_text='במנהרה').locator('button').click(); A.click('.wander'); A.wait_for_selector('#quest:not([hidden])', timeout=20000); still(A); first = room(A)
        A.mouse.click(*A.evaluate("(()=>{for(let y=300;y<560;y+=12)for(let x=90;x<300;x+=12){const e=document.elementFromPoint(x,y);if(e&&(e.className==='layer'||e.className==='bg'))return [x,y]}})()")); A.wait_for_timeout(14000); A.evaluate("document.querySelector('#sheet').close()"); check('נגיעה בקרקע עוצרת את ההמשך', room(A) == first and A.locator('#quest').is_visible()); to(N, 'glade')
        A.bring_to_front(); A.locator('#quest button', has_text='ישר').click(); A.wait_for_function('__curio.world.roomId==="glade"', timeout=20000); still(A); A.wait_for_timeout(8000); check('החבר עבר מקום, ומגיעים אליו', near(A, nid))
        seek(A, 'יואב'); A.locator('.found-list li', has_text='לידכם').locator('button').click(); A.click('.wander'); A.wait_for_selector('#quest:not([hidden])', timeout=20000); still(A); A.locator('#quest button', has_text='להישאר').click(); A.wait_for_timeout(300); check('אפשר לעצור באמצע', A.locator('#quest').is_hidden() and not A.evaluate('__curio.finder.trip'))
    if '3' in PART:
        # בית: מי שבפנים לא נחשף, והבית עצמו נמצא לפי שמו
        N.evaluate("(async()=>{const h='abcdefghijkmnpqrsthut';await __curio.net.createHome(h,{out:'stilts',scene:'hut',name:'הבית של גליה'});await __curio.net.listHome(__curio.house,{h,out:'stilts',scene:'hut',name:'הבית של גליה'});await __curio.go(h)})()"); N.wait_for_function('__curio.world.roomId==="hut"', timeout=20000); still(N)
        A.bring_to_front(); seek(A, 'יואב'); check('מי שבתוך בית לא מופיע', A.locator('.found-list li').count() == 1); A.fill('#seek', 'גליה'); A.wait_for_timeout(300); shot(A, 'home'); check('הבית נמצא לפי שמו', A.locator('.found-list li', has_text='הבית של גליה').count() == 1)
        A.locator('.found-list button', has_text='לבקר').click(); A.wait_for_function('__curio.world.roomId==="hut"', timeout=20000); still(A)
        seek(A, 'יואב כהן'); shot(A, 'from-home'); A.locator('.found-list li button').click(); A.click('.straight'); A.wait_for_function('__curio.world.roomId==="stream"', timeout=20000); still(A); A.wait_for_timeout(6000); check('מהבית מגיעים לחבר בכפר', near(A, M.evaluate('__curio.net.uid')) and A.evaluate('__curio.house') == Q[-20:])
        A.click('#map'); A.wait_for_selector('.stop'); A.click('.stop[data-k=caves]', position={'x': 30, 'y': 45}); A.wait_for_function('__curio.world.roomId==="caves"', timeout=20000); still(A); check('נגיעה במקום על המפה מעבירה אליו', True)
        # חדר פרטי: לא קוראים מי נמצא בו ולא מראים
        P = "import('./data/rooms.js').then(m=>{m.rooms.stream.private=%s})"; A.evaluate(P % 'true'); seek(A, 'יואב כהן'); check('מי שבחדר פרטי לא מופיע', A.locator('.found-list li').count() == 0); A.click('#sclose'); A.evaluate(P % 'false')
        if S: A.set_viewport_size({'width': 1280, 'height': 800}); seek(A, 'יואב כהן'); A.locator('.found-list li button').click(); shot(A, 'desk'); A.click('.wander'); A.wait_for_selector('#quest:not([hidden])', timeout=20000); still(A); shot(A, 'desk-stop')
    check('אין שגיאות', not er); print(er[:5]); b.close()
sys.exit(bad)
