"""שלוש קריאות ציפור רכות למעבר דרך השיחים. סינתזה: שריקות חליל, רעד, הד של יער ורשרוש עדין."""
import numpy as np, subprocess, wave, sys
R = 44100
def whistle(f0, f1, d, bend=0., vib=0., vr=24, air=.02, g=1., rng=None):
    n = int(R * d); t = np.linspace(0, 1, n); f = f0 * (f1 / f0) ** (t * t * (3 - 2 * t)) * (1 + bend * np.sin(np.pi * t)) * (1 + vib * np.sin(2 * np.pi * vr * t * d) * np.sin(np.pi * t))
    f *= 1 + .0025 * np.interp(t, np.linspace(0, 1, 12), rng.standard_normal(12)); p = 2 * np.pi * np.cumsum(f) / R
    e = np.minimum(1, t * d / .035) ** 1.5 * np.minimum(1, (1 - t) * d / .07) ** 1.6 * (.82 + .18 * np.sin(np.pi * t))
    x = np.sin(p) + .10 * np.sin(2 * p + .4) + .025 * np.sin(3 * p); return g * e * (x + air * rng.standard_normal(n))
def filt(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / R); return np.fft.irfft(X / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), len(x))
def scene(notes, far, seed, T=3.4):
    rng = np.random.default_rng(seed); n = int(R * T); dry = np.zeros((n, 2))
    for group, pan, gain in ((notes, -.25, 1.), (far, .55, .2)):
        for at, *a in group:
            k = dict(a[-1]) if isinstance(a[-1], dict) else {}; a = a[:-1] if k else a; w = whistle(*a, rng=rng, **k) * gain; i = int(at * R); w = w[:max(0, n - i)]
            dry[i:i + len(w), 0] += w * np.sqrt((1 - pan) / 2); dry[i:i + len(w), 1] += w * np.sqrt((1 + pan) / 2)
    L = int(R * 1.5); wet = np.zeros((n, 2)) # הד: יער פתוח, החזרות מפוזרות וזנב כהה
    for c in (0, 1):
        ir = rng.standard_normal(L) * np.exp(-np.arange(L) / R / .30) * (rng.random(L) < .25); ir[:int(.018 * R)] = 0; ir = filt(ir, 350, 3400); ir /= np.sqrt((ir ** 2).sum()); m = n + L; wet[:, c] = np.fft.irfft(np.fft.rfft(dry.mean(1), m) * np.fft.rfft(ir, m), m)[:n]
    leaf = np.stack([filt(rng.standard_normal(n), 900, 4200) for _ in (0, 1)], 1); g = np.interp(np.arange(n) / R, np.sort(np.r_[0, rng.random(34) * T, T]), np.r_[0, rng.random(34) ** 2, 0]); t = np.arange(n) / R; leaf *= (g * np.sin(np.pi * np.minimum(1, t / 1.7)) ** 1)[:, None]
    y = dry * .55 + wet * .50 + leaf / np.abs(leaf).max() * .085; y *= np.minimum(1, (T - t) / .7)[:, None] ** 1.3; return y / np.abs(y).max() * .62
CALLS = [ # (זמן, תדר התחלה, תדר סוף, אורך, תוספות)
 ([(.15, 1480, 1760, .20), (.42, 1760, 1720, .30, dict(bend=.02)), (.82, 2217, 1480, .46, dict(vib=.012, vr=17))], [(1.75, 1980, 2349, .16), (1.98, 2349, 1865, .30)], 3),
 ([(.12, 1175, 1318, .26, dict(bend=.03)), (.50, 1568, 1568, .15), (.69, 1760, 1760, .15), (.90, 2093, 1397, .55, dict(vib=.01, vr=15))], [(1.95, 1760, 2093, .22), (2.25, 1568, 1480, .28)], 8),
 ([(.12, 1865, 2093, .13), (.29, 2093, 1865, .13), (.47, 1865, 2093, .13), (.70, 1397, 2093, .50, dict(bend=-.05))], [(1.70, 1661, 1245, .40, dict(vib=.015, vr=16))], 21),
 ([(.10, 620, 880, .09, dict(g=.7)), (.22, 700, 990, .09, dict(g=.8)), (.34, 790, 1110, .09, dict(g=.9)), (.46, 880, 1250, .10), (.66, 1320, 740, .62, dict(bend=.06, vib=.006, vr=11)), (1.30, 740, 988, .26, dict(g=.7))], [(2.0, 830, 1175, .10), (2.13, 990, 1320, .10), (2.28, 1245, 784, .42)], 34)]
if __name__ == '__main__':
    for i, (a, b, s) in enumerate(CALLS):
        y = (scene(a, b, s) * 32767).astype('<i2'); w = wave.open('/tmp/b.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes(y.tobytes()); w.close()
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/b.wav', '-b:a', '112k', f'assets/sounds/bird{i}.mp3'], check=True)
