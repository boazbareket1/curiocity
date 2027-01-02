// לוח המודעות: תתי-לוחות שכל הכפר רואה, ולוח הצעות שרק השולח ומנהל הכפר רואים.
import { boards, ways } from '../data/boards.js';
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const day = t => new Date(t).toLocaleDateString('he-IL', { day: 'numeric', month: 'long' });
export const digits = s => { const d = s.replace(/\D/g, '').replace(/^00/, ''); return d.startsWith('0') ? '972' + d.slice(1) : d; };
const reach = o => ({ whatsapp: 'https://wa.me/' + digits(o.detail || ''), phone: 'tel:+' + digits(o.detail || ''), mail: 'mailto:' + encodeURIComponent(o.detail || '').replace(/%40/g, '@'), facebook: /^https:\/\/([\w-]+\.)*(facebook|fb)\.com\//.test(o.detail || '') ? o.detail : '' })[o.way];
const wrong = (way, d) => ways[way].type === 'tel' ? (/^[+\d][\d\s().-]*$/.test(d) && digits(d).length >= 9 && digits(d).length <= 15 ? '' : 'כתבו מספר טלפון מלא') : way === 'mail' ? (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d) ? '' : 'כתבו כתובת מייל מלאה') : way === 'facebook' && !d ? 'כתבו את השם או את הקישור שלכם בפייסבוק' : '';

export function createBoards(c) {
  let posts = {}, showing = null, off = null, ready = true;
  const list = k => Object.values(posts[k] || {}).sort((a, b) => b.t - a.t), fail = e => { console.warn(e); c.toast('הפעולה לא הצליחה. נסו שוב.'); };
  const all = { label: 'לכל הלוחות', keep: true, run: () => home() };
  const nav = k => boards[k].at ? [] : [all]; // לוח שתלוי במבנה לא מוביל ללוח שליד השער
  const note = (k, text, who, ...more) => { const p = el('p'); c.linkify(p, text); const li = el('li', {}, p, el('small', { textContent: who }), ...more); li.style.background = boards[k].color; return li; };
  const remove = (run, back) => el('button', { type: 'button', textContent: 'להסיר', onclick: () => c.sheet({ title: 'להסיר מהלוח?', text: 'אי אפשר לשחזר אחרי ההסרה.', actions: [{ label: 'להסיר', main: true, keep: true, run: () => run().then(back).catch(e => { fail(e); back(); }) }, { label: 'להשאיר', keep: true, run: back }] }) });

  const watch = () => { off ||= c.net().watchBoard(v => { ready = true; posts = v; showing?.(); }, () => { ready = false; showing?.(); }); };
  function open(k) { watch(); k ? board(k) : home(); }
  const view = (o, again) => { c.sheet({ ...o, onClose: () => { showing = null; } }); showing = again; }; // מתעדכן כשמישהו תולה משהו, אבל לא באמצע כתיבה
  function home() {
    const tiles = Object.entries(boards).filter(([, b]) => !b.at).map(([k, b]) => { const n = list(k).length, t = el('button', { type: 'button', onclick: () => b.inbox ? ideas() : board(k) }, el('b', { textContent: b.name }), el('span', { textContent: b.hint }), ...(n ? [el('small', { textContent: n === 1 ? 'מודעה אחת' : n + ' מודעות' })] : [])); t.style.background = b.color; return t; });
    view({ title: 'לוח המודעות', body: el('div', { className: 'boards' }, ...tiles) }, home);
  }
  const closed = (k, again) => view({ title: boards[k].name, text: 'הלוח ייפתח אחרי עדכון הכללים ב־Firebase.', actions: nav(k) }, again);
  function board(k) {
    const b = boards[k], net = c.net(), owner = c.info()?.owner === net.uid, back = () => board(k); if (!ready) return closed(k, back);
    const ul = el('ul', { className: 'pins' }, ...list(k).map(o => note(k, o.text, o.byName + ', ' + day(o.t), ...(o.by === net.uid || owner ? [remove(() => net.removePost(k, o.id), back)] : []))));
    view({ title: b.name, ...(ul.children.length ? { body: ul } : { text: b.empty }), actions: [{ label: 'לתלות מודעה', main: true, keep: true, run: () => write(k) }, ...nav(k)] }, back);
  }
  const write = k => c.sheet({ title: boards[k].name, body: c.form([{ id: 'text', label: boards[k].ask, max: 500, long: true }], 'לתלות בלוח', async v => {
    if (!v.text) return 'כתבו משהו קודם'; const net = c.net(), id = 'b' + c.rand(12); await net.addPost(k, { id, text: v.text, by: net.uid, byName: c.name(), t: Date.now() }); setTimeout(() => board(k)); return '';
  }) });

  /* ---------- הצעות לשיפור הכפר ---------- */
  const idea = (o, by, back) => {
    const url = o.talk && reach(o), how = !o.talk ? 'בלי המשך שיחה' : `רוצים לדבר: ${ways[o.way]?.name || ''}`, parts = [how, ...(o.talk && o.detail ? [', ', el('bdi', { textContent: o.detail })] : [])];
    return note('ideas', o.text, o.name + ', ' + day(o.t), url ? el('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, el('span', {}, ...parts)) : el('small', {}, ...parts), remove(() => c.net().removeIdea(by, o.id), back));
  };
  const flat = m => Object.entries(m || {}).flatMap(([by, l]) => Object.values(l).map(o => [o, by])).sort((a, b) => b[0].t - a[0].t);
  async function ideas() {
    if (!ready) return closed('ideas', ideas);
    const net = c.net(); let mine = {}, inbox = null; showing = null; try { [mine, inbox] = await Promise.all([net.myIdeas(), net.account().google ? net.allIdeas() : null]); } catch { /* הכללים בשרת עוד לא עודכנו */ }
    if (inbox) { const l = flat(inbox); c.seen(l[0]?.[0].t || 0); return c.sheet({ title: 'ההצעות שהתקבלו', ...(l.length ? { body: el('ul', { className: 'pins' }, ...l.map(([o, by]) => idea(o, by, ideas))) } : { text: 'עוד לא הגיעו הצעות.' }), actions: [all] }); }
    const sent = Object.values(mine || {}).sort((a, b) => b.t - a.t), body = el('div', {}, suggest()); if (sent.length) body.append(el('h3', { textContent: 'ההצעות ששלחתי' }), el('ul', { className: 'pins' }, ...sent.map(o => idea(o, net.uid, ideas))));
    c.sheet({ title: boards.ideas.name, body, actions: [all, { label: 'כניסה למנהל הכפר', keep: true, run: keeper }] });
  }
  function suggest() {
    const f = el('form', { className: 'suggest' }), er = el('p', { className: 'err' }), go = el('button', { className: 'main', textContent: 'לשלוח את ההצעה' }); er.setAttribute('role', 'alert');
    const radios = (name, title, opts) => el('fieldset', {}, el('legend', { textContent: title }), ...opts.map(([v, t]) => el('label', {}, el('input', { type: 'radio', name, value: v }), t)));
    const text = el('textarea', { name: 'text', rows: 4, maxLength: 1000 }), how = radios('way', 'איך נוח לכם לתקשר?', Object.entries(ways).map(([k, w]) => [k, w.name])), ask = el('span'), detail = el('input', { name: 'detail', maxLength: 120 }), line = el('label', {}, ask, detail); how.hidden = line.hidden = true;
    f.append(el('label', {}, 'מה כדאי לשפר או להוסיף בכפר?', text), radios('talk', 'רוצים לדבר על זה עם בועז?', [['yes', 'כן, אשמח'], ['no', 'לא, רק להציע']]), how, line, el('p', { className: 'note-line', textContent: 'ההצעה ופרטי הקשר מגיעים לבועז בלבד. חברים אחרים לא רואים אותם.' }), er, go);
    const way = () => f.elements.way.value, talk = () => f.elements.talk.value;
    f.onchange = () => { how.hidden = talk() !== 'yes'; const w = ways[way()]; line.hidden = how.hidden || !w; if (w) { ask.textContent = w.ask; detail.type = w.type; detail.dir = w.type === 'text' ? 'auto' : 'ltr'; } };
    f.oninput = () => { er.textContent = ''; }; f.noValidate = true; f.onsubmit = async e => {
      e.preventDefault(); const t = text.value.trim(), d = detail.value.trim(), yes = talk() === 'yes';
      er.textContent = !t ? 'כתבו את ההצעה קודם' : !talk() ? 'בחרו אם תרצו לדבר על זה' : yes && !way() ? 'בחרו איך נוח לכם לתקשר' : yes ? wrong(way(), d) : ''; if (er.textContent) return;
      go.disabled = true; try { await c.net().sendIdea({ id: 's' + c.rand(12), text: t, name: c.name(), talk: yes, t: Date.now(), ...(yes ? { way: way(), detail: d } : {}) }); c.sheet({ title: 'תודה', text: yes ? 'ההצעה בדרך לבועז, עם הדרך שבחרתם לתקשר.' : 'ההצעה בדרך לבועז.', actions: [all] }); }
      catch (x) { console.warn(x); er.textContent = 'ההצעה לא נשלחה. נסו שוב בעוד רגע.'; } go.disabled = false;
    };
    return f;
  }
  function keeper() {
    const net = c.net(), no = () => c.sheet({ title: 'כניסה למנהל הכפר', text: 'החשבון הזה לא מוגדר כמנהל הכפר. אם זה הכפר שלכם, בדקו שהכללים המעודכנים פורסמו ב־Firebase.', actions: [all] });
    if (net.account().google) return no();
    c.sheet({ title: 'כניסה למנהל הכפר', text: 'מנהל הכפר קורא כאן את ההצעות, אחרי כניסה עם חשבון Google שלו. כדאי להתחבר מהמכשיר שבו פתחתם את הכפר, כדי שהבעלות עליו תישמר בחשבון.', actions: [{ label: 'להתחבר עם Google', main: true, keep: true, run: () => net.google().then(async r => r === 'switched' ? location.reload() : await net.allIdeas() ? ideas() : no()).catch(e => { if (/popup-closed|cancelled/.test(e.code)) return; console.warn(e); c.toast(e.code === 'auth/operation-not-allowed' ? 'כניסה עם Google עוד לא הופעלה באתר.' : 'החיבור ל־Google לא הצליח. נסו שוב.'); }) }, all] });
  }
  async function news(since) { // מודיע למנהל הכפר בכניסה שהגיעו הצעות חדשות
    const net = c.net(); if (!net.account().google) return; const n = flat(await net.allIdeas()).filter(([o]) => o.t > since).length; if (n) setTimeout(() => c.toast(n === 1 ? 'הצעה חדשה אחת מחכה בלוח המודעות.' : n + ' הצעות חדשות מחכות בלוח המודעות.'), 4500);
  }
  return { open, news, reset() { off?.(); off = null; posts = {}; ready = true; } };
}
