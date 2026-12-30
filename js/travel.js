// השיגור: עוברים דרך השיחים. עלים נסגרים, המקום מתחלף, והעלים נפתחים אל הבית.
import { outsides } from '../data/rooms.js';
const wait = ms => new Promise(r => setTimeout(r, ms)), still = matchMedia('(prefers-reduced-motion:reduce)');
const kinds = ['banana', 'palm', 'heart', 'fern'];
export function createTravel(veil, sound, loud = () => 1) {
  const near = veil.querySelector('.leaves'), stage = veil.querySelector('.arrive'), pic = stage.querySelector('img'), name = stage.querySelector('b'); let built = false;
  function build() {
    if (built) return; built = true; let seed = 5; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const put = (side, y, turn, size, front, kind) => { const i = new Image(); i.alt = ''; i.src = `assets/leaves/${kind}.webp`; i.className = side + (front ? ' front-leaf' : ''); i.style.cssText = `--y:${y.toFixed(1)}%;--r:${turn.toFixed(0)}deg;--s:${size.toFixed(1)}vmax;--d:${(r() * .22).toFixed(2)}s;--x:${(r() * 9 - 10).toFixed(1)}%;filter:brightness(${(front ? .42 : .55 + r() * .5).toFixed(2)})${front ? ' blur(5px)' : ''}`; near.append(i); };
    for (const side of ['l', 'r']) { for (let k = 0; k < 11; k++) put(side, k * 10.5 - 2 + r() * 5, 62 + r() * 56, 52 + r() * 18, false, kinds[Math.floor(r() * 4)]); for (let k = 0; k < 4; k++) put(side, 8 + k * 29 + r() * 8, 58 + r() * 62, 62 + r() * 16, true, kinds[k % 2]); }
  }
  // הקריאה העמוקה (bird3) פותחת וחוזרת בכל מעבר שני, וביניהן האחרות. להחלפה בהקלטה: קובץ אחר ב-assets/sounds ורשימה מעודכנת כאן.
  const calls = ['bird3.mp3', 'bird0.mp3', 'bird3.mp3', 'bird1.mp3', 'bird3.mp3', 'bird2.mp3'], ready = {}; let turn = -1;
  async function bird() { const c = sound(); if (!c) return; const f = calls[turn = (turn + 1) % calls.length]; try { const b = await (ready[f] ||= fetch('assets/sounds/' + f).then(r => r.arrayBuffer()).then(a => c.decodeAudioData(a))), s = c.createBufferSource(), v = c.createGain(); s.buffer = b; v.gain.value = .17 * loud(); s.connect(v); v.connect(c.destination); s.start(); } catch (e) { delete ready[f]; console.warn('sound', e); } }
  return {
    async shut() { build(); veil.hidden = false; void veil.offsetWidth; veil.classList.add('shut'); bird(); await wait(still.matches ? 260 : 950); },
    async open(meta) {
      const out = meta && outsides[meta.out || meta.scene]; stage.classList.remove('gone', 'zoom'); stage.hidden = !out;
      if (out) { name.textContent = meta.name; pic.src = `assets/outside/${meta.out || meta.scene}.webp`; try { await Promise.race([pic.decode(), wait(2500)]); } catch {} }
      veil.classList.remove('shut'); await wait(still.matches ? 260 : 900);
      if (out) { stage.classList.add('zoom'); await wait(still.matches ? 700 : 1500); stage.classList.add('gone'); await wait(450); } veil.hidden = true; stage.hidden = true;
    }
  };
}
