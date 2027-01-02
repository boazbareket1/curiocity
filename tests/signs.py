"""השלטים: נגיעה אחת בחץ מעבירה למקום, בלי חלון בחירה. python3 tests/signs.py <כתובת> [תיקיית צילומים] [חדרים, מופרדים בפסיק]"""
import sys
from playwright.sync_api import sync_playwright
U = sys.argv[1]; S = sys.argv[2] if len(sys.argv) > 2 else ''; only = sys.argv[3].split(',') if len(sys.argv) > 3 else None; bad = 0
def check(t, ok):
    global bad; bad += not ok; print('עבר ' if ok else 'נכשל', t)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']); g = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True); er = []; g.on('pageerror', lambda e: er.append(str(e))); g.on('response', lambda r: r.status >= 400 and er.append(r.url)); g.on('console', lambda m: er.append(m.text) if m.type in ('warning', 'error') else None)
    g.goto(U + '?demo=1'); g.fill('#name', 'דנה'); g.click('#go'); g.wait_for_function('window.__curio?.self'); g.wait_for_selector('#veil', state='hidden')
    room = lambda: g.evaluate('__curio.world.roomId'); sheet = lambda: g.evaluate("document.getElementById('sheet').open")
    data = g.evaluate("import('./data/rooms.js').then(m=>({places:m.places,signs:Object.fromEntries(Object.entries(m.rooms).filter(([k,r])=>!r.home).map(([k,r])=>[k,r.fixed.filter(f=>f.type==='trails').map(f=>[f.x,f.y,f.data.to])])),sound:Object.fromEntries(Object.entries(m.rooms).map(([k,r])=>[k,Object.keys(r.sound||{}).sort()]))}))")
    if only: data['signs'] = {k: v for k, v in data['signs'].items() if k in only}
    check('לכל מקום יש צליל', all(data['sound'].values()))
    def reset(r):
        g.wait_for_selector('#veil', state='hidden'); g.wait_for_timeout(100)
        if room() != r: g.evaluate(f'__curio.app.teleport("{r}")'); g.wait_for_function(f'__curio.world.roomId==="{r}"')
        g.wait_for_selector('#veil', state='hidden'); g.wait_for_timeout(150)
    for r, signs in data['signs'].items():
        for n, (x, y, to) in enumerate(signs):
            for i, k in enumerate(to):
                reset(r); g.evaluate(f'__curio.world.goTo({x},{y + 14})'); g.wait_for_function('(m=>{const q=m.x+","+m.y,s=window.__q===q;window.__q=q;return s})(__curio.world.me)', polling=250, timeout=20000); g.wait_for_timeout(900)
                box = g.locator('.obj.trails').nth(n).locator('span').nth(i).bounding_box(); cx = min(380, max(10, box['x'] + box['width'] / 2)); g.touchscreen.tap(cx, box['y'] + box['height'] / 2)
                dest = data['places'][k].get('room'); name = f'{r}, שלט {n + 1}, {data["places"][k]["sign"]}'
                if k == 'homes': g.wait_for_timeout(300); check(name + ' (רשימת הבתים)', sheet()); g.click('#sclose')
                elif not dest: g.wait_for_timeout(300); check(name + ' (עוד נסלל)', not sheet() and room() == r and 'עוד נסלל' in g.inner_text('#toast'))
                else:
                    try: g.wait_for_function(f'__curio.world.roomId==="{dest}"', timeout=8000); ok = True
                    except Exception: ok = False
                    check(name, ok and not sheet())
    for r, want in data['sound'].items():
        if r in data['signs']: reset(r); g.wait_for_timeout(700); check(f'{r}: צליל {"+".join(want)}', sorted(g.evaluate('__curio.ambience.playing')) == want); S and g.screenshot(path=f'{S}/{r}.png')
    # שלט של אזור מוביל אליו, ואינו מכסה כרית
    for r in data['signs']:
        reset(r); hid = g.evaluate("""r=>import('./data/rooms.js').then(m=>{const c=document.querySelector('.cam'),q=c.getBoundingClientRect(),k=q.width/1500,out=[];const v=document.getElementById('view');for(const z of document.querySelectorAll('.sign.way')){const a=z.getBoundingClientRect();for(const s of document.querySelectorAll('.seat')){const t=s.getBoundingClientRect(),x=t.x+t.width/2,y=t.y+t.height/2;if(+z.style.zIndex>=+s.style.zIndex&&x>a.x-6&&x<a.right+6&&y>a.y-9&&y<a.bottom+9)out.push(z.textContent+' '+s.style.left)}}return out})""", r); check(f'{r}: שלטי האזורים לא מכסים כריות {hid}', not hid)
    reset('stream'); g.evaluate("[...document.querySelectorAll('.sign.way')].find(s=>s.textContent==='גשר הנחל').click()")
    try: g.wait_for_function('__curio.world.zone==="c1"', timeout=15000); ok = True
    except Exception: ok = False
    check('נגיעה בשלט אזור מובילה אליו', ok)
    # מקלדת: הרשימה עדיין נפתחת. נגיעה בקרקע מיד אחרי השלט מבטלת
    reset('clearing'); g.locator('.obj.trails').first.focus(); g.keyboard.press('Enter'); g.wait_for_selector('#sheet[open]', timeout=15000); check('במקלדת נפתחת רשימה', True); g.click('#sclose')
    reset('glade'); g.evaluate("__curio.world.goTo(1100,800)"); g.wait_for_timeout(5000); g.evaluate("(s=>{const r=s.getBoundingClientRect();s.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1,clientY:r.y+r.height/2}))})(document.querySelector('.obj.trails span'))"); g.wait_for_timeout(250); g.evaluate('__curio.world.goTo(1100,790)'); g.wait_for_timeout(2500); check('נגיעה במקום אחר מבטלת', room() == 'glade')
    check('אין שגיאות', not er); print(er[:5]); b.close()
sys.exit(bad)
