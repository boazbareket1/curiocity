"""צלילי הרקע. הקלטות CC0 מ-Freesound (gluckose 333987, kvgarlic 156826) דרך פרויקט Blanket. python3 tools/ambience.py <תיקייה עם stream.ogg ו-birds.ogg>
הקבצים מחזוריים: תוכן באורך L שממשיך עוד 0.4 שניות מההתחלה, כדי שהלולאה בדפדפן תהיה בלי תפר."""
import subprocess, sys, wave, numpy as np
R = 44100; D = sys.argv[1]
def load(p):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '2', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout; return np.frombuffer(b, '<f4').reshape(-1, 2).astype(float)
def filt(x, lo, hi):
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / R)[:, None]; return np.fft.irfft(X / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 2), len(x), axis=0)
def loop(x, start, L, fade=4):
    a, n, k = int(start * R), int(L * R), int(fade * R); y = x[a:a + n].copy(); t = np.linspace(0, np.pi / 2, k)[:, None]; y[:k] = y[:k] * np.sin(t) + x[a + n:a + n + k] * np.cos(t); return y
def save(y, name, rms):
    y = y / np.sqrt((y ** 2).mean()) * rms; y = np.tanh(y / .8) * .8; y = np.vstack([y, y[:int(.4 * R)]]); w = wave.open('/tmp/a.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((y * 32767).astype('<i2').tobytes()); w.close()
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', '/tmp/a.wav', '-b:a', '80k', f'assets/sounds/{name}.mp3'], check=True)
save(loop(filt(load(D + '/stream.ogg'), 180, 5200), 20, 44), 'stream', .09)
L = 56; v = loop(filt(load(D + '/birds.ogg'), 900, 5200), 8, L); v /= np.sqrt((v ** 2).mean())
rng = np.random.default_rng(12); calls = [load(f'assets/sounds/bird{i}.mp3') for i in range(4)]
for at, i, g in ((5, 1, .9), (13.5, 3, .8), (21, 0, .8), (30, 2, .7), (38.5, 3, .6), (47, 1, .7)): # ציפורי הג'ונגל, רחוקות
    c = filt(calls[i], 400, 2600); c = c / np.sqrt((c ** 2).mean()) * g; p = rng.uniform(.25, .75); c = c * [2 * (1 - p), 2 * p]; idx = (int(at * R) + np.arange(len(c))) % len(v); v[idx] += c
save(v, 'village', .05)
