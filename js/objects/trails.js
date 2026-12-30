// שלט דרכים. השמות מגיעים מרשת השבילים שב-data/rooms.js
import { thing } from '../art.js'; import { places, rooms } from '../../data/rooms.js';
export default {
  name: 'שלט הדרכים',
  draw(b, o) { b.innerHTML = thing('signpost'); if (o.data.big) b.style.setProperty('--h', parseFloat(b.style.getPropertyValue('--h')) * o.data.big + 'px'); for (const k of o.data.to) { const s = document.createElement('span'); s.textContent = places[k].sign; b.append(s); } b.setAttribute('aria-label', 'שלט דרכים: ' + o.data.to.map(k => places[k].sign).join(', ')); },
  open(o, app) { for (const k of o.data.to) app.warm(places[k].room); app.sheet({ title: 'לאן הולכים?', actions: o.data.to.map(k => { const p = places[k], ready = k === 'homes' || !!rooms[p.room]; return { label: ready ? p.sign : p.sign + ' (עוד נסלל)', main: ready, keep: k === 'homes', run: () => k === 'homes' ? app.homes() : ready ? app.teleport(p.room) : app.toast('השביל אל ' + p.name + ' עוד נסלל. נפגשים בינתיים סביב האש.') }; }) }); }
};
