import { thing } from '../art.js';
export default {
  name: 'פתק', hint: 'מחשבה, הזמנה או קישור', standoff: 30,
  fields: [{ id: 'text', label: 'מה כתוב בפתק?', max: 240, long: true }],
  make: v => v.text ? { text: v.text } : 'כתבו משהו בפתק',
  draw(b, o) { b.innerHTML = thing('note'); b.setAttribute('aria-label', 'פתק של ' + o.byName); },
  open(o, app) { app.sheet({ title: 'פתק של ' + o.byName, text: o.data.text, links: true, owned: o }); }
};
