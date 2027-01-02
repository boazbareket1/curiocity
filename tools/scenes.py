"""צלילי המקומות, סינתזה בלבד: פכפוך, מפל, אש, מערה, מנהרה, רוח, סדנה ובית. python3 tools/scenes.py
הכול נבנה על מעגל זמן (גם ההד), לכן הלולאה בדפדפן בלי תפר. האורכים תואמים ל-LEN ב-js/ambience.js."""
import os, subprocess, sys, tempfile, wave, numpy as np
sys.path.insert(0, os.path.dirname(__file__)); from birds import whistle
R = 44100
def spec(x, lo, hi, o=4):
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / R)[:, None]; return np.fft.irfft(X / (1 + (lo / np.maximum(f, 1)) ** o) / (1 + (f / hi) ** o), len(x), axis=0)
def noise(r, L, lo, hi, o=4): x = spec(r.standard_normal((int(L * R), 2)), lo, hi, o); return x / x.std()
def slow(r, L, k, lo=0.):  # גל איטי ומחזורי בין lo ל-1
    t = np.arange(int(L * R)) / (L * R); y = sum(np.sin(2 * np.pi * (i * t + r.random())) / i ** .5 for i in range(1, k + 1)); y = (y - y.min()) / np.ptp(y); return (lo + (1 - lo) * y)[:, None]
def put(y, at, x, pan=.5, g=1.): i = (int(at * R) + np.arange(len(x))) % len(y); y[i] += x[:, None] * g * np.array([np.cos(pan * np.pi / 2), np.sin(pan * np.pi / 2)])
def drop(f, d, rise=.25):  # בועה או טיפה: צליל דועך שגובהו עולה
    t = np.arange(int(d * 5 * R)) / R; return np.sin(2 * np.pi * np.cumsum(f * (1 + rise * (1 - np.exp(-t / d)))) / R) * np.exp(-t / d) * np.minimum(1, t / .003)
def hall(y, r, T, dark, pre=.03, taps=()):  # הד של חלל אבן: החזרות ראשונות, ואז זנב שמתכהה
    n = len(y); m = min(n, int(T * 1.3 * R)); t = np.arange(m) / R; ir = np.zeros((n, 2)); raw = r.standard_normal((m, 2))
    for lo, hi, k in ((120, 700, 1.), (700, dark, .75), (dark, dark * 2.5, .35)): ir[:m] += spec(raw, lo, hi) * np.exp(-6.9 * t / (T * k))[:, None]
    ir = np.roll(ir * np.minimum(1, np.arange(n) / R / .02)[:, None], int(pre * R), 0); ir /= np.sqrt((ir ** 2).sum(0))
    for at, g in taps: ir[int(at * R), 0] += g; ir[int(at * 1.13 * R), 1] += g
    return np.fft.irfft(np.fft.rfft(y, axis=0) * np.fft.rfft(ir, axis=0), n, axis=0)
def save(y, name, rms):
    y = y / np.sqrt((y ** 2).mean()) * rms; y = np.tanh(y / .8) * .8; y = np.vstack([y, y[:int(.4 * R)]]); tmp = os.path.join(tempfile.mkdtemp(), 'a.wav'); w = wave.open(tmp, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((y * 32767).astype('<i2').tobytes()); w.close()
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', tmp, '-b:a', '80k', f'assets/sounds/{name}.mp3'], check=True)

def babble(r, L=30):
    y = np.zeros((L * R, 2)); rate = slow(r, L, 9, .35)[:, 0]
    for at in np.sort(r.random(L * 34) * L):
        if r.random() > rate[int(at * R)]: continue
        f = np.exp(r.normal(np.log(720), .42)); put(y, at, drop(f, .012 + 11 / f * r.uniform(.6, 1.6), r.uniform(.1, .5)), r.uniform(.15, .85), r.random() ** 2 * .9 + .1)
    return spec(y, 250, 3200) + hall(y, r, .5, 2500, .01) * .25 + noise(r, L, 300, 1500, 2) * .012 * slow(r, L, 6, .6)
def falls(r, L=24): return noise(r, L, 60, 420, 2) * slow(r, L, 7, .8) + noise(r, L, 500, 2600, 2) * .38 * slow(r, L, 11, .75)
def fire(r, L=24):
    y = noise(r, L, 50, 260, 2) * .12 * slow(r, L, 20, .45) + noise(r, L, 400, 1800, 2) * .025 * slow(r, L, 30, .2); act = slow(r, L, 8, .1)[:, 0]
    for at in r.random(L * 16) * L:
        if r.random() < act[int(at * R)]: n = int(r.uniform(.002, .014) * R) + 60; x = r.standard_normal(n) * np.exp(-np.linspace(0, 6, n)); put(y, at, np.convolve(x, np.hanning(int(r.integers(5, 22))), 'same'), r.uniform(.3, .7), r.random() ** 3 * .32 + .02)
    return spec(y, 40, 5200)
# צפצופים קצרים: (תדר התחלה, תדר סוף, אורך, מרווח)
PHRASES = [[(2100, 2500, .09, .15), (2350, 2750, .09, .15), (2600, 1950, .22, 0)], [(1800, 2150, .12, .2), (2150, 1750, .2, 0)], [(2700, 2450, .06, .11)] * 4, [(1600, 1900, .16, .26), (1900, 2400, .12, .2), (2400, 1800, .26, 0)], [(2250, 2250, .07, .14), (2250, 2900, .13, 0)]]
def chirps(r, y, times, g=1.):
    for at, i in times:
        pan, tune, far = r.uniform(.2, .8), r.uniform(.9, 1.08), r.uniform(.5, 1)
        for a, b, d, gap in PHRASES[i]: put(y, at, whistle(a * tune, b * tune, d, vib=.008, air=.006, rng=r), pan, g * far); at += gap
def drips(r, y, times, g):
    for at in times: f = r.uniform(900, 1900); put(y, at, drop(f, .035, .12), r.uniform(.1, .9), g * r.uniform(.4, 1))
def cave(r, L=40):
    y = np.zeros((L * R, 2)); chirps(r, y, [(1.5, 0), (6.2, 1), (9.8, 2), (15.5, 3), (19.6, 4), (24.4, 0), (29.3, 2), (34.1, 1)]); drips(r, y, [4.3, 8.4, 12.7, 13.4, 18.1, 22.6, 27.2, 32.3, 37.5], .5)
    wet = hall(y, r, 2.8, 2600, .035, ((.061, .25), (.097, .2), (.153, .13))); return y * .16 + wet * .9 + noise(r, L, 70, 240, 2) * .006 * slow(r, L, 5, .5)
def tunnel(r, L=36):
    y = np.zeros((L * R, 2)); chirps(r, y, [(3.1, 1), (12.4, 4), (21.8, 3), (30.2, 1)], .7); drips(r, y, [1.2, 7.3, 9.1, 16.6, 18.8, 26.3, 34.4], .6)
    wet = hall(y, r, 4.2, 1900, .055, ((.083, .22), (.141, .18), (.212, .12))); return y * .07 + wet + noise(r, L, 110, 420, 2) * .012 * slow(r, L, 5, .3)
def breeze(r, L=32): return noise(r, L, 260, 1500, 2) * slow(r, L, 5, .12) ** 1.5 + noise(r, L, 1800, 4800, 2) * .22 * slow(r, L, 7, .02) ** 2
def modes(f, d, q=((1, 1.), (2.76, .35), (5.4, .1))): t = np.arange(int(d * 6 * R)) / R; return sum(g * np.sin(2 * np.pi * f * m * t) * np.exp(-t * m ** .7 / d) for m, g in q) * np.minimum(1, t / .002)
def craft(r, L=32):  # נקישות עץ רכות ושיוף
    y = np.zeros((L * R, 2))
    for at, n, f, pan in ((1.2, 4, 410, .3), (9.5, 3, 520, .68), (16.4, 5, 380, .35), (25.1, 3, 560, .7)):
        for i in range(n): put(y, at + i * .43 + r.normal(0, .02), modes(f * r.uniform(.98, 1.02), .035), pan, r.uniform(.3, .6))
    for at, n, pan in ((5., 5, .6), (12.6, 4, .3), (20.6, 6, .55), (28.6, 4, .4)):
        for i in range(n): k = int(.34 * R); put(y, at + i * .47, spec(r.standard_normal((k, 1)), 1100, 3400)[:, 0] * np.sin(np.linspace(0, np.pi, k)) ** 2, pan, .11 * (1 if i % 2 else .7))
    return y + hall(y, r, .7, 2400, .015) * .3
def indoors(r, L=32):  # הכפר מבעד לקיר, ופעמוני במבוק
    y = np.zeros((L * R, 2)); chirps(r, y, [(2.2, 1), (8.7, 4), (14.6, 0), (22.3, 3), (28., 2)], .9); y = spec(y, 300, 1500); out = y + hall(y, r, .8, 1500, .02) * .4; b = np.zeros_like(y); notes = [392, 440, 523, 587, 659]
    for at in (4.6, 11.9, 18.4, 25.6):
        for i in range(r.integers(2, 5)): put(b, at + i * r.uniform(.22, .5), modes(r.choice(notes), .12, ((1, 1.), (2.76, .12))), r.uniform(.25, .75), r.uniform(.12, .3))
    return out + b + hall(b, r, .9, 2200, .015) * .4 + noise(r, L, 200, 800, 2) * .008 * slow(r, L, 5, .3)
def market(r, L=32):  # המולה רחוקה בלי מילים, פעמוני במבוק ובד ברוח
    y = np.zeros((L * R, 2)); n = L * R
    for v in range(14):  # כל קול: צליל גרוני דרך שתי תהודות, בהברות ובמשפטים
        f0 = r.uniform(95, 215); t = np.arange(n) / R; k = round(f0 * L) / L; ph = 2 * np.pi * k * t + 1.5 * np.sin(2 * np.pi * (r.integers(8, 20) / L) * t + r.random() * 6); src = sum(np.sin(ph * h) / h for h in range(1, 12))[:, None]
        syl = np.zeros(n); at = r.uniform(0, 2)
        while at < L - .4:
            for _ in range(r.integers(4, 12)):
                d = int(r.uniform(.1, .24) * R); i = int(at * R)
                if i + d >= n: break
                syl[i:i + d] += np.hanning(d) * r.uniform(.4, 1); at += d / R * r.uniform(.8, 1.3)
            at += r.uniform(.7, 3.2)
        a = spec(src, r.uniform(350, 600), r.uniform(700, 950), 6) + .35 * spec(src, r.uniform(1000, 1300), r.uniform(1500, 2000), 6); pan = r.uniform(.1, .9); y += a * syl[:, None] * r.uniform(.3, 1) * np.array([np.cos(pan * np.pi / 2), np.sin(pan * np.pi / 2)])
    y = spec(y, 180, 1300); y = y * .35 + hall(y, r, .9, 1500, .03) * .9; y /= y.std(); b = np.zeros_like(y); notes = [587, 659, 784, 880, 1047]
    for at in (2.8, 9.4, 15.1, 21.7, 27.6):
        for i in range(r.integers(2, 6)): put(b, at + i * r.uniform(.16, .45), modes(r.choice(notes), .16, ((1, 1.), (2.76, .2))), r.uniform(.2, .8), r.uniform(.5, 1.))
    return y * .035 + (b + hall(b, r, .8, 2600, .015) * .5) * .11 + noise(r, L, 300, 1600, 2) * .03 * slow(r, L, 9, .02) ** 2
if __name__ == '__main__':
    for i, (f, rms) in enumerate(((babble, .06), (falls, .09), (fire, .05), (cave, .045), (tunnel, .035), (breeze, .05), (craft, .035), (indoors, .035), (market, .035))): save(f(np.random.default_rng(40 + i)), f.__name__, rms)
