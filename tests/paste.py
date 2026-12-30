"""הדבקת צילום מסך למסגרת עם קישור, בכפתור וב-Ctrl+V, ועריכה אחרי השמירה. python3 tests/paste.py <כתובת> [צילום]"""
import sys
from playwright.sync_api import sync_playwright
U = sys.argv[1]; S = sys.argv[2] if len(sys.argv) > 2 else ''; bad = 0
def check(t, ok):
    global bad; bad += not ok; print('עבר ' if ok else 'נכשל', t)
MK = "new Promise(r=>{const c=document.createElement('canvas');c.width=900;c.height=600;const x=c.getContext('2d');x.fillStyle='%s';x.fillRect(0,0,900,600);x.fillStyle='#fff';x.font='90px sans-serif';x.fillText('Screenshot',200,320);c.toBlob(r,'image/png')})"
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}); c.grant_permissions(['clipboard-read', 'clipboard-write'], origin=U.rstrip('/')); g = c.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e)))
    g.goto(U + '?demo=1'); g.fill('#name', 'דנה'); g.click('#go'); g.wait_for_function('window.__curio?.self'); g.wait_for_timeout(3000)
    g.evaluate('__curio.app.homes()'); g.get_by_role('button', name='לבחור לעצמי בית').click(); g.locator('.pick-home button').first.click(); g.locator('.pick-home button').first.click(); g.get_by_role('button', name='להיכנס לבית').click(); g.wait_for_function('__curio.world.room.home', timeout=20000); g.wait_for_timeout(4500)
    slot = lambda: g.evaluate('document.querySelectorAll(".slot")[1].click()')
    slot(); g.wait_for_selector('#sheet[open] form'); g.fill('[name=title]', 'האתר שלי'); g.fill('[name=url]', 'https://boaz-bareket.com/')
    g.evaluate("navigator.clipboard.writeText('סתם')"); g.get_by_role('button', name='להדביק צילום מסך').click(); g.wait_for_timeout(400); check('הסבר כשאין תמונה', 'עוד לא הועתקה תמונה' in g.locator('#sheet .err').inner_text())
    g.evaluate(f"(async()=>navigator.clipboard.write([new ClipboardItem({{'image/png':await {MK % '#a93f1d'}}})]))()"); g.get_by_role('button', name='להדביק צילום מסך').click(); g.wait_for_timeout(700); check('תצוגה מקדימה', g.locator('.pasted img').is_visible())
    if S: g.screenshot(path=S)
    g.get_by_role('button', name='להציג בבית').click(); g.wait_for_timeout(1500); I = lambda: g.evaluate("Object.values(JSON.parse(JSON.stringify([...document.querySelectorAll('.slot')].map(e=>e.querySelector('img')?.src?.slice(0,60)||''))))"); check('התמונה במסגרת', I()[1].startswith('data:image/')); t1 = g.evaluate("document.querySelectorAll('.slot')[1].querySelector('img').src")
    if S: g.screenshot(path=S.replace('.png', '2.png'))
    slot(); g.wait_for_selector('#sheet[open]'); check('כפתור לפתיחת הקישור', g.get_by_role('button', name='לפתוח את הקישור').is_visible())
    if S: g.wait_for_timeout(500); g.screenshot(path=S.replace('.png', '3.png'))
    g.get_by_role('button', name='לערוך או להחליף תמונה').click(); check('השדות מלאים', g.input_value('[name=url]') == 'https://boaz-bareket.com/' and g.locator('.pasted img').is_visible())
    g.evaluate(f"(async()=>{{const d=new DataTransfer();d.items.add(new File([await {MK % '#1f7a68'}],'x.png',{{type:'image/png'}}));document.querySelector('#sheet').dispatchEvent(new ClipboardEvent('paste',{{clipboardData:d,bubbles:true,cancelable:true}}))}})()"); g.wait_for_timeout(700); g.fill('[name=title]', 'שם חדש'); g.get_by_role('button', name='לשמור', exact=True).click(); g.wait_for_timeout(1500)
    t2 = g.evaluate("document.querySelectorAll('.slot')[1].querySelector('img').src"); check('Ctrl+V מחליף תמונה', t1 != t2 and t2.startswith('data:')); check('אותו פריט, לא כפול', sum(1 for i in I() if i) == 1); slot(); check('השם התעדכן', 'שם חדש' in g.locator('#sheet').inner_text())
    check('אין שגיאות', not er); print(er[:4]); b.close()
sys.exit(bad)
