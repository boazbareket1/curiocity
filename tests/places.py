"""כל מקום ברשת השבילים: מגיעים, יושבים על כל כרית, הולכים בין האזורים וחוזרים. python3 tests/places.py <כתובת> [תיקיית צילומים]"""
import sys
from playwright.sync_api import sync_playwright
U = sys.argv[1]; S = sys.argv[2] if len(sys.argv) > 2 else ''; bad = 0
def check(t, ok):
    global bad; bad += not ok; print('עבר ' if ok else 'נכשל', t)
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={'width': 390, 'height': 844}); er = []; g.on('pageerror', lambda e: er.append(str(e))); g.on('response', lambda r: r.status >= 400 and er.append(r.url))
    g.goto(U + '?demo=1'); g.fill('#name', 'דנה'); g.click('#go'); g.wait_for_function('window.__curio?.self'); g.wait_for_timeout(3500)
    only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
    for r, z in g.evaluate("import('./data/rooms.js').then(m=>Object.values(m.places).filter(p=>p.room&&p.room!=='clearing').map(p=>[p.room,m.rooms[p.room].zones.map(z=>[z.id,z.x,z.y])]))"):
        if only and r not in only: continue
        g.evaluate(f'__curio.app.teleport("{r}")'); g.wait_for_function(f'__curio.world.roomId==="{r}"'); g.wait_for_timeout(3500)
        if S: g.screenshot(path=f'{S}/{r}-phone.png')
        for i, x, y in z:
            g.evaluate(f'__curio.world.goTo({x},{y})')
            try: g.wait_for_function(f'__curio.world.zone==="{i}"', timeout=20000); ok = True
            except Exception: ok = False
            g.wait_for_timeout(1500); check(f'{r}: מגיעים אל {i}', ok)
            if S: g.screenshot(path=f'{S}/{r}-{i}.png')
        for s in g.evaluate(f"import('./data/rooms.js').then(m=>m.rooms['{r}'].seats.map(s=>s.id))"):
            g.evaluate(f'__curio.world.sit("{s}")'); 
            try: g.wait_for_function(f'__curio.world.seat==="{s}"', timeout=15000); ok = True
            except Exception: ok = False
            check(f'{r}: מושב {s}', ok)
        if S: g.set_viewport_size({'width': 1500, 'height': 844}); g.wait_for_timeout(2500); g.screenshot(path=f'{S}/{r}-desk.png'); g.set_viewport_size({'width': 390, 'height': 844})
        g.evaluate('__curio.app.teleport("clearing")'); g.wait_for_function('__curio.world.roomId==="clearing"'); g.wait_for_timeout(3000)
    check('אין שגיאות', not er); print(er[:5]); b.close()
sys.exit(bad)
