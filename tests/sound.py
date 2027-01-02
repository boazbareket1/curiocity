"""צלילי הרקע: לכל מקום הצליל שלו, הנמכה כשהמיקרופון פתוח, כיבוי שנשמר."""
import sys
from playwright.sync_api import sync_playwright
bad = 0
def check(t, ok):
    global bad; bad += not ok; print('עבר ' if ok else 'נכשל', t)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']); g = b.new_page(viewport={'width': 390, 'height': 844}); er = []; g.on('pageerror', lambda e: er.append(str(e))); g.on('console', lambda m: er.append(m.text) if m.type == 'warning' else None)
    def go(): g.goto(sys.argv[1] + '?demo=1'); g.fill('#name', 'דנה'); g.click('#go'); g.wait_for_function('window.__curio?.self'); g.wait_for_timeout(5000)
    go(); A = lambda: sorted(g.evaluate('__curio.ambience.playing')); G = lambda: g.evaluate('__curio.ambience.gain')
    check('ציפורים ואש בכפר', A() == ['fire', 'village'] and G() > .9)
    g.evaluate('__curio.app.teleport("stream")'); g.wait_for_timeout(5000); check('פכפוך וציפורים בנחל', A() == ['babble', 'stream', 'village'])
    g.evaluate('__curio.ambience.duck(true)'); g.wait_for_timeout(2500); check('נחלש כשהמיקרופון פתוח', .35 < G() < .45); g.evaluate('__curio.ambience.duck(false)')
    g.click('#sound'); g.locator('.mixer input[name=village]').fill('20'); g.wait_for_timeout(700); v = g.evaluate('__curio.ambience.level("village")'); check('הציפורים נחלשות', .015 < v < .035); check('המים לא משתנים', g.evaluate('__curio.ambience.level("stream")') > .22)
    if len(sys.argv) > 2: g.screenshot(path=sys.argv[2])
    g.locator('.mixer button').click(); g.wait_for_timeout(2000); check('כיבוי', G() < .01); go(); check('הכיבוי נשמר', G() < .01 and A() == []); g.click('#sound'); check('העוצמה נשמרה', g.locator('.mixer input[name=village]').input_value() == '20'); g.locator('.mixer button').click(); g.click('#sclose'); g.wait_for_timeout(4000); check('הדלקה מחדש', A() == ['fire', 'village'] and G() > .9)
    g.click('#leave'); g.wait_for_timeout(500); check('שקט אחרי יציאה', A() == []); check('אין שגיאות', not er); print(er[:4]); b.close()
sys.exit(bad)
