// צלילי הרקע של כל מקום. בחדר: sound: { stream: .4 } כלומר קובץ מ-assets/sounds ועוצמה. הקבצים מחזוריים (tools/ambience.py, tools/scenes.py).
const LEN = { stream: 44, village: 56, babble: 30, falls: 24, fire: 24, cave: 40, tunnel: 36, breeze: 32, craft: 32, indoors: 32, dripstone: 40, chimes: 36 };
// לאיזה מחוון שייך כל צליל: ציפורים, מים, או צלילי המקום
const KIND = { village: 'village', cave: 'village', tunnel: 'village', stream: 'stream', babble: 'stream', falls: 'stream', dripstone: 'stream' }, kind = k => KIND[k] || 'place';
export function createAmbience(sound) {
  let out = null, want = {}, off = false, soft = false; const on = {}, data = {}, mix = { village: 50, stream: 50, place: 50 };
  try { off = localStorage.getItem('curio-quiet') === '1'; Object.assign(mix, JSON.parse(localStorage.getItem('curio-mix')) || {}); } catch {}
  const vol = k => (mix[k] / 50) ** 1.7, aim = k => want[k] * vol(kind(k)); // 50 = העוצמה שנקבעה בחדר
  const level = () => off || document.hidden ? 0 : soft ? .4 : 1;
  const fade = (g, v, s) => { const c = g.context, t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, s); };
  function master() { const c = sound(); if (!out) { out = c.createGain(); out.gain.value = 0; out.connect(c.destination); } fade(out, level(), .5); return c; }
  async function apply() {
    if (off) return out && fade(out, 0, .2); const c = master();
    for (const k in on) if (!want[k]) { const o = on[k]; delete on[k]; fade(o.g, 0, .5); setTimeout(() => o.s.stop(), 3000); }
    for (const k in want) { if (on[k]) { fade(on[k].g, aim(k), .25); continue; }
      try { const b = await (data[k] ||= fetch(`assets/sounds/${k}.mp3`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(a => c.decodeAudioData(a))); if (on[k] || !want[k] || off) continue;
        const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = .15; s.loopEnd = .15 + LEN[k]; g.gain.value = 0; s.connect(g); g.connect(out); s.start(0, .15 + Math.random() * (LEN[k] - 10)); on[k] = { s, g }; fade(g, aim(k), .9);
      } catch (e) { delete data[k]; console.warn('ambience', e); } }
  }
  document.addEventListener('visibilitychange', () => { if (out) fade(out, level(), .3); });
  return { play(w) { want = w || {}; apply(); }, duck(v) { soft = v; if (out) fade(out, level(), .4); }, toggle() { off = !off; try { localStorage.setItem('curio-quiet', off ? '1' : '0'); } catch {} apply(); return off; }, set(k, v) { mix[k] = v; try { localStorage.setItem('curio-mix', JSON.stringify(mix)); } catch {} for (const q in on) if (kind(q) === k) fade(on[q].g, aim(q), .06); }, mix, vol, level: k => on[k]?.g.gain.value ?? 0, get off() { return off; }, get playing() { return Object.keys(on); }, get gain() { return out?.gain.value || 0; } };
}
