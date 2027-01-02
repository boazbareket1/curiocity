"""תחנות הרדיו של הבית: חליל, ציפורים, נבל ופד. python3 tools/radio_sounds.py [שם תחנה]
הכול נבנה על ציר מעגלי באורך L: צליל או הד שגולש מעבר לסוף ממשיך בהתחלה, ולכן ללולאה אין תפר.
הציפורים: שריקות רכות שנוצרו כאן, ומתחתיהן בשקט ההקלטה שכבר באתר (kvgarlic, CC0)."""
import subprocess, wave, numpy as np
R = 44100; rng = np.random.default_rng(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def put(out, x, at, pan=0., g=1.): # מניח צליל על הציר המעגלי
    i = (int(at * R) + np.arange(len(x))) % len(out); a = (pan + 1) * np.pi / 4; np.add.at(out, i, np.stack([x * np.cos(a), x * np.sin(a)], 1) * g * 1.414)
def filt(x, lo=0, hi=20000, o=4):
    f = np.fft.rfftfreq(len(x), 1 / R); f = f[:, None] if x.ndim > 1 else f
    return np.fft.irfft(np.fft.rfft(x, axis=0) / (1 + (lo / np.maximum(f, .5)) ** o) / (1 + (f / hi) ** o), len(x), axis=0)
def hall(x, T, wet, lo=180, hi=4200, pre=.03): # הד מעגלי, זנב ארוך ורך
    n = len(x); m = min(n, int(T * 2 * R)); y = np.zeros_like(x); t = np.arange(m) / R
    for c in (0, 1):
        ir = np.zeros(n); ir[:m] = rng.standard_normal(m) * 10 ** (-3 * t / T) * np.minimum(1, t / .05); ir = filt(np.roll(ir, int(pre * R)), lo, hi); ir /= np.sqrt((ir ** 2).sum()); src = x[:, c] * .7 + x[:, 1 - c] * .3
        y[:, c] = np.fft.irfft(np.fft.rfft(src) * np.fft.rfft(ir), n)
    return x * (1 - wet * .5) + y * wet
def smooth(n, a, r): # התקפה ודעיכה עגולות
    t = np.arange(n) / R; return np.sin(np.pi / 2 * np.minimum(1, t / a)) ** 2 * np.sin(np.pi / 2 * np.minimum(1, (n / R - t) / r)) ** 2
def save(y, name, rms):
    y = y - y.mean(0); y = y / np.sqrt((y ** 2).mean()) * rms; y = np.tanh(y / .9) * .9; y = np.vstack([y, y[:int(.4 * R)]]); w = wave.open('/tmp/radio.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((y * 32767).astype('<i2').tobytes()); w.close()
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', '/tmp/radio.wav', '-b:a', '96k', f'assets/sounds/radio-{name}.mp3'], check=True)

def drone(L, notes, g): # תדרים מעוגלים למספר שלם של מחזורים ב-L
    t = np.arange(int(L * R)) / R; y = np.zeros((len(t), 2))
    for m in notes:
        for h, a in ((1, 1), (2, .28), (3, .1)):
            f = round(hz(m) * h * L) / L
            for c in (0, 1): y[:, c] += a * (np.sin(2 * np.pi * f * t + m) + .35 * np.sin(2 * np.pi * (f + (c * 2 - 1) * 8 / L) * t + c)) * (.8 + .2 * np.sin(2 * np.pi * round(L / 12) * t / L + m * 1.7)) / len(notes)
    return y * g

def flute(L=72):
    out = np.zeros((int(L * R), 2))
    def phrase(at, seq): # [(תו, אורך)] בנשיפה אחת, עם החלקה בין התווים
        d = sum(b for _, b in seq); n = int(d * R); t = np.arange(n) / R; p = np.zeros(n); i = 0; sw = np.ones(n)
        for m, b in seq: j = min(n, i + int(b * R)); p[i:j] = m; k = int(.05 * R); sw[i:i + k] *= np.linspace(.72, 1, len(sw[i:i + k])); i = j
        p[i:] = seq[-1][0]; w = np.hanning(int(.11 * R)); q = len(w); p = np.convolve(np.pad(p, q, 'edge'), w / w.sum(), 'same')[q:-q]; sw = np.convolve(np.pad(sw, q, 'edge'), w / w.sum(), 'same')[q:-q]
        since = np.concatenate([np.arange(int(b * R)) / R for _, b in seq] + [np.zeros(n)])[:n]; vib = np.clip((since - .5) / .9, 0, 1); rate = 4.6 + .3 * np.sin(t * .9); ph = 2 * np.pi * np.cumsum(rate) / R
        p += vib * .16 * np.sin(ph) - .35 * np.exp(-t / .07); f = 2 * np.pi * np.cumsum(hz(p)) / R; e = smooth(n, .22, .55) * sw * (1 + .12 * vib * np.sin(ph + .6)) * (.86 + .14 * np.sin(np.pi * t / d))
        br = filt(rng.standard_normal(n), 700, 3000); br /= br.std(); x = np.sin(f) + .22 * e * np.sin(2 * f + .3) + .10 * e * np.sin(3 * f + 1) + .02 * np.sin(4 * f) + br * (.035 + .10 * np.exp(-t / .09)); put(out, x * e, at, -.12, .5)
    # לה מינור פנטטוני, משפטים קצרים ושקט ביניהם
    for at, s in ((1, [(69, 2.2), (72, .8), (74, 2.9)]), (10, [(76, 1.5), (74, .7), (72, .9), (69, 3.2)]), (20, [(67, 1.1), (69, 1.0), (72, 3.4)]), (29, [(74, .7), (76, 2.4), (79, 1.0), (76, 2.8)]), (40, [(81, 2.3), (79, .7), (76, 1.0), (74, 2.9)]), (50.5, [(72, 1.0), (74, .8), (72, .7), (69, 3.6)]), (61, [(64, 1.3), (67, .9), (69, 4.4)])): phrase(at, s)
    return hall(out, 4.2, .75, hi=3600) + drone(L, (45, 52, 57), .2)

def harp(L=64):
    out = np.zeros((int(L * R), 2))
    def pluck(m, at, g, T=None): # מיתר: צלילים עיליים שדועכים מהר יותר ככל שהם גבוהים
        f = hz(m); T = 5.2 * (60 / m) ** 1.6; n = int(min(9, T * 1.7) * R); t = np.arange(n) / R; x = np.zeros(n)
        for h in range(1, 15):
            fh = f * h * np.sqrt(1 + 1.2e-4 * h * h)
            if fh > 9000: break
            x += np.sin(np.pi * h * .31) / h ** 1.25 * np.sin(2 * np.pi * fh * t + rng.uniform(-.2, .2)) * np.exp(-t * 3.2 / T * (1 + .42 * (h - 1)))
        tick = rng.standard_normal(n) * np.exp(-t / .006); x += filt(tick, 500, 2600) * .10; x *= np.minimum(1, t / .0025) * np.minimum(1, (n / R - t) / .3); put(out, x, at, np.clip((m - 64) / 26, -.6, .6), g * .3)
    # שמונה אקורדים רחבים, שמונה שניות לכל אחד
    for b, ch in enumerate(([38, 50, 57, 62, 66, 69, 73, 78], [43, 50, 55, 59, 62, 66, 69, 74], [47, 54, 59, 62, 66, 69, 74, 78], [45, 52, 57, 61, 64, 69, 71, 76], [43, 50, 59, 62, 66, 69, 74, 81], [38, 45, 54, 57, 62, 66, 69, 76], [40, 47, 55, 59, 62, 66, 71, 74], [45, 52, 57, 62, 64, 69, 71, 73])):
        t0 = b * 8.
        for i, k in enumerate((0, 2, 3, 4, 5, 6, 7, 5, 6, 4, 3)): at = t0 + i * .58 + (i > 6) * .35 + rng.normal(0, .018); pluck(ch[k], at, (1 if i == 0 else .62 + .22 * np.sin(i * 1.3)) * rng.uniform(.88, 1.05))
        if b % 2: pluck(ch[7] + 12, t0 + 7.2, .32)
    return hall(out, 3.4, .6, hi=5200)

def pad(L=80):
    n = int(L * R); out = np.zeros((n, 2)); chords = ([38, 50, 57, 61, 64, 66], [43, 50, 57, 59, 62, 66], [40, 52, 55, 59, 62, 66], [45, 52, 57, 59, 62, 64], [43, 50, 54, 59, 62, 69]); seg = L / len(chords)
    for c, ch in enumerate(chords):
        m = int((seg + 7) * R); t = np.arange(m) / R; env = smooth(m, 7, 7)
        for i, k in enumerate(ch):
            for v in range(5): # חמישה קולות מעט לא מכוונים לכל תו
                f = hz(k) * 2 ** (rng.normal(0, 4.5) / 1200); ph = rng.uniform(0, 6.28); sl = rng.uniform(.05, .12); x = np.zeros(m)
                for h in range(1, 9): x += np.sin(h * (2 * np.pi * f * t + ph) + .25 * np.sin(2 * np.pi * sl * t + v)) / h ** 1.9 * np.exp(-max(0, f * h - 700) / 900) * (1 + .5 * np.sin(2 * np.pi * sl * t + h + v) * (h > 1))
                put(out, x * env, c * seg, rng.uniform(-.8, .8), .05 * (1.25 if i == 0 else .9 if i < 4 else .6))
    return filt(hall(out, 6, .8, lo=120, hi=2600), 45, 3200)

def birds(L=56):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'assets/sounds/village.mp3', '-ac', '2', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout; n = int(L * R); v = np.frombuffer(b, '<f4').reshape(-1, 2).astype(float); s = int(.15 * R); v = np.roll(v[s:s + n], s, 0); v = filt(v, 1100, 2400); v /= v.std()
    def whistle(f0, f1, d, bend=0., vib=0., vr=15): # שריקה אחת עגולה, בלי קצוות חדים
        m = int(d * R); t = np.linspace(0, 1, m); f = f0 * (f1 / f0) ** (t * t * (3 - 2 * t)) * (1 + bend * np.sin(np.pi * t)) * (1 + vib * np.sin(2 * np.pi * vr * t * d) * np.sin(np.pi * t)); p = 2 * np.pi * np.cumsum(f) / R
        return (np.sin(p) + .07 * np.sin(2 * p)) * smooth(m, min(.05, d * .35), min(.1, d * .5))
    songs = ([(0, 1480, 1760, .22), (.3, 1760, 1700, .34, .02), (.75, 2100, 1480, .5, 0, .01)], [(0, 1175, 1320, .3, .03), (.42, 1568, 1568, .18), (.68, 1397, 1175, .55, 0, .008)], [(0, 2350, 2500, .12), (.2, 2350, 2500, .12), (.4, 2500, 2100, .32)], [(0, 880, 860, .42, .02), (.62, 880, 850, .6, .02)], [(0, 1865, 2093, .16), (.24, 2093, 1661, .4, .02)])
    calls = np.zeros((n, 2)); last = -1
    for k in range(17): # קריאה כל שלוש שניות בערך, כל פעם מכיוון וממרחק אחר
        i = rng.choice([q for q in range(5) if q != last]); last = i; at = (k + rng.uniform(.1, .6)) * L / 17; pan = rng.uniform(-.8, .8); g = rng.uniform(.3, 1) * (.8 if i == 2 else 1); tr = 2 ** (rng.uniform(-1.5, 1) / 12)
        for o, f0, f1, d, *x in songs[i]: put(calls, whistle(f0 * tr, f1 * tr, d, *x), at + o, pan, g)
    t = np.arange(n) / R; wind = np.stack([filt(rng.standard_normal(n), 120, 700, 2) for _ in (0, 1)], 1); wind /= wind.std(); wind *= (.6 + .4 * np.sin(2 * np.pi * 4 * t / L) * np.sin(2 * np.pi * 7 * t / L + 1))[:, None]
    return hall(calls, 2.2, .7, lo=400, hi=3400) * .5 + v * .035 + wind * .03

if __name__ == '__main__':
    import sys
    for f, r in ((flute, .085), (harp, .085), (pad, .085), (birds, .05)):
        if not sys.argv[1:] or f.__name__ in sys.argv[1:]: save(f(), f.__name__, r)
