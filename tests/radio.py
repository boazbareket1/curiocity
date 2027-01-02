"""הרדיו בבית: תחנות, הפסקה, ווליום, מוזיקה מהמכשיר, הנמכה למיקרופון ושקט מחוץ לבית. python3 tests/radio.py <כתובת> [תיקיית צילומים]"""
import os, subprocess, sys
from playwright.sync_api import sync_playwright
URL = sys.argv[1]; SHOTS = sys.argv[2] if len(sys.argv) > 2 else None; bad = 0
def check(t, ok):
    global bad; bad += not ok; print('עבר ' if ok else 'נכשל', t)
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'lavfi', '-i', 'sine=330:d=1.5', '/tmp/song one.mp3'], check=True); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'lavfi', '-i', 'sine=440:d=20', '/tmp/song two.mp3'], check=True); open('/tmp/broken.mp3', 'w').write('no')
with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']); g = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2); er = []; g.on('pageerror', lambda e: er.append(str(e))); g.on('console', lambda m: er.append(m.text) if m.type in ('warning', 'error') else None)
    g.goto(URL + '?demo=1'); g.fill('#name', 'דנה'); g.click('#go'); g.wait_for_function('window.__curio?.self'); g.wait_for_selector('#veil', state='hidden')
    R = lambda k: g.evaluate('__curio.radio.' + k); amb = lambda: g.evaluate('__curio.ambience.playing'); plays = lambda: g.wait_for_function('__curio.radio.playing', timeout=15000)
    # כמה קול באמת יוצא מהרדיו, ולא רק מה שהמצב אומר
    HEAR = '''async () => { const o = __curio.radio.out, a = o.context.createAnalyser(), d = new Float32Array(2048); let m = 0; o.connect(a); for (let i = 0; i < 25; i++) { await new Promise(r => setTimeout(r, 60)); a.getFloatTimeDomainData(d); for (const v of d) m = Math.max(m, Math.abs(v)); } o.disconnect(a); return m; }'''
    hear = lambda: g.evaluate(HEAR)
    check('אין כפתור רדיו בכפר', not g.is_visible('#radio'))
    g.evaluate('''(async () => { const h = 'radiohometest' + Math.random().toString(36).slice(2, 10).replace(/[01lo]/g, 'x') + 'aaaa'; await __curio.net.createHome(h, { scene: 'hut', out: 'hut', name: 'הבית של דנה' }); await __curio.go(h); })()'''); g.wait_for_function('__curio.world.roomId === "hut"'); g.wait_for_selector('#veil', state='hidden'); g.wait_for_timeout(1200)
    check('הרדיו בבית, כבוי', g.is_visible('#radio') and not R('on') and amb() == ['indoors'])
    g.evaluate('document.querySelector(".spot.radio").click()'); g.wait_for_selector('.radio-set'); check('נגיעה במכשיר פותחת אותו', g.locator('.stations button').count() == 5)
    for k in ('flute', 'birds', 'harp', 'pad'): g.click(f'[data-station={k}]'); plays(); g.wait_for_timeout(2500); check('מנגן: ' + k, R('station') == k and hear() > .003)
    check('צליל הבית מפנה מקום', amb() == [])
    if SHOTS: g.screenshot(path=SHOTS + '/radio-sheet.png')
    g.locator('input[name=radio]').fill('100'); g.wait_for_timeout(700); hi = R('gain'); g.locator('input[name=radio]').fill('20'); g.wait_for_timeout(700); lo = R('gain'); check('ווליום', lo < hi * .12)
    g.locator('input[name=radio]').fill('0'); g.wait_for_timeout(900); check('ווליום אפס הוא שקט', hear() < .0005); g.locator('input[name=radio]').fill('60')
    g.click('.play'); g.wait_for_timeout(2400); check('הפסקה', not R('on') and hear() < .0005 and amb() == ['indoors']); g.click('.play'); plays(); check('המשך', R('on'))
    g.set_input_files('.radio-set input[type=file]', ['/tmp/song one.mp3', '/tmp/song two.mp3']); plays(); g.wait_for_timeout(500); check('מוזיקה מהמכשיר', R('station') == 'mine' and hear() > .01); g.wait_for_timeout(1500); check('עובר לשיר הבא', 'song two' in g.inner_text('[data-station=mine]') and hear() > .01)
    g.set_input_files('.radio-set input[type=file]', '/tmp/broken.mp3'); g.wait_for_timeout(1200); check('קובץ פגום: הסבר ולא שתיקה', 'MP3' in g.inner_text('.radio-set .err') and not R('on'))
    g.click('[data-station=harp]'); plays(); g.evaluate('__curio.radio.duck(true)'); a = R('gain'); g.wait_for_timeout(2500); check('נחלש כשהמיקרופון פתוח', .25 < R('gain') / (1.9 * .6 ** 1.7) < .5); g.evaluate('__curio.radio.duck(false)'); g.click('#sclose')
    for sc, w, h in (('hut', 390, 844), ('hut', 1400, 860), ('pavilion', 1400, 860)):
        g.set_viewport_size({'width': w, 'height': h})
        if g.evaluate('__curio.world.roomId') != sc: g.evaluate('s => __curio.net.setMeta(__curio.house, { scene: s, out: s, name: "הבית של דנה" })', sc); g.wait_for_function('s => __curio.world.roomId === s', arg=sc); g.wait_for_selector('#veil', state='hidden'); plays(); check('ממשיך לנגן בבית השני', R('on') and amb() == [])
        g.evaluate('__curio.world.goTo(1090, 700)'); g.wait_for_timeout(3000)
        if SHOTS: g.screenshot(path=f'{SHOTS}/radio-{sc}-{w}.png')
    g.evaluate('void __curio.go(JSON.parse(localStorage.getItem("curio-village")))'); g.wait_for_function('__curio.world.roomId === "clearing"'); g.wait_for_selector('#veil', state='hidden'); g.wait_for_timeout(600); check('שקט בכפר', not R('playing') and not g.is_visible('#radio') and 'village' in amb())
    g.reload(); g.fill('#name', 'דנה'); g.click('#go'); g.wait_for_function('window.__curio?.self'); check('התחנה נשמרה', R('station') == 'harp')
    check('אין שגיאות', not er); print(er[:4]); b.close()
sys.exit(bad)
