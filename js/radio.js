// הרדיו של הבית: ארבע תחנות בלופ ומוזיקה מהמכשיר של המשתמש. רק מי שהפעיל שומע. הקבצים מחזוריים (tools/radio_sounds.py).
import { icons } from './art.js';
const LEN = { flute: 72, birds: 56, harp: 64, pad: 80 };
export const stations = { flute: 'חליל מדיטציה', birds: 'ציפורים', harp: 'נבל מדיטציה', pad: 'פד עדין' };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

export function createRadio({ sound, sheet, changed }) {
  let out = null, on = false, here = false, soft = false, now = null, turn = 0, state = '', files = [], at = 0, paint = null, pick = 'flute', vol = 60;
  try { const s = JSON.parse(localStorage.getItem('curio-radio')) || {}; if (LEN[s.pick]) pick = s.pick; if (s.vol >= 0 && s.vol <= 100) vol = s.vol; } catch {}
  const save = () => { try { localStorage.setItem('curio-radio', JSON.stringify({ pick: pick === 'mine' ? 'flute' : pick, vol })); } catch {} };
  const fade = (g, v, s) => { const t = g.context.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, s); };
  const level = () => (vol / 100) ** 1.7 * (soft ? .4 : 1);
  const tell = () => { changed(api); paint?.(); };
  function stop() { turn++; const n = now; now = null; if (!n) return; fade(n.g, 0, .3); setTimeout(() => { n.end(); n.g.disconnect(); }, 1800); }
  async function start() {
    stop(); if (!on || !here) return; const mine = ++turn, k = pick; state = 'load'; tell();
    const c = sound(); if (!out) { out = c.createGain(); out.gain.value = level(); out.connect(c.destination); } const g = c.createGain(); g.gain.value = 0; g.connect(out);
    try {
      if (k === 'mine') {
        const a = new Audio(), url = URL.createObjectURL(files[at]); a.src = url; a.loop = files.length === 1; a.onended = () => { if (now?.a === a) { at = (at + 1) % files.length; start(); } };
        c.createMediaElementSource(a).connect(g); const end = () => { a.pause(); a.removeAttribute('src'); URL.revokeObjectURL(url); }; try { await a.play(); } catch (e) { end(); throw e; } if (mine !== turn) return end(); now = { g, end, a }; fade(g, .9, .2);
      } else {
        const r = await fetch(`assets/sounds/radio-${k}.mp3`); if (!r.ok) throw Error(r.status); const b = await c.decodeAudioData(await r.arrayBuffer()); if (mine !== turn) return;
        const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .15; s.loopEnd = .15 + LEN[k]; s.connect(g); s.start(0, .15); now = { g, end: () => s.stop() }; fade(g, 1.9, .7);
      }
      state = ''; tell();
    } catch (e) { if (mine !== turn) return; console.info('radio', e.name); on = false; state = k === 'mine' ? 'הדפדפן לא מצליח לנגן את הקובץ הזה. נסו קובץ MP3 או M4A.' : 'התחנה לא נטענה. בדקו את החיבור ונסו שוב.'; tell(); }
  }
  function toggle(v = !on) { on = v; state = ''; on ? start() : stop(); tell(); }
  function choose(k) { pick = k; save(); toggle(true); }
  function open() {
    const play = el('button', { type: 'button', className: 'play', onclick: () => toggle() }), list = el('div', { className: 'stations' }), note = el('p', { className: 'note-line' }); note.setAttribute('role', 'status'); list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'תחנות');
    const input = el('input', { type: 'file', accept: 'audio/*', multiple: true, hidden: true, onchange: () => { if (!input.files.length) return; files = [...input.files]; at = 0; input.value = ''; choose('mine'); } });
    const B = Object.entries({ ...stations, mine: 'מהנייד שלי' }).map(([k, t]) => { const small = el('small'), b = el('button', { type: 'button', onclick: () => k === 'mine' && (!files.length || pick === 'mine') ? input.click() : choose(k) }, el('span', {}, t, small)); b.dataset.station = k; b.insertAdjacentHTML('afterbegin', icons[k]); list.append(b); return [k, b, small]; });
    const range = el('input', { type: 'range', min: 0, max: 100, step: 1, value: vol, name: 'radio', oninput: () => { vol = +range.value; save(); if (out) fade(out, level(), .06); } });
    const help = el('details', {}, el('summary', { textContent: 'ומה עם בלוטוס?' }), el('p', { textContent: 'אתר לא יכול לשמש רמקול בלוטוס. בחרו כאן קובצי מוזיקה ששמורים במכשיר, והרדיו ינגן אותם בלופ. הם לא נשלחים לשום מקום, ונשארים ברדיו עד שסוגרים את הדף.' }), el('p', { textContent: 'גולשים במחשב? אפשר גם לחבר אליו את הנייד בבלוטוס כמו לרמקול, אם המחשב תומך בזה, ולהשמיע מכל אפליקציה לצד הכפר.' }));
    paint = () => {
      play.innerHTML = on ? icons.pause : icons.play; play.append(el('span', { textContent: on ? 'להפסיק את המוזיקה' : 'להפעיל את הרדיו' }));
      for (const [k, b, small] of B) { b.setAttribute('aria-pressed', pick === k); small.textContent = k !== 'mine' ? '' : files.length ? files[at].name.replace(/\.\w+$/, '') + (pick === 'mine' ? '. נגיעה מחליפה' : '') : 'לבחור קובצי מוזיקה'; }
      note.textContent = state === 'load' ? 'מכוונים לתחנה…' : state || 'רק אתם שומעים את הרדיו.'; note.classList.toggle('err', !!state && state !== 'load');
    };
    sheet({ title: 'הרדיו', body: el('div', { className: 'mixer radio-set' }, play, el('label', {}, 'ווליום', range), list, input, note, help), onClose: () => { paint = null; } }); paint();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && on && here) sound(); }); // הטלפון משהה את הקול ברקע
  const api = { open, toggle, choose, enter(home) { if (here === home) return; here = home; home ? start() : stop(); tell(); }, duck(v) { soft = v; if (out) fade(out, level(), .4); }, get on() { return on && here; }, get station() { return pick; }, get playing() { return !!now; }, get gain() { return now ? now.g.gain.value * out.gain.value : 0; }, get out() { return out; } };
  return api;
}
