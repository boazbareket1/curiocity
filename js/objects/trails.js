// שלט דרכים. השמות מגיעים מרשת השבילים שב-data/rooms.js
import { thing } from '../art.js'; import { places, rooms } from '../../data/rooms.js';
const soon = p => 'השביל אל ' + p.name + ' עוד נסלל. נפגשים בינתיים סביב האש.';
export default {
  name: 'שלט הדרכים',
  draw(b, o) { b.innerHTML = thing('signpost'); if (o.data.big) b.style.setProperty('--h', parseFloat(b.style.getPropertyValue('--h')) * o.data.big + 'px'); for (const k of o.data.to) { const s = document.createElement('span'); s.textContent = places[k].sign; b.append(s); } b.setAttribute('aria-label', 'שלט דרכים: ' + o.data.to.map(k => places[k].sign).join(', ')); },
  // נגיעה בחץ לוקחת ישר למקום. נבחר החץ הקרוב לאצבע, כי בטלפון החצים נמוכים. במקלדת נפתחת הרשימה (open).
  tap(o, app, b, e, walk) {
    if (!e.detail) return false; const arms = [...b.querySelectorAll('span')], far = s => { const r = s.getBoundingClientRect(); return Math.abs((r.top + r.bottom) / 2 - e.clientY); };
    const i = arms.reduce((m, s, j) => far(s) < far(arms[m]) ? j : m, 0), k = o.data.to[i], p = places[k];
    if (k === 'homes') app.homes(); else if (!rooms[p.room]) app.toast(soon(p));
    else { app.warm(p.room); arms.forEach((s, j) => s.classList.toggle('on', j === i)); walk(() => app.teleport(p.room), 900); }
    return true;
  },
  open(o, app) { for (const k of o.data.to) app.warm(places[k].room); app.sheet({ title: 'לאן הולכים?', actions: o.data.to.map(k => { const p = places[k], ready = k === 'homes' || !!rooms[p.room]; return { label: ready ? p.sign : p.sign + ' (עוד נסלל)', main: ready, keep: k === 'homes', run: () => k === 'homes' ? app.homes() : ready ? app.teleport(p.room) : app.toast(soon(p)) }; }) }); }
};
