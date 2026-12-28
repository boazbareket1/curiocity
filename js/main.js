import { rooms, START } from '../data/rooms.js';
import { beingSVG, skins, LOOKS, icons, roomSVG, plantSVG } from './art.js';
import { createWorld } from './world.js'; import { createVoice } from './voice.js';
import { connect, online } from './net/index.js'; import { objectTypes, addable } from './objects/index.js';
import { VERSION, env } from './config.js';
const $ = id => document.getElementById(id), rand = k => { const a = crypto.getRandomValues(new Uint8Array(k)); return Array.from(a, v => 'abcdefghijkmnpqrstuvwxyz23456789'[v % 32]).join(''); };
const mem = { get(k) { try { return JSON.parse(localStorage.getItem('curio-' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('curio-' + k, JSON.stringify(v)); } catch {} } };
document.querySelectorAll('[data-i]').forEach(e => e.insertAdjacentHTML('afterbegin', icons[e.dataset.i]));

/* ---------- כניסה ---------- */
const me = Object.assign({ name: '', look: Math.floor(Math.random() * LOOKS), skin: Math.floor(Math.random() * 6) }, mem.get('me'));
const invited = new URLSearchParams(location.search).get('h'); let house = /^[a-z0-9]{16,40}$/.test(invited || '') ? invited : null;
$('poster').innerHTML = roomSVG(rooms.clearing);
$('shrubs').innerHTML = [['split', '#d92b73'], ['fan', '#118f86'], ['cup', '#ff6b4a'], ['curl', '#c9e24d'], ['split', '#2b2c7c'], ['bulb', '#8e2a7d'], ['fan', '#d92b73'], ['split', '#118f86']].map(p => plantSVG(...p)).join('');
$('go').textContent = house ? 'להיכנס לבית' : 'לפתוח בית חדש'; $('lead').textContent = house ? 'הזמינו אתכם לבית על כוכב חדש. בחרו דמות והיכנסו.' : 'כוכב חדש של סקרנות. פותחים בית, מזמינים חברים ומדברים.';
$('name').value = me.name; $('ver').textContent = VERSION + (env === 'dev' ? ' · עולם ניסיון' : ''); $('demo').hidden = online;
function drawMe() { $('mirror').innerHTML = beingSVG(me.look, me.skin); $('skins').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === me.skin)); }
skins.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', 'צבע ' + (i + 1)); b.onclick = () => { me.skin = i; drawMe(); }; $('skins').append(b); });
$('prev').onclick = () => { me.look = (me.look + LOOKS - 1) % LOOKS; drawMe(); }; $('next').onclick = () => { me.look = (me.look + 1) % LOOKS; drawMe(); }; drawMe();

/* ---------- מצב ---------- */
let net, info, self = null, others = {}, bots = {}, moving = false, moveT = 0, pend = null, live = false;
const world = createWorld($('view'), { moved, zone: zoneChanged, open: (o, b) => objectTypes[o.type].open(o, app, b) });
const voice = createVoice({ send: (id, sid, m) => net.signal(id, sid, m), onTalk: t => patch({ talk: t }), onState: people });
function patch(p) { if (!self) return; Object.assign(self, p); net.update(p); world.being(net.uid, self, true); if ('mic' in p || 'zone' in p) voice.route(all()); }
const all = () => ({ ...bots, ...others });
function moved(x, y) { self.x = Math.round(x); self.y = Math.round(y); voice.route(all()); pend = { x: self.x, y: self.y }; flush(); }
function flush() { const t = Date.now(); if (!pend || !self) return; if (t - moveT < 125) { clearTimeout(flush.t); flush.t = setTimeout(flush, 130); return; } moveT = t; net.update(pend); pend = null; }
function zoneChanged(z) { patch({ zone: z }); $('zone').hidden = !z; if (z) $('zone').textContent = z === 'stage' ? 'אתם על הבמה. כל החדר שומע אתכם' : 'פינת לחישה. רק מי שבפינה שומע אתכם'; }
let toastT; function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 4200); }

$('enter').onsubmit = async e => {
  e.preventDefault(); me.name = $('name').value.trim().slice(0, 20); if (!me.name) { $('err').textContent = 'איך לקרוא לכם? כתבו שם.'; $('name').focus(); return; }
  $('err').textContent = ''; $('go').disabled = true; $('go').textContent = 'נוחתים…'; voice.audio(); mem.set('me', me);
  try {
    net ||= await connect(); if (!house) { house = rand(20); try { const u = new URL(location.href); u.searchParams.set('h', house); history.replaceState(null, '', u); } catch {} }
    net.on({ peers: p => { others = p; refresh(); }, objects: l => world.syncObjects(l), signal: (f, sid, to, m) => to === self?.sid && voice.signal(f, sid, m), kicked: () => out('בעל הבית סגר עבורכם את הדלת.'), link: ok => { $('off').hidden = ok || !live; }, error: x => { console.warn(x); toast('הפעולה לא נשמרה. נסו שוב.'); } });
    info = await net.open(house);
    $('gate').hidden = true; $('game').hidden = false; await land(START); live = true; toast('נגיעה בקרקע מזיזה אתכם. מתקרבים כדי לשמוע.');
  } catch (x) { console.error(x); net?.close?.().catch(() => {}); net = null; $('err').textContent = 'לא הצלחנו לנחות. בדקו את החיבור ונסו שוב.'; }
  $('go').disabled = false; $('go').textContent = house ? 'להיכנס לבית' : 'לפתוח בית חדש';
};
async function land(id) {
  const r = rooms[id], x = r.spawn[0] + Math.round(Math.random() * 260 - 130), y = r.spawn[1] + Math.round(Math.random() * 90 - 45);
  self = { name: me.name, look: me.look, skin: me.skin, x, y, sid: rand(8), mic: voice.on, talk: false, zone: '' };
  world.load(id); world.being(net.uid, self, true); world.fit(); $('room').textContent = r.name; $('zone').hidden = true; others = {}; bots = online ? {} : demoBots(id); await net.enter(id, self); refresh();
}
function refresh() { if (!self) return; const a = all(); world.syncBeings(a); voice.sync({ ...self, id: net.uid, get x() { return self.x; }, get y() { return self.y; }, get zone() { return self.zone; } }, a); $('count').textContent = Object.keys(a).length + 1; people(); }
setInterval(() => { if (self && !$('game').hidden) refresh(); }, 5000);
async function teleport(to) {
  if (moving) return; moving = true; $('iris').classList.add('shut'); await new Promise(r => setTimeout(r, 620));
  try { voice.closeAll(); await net.leave(); await land(to); } catch (e) { console.error(e); toast('השיגור נכשל. נסו שוב.'); }
  $('iris').classList.remove('shut'); moving = false;
}
async function out(msg) { live = false; self = null; voice.stop(); micUI(); closeSheet(); await net?.close().catch(() => {}); $('game').hidden = true; $('gate').hidden = false; $('err').textContent = msg || ''; }

/* ---------- דמויות הדגמה, רק כשאין שרת ---------- */
function demoBots(id) {
  const t = { clearing: [['נגה', 3, 2, 540, 960, 'מה יש בתרמיל הסגול?'], ['אביב', 5, 4, 960, 960, 'בואו לשבת ליד האש'], ['תמר', 2, 1, 330, 690, '']], lagoon: [['ליאור', 1, 5, 420, 1000, 'המים כאן חמימים']] }[id];
  return Object.fromEntries(t.map(([name, look, skin, x, y, line], i) => ['bot' + i, { bot: true, name: name + ' (הדגמה)', look, skin, x, y, line, hx: x, hy: y, mic: false, zone: '' }]));
}
setInterval(() => { if (!self || online) return; for (const b of Object.values(bots)) { if (Math.random() < .4) { b.x = b.hx + Math.random() * 110 - 55; b.y = b.hy + Math.random() * 60 - 30; } if (b.line && Math.random() < .16) b.say = { text: b.line, t: Date.now() }; } world.syncBeings(all()); }, 1800);

/* ---------- גיליון תחתון ---------- */
const sheetEl = $('sheet'); let onClose = null;
function closeSheet() { if (sheetEl.open) sheetEl.close(); }
sheetEl.addEventListener('close', () => { $('sbody').textContent = ''; const f = onClose; onClose = null; f?.(); });
sheetEl.addEventListener('click', e => { if (e.target === sheetEl) closeSheet(); }); $('sclose').onclick = closeSheet;
function linkify(p, text) { let i = 0; for (const m of text.matchAll(/https:\/\/[^\s]+/g)) { p.append(text.slice(i, m.index)); const a = document.createElement('a'); a.href = m[0]; a.textContent = m[0]; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.dir = 'ltr'; p.append(a); i = m.index + m[0].length; } p.append(text.slice(i)); }
function sheet({ title, text, links, media, body, actions = [], owned, onClose: oc }) {
  if (onClose) { const f = onClose; onClose = null; f(); }
  $('stitle').textContent = title; const B = $('sbody'); B.textContent = '';
  if (media) { const d = document.createElement('div'); d.className = 'media'; d.append(media); B.append(d); }
  if (text) { const p = document.createElement('p'); p.className = 'big'; links ? linkify(p, text) : p.textContent = text; B.append(p); } if (body) B.append(body);
  if (owned && (owned.by === net.uid || info.owner === net.uid)) actions = [...actions, { label: 'להסיר מהחדר', run: () => net.removeObject(owned.id).catch(() => toast('לא הצלחנו להסיר. נסו שוב.')) }];
  if (actions.length) { const r = document.createElement('div'); r.className = 'acts'; for (const a of actions) { const b = document.createElement('button'); b.type = 'button'; b.className = a.main ? 'main' : ''; b.textContent = a.label; b.onclick = () => { if (!a.keep) closeSheet(); a.run(); }; r.append(b); } B.append(r); }
  onClose = oc || null; if (!sheetEl.open) sheetEl.showModal();
}
const say = t => patch({ say: { text: String(t).slice(0, 160), t: Date.now() } });
const app = { sheet, say, teleport, toast };

/* ---------- סרגל הפעולות ---------- */
function micUI() { const b = $('mic'); b.innerHTML = voice.on ? icons.mic : icons.micOff; b.append(Object.assign(document.createElement('span'), { textContent: voice.on ? 'פתוח' : 'מושתק' })); b.setAttribute('aria-pressed', voice.on); b.setAttribute('aria-label', voice.on ? 'להשתיק את המיקרופון' : 'לפתוח את המיקרופון'); }
micUI();
$('mic').onclick = async () => { try { await voice.setMic(!voice.on); patch({ mic: voice.on }); micUI(); } catch (e) { toast(e.name === 'NotAllowedError' && online ? 'המיקרופון חסום. אשרו אותו בהגדרות האתר בדפדפן.' : online ? 'לא נמצא מיקרופון זמין.' : 'המיקרופון יעבוד באתר עצמו, לא בהדגמה.'); } };
function form(fields, label, done) {
  const f = document.createElement('form'); for (const d of fields) { const l = document.createElement('label'); l.textContent = d.label; const i = document.createElement(d.long ? 'textarea' : 'input'); i.name = d.id; i.maxLength = d.max; if (d.url) { i.inputMode = 'url'; i.dir = 'ltr'; } if (d.long) i.rows = 3; l.append(i); f.append(l); }
  const er = document.createElement('p'); er.className = 'err'; er.setAttribute('role', 'alert'); const b = document.createElement('button'); b.className = 'main'; b.textContent = label; f.append(er, b);
  f.onsubmit = async e => { e.preventDefault(); b.disabled = true; const bad = await done(Object.fromEntries(fields.map(d => [d.id, f.elements[d.id].value.trim()]))); b.disabled = false; er.textContent = bad || ''; if (!bad) closeSheet(); }; return f;
}
$('write').onclick = () => sheet({ title: 'לכתוב לכולם', body: form([{ id: 't', label: 'מה תגידו?', max: 160 }], 'להגיד', v => v.t ? (say(v.t), '') : 'כתבו משהו קודם') });
$('act').onclick = () => sheet({ title: 'לזוז', actions: [['hop', 'קפיצה'], ['sway', 'נענוע'], ['spin', 'סיבוב'], ['nod', 'הנהון']].map(([k, label]) => ({ label, run: () => patch({ act: { k, t: Date.now() } }) })) });
$('add').onclick = () => sheet({ title: 'להניח בחדר', actions: addable.map(k => ({ label: `${objectTypes[k].name}: ${objectTypes[k].hint}`, keep: true, run: () => addForm(k) })) });
function addForm(k) { const t = objectTypes[k]; sheet({ title: t.name, body: form(t.fields, 'להניח כאן', async v => { const data = t.make(v); if (typeof data === 'string') return data; try { await net.addObject({ id: 'o' + rand(12), type: k, x: self.x, y: Math.max(480, self.y - 34), data, by: net.uid, byName: self.name, t: Date.now() }); return ''; } catch { return 'לא הצלחנו לשמור. נסו שוב.'; } }) }); }
$('invite').onclick = async () => {
  const u = new URL(location.href); u.searchParams.set('h', house); const url = u.href;
  if (!online) return toast('זו הדגמה. קישורי הזמנה יעבדו באתר עצמו.');
  if (navigator.share) { try { await navigator.share({ title: 'Curiocity', text: 'בואו אליי הביתה, לכוכב חדש:', url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('הקישור הועתק. מי שמקבל אותו יכול להיכנס.'); } catch { sheet({ title: 'קישור הזמנה', text: url }); }
};
$('leave').onclick = () => out();

/* ---------- מי בחדר ובדיקת קול ---------- */
let listOpen = false; const words = { connected: 'הקול מחובר', connecting: 'מתחבר…', new: 'מתחבר…', none: 'מתחבר…', disconnected: 'החיבור נקטע, מנסה שוב', failed: 'אין חיבור קול ברשת הזאת', closed: 'מנותק' };
$('who').onclick = () => { listOpen = true; const ul = document.createElement('ul'); ul.id = 'plist'; sheet({ title: 'מי כאן', body: ul, onClose: () => { listOpen = false; } }); people(); };
async function people() {
  if (!listOpen || !$('plist')) return; const rows = [];
  for (const [id, d] of Object.entries(all())) {
    const li = document.createElement('li'), a = document.createElement('span'); a.className = 'mini'; a.innerHTML = beingSVG(d.look, d.skin); const t = document.createElement('span'); const b = document.createElement('b'); b.textContent = d.name; const s = document.createElement('small'), st = voice.state(id), q = st === 'connected' ? await voice.stats(id) : null;
    s.textContent = d.bot ? 'דמות הדגמה' : words[st] + (q?.rtt ? `, השהיה ${q.rtt} אלפיות שנייה` : '') + (!d.mic ? ', מיקרופון סגור' : voice.level(id) > .004 ? ', נשמע עכשיו' : ''); t.append(b, s); li.append(a, t);
    if (!d.bot && info.owner === net.uid) { const k = document.createElement('button'); k.type = 'button'; k.textContent = 'להוציא'; k.onclick = () => net.kick(id).then(() => toast(d.name + ' מחוץ לבית.')).catch(() => toast('לא הצלחנו. נסו שוב.')); li.append(k); }
    rows.push(li);
  }
  const ul = $('plist'); if (!ul) return; if (!rows.length) { const li = document.createElement('li'); li.textContent = 'רק אתם כאן. שלחו הזמנה לחברים.'; rows.push(li); } ul.replaceChildren(...rows);
}
window.__curio = { world, voice, get self() { return self; }, get net() { return net; }, app };
