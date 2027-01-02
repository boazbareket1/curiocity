// שוק הכפר: שמונה דוכנים. כל אחד יכול לפתוח דוכן ולהניח בו דברים לשיתוף, למכירה, או קישור לכלי.
import { KINDS, STALLS, ROOMY, examples } from '../data/market.js';
import { icons } from './art.js'; import { digits } from './boards.js'; import { safe, shrink } from './media.js';
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const host = u => { try { return '\u2066' + new URL(u).hostname.replace(/^www\./, '') + '\u2069'; } catch { return ''; } };
const shekels = n => '\u2066₪' + Number(n).toLocaleString('he-IL', { maximumFractionDigits: 2 }) + '\u2069';
const KEYS = STALLS.map((_, i) => 's' + i), line = t => el('p', { className: 'note-line', textContent: t });
const SEEN = 'כל מי שנכנס לכפר הזה יכול לראות אותם, אחרי לחיצה על ״ליצור קשר״.';

export function createMarket(c) {
  let d = { stalls: {}, items: {}, reports: {} }, off = null, ready = true, showing = null, pics = {}, told = false;
  const net = () => c.net(), uid = () => net().uid, boss = () => c.info()?.owner === uid(), fail = e => { console.warn(e); c.toast('הפעולה לא הצליחה. נסו שוב.'); };
  const view = (o, again) => { c.sheet({ ...o, onClose: () => { showing = null; } }); showing = again; }; // מתעדכן חי, אבל לא באמצע כתיבה
  const empty = () => !Object.keys(d.stalls).length, sample = s => empty() && !!examples[s];
  const stallOf = s => d.stalls[s] || (sample(s) ? examples[s].stall : null), mine = () => KEYS.find(s => d.stalls[s]?.by === uid());
  const goods = s => sample(s) ? examples[s].items : d.stalls[s] ? Object.values(d.items[s] || {}).sort((a, b) => b.t - a.t) : [];
  const flags = (s, o) => Object.values(d.reports[s]?.[o.id] || {}).filter(t => t === o.t).length; // דיווח שייך לפריט שהיה שם כשדיווחו
  const allFlags = () => KEYS.flatMap(s => goods(s).filter(o => flags(s, o)));
  const awning = (s, ...kids) => { const e = el('div', { className: 'awning' }, ...kids); e.style.setProperty('--cloth', STALLS[+s[1]][1]); return e; };
  const kind = k => { const e = el('span', { className: 'kind' }); e.innerHTML = icons[KINDS[k].icon]; e.append(KINDS[k].name); e.style.background = KINDS[k].color; return e; };
  const all = { label: 'לכל השוק', keep: true, run: () => browse() };
  const sure = (title, text, label, run, again) => c.sheet({ title, text, actions: [{ label, main: true, keep: true, run: () => run().then(again).catch(e => { fail(e); again(); }) }, { label: 'להשאיר', keep: true, run: again }] });

  async function picture(s, o, box) { // התמונות נטענות רק כשפותחים דוכן
    if (!o.pic) return; const k = s + o.id + o.pic; try { const src = await (pics[k] ||= net().goodPic(s, o.id)); if (/^data:image\/(webp|jpeg|png);base64,/.test(src || '')) box.replaceChildren(Object.assign(new Image(), { src, alt: '' })); } catch (e) { delete pics[k]; console.warn(e); }
  }
  function good(s, o, where) {
    const box = el('span', { className: 'pic' }); box.innerHTML = icons[KINDS[o.kind].icon]; box.style.background = KINDS[o.kind].color; picture(s, o, box); const n = flags(s, o);
    return el('li', {}, el('button', { type: 'button', onclick: () => item(s, o.id, where) }, box, el('span', { className: 'words' }, el('b', { textContent: o.name }), ...(o.price ? [el('strong', { textContent: shekels(o.price) })] : []), ...(o.about ? [el('span', { className: 'about', textContent: o.about })] : []), el('small', {}, kind(o.kind), ...(where ? [stallOf(s).name] : []), ...(sample(s) ? ['דוגמה'] : []), ...(n ? [el('em', { textContent: n === 1 ? 'דיווח אחד' : n + ' דיווחים' })] : [])))));
  }

  /* ---------- מה רואים בשוק ---------- */
  function paint() { // השלטים על הדוכנים, ומה מונח על הדלפק
    document.querySelectorAll('.spot.stall').forEach((b, i) => {
      const s = KEYS[i], o = stallOf(s), sign = b.querySelector('.hang'); if (!sign) return; sign.textContent = o ? o.name : 'דוכן פנוי'; b.classList.toggle('free', !o); b.setAttribute('aria-label', o ? `הדוכן ${o.name}` : `דוכן פנוי, הדוכן ${STALLS[i][0]}`);
      let row = b.querySelector('.wares'); if (!row) b.append(row = el('span', { className: 'wares' })); row.replaceChildren(...Object.keys(KINDS).filter(k => goods(s).some(x => x.kind === k)).map(k => { const e = el('i'); e.innerHTML = icons[KINDS[k].icon]; e.style.background = KINDS[k].color; return e; }));
    });
  }
  function watch() {
    off ||= net().watchMarket((k, v) => { d[k] = v || {}; paint(); showing?.(); if (boss() && !told && allFlags().length) { told = true; c.toast('יש דיווח על פריט בשוק. הוא מסומן בלוח ״כל השוק״.'); } }, () => { ready = false; showing?.(); }, boss());
  }
  const shut = again => view({ title: 'שוק הכפר', text: 'אפשר יהיה לפתוח דוכנים אחרי עדכון הכללים ב־Firebase.' }, again);

  function stall(s) {
    watch(); const again = () => stall(s); if (!ready) return shut(again);
    const o = stallOf(s), my = mine(); if (!o) return free(s); const own = o.by === uid(), list = goods(s), room = list.length < ROOMY;
    const body = el('div', {}, awning(s, ...(o.about ? [el('p', { textContent: o.about })] : []), el('small', { textContent: sample(s) ? 'דוגמה. היא תיעלם כשייפתח הדוכן הראשון' : own ? 'הדוכן שלכם' : 'הדוכן של ' + o.byName })));
    body.append(list.length ? el('ul', { className: 'goods' }, ...list.map(x => good(s, x))) : el('p', { className: 'big', textContent: own ? 'הדוכן פתוח, והדלפק עוד ריק. מה מניחים ראשון?' : 'הדלפק עוד ריק. כדאי לחזור בקרוב.' }));
    view({ title: o.name, body, actions: [
      ...(own ? [room ? { label: 'להניח משהו בדוכן', main: true, keep: true, run: () => choose(s) } : { label: 'הדלפק מלא. אפשר להסיר פריט ולהניח אחר', keep: true, run() {} }, { label: 'לערוך את פרטי הדוכן', keep: true, run: () => setup(s) }] : []),
      ...(sample(s) ? [{ label: 'לפתוח כאן דוכן משלי', main: true, keep: true, run: () => setup(s) }] : !own && o.by ? [{ label: 'ליצור קשר', main: true, keep: true, run: () => contact(s) }] : []),
      all, ...(!sample(s) && (own || boss()) ? [{ label: own ? 'לסגור את הדוכן' : 'להסיר את הדוכן', keep: true, run: () => sure(own ? 'לסגור את הדוכן?' : 'להסיר את הדוכן?', 'הדוכן וכל מה שמונח בו יימחקו. אי אפשר לשחזר.', own ? 'לסגור' : 'להסיר', () => net().closeStall(s), again) }] : [])] }, again);
  }
  function free(s) {
    const my = mine(), again = () => stall(s);
    view({ title: 'הדוכן ' + STALLS[+s[1]][0], body: el('div', {}, awning(s), el('p', { className: 'big', textContent: 'הדוכן הזה מחכה לך' }), line(my ? 'כבר יש לכם דוכן בשוק, ואפשר להניח בו עד שמונה דברים.' : 'אפשר להניח בו דברים לשיתוף, למכירה, או קישור לכלי שאתם מזמינים לנסות.')),
      actions: [my ? { label: 'לדוכן שלי', main: true, keep: true, run: () => stall(my) } : { label: 'לפתוח כאן דוכן', main: true, keep: true, run: () => setup(s) }, all] }, again);
  }
  function item(s, id, where) {
    const o = goods(s).find(x => x.id === id), back = () => where ? browse(where) : stall(s), again = () => item(s, id, where); if (!o) return back();
    const own = d.stalls[s]?.by === uid(), url = o.kind === 'tool' && safe(o.url), n = flags(s, o), box = el('div', { className: 'media' }); picture(s, o, box);
    const facts = el('p', { className: 'facts' }, kind(o.kind), ...(o.price ? [el('strong', { textContent: shekels(o.price) })] : []));
    const body = el('div', {}, box, facts, ...(o.about ? [el('p', { className: 'big', textContent: o.about })] : []), ...(o.kind === 'sell' ? [line('התשלום והמסירה מתואמים ישירות עם בעל הדוכן, לא דרך האתר.')] : []), ...(url ? [line(`הכפתור פותח אתר אחר בלשונית חדשה: ${host(url)}`)] : []));
    view({ title: o.name, body, actions: [
      ...(url ? [{ label: 'בואו לנסות', main: true, keep: true, run: () => window.open(url, '_blank', 'noopener,noreferrer') }] : []),
      ...(own ? [{ label: 'לערוך', main: !url, keep: true, run: () => write(s, o.kind, { ...o }) }] : sample(s) ? [] : [{ label: 'ליצור קשר', main: !url, keep: true, run: () => contact(s, again) }]),
      { label: where ? 'לכל השוק' : 'לדוכן', keep: true, run: back },
      ...(!sample(s) && (own || boss()) ? [{ label: 'להסיר מהדוכן', keep: true, run: () => sure('להסיר מהדוכן?', 'אי אפשר לשחזר אחרי ההסרה.', 'להסיר', () => net().removeGood(s, id), back) }] : []),
      ...(boss() && n ? [{ label: 'הפריט בסדר, לנקות את הדיווח', keep: true, run: () => net().clearReports(s, id).catch(fail) }] : []),
      ...(!sample(s) && !own && !boss() ? [{ label: 'לדווח לבעל הכפר', keep: true, run: () => net().reportGood(s, id, o.t).then(() => c.toast('תודה. הדיווח הגיע לבעל הכפר.')).catch(fail) }] : [])] }, again);
  }
  async function contact(s, back = () => stall(s)) {
    let t; try { t = await net().stallContact(s); } catch (e) { return fail(e); }
    const o = stallOf(s); if (!o) return stall(s); const num = digits(t || ''), tel = /^[+\d][\d\s().-]*$/.test(t || '') && num.length >= 9 && num.length <= 15, mail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t || ''), link = (href, text) => el('a', { className: 'main', href, target: '_blank', rel: 'noopener noreferrer', textContent: text });
    const body = el('div', { className: 'reach' }, el('p', { className: 'big' }, el('bdi', { textContent: t || `${o.byName} לא השאירו פרטים. אפשר לחפש אותם בכפר.` })), ...(tel ? [link('https://wa.me/' + num, 'לכתוב בוואטסאפ'), link('tel:+' + num, 'להתקשר')] : mail ? [link('mailto:' + encodeURIComponent(t).replace(/%40/g, '@'), 'לכתוב מייל')] : []));
    c.sheet({ title: 'ליצור קשר עם ' + o.byName, body, actions: [{ label: 'חזרה', keep: true, run: back }] });
  }

  /* ---------- כל השוק: סינון וחיפוש ---------- */
  function browse(f = { kind: '', q: '' }) {
    watch(); if (!ready) return shut(() => browse(f)); const ul = el('ul', { className: 'goods' }), none = el('p', { className: 'big' }), chips = el('div', { className: 'chips', role: 'group' }), q = el('input', { type: 'search', value: f.q, maxLength: 40, placeholder: 'לחפש בשוק' });
    chips.setAttribute('aria-label', 'סינון לפי סוג'); q.setAttribute('aria-label', 'לחפש בשוק');
    const fill = () => { // ממלאים רק את הרשימה, כדי שהחיפוש לא ייקטע כשמשהו מתעדכן
      const w = f.q.trim().toLowerCase(), l = KEYS.flatMap(s => goods(s).map(o => [s, o])).filter(([s, o]) => (!f.kind || o.kind === f.kind) && (!w || [o.name, o.about, stallOf(s).name].join(' ').toLowerCase().includes(w))).sort((a, b) => flags(...b) - flags(...a) || (b[1].t || 0) - (a[1].t || 0));
      ul.replaceChildren(...l.map(([s, o]) => good(s, o, f))); ul.hidden = !l.length; none.hidden = !!l.length; none.textContent = w || f.kind ? 'לא מצאנו דבר כזה בשוק. אפשר לנסות מילה אחרת או סוג אחר.' : 'הדלפקים עוד ריקים. אולי אתם תהיו הראשונים?'; chips.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.value === f.kind));
    };
    for (const [k, t] of [['', 'הכול'], ...Object.entries(KINDS).map(([k, v]) => [k, v.name])]) chips.append(el('button', { type: 'button', value: k, textContent: t, onclick: () => { f.kind = k; fill(); } }));
    q.oninput = () => { f.q = q.value; fill(); }; const my = mine(), spare = KEYS.find(s => !d.stalls[s]);
    view({ title: 'כל השוק', body: el('div', { className: 'bazaar' }, q, chips, ul, none), actions: [my ? { label: 'לדוכן שלי', main: true, keep: true, run: () => stall(my) } : spare ? { label: 'לפתוח דוכן', main: true, keep: true, run: () => setup(KEYS.find(s => !d.stalls[s]) || spare) } : { label: 'כל הדוכנים תפוסים כרגע', keep: true, run() {} }] }, fill); fill();
  }

  /* ---------- הדוכן שלי ---------- */
  async function setup(s) {
    const o = d.stalls[s]; let was = ''; if (o) try { was = await net().stallContact(s) || ''; } catch (e) { return fail(e); }
    const f = c.form([{ id: 'name', label: 'שם הדוכן', max: 20, value: o?.name }, { id: 'about', label: 'משפט קצר על הדוכן, לא חובה', max: 100, value: o?.about }, { id: 'contact', label: 'טלפון או מייל ליצירת קשר, לא חובה', max: 80, value: was }], o ? 'לשמור' : 'לפתוח את הדוכן', async v => {
      if (!v.name) return 'איך קוראים לדוכן? כתבו שם.'; if (!o && d.stalls[s]) return 'מישהו פתח כאן דוכן לפני רגע. אפשר לבחור דוכן פנוי אחר.';
      await net().openStall(s, { name: v.name, ...(v.about ? { about: v.about } : {}), by: uid(), byName: c.name(), t: o?.t || Date.now() }, v.contact); setTimeout(() => stall(s)); return '';
    });
    c.sheet({ title: o ? 'פרטי הדוכן' : 'דוכן חדש', body: el('div', {}, awning(s), f, line('הדוכן נשמר לדפדפן הזה. פרטי הקשר: ' + SEEN)) });
  }
  const choose = s => c.sheet({ title: 'מה מניחים?', body: el('div', { className: 'boards kinds' }, ...Object.entries(KINDS).map(([k, v]) => { const b = el('button', { type: 'button', onclick: () => write(s, k, {}) }); b.innerHTML = icons[v.icon]; b.append(el('b', { textContent: v.name }), el('span', { textContent: v.hint })); b.style.background = v.color; return b; })), actions: [{ label: 'לדוכן', keep: true, run: () => stall(s) }] });
  async function write(s, k, o) { // o: טיוטה או פריט קיים. img: תמונה שעוד לא נשמרה, null: הוסרה
    let now = o.img; if (now === undefined && o.pic) try { now = await (pics[s + o.id + o.pic] ||= net().goodPic(s, o.id)); } catch { /* ממשיכים בלי תצוגה */ }
    const f = c.form([{ id: 'name', label: KINDS[k].ask, max: 50, value: o.name }, ...(k === 'sell' ? [{ id: 'price', label: 'מחיר בשקלים', max: 9, value: o.price && String(o.price) }] : []), ...(k === 'tool' ? [{ id: 'url', label: 'קישור לכלי', max: 500, url: true, value: o.url }] : []), { id: 'about', label: k === 'tool' ? 'משפט שמזמין לנסות' : 'כמה מילים, לא חובה', max: 300, long: true, value: o.about }, { id: 'file', label: 'תמונה, לא חובה', file: true, current: now || undefined }], 'לראות לפני שמפרסמים', async v => {
      if (!v.name) return 'כתבו שם קצר קודם'; const x = { ...o, kind: k, name: v.name, about: v.about };
      if (k === 'sell') { const p = v.price.replace(/[₪,\s]/g, ''); if (!/^\d{1,6}(\.\d{1,2})?$/.test(p) || !+p) return 'כתבו מחיר במספרים, למשל 25'; x.price = +p; }
      if (k === 'tool') { const u = safe(/^[a-z]+:/i.test(v.url) ? v.url : 'https://' + v.url); if (!v.url || !u || !/\./.test(new URL(u).hostname)) return 'הדביקו קישור מלא שמתחיל ב־https'; x.url = u; }
      if (v.file) x.img = await shrink(v.file, 560, 62000); setTimeout(() => preview(s, x, x.img === undefined ? now : x.img)); return '';
    }); if (k === 'sell') { f.elements.price.inputMode = 'decimal'; f.elements.price.dir = 'ltr'; }
    c.sheet({ title: o.t ? 'לערוך' : KINDS[k].name, body: f });
  }
  function preview(s, o, img) {
    const box = el('div', { className: 'media' }); if (img) box.append(Object.assign(new Image(), { src: img, alt: '' }));
    const body = el('div', {}, line('כך זה ייראה בדוכן:'), el('div', { className: 'sample' }, box, el('h3', { textContent: o.name }), el('p', { className: 'facts' }, kind(o.kind), ...(o.price ? [el('strong', { textContent: shekels(o.price) })] : [])), ...(o.about ? [el('p', { textContent: o.about })] : []), ...(o.url ? [el('small', { textContent: 'בואו לנסות: ' + host(o.url) })] : [])));
    let busy = false; const send = async () => {
      if (busy) return; busy = true; const taken = new Set(Object.keys(d.items[s] || {})), id = o.id || Array.from({ length: ROOMY }, (_, i) => 'i' + i).find(i => !taken.has(i)); if (!id) { c.toast('הדלפק מלא. הסירו פריט אחד קודם.'); return stall(s); }
      const pic = o.img ? Date.now() : o.img === null ? 0 : o.pic; try { await net().saveGood(s, { id, kind: o.kind, name: o.name, t: o.t || Date.now(), ...(o.about ? { about: o.about } : {}), ...(o.price ? { price: o.price } : {}), ...(o.url ? { url: o.url } : {}), ...(pic ? { pic } : {}) }, o.img); c.toast(o.t ? 'השינוי נשמר.' : 'מונח בדוכן. מי שנכנס לשוק רואה אותו.'); stall(s); } catch (e) { busy = false; fail(e); }
    };
    c.sheet({ title: 'לפני שמפרסמים', body, actions: [{ label: o.t ? 'לשמור' : 'להניח בדוכן', main: true, keep: true, run: send }, { label: 'לתקן', keep: true, run: () => write(s, o.kind, o) }, ...(img ? [{ label: 'בלי התמונה', keep: true, run: () => preview(s, { ...o, img: null }, null) }] : [])] });
  }
  return { open: n => stall(KEYS[n]), browse: () => browse(), enter() { watch(); paint(); }, reset() { off?.(); off = null; d = { stalls: {}, items: {}, reports: {} }; ready = true; showing = null; pics = {}; told = false; } };
}
