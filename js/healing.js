// מרחב הטיפולים: כרטיסי מטפלים שמנהל הכפר מאשר, בקשות לפגישה שרק שני הצדדים קוראים, וחדר טיפול שרק שניהם נכנסים אליו.
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const CARE = 'המטפלים אחראים להכשרה ולטיפול שלהם, והכפר אינו בודק אותם. במצוקה דחופה פונים לער״ן, טלפון 1201, או למוקד 101.';
const SECRET = 'רק אתם והמטפל רואים את הבקשה בכפר. היא נשמרת במסד הנתונים של האתר, ומנהל האתר יכול טכנית לגשת אליו, לכן אל תכתבו פרטים רפואיים.';

export function createHealing(c) {
  let d = { cards: {}, ok: {}, inbox: {}, mine: {} }, off = null, ready = true, showing = null, village = null;
  const net = () => c.net(), uid = () => net().uid, owner = () => c.info()?.owner === uid(), fail = e => { console.warn(e); c.toast('הפעולה לא הצליחה. נסו שוב.'); };
  const view = (o, again) => { c.sheet({ ...o, onClose: () => { showing = null; } }); showing = again; }; // מתעדכן חי, אבל לא באמצע כתיבה
  const name = id => d.cards[id]?.name || 'המטפל', healers = () => Object.keys(d.ok).filter(id => d.cards[id]), waiting = () => Object.keys(d.cards).filter(id => !d.ok[id]);
  const back = { label: 'למרחב הטיפולים', keep: true, run: () => home() }, line = t => el('p', { className: 'note-line', textContent: t });
  const row = (title, sub, label, run) => el('li', {}, el('span', {}, el('b', { textContent: title }), el('small', { textContent: sub })), el('button', { type: 'button', textContent: label, onclick: run }));
  const visit = u => window.open(u, '_blank', 'noopener,noreferrer');
  const https = v => { if (!v) return ''; try { const u = new URL(v); return u.protocol === 'https:' ? u.href : null; } catch { return null; } };
  const sure = (title, text, label, run, again) => c.sheet({ title, text, actions: [{ label, main: true, keep: true, run: () => run().then(again).catch(e => { fail(e); again(); }) }, { label: 'להשאיר', keep: true, run: again }] });
  const news = () => Math.max(0, ...Object.values(d.inbox).map(t => t.ask?.t || 0), ...Object.values(d.mine).map(t => t.answer?.t || 0));

  // ההאזנה מתחילה בכניסה לכפר, כדי להודיע שיש חדש. ההודעה כללית בכוונה: אולי מישהו מציץ במסך.
  function watch() {
    if (off) return; village = c.house(); let told = c.seen();
    off = net().watchHealing((k, v) => { d[k] = v || {}; showing?.(); const t = news(); if (t > told) { told = t; if (!showing) setTimeout(() => !showing && off && c.toast('יש עדכון בשבילכם במרחב הטיפולים.'), 4600); } }, () => { ready = false; showing?.(); });
  }
  function home() {
    if (!ready) return view({ title: 'מרחב הטיפולים', text: 'מרחב הטיפולים ייפתח אחרי עדכון הכללים ב־Firebase.' }, home);
    c.saw(news()); const body = el('div'), list = healers().filter(id => id !== uid()), mine = Object.entries(d.mine), n = Object.values(d.inbox).filter(t => t.ask && !t.answer).length, all = Object.keys(d.inbox).length, w = waiting().length;
    if (mine.length) body.append(el('h3', { textContent: 'הפגישות שלי' }), el('ul', { className: 'rows' }, ...mine.map(([id, t]) => row(name(id), t.answer ? t.answer.when : 'הבקשה נשלחה ומחכה לתשובה', 'לפתוח', () => meeting(id)))));
    if (list.length) body.append(el('h3', { textContent: 'מטפלים ומטפלות' }), el('ul', { className: 'rows' }, ...list.map(id => row(d.cards[id].name, d.cards[id].field, 'להכיר', () => healer(id)))));
    else body.append(el('p', { className: 'big', textContent: 'עוד אין כאן מטפלים. מטפלים ומטפלות מוזמנים להציג את עצמם.' }));
    body.append(line(CARE));
    view({ title: 'מרחב הטיפולים', body, actions: [
      ...(all ? [{ label: n ? `בקשות שקיבלתי (${n} חדשות)` : 'הפגישות עם המטופלים שלי', main: !!n, keep: true, run: inbox }] : []),
      ...(owner() && w ? [{ label: `כרטיסים שמחכים לאישור שלי (${w})`, main: !n, keep: true, run: approve }] : []),
      { label: d.cards[uid()] ? 'הכרטיס שלי' : 'אני מטפל או מטפלת', keep: true, run: card }] }, home);
  }

  /* ---------- הצד של המטופל ---------- */
  function healer(id) {
    const k = d.cards[id]; if (!k || !d.ok[id]) return home(); const body = el('div', {}, el('p', { className: 'big', textContent: k.about }), line(CARE));
    view({ title: k.name + ', ' + k.field, body, actions: [d.mine[id] ? { label: 'לפגישה שלי', main: true, keep: true, run: () => meeting(id) } : { label: 'לבקש פגישה', main: true, keep: true, run: () => ask(id) }, ...(https(k.link) ? [{ label: `לקבוע ביומן הפגישות (${host(k.link)})`, keep: true, run: () => visit(https(k.link)) }] : []), back] }, () => healer(id));
  }
  function ask(id) {
    const f = c.form([{ id: 'when', label: 'מתי נוח לכם?', max: 120 }, { id: 'back', label: 'איך לחזור אליכם? טלפון או מייל', max: 120 }, { id: 'text', label: 'כמה מילים, לא חובה', max: 400, long: true }], 'לשלוח את הבקשה', async v => {
      if (!v.when) return 'כתבו מתי נוח לכם'; if (!v.back) return 'כתבו טלפון או מייל'; const o = { name: c.name(), when: v.when, back: v.back, ...(v.text ? { text: v.text } : {}), t: Date.now() }; await net().askHealer(id, o); d.mine = { ...d.mine, [id]: d.mine[id] || { ask: o } }; setTimeout(() => meeting(id)); return '';
    });
    c.sheet({ title: 'פגישה עם ' + name(id), body: el('div', {}, line(SECRET), f) });
  }
  function meeting(id) {
    const t = d.mine[id], again = () => meeting(id); if (!t) return home(); const a = t.answer, acts = [];
    if (a?.zoom && https(a.zoom)) acts.push({ label: 'להצטרף לזום', main: true, keep: true, run: () => visit(https(a.zoom)) }); if (a?.room) acts.push({ label: 'להיכנס לחדר הטיפול בכפר', main: !acts.length, run: () => c.go(a.room) });
    view({ title: 'הפגישה עם ' + name(id), text: a ? [a.when, a.note].filter(Boolean).join('\n') : 'הבקשה נשלחה ומחכה לתשובה. כשתגיע תשובה היא תופיע כאן, מאותו דפדפן.\n' + 'ביקשתם: ' + t.ask?.when, actions: [...acts, { label: a ? 'לבטל את הפגישה' : 'לבטל את הבקשה', keep: true, run: () => sure('לבטל?', 'הבקשה והתשובה יימחקו אצל שניכם.', 'לבטל', () => net().dropTalk(id, uid()), home) }, back] }, again);
  }

  /* ---------- הצד של המטפל ---------- */
  function card() {
    const k = d.cards[uid()], edit = () => {
      const f = c.form([{ id: 'name', label: 'השם שיופיע בכרטיס', max: 40, value: k?.name || c.name() }, { id: 'field', label: 'תחום הטיפול', max: 60, value: k?.field }, { id: 'about', label: 'כמה מילים עליכם ועל ההכשרה', max: 500, long: true, value: k?.about }, { id: 'link', label: 'קישור ליומן הפגישות שלכם, לא חובה', max: 300, url: true, value: k?.link }], owner() ? 'לשמור ולהציג בכפר' : 'לשלוח לאישור מנהל הכפר', async v => {
        if (!v.name || !v.field || !v.about) return 'מלאו שם, תחום וכמה מילים'; const link = https(v.link); if (link === null) return 'הקישור צריך להתחיל ב־https';
        await net().saveCard({ name: v.name, field: v.field, about: v.about, ...(link ? { link } : {}), t: Date.now() }); if (owner()) await net().approveHealer(uid(), true); setTimeout(card); return '';
      }); c.sheet({ title: 'הכרטיס שלי', body: el('div', {}, line(k && d.ok[uid()] && !owner() ? 'אחרי שינוי הכרטיס מחכה שוב לאישור.' : 'הכרטיס גלוי לכל מי שנכנס לכפר.'), f) }); };
    if (!k) return edit();
    view({ title: 'הכרטיס שלי', body: el('div', {}, el('p', { className: 'big', textContent: `${k.name}, ${k.field}\n${k.about}` }), line(d.ok[uid()] ? 'הכרטיס מוצג במרחב הטיפולים.' : 'הכרטיס מחכה לאישור של מנהל הכפר.'), ...(net().account().google ? [] : [line('הבקשות נפתחות רק מהדפדפן הזה. כניסה עם Google שומרת לכם גישה גם ממכשיר אחר.')])), actions: [...(net().account().google ? [] : [c.google()]), { label: 'לערוך', keep: true, run: edit }, { label: 'להסיר את הכרטיס', keep: true, run: () => sure('להסיר את הכרטיס?', 'הכרטיס לא יופיע יותר בכפר. פגישות שכבר נקבעו נשארות.', 'להסיר', () => net().dropCard(uid()), home) }, back] }, card);
  }
  function inbox() {
    const l = Object.entries(d.inbox).sort((a, b) => !!a[1].answer - !!b[1].answer || (b[1].ask?.t || 0) - (a[1].ask?.t || 0)); if (!l.length) return home();
    view({ title: 'הפגישות עם המטופלים שלי', body: el('ul', { className: 'rows' }, ...l.map(([id, t]) => row(t.ask?.name || '', t.answer ? t.answer.when : 'בקשה חדשה: ' + (t.ask?.when || ''), 'לפתוח', () => talk(id)))), actions: [back] }, inbox);
  }
  function talk(id) {
    const t = d.inbox[id]; if (!t?.ask) return inbox(); const a = t.answer, acts = [];
    if (a?.zoom && https(a.zoom)) acts.push({ label: 'להצטרף לזום', main: true, keep: true, run: () => visit(https(a.zoom)) }); if (a?.room) acts.push({ label: 'להיכנס לחדר הטיפול בכפר', main: !acts.length, run: () => c.go(a.room) });
    view({ title: t.ask.name, text: [a ? 'נקבע: ' + a.when : 'נוח: ' + t.ask.when, 'ליצירת קשר: ' + t.ask.back, t.ask.text].filter(Boolean).join('\n'), actions: [...acts, { label: a ? 'לשנות את הפגישה' : 'לקבוע פגישה', main: !a, keep: true, run: () => answer(id) }, { label: a ? 'לבטל את הפגישה' : 'לדחות את הבקשה', keep: true, run: () => sure('לבטל?', 'הבקשה והתשובה יימחקו אצל שניכם, וחדר הטיפול ייסגר בפני המטופל.', 'לבטל', async () => { if (a?.room) await net().letIn(a.room, id, false); await net().dropTalk(uid(), id); }, inbox) }, { label: 'לכל הפגישות', keep: true, run: inbox }] }, () => talk(id));
  }
  function answer(id) {
    const old = d.inbox[id]?.answer, f = c.form([{ id: 'when', label: 'מתי נפגשים? יום, תאריך ושעה', max: 80, value: old?.when }, { id: 'zoom', label: 'קישור לפגישת הזום, לא חובה', max: 500, url: true, value: old?.zoom }, { id: 'note', label: 'הודעה קצרה, לא חובה', max: 300, long: true, value: old?.note }, ...(old?.room ? [] : [{ id: 'room', label: 'לפתוח לשנינו גם חדר טיפול פרטי בכפר', check: true }])], 'לשלוח למטופל', async v => {
      if (!v.when) return 'כתבו מתי נפגשים'; const zoom = https(v.zoom); if (zoom === null) return 'קישור הזום צריך להתחיל ב־https'; let room = old?.room; if (!room && v.room) { room = c.rand(24); await net().privateRoom(room, id); } if (!zoom && !room) return 'הוסיפו קישור לזום, או סמנו חדר טיפול בכפר';
      await net().answerTalk(id, { when: v.when, ...(zoom ? { zoom } : {}), ...(room ? { room } : {}), ...(v.note ? { note: v.note } : {}), t: Date.now() }); setTimeout(() => talk(id)); return '';
    }), zoom = el('p', { className: 'note-line' }, el('a', { href: 'https://zoom.us/meeting/schedule', target: '_blank', rel: 'noopener noreferrer', textContent: 'ליצור פגישה בחשבון הזום שלכם' }), ' ואז להדביק כאן את הקישור שלה.');
    c.sheet({ title: 'פגישה עם ' + d.inbox[id].ask.name, body: el('div', {}, zoom, f) });
  }

  /* ---------- מנהל הכפר ---------- */
  function approve() {
    const l = waiting(); if (!l.length) return home(); const ul = el('ul', { className: 'pins' }, ...l.map(id => { const k = d.cards[id]; return el('li', {}, el('p', { textContent: `${k.name}, ${k.field}\n${k.about}` }), ...(k.link ? [el('small', { textContent: 'קישור ליומן: ' + k.link, dir: 'auto' })] : []), el('button', { type: 'button', textContent: 'לאשר', onclick: () => net().approveHealer(id, true).catch(fail) }), el('button', { type: 'button', textContent: 'לדחות', onclick: () => net().dropCard(id).catch(fail) })); }));
    view({ title: 'מחכים לאישור', body: el('div', {}, line('אישור מציג את הכרטיס לכל מי שנכנס לכפר. כדאי להכיר את המטפל ואת ההכשרה שלו לפני כן.'), ul), actions: [back] }, approve);
  }
  return { open() { watch(); home(); }, watch, reset() { off?.(); off = null; d = { cards: {}, ok: {}, inbox: {}, mine: {} }; ready = true; showing = null; } };
}
