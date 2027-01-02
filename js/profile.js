// הפרופיל: שם, תמונה, דמות וצבע, מתוך הכפר. השינויים נשמרים במכשיר ונראים מיד לכל מי שנמצא כאן.
import { beingHTML, skins, LOOKS } from './art.js';
const el = (tag, o = {}) => Object.assign(document.createElement(tag), o);
const arrow = d => `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

// c: me (הפרטים), change(p) שומר ומעדכן את הכפר, photo(done) פותח את בחירת התמונה, sheet, closeSheet, toast
export function createProfile(c) {
  function open(name = c.me.name) {
    const f = el('form', { className: 'profile', autocomplete: 'off' }), row = el('div', { className: 'pick' }), next = el('button', { type: 'button', innerHTML: arrow('M9 5l7 7-7 7') }), prev = el('button', { type: 'button', innerHTML: arrow('M15 5l-7 7 7 7') }), mirror = el('div', { className: 'mirror' }), colors = el('div', { className: 'skins' });
    const photo = el('button', { type: 'button', className: 'photo', textContent: 'להחליף או למחוק את התמונה', hidden: !c.me.face }), l = el('label', { textContent: 'השם שלי' }), i = el('input', { name: 'name', maxLength: 20, value: name, autocomplete: 'nickname' }), err = el('p', { className: 'err' }), go = el('button', { className: 'main', textContent: 'לשמור' });
    next.setAttribute('aria-label', 'הדמות הבאה'); prev.setAttribute('aria-label', 'הדמות הקודמת'); colors.setAttribute('role', 'group'); colors.setAttribute('aria-label', 'צבע הדמות'); err.setAttribute('role', 'alert');
    const draft = { look: c.me.look, skin: c.me.skin, show: !!c.me.face && c.me.show !== false }, which = el('div', { className: 'which' }), plain = el('button', { type: 'button', textContent: 'בלי תמונה' }), mine = el('button', { type: 'button', textContent: 'עם התמונה שלי' }), dots = skins.map((s, k) => { const b = el('button', { type: 'button' }); b.style.background = s; b.setAttribute('aria-label', 'צבע ' + (k + 1)); b.onclick = () => { draft.skin = k; paint(); }; return b; });
    const paint = () => { mirror.innerHTML = beingHTML(draft.look, draft.skin, draft.show ? c.me.face : ''); plain.setAttribute('aria-pressed', !draft.show); mine.setAttribute('aria-pressed', draft.show); dots.forEach((b, k) => b.setAttribute('aria-pressed', k === draft.skin)); };
    next.onclick = () => { draft.look = (draft.look + 1) % LOOKS; paint(); }; prev.onclick = () => { draft.look = (draft.look + LOOKS - 1) % LOOKS; paint(); };
    const pick = () => { c.change(draft); c.photo(() => open(i.value)); }; // חוזרים לכאן אחרי התמונה, בלי לאבד את השם שהוקלד
    photo.onclick = pick; plain.onclick = () => { draft.show = false; paint(); }; mine.onclick = () => { if (!c.me.face) return pick(); draft.show = true; paint(); };
    which.setAttribute('role', 'group'); which.setAttribute('aria-label', 'איך להופיע'); which.append(mine, plain);
    f.onsubmit = e => { e.preventDefault(); const n = i.value.trim(); if (!n) { err.textContent = 'איך לקרוא לכם? כתבו שם.'; i.focus(); return; } c.change({ ...draft, name: n }); c.closeSheet(); c.toast('הפרופיל נשמר. כל מי שכאן רואה אותו עכשיו.'); };
    colors.append(...dots); row.append(next, mirror, prev); l.append(i); f.append(row, which, photo, colors, l, err, go); paint(); c.sheet({ title: 'הפרופיל שלי', body: f });
  }
  return { open: () => open() };
}
