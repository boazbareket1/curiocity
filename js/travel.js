// השיגור: עוברים דרך השיחים. עלים נסגרים, המקום מתחלף, והעלים נפתחים אל הבית.
import { outsides } from '../data/rooms.js';
const wait = ms => new Promise(r => setTimeout(r, ms)), still = matchMedia('(prefers-reduced-motion:reduce)');
const kinds = ['banana', 'palm', 'heart', 'fern'];
export function createTravel(veil, sound, loud = () => 1) {
  const near = veil.querySelector('.leaves'), stage = veil.querySelector('.arrive'), pic = stage.querySelector('img'), name = stage.querySelector('b'); let built = false;
  function build() {
    if (built) return; built = true; let seed = 5; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const put = (side, y, turn, size, front, kind) => { const i = new Image(); i.alt = ''; i.src = `assets/leaves/${kind}.webp`; i.className = side + (front ? ' front-leaf' : ''); i.style.cssText = `--y:${y.toFixed(1)}%;--r:${turn.toFixed(0)}deg;--s:${size.toFixed(1)}vmax;--d:${(r() * .22).toFixed(2)}s;--x:${(r() * 9 - 10).toFixed(1)}%;filter:brightness(${(front ? .42 : .55 + r() * .5).toFixed(2)})${front ? ' blur(5px)' : ''}`; near.append(i); };
    for (const side of ['l', 'r']) { for (let k = 0; k < 9; k++) put(side, k * 13 - 2 + r() * 5, 62 + r() * 56, 52 + r() * 18, false, kinds[Math.floor(r() * 4)]); for (let k = 0; k < 3; k++) put(side, 12 + k * 40 + r() * 8, 58 + r() * 62, 62 + r() * 16, true, kinds[k % 2]); }
  }
  // הקריאה העמוקה (bird3) פותחת וחוזרת בכל מעבר שני, וביניהן האחרות. להחלפה בהקלטה: קובץ אחר ב-assets/sounds ורשימה מעודכנת כאן.
  const calls = ['bird3.mp3', 'bird0.mp3', 'bird3.mp3', 'bird1.mp3', 'bird3.mp3', 'bird2.mp3'], ready = {}; let turn = -1;
  async function bird() { const c = sound(); if (!c) return; const f = calls[turn = (turn + 1) % calls.length]; try { const b = await (ready[f] ||= fetch('assets/sounds/' + f).then(r => r.arrayBuffer()).then(a => c.decodeAudioData(a))), s = c.createBufferSource(), v = c.createGain(); s.buffer = b; v.gain.value = .17 * loud(); s.connect(v); v.connect(c.destination); s.start(); } catch (e) { delete ready[f]; console.warn('sound', e); } }
  // תנועה אחת קדימה: נכנסים אל תוך השיח, עוברים דרך אור, והמקום החדש נפתח מולנו באותה תנועה
  const seen = {}, scenes = () => [document.getElementById('view'), document.getElementById('poster')], swift = () => still.matches;
  let push = [];
  const move = (from, to, ms, easing) => { push.forEach(a => a.cancel()); push = swift() ? [] : scenes().map(e => e.animate([{ transform: `scale(${from})` }, { transform: `scale(${to})` }], { duration: ms, easing, fill: 'forwards' })); return push; };
  const settle = ms => { const mine = move(1.24, 1, ms, 'cubic-bezier(.16,.7,.25,1)'); if (mine[0]) mine[0].onfinish = () => mine.forEach(a => a.cancel()); };
  return {
    warm(src) { return seen[src] ||= (() => { const i = new Image(); i.src = src; return i.decode().then(() => i).catch(() => { delete seen[src]; }); })(); },
    async shut() { build(); veil.classList.remove('past'); veil.hidden = false; void veil.offsetWidth; veil.classList.add('shut'); bird(); move(1, 1.42, 900, 'cubic-bezier(.5,0,.85,.6)'); await wait(swift() ? 260 : 820); },
    async open(meta) {
      const out = meta && outsides[meta.out || meta.scene]; stage.classList.remove('gone', 'zoom'); stage.hidden = !out;
      if (out) { name.textContent = meta.name; pic.src = `assets/outside/${meta.out || meta.scene}.webp`; try { await Promise.race([pic.decode(), wait(2500)]); } catch {} }
      if (out) { void stage.offsetWidth; stage.classList.add('zoom'); } else settle(1500);
      veil.classList.add('past'); veil.classList.remove('shut'); await wait(swift() ? 260 : out ? 1650 : 1000);
      if (out) { stage.classList.add('gone'); settle(1300); await wait(swift() ? 200 : 550); } veil.hidden = true; stage.hidden = true; veil.classList.remove('past');
    }
  };
}
