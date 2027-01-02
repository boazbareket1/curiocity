// הבית כדף אישי: מי גר כאן, הזמנה ישירה לבית ובקשות לפגישה.
// הדף הוא פריט שמור בשם card בין פריטי הבית. הפגישות יושבות על אותם נתיבים וכללים של מרחב הטיפולים, בתוך הבית עצמו.
import { rooms } from '../data/rooms.js';
import { safe, shrink } from './media.js';
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
export const CARD = 'card';
const split = t => { const i = (t || '').indexOf('\n\n'); return i < 0 ? [t || '', ''] : [t.slice(0, i), t.slice(i + 2)]; };
const site = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const https = v => v ? safe(v) : '';
const photo = it => /^data:image\/(webp|jpeg|png);base64,/.test(it?.thumb || '') ? it.thumb : '';
const SECRET = 'רק אתם ובעל הבית רואים את הבקשה. היא נשמרת במסד הנתונים של האתר, ומנהל האתר יכול טכנית לגשת אליו, לכן אל תכתבו בה פרטים רגישים.';
// הצגת הדף. משמש גם את מסך ההזמנה וגם את הבית מבפנים
export function portrait(it, named) {
  const [tag, about] = split(it.text), box = el('div', { className: 'persona' }), src = photo(it), words = el('div'); if (src) box.append(el('img', { src, alt: 'תמונה של ' + it.title }));
  if (named) words.append(el('h2', { textContent: it.title })); if (tag) words.append(el('b', { textContent: tag })); box.append(words); if (about) box.append(el('p', { textContent: about })); return box;
}
export const invitation = (it, meta) => it ? `הזמנה לבית של ${it.title} ב־Curiocity${split(it.text)[0] ? '. ' + split(it.text)[0] : ''}` : `בואו לבקר ב${/^ה/.test(meta.name) ? meta.name.slice(1) : meta.name} ב־Curiocity:`;

export function createHost(c) {
  const none = () => ({ cards: {}, ok: {}, inbox: {}, mine: {} });
  let it = null, known = false, d = none(), off = null, showing = null, want = false;
  const net = () => c.net(), uid = () => net().uid, owner = () => c.info()?.owner, own = () => owner() === uid(), fail = e => { console.warn(e); c.toast('הפעולה לא הצליחה. נסו שוב.'); };
  const view = (o, again) => { c.sheet({ ...o, onClose: () => { showing = null; } }); showing = again; }; // מתעדכן חי, אבל לא באמצע כתיבה
  const line = t => el('p', { className: 'note-line', textContent: t }), visit = u => window.open(u, '_blank', 'noopener,noreferrer'), who = () => it?.title || 'בעל הבית';
  const meets = () => !!d.ok[owner()], fresh = () => Object.values(d.inbox).filter(t => t.ask && !t.answer).length, home = { label: 'לדף הבית', keep: true, run: () => page() };
  const news = () => Math.max(0, ...Object.values(d.inbox).map(t => t.ask?.t || 0), ...Object.values(d.mine).map(t => t.answer?.t || 0));
  const sure = (title, text, run, again) => c.sheet({ title, text, actions: [{ label: 'לבטל', main: true, keep: true, run: () => run().then(again).catch(e => { fail(e); again(); }) }, { label: 'להשאיר', keep: true, run: again }] });

  function paint() { // השלט שמתחת לשם הבית
    const b = c.sign, here = c.inHome() && known, n = own() ? fresh() : 0; b.hidden = !here || (!it && !own()); if (b.hidden) return;
    const src = photo(it); b.replaceChildren(...(src ? [el('img', { src, alt: '' })] : []), el('span', { textContent: !own() ? 'להכיר את ' + it.title : it ? 'הדף שלי' : 'להציג את עצמי כאן' }), ...(n ? [el('b', { textContent: n === 1 ? 'בקשה חדשה' : n + ' בקשות' })] : []));
  }
  function watch() {
    if (off) return; let told = c.seen();
    off = net().watchHealing((k, v) => { d[k] = v || {}; paint(); showing?.(); if (k === 'ok' && want && meets()) { want = false; setTimeout(() => own() || ask(), 900); } const t = news(); if (t > told) { told = t; if (!showing) setTimeout(() => !showing && off && c.toast(own() ? 'יש בקשה חדשה לפגישה. היא מחכה ב"הדף שלי".' : 'יש תשובה לבקשת הפגישה שלכם.'), 4600); } }, () => {});
  }

  /* ---------- הדף ---------- */
  function page() {
    if (!it) return own() ? edit() : c.closeSheet(); c.saw(news());
    const body = el('div', {}, portrait(it)), link = https(it.url), acts = [], n = fresh(), all = Object.keys(d.inbox).length;
    if (own()) {
      acts.push({ label: 'לשלוח הזמנה לבית שלי', main: !n, keep: true, run: c.invite }, { label: 'להזמין לפגישה במועד מסוים', keep: true, run: meetInvite });
      if (all) acts.unshift({ label: n ? `בקשות לפגישה (${n} חדשות)` : 'הפגישות שלי', main: !!n, keep: true, run: inbox });
      acts.push({ label: 'לערוך את הדף', keep: true, run: edit }); if (!net().account().google) { body.append(line('הבית שמור בדפדפן הזה בלבד. כניסה עם Google שומרת לכם אותו גם ממכשיר אחר.')); acts.push(c.google()); }
    } else {
      if (d.mine[owner()]) acts.push({ label: 'לפגישה שלי', main: true, keep: true, run: meeting }); else if (meets()) acts.push({ label: 'לבקש פגישה', main: true, keep: true, run: ask });
      const when = d.cards[owner()]?.about; if (meets() && when && when !== OPEN) body.append(line('מתי נוח להיפגש: ' + when));
    }
    if (link) acts.push({ label: 'לפתוח את ' + site(link), keep: true, run: () => visit(link) });
    view({ title: it.title, body, actions: acts }, page);
  }
  const OPEN = 'אפשר לבקש פגישה';
  function edit() {
    const [tag, about] = split(it?.text), k = d.cards[uid()], f = c.form([{ id: 'name', label: 'השם שלכם', max: 40, value: it?.title || c.name() }, { id: 'tag', label: 'במשפט אחד: מי אתם או מה אתם עושים', max: 90, value: tag }, { id: 'file', label: 'תמונה שלכם', file: true, current: photo(it) }, { id: 'about', label: 'כמה מילים עליכם', max: 1200, long: true, value: about }, { id: 'url', label: 'קישור, לא חובה: אתר, וואטסאפ או יומן פגישות', max: 500, url: true, value: it?.url }, { id: 'meet', label: 'אפשר לבקש ממני פגישה', check: true, off: !!it && !meets() }, { id: 'when', label: 'מתי נוח לכם להיפגש? לא חובה', max: 200, value: k && k.about !== OPEN ? k.about : '' }], 'לשמור ולהציג בבית', async v => {
      if (!v.name) return 'כתבו את השם שלכם'; if (!v.tag && !v.about) return 'כתבו משפט אחד על עצמכם'; const url = https(v.url); if (url === null) return 'הקישור צריך להתחיל ב־https';
      const thumb = v.file ? await shrink(v.file, 560, 60000) : photo(it), o = { id: CARD, place: 'shelf', title: v.name, text: v.tag + (v.about ? '\n\n' + v.about : ''), url, media: false, t: Date.now(), ...(thumb ? { thumb } : {}) };
      await net().saveItem('shared', o); it = o; known = true; paint(); let held = false;
      try { if (v.meet) { await net().saveCard({ name: v.name, field: v.tag.slice(0, 60) || 'פגישות', about: v.when || OPEN, t: Date.now() }); await net().approveHealer(uid(), true); } else if (meets()) await net().dropCard(uid()); } catch (e) { console.warn(e); held = true; }
      setTimeout(() => { page(); if (held) c.toast('הדף נשמר. בקשות לפגישה ייפתחו אחרי עדכון הכללים ב־Firebase.'); }); return '';
    });
    c.sheet({ title: it ? 'לערוך את הדף שלי' : 'הבית כדף שלי', body: el('div', {}, line('כל מי שמקבל קישור לבית יראה את הדף הזה עוד לפני שהוא נכנס.'), f) });
  }
  // הזמנה עם מועד: המועד נכתב בהודעה עצמה, והקישור מוביל ישר לבית
  function meetInvite() { c.sheet({ title: 'להזמין לפגישה אצלי', body: c.form([{ id: 'when', label: 'מתי? יום, תאריך ושעה', max: 80 }, { id: 'text', label: 'על מה ניפגש? לא חובה', max: 200 }], 'להכין את ההזמנה', async v => { if (!v.when) return 'כתבו מתי נפגשים'; setTimeout(() => c.share({ title: 'הזמנה לפגישה', card: v.when, text: `הזמנה לפגישה בבית של ${it?.title || c.name()} ב־Curiocity.\nמתי: ${v.when}${v.text ? '\n' + v.text : ''}\nהכניסה לבית:`, note: 'המועד כתוב בהודעה. בשעה שקבעתם פשוט נכנסים לבית ופותחים מיקרופון.' })); return ''; }) }); }

  /* ---------- הצד של האורח ---------- */
  function ask() {
    const when = d.cards[owner()]?.about; c.sheet({ title: 'פגישה עם ' + who(), body: el('div', {}, ...(when && when !== OPEN ? [line('מתי נוח להיפגש: ' + when)] : []), line(SECRET), c.form([{ id: 'when', label: 'מתי נוח לכם?', max: 120 }, { id: 'back', label: 'איך לחזור אליכם? טלפון או מייל', max: 120 }, { id: 'text', label: 'על מה תרצו לדבר? לא חובה', max: 400, long: true }], 'לשלוח את הבקשה', async v => {
      if (!v.when) return 'כתבו מתי נוח לכם'; if (!v.back) return 'כתבו טלפון או מייל'; const o = { name: c.name(), when: v.when, back: v.back, ...(v.text ? { text: v.text } : {}), t: Date.now() }, h = owner(); await net().askHealer(h, o); d.mine = { ...d.mine, [h]: d.mine[h] || { ask: o } }; setTimeout(meeting); return '';
    })) });
  }
  const join = (a, main) => [...(https(a?.zoom) ? [{ label: 'להצטרף לשיחת הווידאו', main, keep: true, run: () => visit(https(a.zoom)) }] : []), ...(a?.room ? [{ label: 'להיכנס לחדר הפרטי שלנו', main: main && !https(a.zoom), run: () => c.enter(a.room) }] : [])];
  const where = a => a.zoom || a.room ? '' : 'נפגשים כאן, בבית.';
  function meeting() {
    const h = owner(), t = d.mine[h], a = t?.answer; if (!t) return page();
    view({ title: 'הפגישה עם ' + who(), text: a ? [a.when, where(a), a.note].filter(Boolean).join('\n') : 'הבקשה נשלחה. התשובה תופיע כאן, בבית הזה, מאותו דפדפן.\nביקשתם: ' + t.ask?.when, actions: [...join(a, true), { label: a ? 'לבטל את הפגישה' : 'לבטל את הבקשה', keep: true, run: () => sure('לבטל?', 'הבקשה והתשובה יימחקו אצל שניכם.', () => net().dropTalk(h, uid()), page) }, home] }, meeting);
  }

  /* ---------- הצד של בעל הבית ---------- */
  function inbox() {
    const l = Object.entries(d.inbox).filter(([, t]) => t.ask).sort((a, b) => !!a[1].answer - !!b[1].answer || b[1].ask.t - a[1].ask.t); if (!l.length) return page();
    view({ title: 'הפגישות שלי', body: el('ul', { className: 'rows' }, ...l.map(([id, t]) => el('li', {}, el('span', {}, el('b', { textContent: t.ask.name }), el('small', { textContent: t.answer ? 'נקבע: ' + t.answer.when : 'בקשה חדשה: ' + t.ask.when })), el('button', { type: 'button', textContent: 'לפתוח', onclick: () => talk(id) })))), actions: [home] }, inbox);
  }
  function talk(id) {
    const t = d.inbox[id], a = t?.answer; if (!t?.ask) return inbox();
    view({ title: t.ask.name, text: [a ? 'נקבע: ' + a.when : 'נוח: ' + t.ask.when, a && where(a), 'ליצירת קשר: ' + t.ask.back, t.ask.text].filter(Boolean).join('\n'), actions: [...join(a, true), { label: a ? 'לשנות את הפגישה' : 'לקבוע פגישה', main: !a, keep: true, run: () => answer(id) }, { label: a ? 'לבטל את הפגישה' : 'לדחות את הבקשה', keep: true, run: () => sure('לבטל?', 'הבקשה והתשובה יימחקו אצל שניכם.', async () => { if (a?.room) await net().letIn(a.room, id, false); await net().dropTalk(uid(), id); }, inbox) }, { label: 'לכל הפגישות', keep: true, run: inbox }] }, () => talk(id));
  }
  function answer(id) {
    const t = d.inbox[id], old = t?.answer; if (!t?.ask) return inbox();
    c.sheet({ title: 'פגישה עם ' + t.ask.name, body: el('div', {}, line('נפגשים כאן בבית. אפשר להוסיף חדר פרטי או קישור לשיחת וידאו.'), c.form([{ id: 'when', label: 'מתי נפגשים? יום, תאריך ושעה', max: 80, value: old?.when }, ...(old?.room ? [] : [{ id: 'room', label: 'לפתוח לשנינו חדר פרטי בכפר', check: true, off: true }]), { id: 'zoom', label: 'קישור לזום או לשיחת וידאו, לא חובה', max: 500, url: true, value: old?.zoom }, { id: 'note', label: 'הודעה קצרה, לא חובה', max: 300, long: true, value: old?.note }], 'לשלוח תשובה', async v => {
      if (!v.when) return 'כתבו מתי נפגשים'; const zoom = https(v.zoom); if (zoom === null) return 'הקישור צריך להתחיל ב־https'; let room = old?.room; if (!room && v.room) { room = c.rand(24); await net().privateRoom(room, id, c.roomName); }
      await net().answerTalk(id, { when: v.when, ...(zoom ? { zoom } : {}), ...(room ? { room } : {}), ...(v.note ? { note: v.note } : {}), t: Date.now() }); setTimeout(() => talk(id)); return '';
    })) });
  }
  return {
    open: () => page(), paint, watch, get card() { return it; }, get data() { return d; },
    setCard(o) { it = o || null; known = true; paint(); showing?.(); },
    meet() { want = true; if (meets()) { want = false; ask(); } }, meetInvite,
    async nudge() { const h = (await net().profile()).home; if (h && await net().waiting(h, c.seen())) c.toast('מחכה לכם בקשה לפגישה, בבית שלכם.'); }, // בכפר: להזכיר לבעל הבית שיש בקשה
    reset() { off?.(); off = null; it = null; known = want = false; d = none(); showing = null; c.sign.hidden = true; }
  };
}
// מסך ההזמנה: מי שפותח קישור לבית רואה קודם את מי שגר בו
export function landing({ box, poster, view, name, enter, other }) {
  const { meta, card, meets, mine } = view; if (!rooms[meta?.scene]?.home) return false;
  poster.style.backgroundImage = `url(assets/outside/${/^(hut|pavilion|stilts|lodge)$/.test(meta.out) ? meta.out : meta.scene}.webp)`; poster.classList.add('home');
  const go = el('button', { type: 'button', className: 'main', textContent: mine ? 'להיכנס לבית שלי' : 'להיכנס לבית', onclick: () => enter(false) }), acts = el('div', { className: 'acts' }, go), link = https(card?.url);
  if (meets && !mine) acts.append(el('button', { type: 'button', textContent: 'לבקש פגישה', onclick: () => enter(true) })); if (link) acts.append(el('a', { href: link, target: '_blank', rel: 'noopener noreferrer', textContent: 'לפתוח את ' + site(link) }));
  box.replaceChildren(el('b', { className: 'plate', textContent: meta.name }), ...(card ? [portrait(card, true)] : [el('p', { className: 'big', textContent: 'הזמינו אתכם לבקר בבית. נכנסים, יושבים ומדברים בקול.' })]), acts, ...(name ? [el('p', { className: 'fine' }, `נכנסים בשם ${name}. `, el('button', { type: 'button', textContent: 'להחליף שם או דמות', onclick: other }))] : []), el('p', { className: 'fine', textContent: 'לבני 18 ומעלה. השיחות אינן מוקלטות.' })); return true;
}
