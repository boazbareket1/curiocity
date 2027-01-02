// הבתים האישיים: בחירת בית, קיר, מדף ומגירה. מה שבמגירה נשמר בנתיב שרק בעל הבית יכול לקרוא.
import { rooms, places, homes as scenes, outsides } from '../data/rooms.js';
import { CARD } from './host.js';
import { poster, player, safe, yt, shrink } from './media.js';
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const WHERE = { wall: 'על הקיר', shelf: 'במדף', drawer: 'במגירה הפרטית' }, box = p => p === 'drawer' ? 'private' : 'shared';

export function createHomes(c) {
  let list = {}, items = { shared: [], private: [] }, want = c.wanted;
  const own = () => c.info()?.owner === c.net()?.uid, every = () => [...items.shared, ...items.private];
  const paint = () => { if (c.inHome()) c.world.setItems(items.shared, own(), poster); };
  const fail = e => { console.warn(e); c.toast('הפעולה לא הצליחה. נסו שוב.'); };
  const row = (pic, title, sub, label, run) => { const b = el('button', { type: 'button', textContent: label, onclick: run }); return el('li', {}, el('span', { className: 'thumb' }, pic), el('span', {}, el('b', { textContent: title }), el('small', { textContent: sub })), b); };
  const pic = m => el('img', { src: `assets/outside/${outsides[m.out || m.scene] ? m.out || m.scene : 'hut'}.webp`, alt: '' }), inner = s => el('img', { src: `assets/${s}/small.webp`, alt: '' });

  /* ---------- רשימת הבתים ---------- */
  let showing = false;
  async function open() {
    const net = c.net(); if (!net.ready) return c.sheet({ title: 'הבתים', text: 'הבתים ייפתחו אחרי עדכון הכללים ב־Firebase.' });
    let mine = null, meta = null; try { mine = (await net.profile()).home || null; if (mine) meta = await net.homeMeta(mine); } catch (e) { return fail(e); }
    const ul = el('ul', { className: 'rows' }); if (meta) ul.append(row(pic(meta), meta.name, 'הבית שלי', 'להיכנס', () => c.go(mine)));
    for (const [id, h] of Object.entries(list)) if (id !== net.uid) ul.append(row(pic(h), h.name, outsides[h.out || h.scene]?.name || '', 'לבקר', () => c.go(h.h)));
    const acts = []; if (!meta) acts.push({ label: 'לבחור לעצמי בית', main: true, keep: true, run: () => pick() });
    else { const on = !!list[net.uid]; acts.push({ label: 'לשלוח הזמנה לבית שלי', main: true, keep: true, run: c.inviteHome }, { label: on ? 'להסתיר את הבית שלי מהכפר הזה' : 'להציג את הבית שלי בכפר הזה', run: () => net.listHome(c.house(), on ? null : { h: mine, ...meta }).then(() => c.toast(on ? 'הבית כבר לא מופיע בכפר.' : 'הבית מופיע עכשיו בכפר.')).catch(fail) }); if (!net.account().google) acts.push(google()); }
    if (!ul.children.length) ul.append(el('li', { textContent: 'עוד אין כאן בתים. אפשר להיות הראשונים.' }));
    c.sheet({ title: 'הבתים', body: ul, actions: acts, onClose: () => { showing = false; } }); showing = true;
  }
  const google = () => ({ label: 'לשמור את הבית עם חשבון Google', run: () => c.net().google().then(r => { if (r === 'switched') return location.reload(); c.toast('הבית שמור בחשבון Google שלכם.'); }).catch(e => { console.warn(e); if (/popup-closed|cancelled/.test(e.code)) return; c.toast(e.code === 'auth/operation-not-allowed' ? 'כניסה עם Google עוד לא הופעלה באתר.' : 'החיבור ל־Google לא הצליח. נסו שוב.'); }) });

  const cards = (l, run) => el('div', { className: 'pick-home' }, ...l.map(([k, im, name]) => el('button', { type: 'button', onclick: () => run(k) }, im, el('b', { textContent: name }))));
  // היציאה מהבית: כל מקום ברשת השבילים שכבר נפתח. מקום חדש מופיע כאן לבד
  function leave() { const body = cards(Object.values(places).filter(p => rooms[p.room]).map(p => { const im = el('img', { alt: '', src: rooms[p.room].dir + 'small.webp' }); im.onerror = () => { im.onerror = null; im.src = rooms[p.room].dir + 'scene.webp'; }; return [p.room, im, rooms[p.room].name]; }), to => { c.closeSheet(); c.go(c.village() || c.rand(20), to); }); body.classList.add('places'); c.sheet({ title: 'לאן יוצאים?', body, actions: [{ label: 'לצאת אל מסך הכניסה', run: () => c.out() }] }); }
  const pickInside = run => c.sheet({ title: 'ומה יש בפנים?', body: cards(scenes.map(s => [s, inner(s), rooms[s].name]), run) });
  function pick(change) { c.sheet({ title: change ? 'איך הבית ייראה מבחוץ?' : 'איזה בית מתאים לכם?', body: cards(Object.keys(outsides).map(o => [o, pic({ out: o }), outsides[o].name]), out => pickInside(scene => change ? move(out, scene) : settle(out, scene))) }); }
  async function move(out, scene) { c.closeSheet(); const m = { ...c.info().meta, out, scene }; try { await c.net().setMeta(c.house(), m); const v = c.village(); if (v) await c.net().listHome(v, { h: c.house(), ...m }).catch(() => {}); c.toast('הבית החדש מוכן. התכנים עברו איתכם.'); } catch (e) { fail(e); } }
  function settle(out, scene) {
    c.sheet({ title: outsides[out].name, body: c.form([{ id: 'name', label: 'שם הבית', max: 40, value: 'הבית של ' + c.name() }, { id: 'show', label: 'להציג את הבית לאנשי הכפר הזה', check: true }], 'להיכנס לבית', async v => {
      if (!v.name) return 'תנו לבית שם'; const net = c.net(), h = c.rand(20), meta = { out, scene, name: v.name }; await net.createHome(h, meta); if (v.show && !c.inHome()) await net.listHome(c.house(), { h, ...meta }); setTimeout(() => c.go(h).then(() => c.toast('זה הבית שלכם. נגיעה במסגרת ריקה תולה בה משהו.'))); return '';
    }) });
  }

  /* ---------- תוכן ---------- */
  function add(place, slot, old) {
    if (!place) return c.sheet({ title: 'מה עושים בבית?', actions: [{ label: 'להציג את עצמי: הדף שלי', main: true, keep: true, run: c.host }, { label: 'לתלות על הקיר', keep: true, run: () => add('wall') }, { label: 'להניח במדף', keep: true, run: () => add('shelf') }, { label: 'לשמור במגירה הפרטית', keep: true, run: () => add('drawer') }, { label: 'לעבור לבית אחר', keep: true, run: () => pick(true) }, ...(c.net().account().google ? [] : [google()])] });
    if (place === 'wall' && !old) { slot ??= freeSlot(); if (slot < 0) return c.toast('כל המסגרות מלאות. הזיזו משהו למדף או למגירה.'); }
    c.sheet({ title: old ? 'לערוך' : { wall: 'לתלות על הקיר', shelf: 'להניח במדף', drawer: 'למגירה הפרטית' }[place], body: c.form([{ id: 'title', label: 'שם', max: 80, value: old?.title }, { id: 'url', label: 'קישור', max: 500, url: true, value: old?.url }, { id: 'file', label: 'תמונה או צילום מסך', file: true, current: old?.thumb }, { id: 'text', label: 'כמה מילים', max: 2000, long: true, value: old?.text }], old ? 'לשמור' : place === 'drawer' ? 'לשמור רק לי' : 'להציג בבית', async v => {
      if (!v.title && !v.file && !v.url && !v.text && !old?.thumb) return 'הוסיפו תמונה, קישור או כמה מילים'; const url = v.url ? safe(v.url) : ''; if (url === null) return 'הקישור צריך להתחיל ב־https';
      const it = { id: 'i' + c.rand(12), place, title: v.title, text: v.text, url, t: Date.now(), media: !!v.file || !!old?.media }; if (old) Object.assign(it, { id: old.id, t: old.t, ...(old.thumb ? { thumb: old.thumb } : {}) }); if (place === 'wall') it.slot = old ? old.slot : slot; let big = null; if (v.file) { it.thumb = await shrink(v.file, 460, 60000); big = await shrink(v.file, 1400, 450000); }
      await c.net().saveItem(box(place), it, big); return '';
    }) });
  }
  const open_ = u => { const s = safe(u); if (s) window.open(s, '_blank', 'noopener,noreferrer'); };
  const freeSlot = () => (rooms[c.info().meta.scene].slots || []).findIndex((_, i) => !items.shared.some(o => o.place === 'wall' && o.slot === i));
  async function show(it) {
    const b = box(it.place); let big = null; if (it.media) try { big = await c.net().media(b, it.id); } catch (e) { console.warn(e); }
    const acts = b === 'shared' ? [{ label: 'לשתף', main: !it.url, keep: true, run: () => c.share({ title: 'לשתף את "' + (it.title || 'הפריט') + '"', card: it.title || c.info().meta.name, text: (it.title ? it.title + ', ' : '') + 'מתוך ' + c.info().meta.name + ' ב־Curiocity:', item: it.id, src: big || it.thumb || `assets/outside/${c.info().meta.out || c.info().meta.scene}.webp`, note: 'הקישור נפתח ישר על הפריט, ומכניס גם לשאר הבית.' }) }] : [];
    if (own() && b === 'shared' && c.village()) acts.push({ label: 'להציג בכפר', run: () => toVillage(it).then(() => c.toast('הפריט מחכה בכפר, ליד השער.')).catch(fail) });
    if (!own() && (it.url || it.text)) acts.push({ label: 'להניח עותק אצלי בבית', run: () => keep(it).catch(fail) });
    if (it.url && !(yt(it.url) && !it.thumb)) acts.unshift({ label: 'לפתוח את הקישור', main: true, keep: true, run: () => open_(it.url) });
    if (own()) acts.push({ label: 'לערוך או להחליף תמונה', keep: true, run: () => add(it.place, it.slot, it) });
    if (own()) acts.push(...Object.keys(WHERE).filter(p => p !== it.place).map(p => ({ label: 'להעביר: ' + WHERE[p], run: () => shift(it, p, big).catch(fail) })));
    if (own()) acts.push({ label: 'למחוק', keep: true, run: () => c.sheet({ title: 'למחוק את "' + (it.title || 'הפריט') + '"?', text: 'אי אפשר לשחזר אחרי המחיקה.', actions: [{ label: 'למחוק', main: true, run: () => c.net().removeItem(b, it.id).catch(fail) }, { label: 'להשאיר', run() {} }] }) });
    c.sheet({ title: it.title || 'בלי שם', media: player(it, big), text: [it.text, it.url && !(yt(it.url) && !it.thumb) ? it.url : ''].filter(Boolean).join('\n\n'), links: true, actions: acts });
  }
  async function shift(it, place, big) {
    const n = { ...it, place }; delete n.slot; if (place === 'wall') { n.slot = freeSlot(); if (n.slot < 0) return c.toast('כל המסגרות מלאות.'); }
    if (it.media && !big) return c.toast('התמונה עוד לא נטענה. נסו שוב.'); const a = box(it.place), b = box(place);
    if (a !== b) { await c.net().saveItem(b, n, big); await c.net().removeItem(a, it.id); } else await c.net().saveItem(b, n); c.toast('עבר ' + WHERE[place] + '.');
  }
  function lister(place) {
    const l = every().filter(o => o.place === place).sort((a, b) => b.t - a.t), ul = el('ul', { className: 'rows' }); for (const it of l) ul.append(row(poster(it), it.title || 'בלי שם', (it.text || it.url || '').slice(0, 60), 'לפתוח', () => show(it)));
    if (!l.length) ul.append(el('li', { textContent: place === 'shelf' ? (own() ? 'המדף ריק. כאן שמים פודקאסטים, שירים וקישורים.' : 'המדף עוד ריק.') : 'המגירה ריקה. מה ששמים כאן נראה רק לכם.' }));
    c.sheet({ title: place === 'shelf' ? 'המדף' : 'המגירה הפרטית', body: ul, actions: own() ? [{ label: place === 'shelf' ? 'להניח משהו' : 'להוסיף למגירה', main: true, keep: true, run: () => add(place) }] : [] });
  }
  const asObject = it => it.thumb || yt(it.url) ? ['frame', { ...(it.thumb ? { img: it.thumb } : {}), ...(it.url ? { url: it.url } : {}), title: it.title || '' }] : ['note', { text: [it.title, it.text, it.url].filter(Boolean).join('\n').slice(0, 480) }];
  async function toVillage(it) { const [type, data] = asObject(it), [x, y] = rooms.clearing.spawn, net = c.net(); await net.addObjectTo(c.village(), 'clearing', { id: 'o' + c.rand(12), type, x: Math.round(x + Math.random() * 320 - 160), y: Math.round(y + Math.random() * 50 - 20), data, by: net.uid, byName: c.name(), t: Date.now() }); }
  async function keep(it) { const net = c.net(), h = (await net.profile()).home; if (!h) return c.toast('קודם בחרו לעצמכם בית, דרך שלט הבתים בכפר.'); await net.saveItemTo(h, { id: 'i' + c.rand(12), place: 'shelf', title: it.title || '', text: [it.text, 'מתוך ' + c.info().meta.name].filter(Boolean).join('\n\n').slice(0, 2000), url: it.url || '', media: false, t: Date.now() }); c.toast('עותק מחכה במדף שלכם.'); }
  async function bring() { // מביאים פריט מהבית אל הכפר
    const net = c.net(); let l = null; try { const h = (await net.profile()).home; if (h) l = (await net.peek(h)).filter(o => o.id !== CARD); } catch (e) { return fail(e); }
    if (!l) return c.sheet({ title: 'משהו מהבית שלי', text: 'קודם בוחרים בית.', actions: [{ label: 'לבחור לעצמי בית', main: true, keep: true, run: () => pick() }] });
    const ul = el('ul', { className: 'rows' }); for (const it of l) ul.append(row(poster(it), it.title || 'בלי שם', WHERE[it.place], 'להביא', async () => { c.closeSheet(); try { await c.place(...asObject(it)); c.toast('הבאתם את זה לכפר.'); } catch (e) { fail(e); } }));
    if (!l.length) ul.append(el('li', { textContent: 'הקיר והמדף שלכם עוד ריקים.' })); c.sheet({ title: 'מה להביא מהבית?', body: ul });
  }
  return {
    open, pick: () => pick(), google, add: () => add(), bring, paint, reset() { list = {}; items = { shared: [], private: [] }; }, setList(l) { const same = JSON.stringify(l) === JSON.stringify(list); list = l; if (showing && !same) open(); }, setItems(b, l) { if (b === 'shared') { c.card(l.find(o => o.id === CARD)); l = l.filter(o => o.id !== CARD); } items[b] = l; paint(); if (b === 'shared' && want && l.some(o => o.id === want)) { const it = l.find(o => o.id === want); want = null; setTimeout(() => show(it), 4200); } }, get items() { return items; },
    slot(i, it) { it ? show(it) : own() && add('wall', i); },
    spot(k) { if (k === 'homes') open(); else if (k === 'shelf') lister('shelf'); else if (k === 'drawer') own() ? lister('drawer') : c.toast('המגירה פרטית. רק בעל הבית פותח אותה.'); else if (k === 'exit') leave(); }
  };
}
