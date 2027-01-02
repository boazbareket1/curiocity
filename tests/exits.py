"""היציאה מהבית: מכל בית אפשר להגיע לכל מקום פתוח בכפר. python3 tests/exits.py <כתובת> [תיקיית צילומים]"""
import sys
from playwright.sync_api import sync_playwright
U = sys.argv[1]; S = sys.argv[2] if len(sys.argv) > 2 else ''; bad = 0
def check(t, ok):
    global bad; bad += not ok; print('עבר ' if ok else 'נכשל', t)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']); g = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True); er = []; g.on('pageerror', lambda e: er.append(str(e))); g.on('response', lambda r: r.status >= 400 and er.append(r.url)); g.on('console', lambda m: er.append(m.text) if m.type in ('warning', 'error') else None)
    still = lambda: (g.wait_for_selector('#veil', state='hidden'), g.wait_for_timeout(150))
    g.goto(U + '?demo=1'); g.fill('#name', 'דנה'); g.click('#go'); g.wait_for_function('window.__curio?.self'); still(); village = g.evaluate('__curio.house')
    g.evaluate("(async()=>{for(const s of ['hut','pavilion'])await __curio.net.createHome(('abcdefghijkmnpqrst'+s).slice(0,24),{out:s,scene:s,name:s})})()")
    want = g.evaluate("import('./data/rooms.js').then(m=>Object.values(m.places).filter(p=>m.rooms[p.room]).map(p=>[p.room,m.rooms[p.room].name,Object.keys(m.rooms[p.room].sound).sort()]))")
    for n, (room, name, sound) in enumerate(want):
        home = ('hut', 'pavilion')[n % 2]; g.evaluate(f"__curio.go('{('abcdefghijkmnpqrst' + home)[:24]}')"); g.wait_for_function(f'__curio.world.roomId==="{home}"'); still()
        if n < 2 and S: g.wait_for_timeout(600); g.screenshot(path=f'{S}/{home}.png')
        g.click('#leave') if n % 3 else g.evaluate("document.querySelector('.spot.exit').click()"); g.wait_for_selector('.pick-home button')
        if n == 0: check('כל המקומות מופיעים', g.locator('.pick-home button').count() == len(want))
        if n == 0 and S: g.wait_for_timeout(900); g.screenshot(path=f'{S}/exit.png')
        g.locator('.pick-home button', has_text=name).click()
        try: g.wait_for_function(f'__curio.world.roomId==="{room}"', timeout=9000); ok = True
        except Exception: ok = False
        still(); g.wait_for_timeout(600); check(f'{home} אל {name}', ok and g.evaluate('__curio.house') == village and g.inner_text('#room') == name); check(f'הצליל של {name}', sorted(g.evaluate('__curio.ambience.playing')) == sound)
    g.evaluate("__curio.go('abcdefghijkmnpqrsthut')"); g.wait_for_function('__curio.world.roomId==="hut"'); still(); g.click('#leave'); g.locator('.acts button', has_text='מסך הכניסה').click(); g.wait_for_timeout(500); check('אפשר גם לצאת אל מסך הכניסה', g.locator('#gate').is_visible())
    check('אין שגיאות', not er); print(er[:5]); b.close()
sys.exit(bad)
