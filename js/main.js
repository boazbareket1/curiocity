import { rooms, START } from '../data/rooms.js';
import { beingHTML, skins, LOOKS, icons } from './art.js';
import { createWorld } from './world.js'; import { createVoice } from './voice.js';
import { connect, online } from './net/index.js'; import { objectTypes, addable } from './objects/index.js';
import { VERSION, env } from './config.js'; import { createHomes } from './homes.js'; import { createBoards } from './boards.js'; import { createHealing } from './healing.js'; import { createTravel } from './travel.js'; import { createAmbience } from './ambience.js'; import { shareSheet } from './share.js'; import { createRadio } from './radio.js'; import { createHost, landing, invitation } from './host.js';
const $ = id => document.getElementById(id), rand = k => { const a = crypto.getRandomValues(new Uint8Array(k)); return Array.from(a, v => 'abcdefghijkmnpqrstuvwxyz23456789'[v % 32]).join(''); };
const mem = { get(k) { try { return JSON.parse(localStorage.getItem('curio-' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('curio-' + k, JSON.stringify(v)); } catch {} } };
document.querySelectorAll('[data-i]').forEach(e => e.insertAdjacentHTML('afterbegin', icons[e.dataset.i]));

/* ---------- גרסה חדשה? טוענים אותה לפני הכניסה ---------- */
(async () => { try { const { v } = await (await fetch('version.json', { cache: 'no-store' })).json(); if (v === VERSION || sessionStorage.getItem('curio-fresh') === v) return; sessionStorage.setItem('curio-fresh', v); await fetch(location.href, { cache: 'reload' }); if (!$('gate').hidden && !$('go').disabled) location.reload(); } catch {} })();

/* ---------- כניסה ---------- */
const CLOSED = 'הקישור הזה בוטל על ידי מי ששיתף אותו.', PRIVATE = 'זה חדר פרטי. רק מי שנקבעה לו כאן פגישה נכנס.', shutWhy = e => ({ closed: CLOSED, private: PRIVATE })[e.code];
const me = Object.assign({ name: '', look: Math.floor(Math.random() * LOOKS), skin: Math.floor(Math.random() * 6) }, mem.get('me'));
const invited = new URLSearchParams(location.search).get('h'); let house = /^[a-z0-9]{16,40}$/.test(invited || '') ? invited : null;
$('go').textContent = house ? 'להיכנס לבית' : 'לפתוח בית חדש'; $('lead').textContent = house ? 'הזמינו אתכם לשבת סביב האש. בחרו דמות והיכנסו.' : 'כפר של סקרנות. פותחים מקום, מזמינים חברים ויושבים סביב האש.';
$('name').value = me.name; $('ver').textContent = VERSION + (env === 'dev' ? ' · עולם ניסיון' : ''); $('demo').hidden = online;
function drawMe() { $('mirror').innerHTML = beingHTML(me.look, me.skin); $('skins').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === me.skin)); }
skins.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', 'צבע ' + (i + 1)); b.onclick = () => { me.skin = i; drawMe(); }; $('skins').append(b); });
$('prev').onclick = () => { me.look = (me.look + LOOKS - 1) % LOOKS; drawMe(); }; $('next').onclick = () => { me.look = (me.look + 1) % LOOKS; drawMe(); }; drawMe();

/* ---------- מצב ---------- */
let linking = null, wantMeet = false; const link = () => linking ||= connect().catch(e => { linking = null; throw e; });
// קישור לבית נפתח על הדף של מי שגר בו. קישור לכפר, רשת איטית או תקלה מגיעים לטופס הרגיל
if (house) (async () => {
  const form = $('enter'), h = house; form.hidden = true; const plain = () => { if ($('landing').hidden) form.hidden = false; }, t = setTimeout(plain, 3000);
  try { const v = await link().then(n => n.preview(h)); if (form.hidden && (!v.closed || v.mine) && landing({ box: $('landing'), poster: $('poster'), view: v, name: me.name, enter: meet => { wantMeet = meet; if (me.name) return form.requestSubmit(); toForm(); }, other: () => toForm() })) { $('landing').hidden = false; $('lead').textContent = 'בחרו שם ודמות, ונכנסים ישר לבית.'; } } catch (e) { console.info('preview', e.code || e.message); } clearTimeout(t); plain();
})();
function toForm() { $('landing').hidden = true; $('enter').hidden = false; if (!me.name) $('name').focus(); }
let net, info, self = null, others = {}, bots = {}, moving = false, moveT = 0, pend = null, live = false;
const world = createWorld($('view'), { moved, zone: zoneChanged, open: (o, b) => objectTypes[o.type].open(o, app, b), tap: (o, b, e, walk) => objectTypes[o.type].tap?.(o, app, b, e, walk), busy: () => toast('המקום הזה תפוס. יש כריות פנויות לידו.'), soon: to => app.warm(to), spot: (k, s) => k === 'door' ? app.teleport(s.to) : k === 'board' ? boards.open(s.board) : k === 'healing' ? healing.open() : k === 'back' ? back() : k === 'radio' ? radio.open() : homes.spot(k), slot: (i, it) => homes.slot(i, it) });
const voice = createVoice({ send: (id, sid, m) => net.signal(id, sid, m), onTalk: t => patch({ talk: t }), onState: people });
const ambience = createAmbience(() => voice.audio()), travel = createTravel($('veil'), () => voice.audio(), () => ambience.off ? 0 : ambience.vol('village'));
// כשהרדיו מנגן, צליל הרקע של הבית מפנה לו מקום
const backdrop = id => ambience.play(rooms[id].home && radio.on ? {} : rooms[id].sound);
const radio = createRadio({ sound: () => voice.audio(), sheet: o => sheet(o), changed: r => { const b = $('radio'); b.setAttribute('aria-pressed', r.on); document.querySelector('.spot.radio')?.classList.toggle('on', r.on); if (self && !moving && rooms[world.roomId]?.home) backdrop(world.roomId); } });
$('radio').innerHTML = icons.radio; $('radio').onclick = () => radio.open();
function soundUI() { $('sound').innerHTML = ambience.off ? icons.soundOff : icons.sound; $('sound').setAttribute('aria-pressed', !ambience.off); }
$('sound').onclick = () => {
  const body = document.createElement('div'); body.className = 'mixer';
  for (const [k, t] of [['village', 'ציפורים'], ['stream', 'מים'], ['place', 'צלילי המקום']]) { const l = document.createElement('label'), i = document.createElement('input'); Object.assign(i, { type: 'range', min: 0, max: 100, step: 1, value: ambience.mix[k], name: k }); l.append(t, i); i.oninput = () => { if (ambience.off) { ambience.toggle(); soundUI(); paint(); } ambience.set(k, +i.value); }; body.append(l); }
  const p = document.createElement('p'); p.className = 'note-line'; p.textContent = 'רק אתם שומעים את השינוי. קולות החברים לא מושפעים.'; const b = document.createElement('button'); b.type = 'button'; const paint = () => { b.textContent = ambience.off ? 'להפעיל את צלילי הרקע' : 'להשתיק את צלילי הרקע'; }; paint(); b.onclick = () => { ambience.toggle(); soundUI(); paint(); };
  const d = document.createElement('div'); d.className = 'acts'; d.append(b); body.append(p, d); sheet({ title: 'צלילי הרקע', body });
}; soundUI();
function patch(p) { if (!self) return; Object.assign(self, p); net.update(p); world.being(net.uid, self, true); if ('mic' in p || 'zone' in p) voice.route(all()); }
const all = () => ({ ...bots, ...others });
function moved(x, y) { self.x = Math.round(x); self.y = Math.round(y); voice.route(all()); pend = { x: self.x, y: self.y }; flush(); }
function flush() { const t = Date.now(); if (!pend || !self) return; if (t - moveT < 125) { clearTimeout(flush.t); flush.t = setTimeout(flush, 130); return; } moveT = t; net.update(pend); pend = null; }
function zoneChanged(z) { patch({ zone: z }); $('zone').hidden = !z || !!rooms[world.roomId].home; const spot = z && rooms[world.roomId].zones.find(q => q.id === z); if (spot?.quiet) $('zone').textContent = rooms[world.roomId].sealed ? 'חדר פרטי. רק שניכם נכנסים לכאן' : 'כאן כולם נשמעים שווה'; else if (spot?.table) $('zone').textContent = spot.name + (z === 'circle' ? '. כולם כאן נשמעים שווה' : '. רק מי שסביבו שומע אתכם'); else if (z) $('zone').textContent = z === 'stage' ? 'אתם על הבמה. כל המקום שומע אתכם' : z === 'circle' ? 'מעגל השיח. כולם כאן נשמעים שווה' : 'מקום ללחישה. רק מי שכאן שומע אתכם'; }
let toastT; function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 4200); }

$('enter').onsubmit = async e => {
  e.preventDefault(); me.name = $('name').value.trim().slice(0, 20); if (!me.name) { $('err').textContent = 'איך לקרוא לכם? כתבו שם.'; $('name').focus(); return; }
  $('err').textContent = ''; $('go').disabled = true; $('go').textContent = 'נוחתים…'; voice.audio(); mem.set('me', me);
  try {
    $('landing').querySelectorAll('button').forEach(b => { b.disabled = true; }); net ||= await link(); if (!house) { house = rand(20); try { const u = new URL(location.href); u.searchParams.set('h', house); history.replaceState(null, '', u); } catch {} }
    net.on({ peers: p => { others = p; refresh(); }, objects: l => world.syncObjects(l), signal: (f, sid, to, m) => to === self?.sid && voice.signal(f, sid, m), kicked: () => out('בעל הבית סגר עבורכם את הדלת.'), closed: v => { if (!info) return; info.closed = v; if (v && live && info.owner !== net.uid) out(CLOSED); }, link: ok => { $('off').hidden = ok || !live; }, error: x => { console.warn(x); toast('הפעולה לא נשמרה. נסו שוב.'); }, homes: l => homes.setList(l), items: (box, l) => homes.setItems(box, l), meta: m => { if (!live || !m || !info) return; info.meta = m; title(); if (rooms[m.scene] && m.scene !== world.roomId) teleport(m.scene); } });
    homes.reset(); boards.reset(); healing.reset(); host.reset(); info = await net.open(house);
    await Promise.all([travel.shut(), soon(rooms[scene()])]); $('gate').hidden = true; $('game').hidden = false; await land(scene()); live = true; toForm(); await travel.open(info.meta); if (wantMeet) host.meet(); wantMeet = false; toast(info.meta ? 'נגיעה בקרקע כדי ללכת, נגיעה בכרית כדי לשבת.' : 'נגיעה בקרקע כדי ללכת, נגיעה בכרית כדי לשבת. לוח המודעות ליד השער.'); if (!info.meta) setTimeout(() => host.nudge().catch(() => {}), 5000); boards.news(mem.get('ideas-seen') || 0).catch(() => {});
  } catch (x) { const shut = shutWhy(x); if (!shut) console.error(x); $('veil').hidden = true; $('veil').classList.remove('shut'); $('gate').hidden = false; $('game').hidden = true; net?.close?.().catch(() => {}); net = linking = null; toForm(); $('err').textContent = shut || 'לא הצלחנו לנחות. בדקו את החיבור ונסו שוב.'; if (shut) { house = null; try { const u = new URL(location.href); u.searchParams.delete('h'); u.searchParams.delete('i'); history.replaceState(null, '', u); } catch {} } }
  $('go').disabled = false; $('go').textContent = house ? 'להיכנס לבית' : 'לפתוח בית חדש';
};
const scene = () => rooms[info?.meta?.scene]?.home || rooms[info?.meta?.scene]?.sealed ? info.meta.scene : START;
const title = () => { $('room').textContent = info?.meta?.name || rooms[world.roomId].name; };
const soon = r => r && Promise.race([travel.warm(r.dir + 'scene.webp'), new Promise(k => setTimeout(k, 6000))]);
async function land(id) {
  const r = rooms[id], x = r.spawn[0] + Math.round(Math.random() * 180 - 90), y = r.spawn[1] + Math.round(Math.random() * 30 - 10);
  self = { name: me.name, look: me.look, skin: me.skin, x, y, sid: rand(8), mic: voice.on, talk: false, zone: '' };
  world.load(id); radio.enter(!!r.home); backdrop(id); $('sound').hidden = !r.sound; $('radio').hidden = !r.home; world.being(net.uid, self, true); world.fit(); title(); homes.paint(); if (!r.home && !r.sealed) mem.set('village', house); if (!info.meta) healing.watch(); else if (r.home) host.watch(); host.paint(); $('zone').hidden = true; others = {}; bots = online ? {} : demoBots(id); await Promise.all([net.enter(id, self), soon(r), world.shown()]); refresh();
}
function refresh() { if (!self) return; const a = all(); world.syncBeings(a); voice.sync({ ...self, id: net.uid, get x() { return self.x; }, get y() { return self.y; }, get zone() { return self.zone; } }, a); $('count').textContent = Object.keys(a).length + 1; people(); }
setInterval(() => { if (self && !$('game').hidden) refresh(); }, 5000);
async function teleport(to) {
  if (moving) return; moving = true; radio.enter(false); ambience.play(rooms[to].sound); voice.closeAll(); const off = net.leave().catch(() => {}); // הניתוק והתמונה נטענים בזמן שהעלים נסגרים
  await Promise.all([travel.shut(), soon(rooms[to]), off]);
  try { await land(to); } catch (e) { console.error(e); toast('השיגור נכשל. נסו שוב.'); }
  await travel.open(info.meta); moving = false;
}
async function go(h, to) { // מעבר לבית אחר, או חזרה אל מקום מסוים בכפר (to)
  if (moving) return; moving = true; closeSheet(); radio.enter(false); const from = house; if (rooms[to]) { soon(rooms[to]); ambience.play(rooms[to].sound); } await travel.shut();
  const move = async (k, at) => { live = false; voice.closeAll(); await net.close(); house = k; homes.reset(); boards.reset(); healing.reset(); host.reset(); info = await net.open(k); await land(rooms[at] && !info.meta ? at : scene()); live = true; };
  try { await move(h, to); } catch (e) { if (!shutWhy(e)) console.error(e); toast(shutWhy(e) || 'לא הצלחנו להגיע לשם. נסו שוב.'); try { await move(from); } catch (x) { console.error(x); } }
  try { const u = new URL(location.href); u.searchParams.set('h', house); history.replaceState(null, '', u); } catch {}
  await travel.open(info?.meta); moving = false;
}
async function out(msg) { radio.enter(false); ambience.play(); live = false; self = null; voice.stop(); micUI(); closeSheet(); boards.reset(); healing.reset(); host.reset(); $('poster').removeAttribute('style'); $('poster').className = ''; await net?.close().catch(() => {}); $('game').hidden = true; $('gate').hidden = false; $('err').textContent = msg || ''; }

/* ---------- דמויות הדגמה, רק כשאין שרת ---------- */
function demoBots(id) {
  if (id !== START) return {};
  const S = Object.fromEntries(rooms[id].seats.map(s => [s.id, s]));
  return Object.fromEntries([['נגה', 3, 2, 's7', 'מה סיקרן אתכם השבוע?'], ['אביב', 5, 1, 's5', 'בואו לשבת, יש מקום'], ['תמר', 0, 3, 's8', '']].map(([name, look, skin, s, line], i) => ['bot' + i, { bot: true, name: name + ' (הדגמה)', look, skin, x: S[s].x, y: S[s].y, line, mic: false, zone: '' }]));
}
setInterval(() => { if (!self || online) return; for (const b of Object.values(bots)) if (b.line && Math.random() < .14) b.say = { text: b.line, t: Date.now() }; world.syncBeings(all()); }, 1800);

/* ---------- גיליון תחתון ---------- */
const sheetEl = $('sheet'); let onClose = null;
function closeSheet() { if (sheetEl.open) sheetEl.close(); }
sheetEl.addEventListener('close', () => { if (sheetEl.open) return; $('sbody').textContent = ''; const f = onClose; onClose = null; f?.(); });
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
const app = { warm: id => { if (rooms[id] && !navigator.connection?.saveData) travel.warm(rooms[id].dir + 'scene.webp'); }, sheet, say, teleport, toast, homes: () => homes.open(), boards: () => boards.open(), healing: () => healing.open(), host: () => host.open() };

/* ---------- סרגל הפעולות ---------- */
function micUI() { const b = $('mic'); b.innerHTML = voice.on ? icons.mic : icons.micOff; b.append(Object.assign(document.createElement('span'), { textContent: voice.on ? 'פתוח' : 'מושתק' })); b.setAttribute('aria-pressed', voice.on); b.setAttribute('aria-label', voice.on ? 'להשתיק את המיקרופון' : 'לפתוח את המיקרופון'); }
micUI();
$('mic').onclick = async () => { try { await voice.setMic(!voice.on); patch({ mic: voice.on }); micUI(); ambience.duck(voice.on); radio.duck(voice.on); } catch (e) { toast(e.name === 'NotAllowedError' && online ? 'המיקרופון חסום. אשרו אותו בהגדרות האתר בדפדפן.' : online ? 'לא נמצא מיקרופון זמין.' : 'המיקרופון יעבוד באתר עצמו, לא בהדגמה.'); } };
// תמונה לטופס: בחירה מהגלריה, כפתור הדבקה, או Ctrl+V בכל מקום בטופס
function picture(f, input, current, say) {
  let file = null; const box = document.createElement('div'), im = new Image(), b = document.createElement('button'), x = document.createElement('button'); box.className = 'pasted'; im.alt = 'התמונה שתופיע במסגרת'; b.type = x.type = 'button'; b.textContent = 'להדביק צילום מסך שהעתקתי'; x.textContent = 'להסיר את התמונה';
  const set = v => { if (im.src.startsWith('blob:')) URL.revokeObjectURL(im.src); file = v; if (v) im.src = URL.createObjectURL(v); else if (current) im.src = current; im.hidden = !v && !current; x.hidden = !v; if (v) { say(''); requestAnimationFrame(() => box.scrollIntoView({ block: 'nearest', behavior: 'smooth' })); } };
  input.onchange = () => { if (input.files[0]) set(input.files[0]); }; x.onclick = () => { input.value = ''; set(null); };
  b.onclick = async () => {
    if (!navigator.clipboard?.read) return say('בדפדפן הזה אי אפשר להדביק בכפתור. בחרו את הצילום מהגלריה.');
    try { for (const it of await navigator.clipboard.read()) { const t = it.types.find(t => t.startsWith('image/')); if (t) { input.value = ''; return set(await it.getType(t)); } } say('עוד לא הועתקה תמונה. צלמו מסך, לחצו "העתקה" ונסו שוב, או בחרו את הצילום מהגלריה.'); }
    catch (e) { console.info('paste', e.name); say('הדפדפן לא אישר הדבקה. אשרו ונסו שוב, או בחרו את הצילום מהגלריה.'); }
  };
  const onPaste = e => { if (!f.isConnected) return document.removeEventListener('paste', onPaste); const d = e.clipboardData, p = [...(d?.files || [])].find(q => q.type.startsWith('image/')); if (!p || (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && d.getData('text/plain'))) return; e.preventDefault(); input.value = ''; set(p); };
  document.addEventListener('paste', onPaste); box.append(im, b, x); f.append(box); set(null); return () => file;
}
function form(fields, label, done) {
  const f = document.createElement('form'), pics = {}, er = document.createElement('p'); for (const d of fields) { const l = document.createElement('label'); l.textContent = d.label; const i = document.createElement(d.long ? 'textarea' : 'input'); i.name = d.id; if (d.file) { i.type = 'file'; i.accept = 'image/*'; } else i.maxLength = d.max; if (d.value) i.value = d.value; if (d.check) { i.type = 'checkbox'; i.checked = !d.off; l.className = 'check'; } if (d.url) { i.inputMode = 'url'; i.dir = 'ltr'; } if (d.long) i.rows = 3; l.append(i); f.append(l); if (d.file) pics[d.id] = picture(f, i, d.current, t => { er.textContent = t; }); }
  er.className = 'err'; er.setAttribute('role', 'alert'); const b = document.createElement('button'); b.className = 'main'; b.textContent = label; f.append(er, b);
  f.onsubmit = async e => { e.preventDefault(); b.disabled = true; let bad; try { bad = await done(Object.fromEntries(fields.map(d => [d.id, d.file ? pics[d.id]() : d.check ? f.elements[d.id].checked : f.elements[d.id].value.trim()]))); } catch (x) { console.warn(x); bad = x.message === 'type' ? 'הקובץ הזה אינו תמונה.' : 'לא הצלחנו לשמור. נסו שוב, או נסו תמונה אחרת.'; } b.disabled = false; er.textContent = bad || ''; if (!bad) closeSheet(); }; return f;
}
$('write').onclick = () => sheet({ title: 'לכתוב לכולם', body: form([{ id: 't', label: 'מה תגידו?', max: 160 }], 'להגיד', v => v.t ? (say(v.t), '') : 'כתבו משהו קודם') });
$('act').onclick = () => sheet({ title: 'לזוז', actions: [['hop', 'קפיצה'], ['sway', 'נענוע'], ['spin', 'סיבוב'], ['nod', 'הנהון']].map(([k, label]) => ({ label, run: () => patch({ act: { k, t: Date.now() } }) })) });
$('add').onclick = () => rooms[world.roomId].home && info.owner === net.uid ? homes.add() : sheet({ title: rooms[world.roomId].home ? 'להשאיר משהו לבעל הבית' : 'להניח בחדר', actions: [...addable.map(k => ({ label: `${objectTypes[k].name}: ${objectTypes[k].hint}`, keep: true, run: () => addForm(k) })), ...(rooms[world.roomId].home || !net.ready ? [] : [{ label: 'משהו מהבית שלי', keep: true, run: () => homes.bring() }])] });
const spot = () => { const [x, y] = world.near(self.x + 34, self.y - 6); return { x: Math.round(x), y: Math.round(y) }; };
function addForm(k) { const t = objectTypes[k]; sheet({ title: t.name, body: form(t.fields, 'להניח כאן', async v => { const data = await t.make(v); if (typeof data === 'string') return data; try { await net.addObject({ id: 'o' + rand(12), type: k, ...spot(), data, by: net.uid, byName: self.name, t: Date.now() }); return ''; } catch { return 'לא הצלחנו לשמור. נסו שוב.'; } }) }); }
const linkTo = (h, item) => { const u = new URL(location.href); u.searchParams.delete('i'); u.searchParams.set('h', h); if (item) u.searchParams.set('i', item); return u.href; };
// ביטול הקישור: נשמר בשרת, והכללים שם חוסמים כל מי שאינו בעל המקום
const spotName = () => info.meta ? 'לבית' : 'לכפר';
function setClosed(v) { net.setClosed(v).then(() => { info.closed = v; toast(v ? `הקישור ${spotName()} בוטל. רק אתם יכולים להיכנס.` : `הקישור ${spotName()} פעיל שוב.`); }).catch(e => { console.warn(e); toast('הפעולה לא הצליחה. נסו שוב.'); }); }
function revoke() {
  if (!net.canClose) return toast('ביטול קישור ייפתח אחרי עדכון הכללים ב־Firebase.');
  sheet({ title: 'לבטל את הקישור?', text: `כל מי שקיבל את הקישור ${spotName()} לא יוכל להיכנס, ומי שנמצא כאן עכשיו ייצא. התכנים נשארים אצלכם, ואפשר לפתוח את הקישור שוב.`, actions: [{ label: 'לבטל את הקישור', main: true, run: () => setClosed(true) }, { label: 'להשאיר פעיל', run() {} }] });
}
const reopen = () => sheet({ title: 'הקישור מבוטל', text: `רק אתם יכולים להיכנס. אם תפתחו אותו שוב, גם מי שקיבל את הקישור ${spotName()} בעבר יוכל להיכנס.`, actions: [{ label: 'לפתוח את הקישור שוב', main: true, run: () => setClosed(false) }] });
const mine = () => info.owner === net.uid ? revoke : null;
// הזמנה ישירה לבית שלי, מכל מקום בכפר
const toMine = { label: 'להזמין ישר לבית שלי', run: () => inviteHome() };
async function inviteHome() {
  try {
    const h = (await net.profile()).home; if (!h) return sheet({ title: 'להזמין לבית שלי', text: 'קודם בוחרים בית. אחר כך אפשר לשלוח קישור שמוביל ישר אליו.', actions: [{ label: 'לבחור לעצמי בית', main: true, keep: true, run: () => homes.pick() }] });
    const { meta: m, card, closed } = await net.preview(h); if (closed) return toast('הקישור לבית שלכם מבוטל. היכנסו לבית ולחצו "להזמין" כדי לפתוח אותו.'); if (!online) return toast('זו הדגמה. קישורי הזמנה יעבדו באתר עצמו.');
    shareSheet(app, { title: 'להזמין לבית שלי', card: m.name, text: invitation(card, m), url: linkTo(h), src: `assets/outside/${m.out || m.scene}.webp`, note: 'הקישור מוביל ישר לבית שלכם, ולא לכפר.' });
  } catch (e) { console.warn(e); toast('הפעולה לא הצליחה. נסו שוב.'); }
}
$('invite').onclick = () => {
  if (rooms[world.roomId].sealed) return toast('החדר הזה פתוח רק לשניכם. אי אפשר להזמין אליו אחרים.');
  if (info.closed) return reopen(); if (!online) return toast('זו הדגמה. קישורי הזמנה יעבדו באתר עצמו.'); const m = info.meta;
  shareSheet(app, m ? { title: 'להזמין לבית', card: m.name, text: invitation(host.card, m), url: linkTo(house), src: `assets/outside/${m.out || m.scene}.webp`, revoke: mine(), more: info.owner === net.uid ? [{ label: 'להזמין לפגישה במועד מסוים', run: host.meetInvite }] : [toMine], note: host.card ? 'הקישור נפתח על הדף האישי, ומשם נכנסים ישר לבית. המגירה נשארת פרטית.' : 'מי שמקבל את הקישור רואה את הקיר ואת המדף. המגירה נשארת פרטית.' }
    : { title: 'להזמין לכפר', card: 'יושבים סביב האש', text: 'בואו לשבת איתי סביב האש ב־Curiocity:', url: linkTo(house), src: 'assets/clearing/scene.webp', revoke: mine(), more: [toMine], note: 'מי שמקבל את הקישור יכול להיכנס לכפר הזה.' });
};
$('leave').onclick = () => rooms[world.roomId]?.home ? homes.spot('exit') : rooms[world.roomId]?.sealed ? back() : out(); // מהבית יוצאים לכל מקום בכפר
const place = (type, data) => net.addObject({ id: 'o' + rand(12), type, ...spot(), data, by: net.uid, byName: self.name, t: Date.now() });
const homes = createHomes({ card: o => host.setCard(o), host: () => host.open(), inviteHome: () => inviteHome(), out: () => out(), net: () => net, info: () => info, house: () => house, name: () => me.name, inHome: () => !!rooms[world.roomId]?.home, village: () => mem.get('village'), world, sheet, closeSheet, form, toast, go, rand, place, wanted: new URLSearchParams(location.search).get('i'), share: o => info.closed ? reopen() : online ? shareSheet(app, { ...o, url: linkTo(house, o.item) }) : toast('זו הדגמה. שיתוף יעבוד באתר עצמו.') });
const MEET = 'חדר פגישה', host = createHost({ sign: $('host'), roomName: MEET, net: () => net, info: () => info, name: () => me.name, inHome: () => !!info?.meta && !!rooms[world.roomId]?.home, sheet, closeSheet, form, toast, rand, google: () => homes.google(), invite: () => $('invite').click(), enter: h => { mem.set('meet-home', house); go(h); }, seen: () => mem.get('meet-seen') || 0, saw: t => mem.set('meet-seen', Math.max(t, mem.get('meet-seen') || 0)), share: o => info.closed ? reopen() : online ? shareSheet(app, { ...o, url: linkTo(house), src: `assets/outside/${info.meta.out || info.meta.scene}.webp` }) : toast('זו הדגמה. קישורי הזמנה יעבדו באתר עצמו.') });
$('host').onclick = () => host.open();
const back = () => info.meta?.name === MEET && mem.get('meet-home') ? go(mem.get('meet-home')) : go(mem.get('village') || rand(20), 'healing'); // מחדר הטיפול חוזרים למרחב הטיפולים
const healing = createHealing({ net: () => net, info: () => info, house: () => house, name: () => me.name, sheet, form, toast, rand, go, google: () => homes.google(), seen: () => mem.get('healing-seen') || 0, saw: t => mem.set('healing-seen', t) });
const boards = createBoards({ net: () => net, info: () => info, name: () => me.name, sheet, form, toast, rand, linkify, seen: t => mem.set('ideas-seen', t) });

/* ---------- מי בחדר ובדיקת קול ---------- */
let listOpen = false; const words = { connected: 'הקול מחובר', connecting: 'מתחבר…', new: 'מתחבר…', none: 'מתחבר…', disconnected: 'החיבור נקטע, מנסה שוב', failed: 'אין חיבור קול ברשת הזאת', closed: 'מנותק' };
$('who').onclick = () => { listOpen = true; const ul = document.createElement('ul'); ul.id = 'plist'; sheet({ title: 'מי כאן', body: ul, onClose: () => { listOpen = false; } }); people(); };
async function people() {
  if (!listOpen || !$('plist')) return; const rows = [];
  for (const [id, d] of Object.entries(all())) {
    const li = document.createElement('li'), a = document.createElement('span'); a.className = 'mini'; a.innerHTML = beingHTML(d.look, d.skin); const t = document.createElement('span'); const b = document.createElement('b'); b.textContent = d.name; const s = document.createElement('small'), st = voice.state(id), q = st === 'connected' ? await voice.stats(id) : null;
    s.textContent = d.bot ? 'דמות הדגמה' : words[st] + (q?.rtt ? `, השהיה ${q.rtt} אלפיות שנייה` : '') + (!d.mic ? ', מיקרופון סגור' : voice.level(id) > .004 ? ', נשמע עכשיו' : ''); t.append(b, s); li.append(a, t);
    if (!d.bot && info.owner === net.uid) { const k = document.createElement('button'); k.type = 'button'; k.textContent = 'להוציא'; k.onclick = () => net.kick(id).then(() => toast(d.name + ' מחוץ לבית.')).catch(() => toast('לא הצלחנו. נסו שוב.')); li.append(k); }
    rows.push(li);
  }
  const ul = $('plist'); if (!ul) return; if (!rows.length) { const li = document.createElement('li'); li.textContent = 'רק אתם כאן. שלחו הזמנה לחברים.'; rows.push(li); } ul.replaceChildren(...rows);
}
window.__curio = { world, voice, ambience, radio, get self() { return self; }, get net() { return net; }, get house() { return house; }, app, homes, healing, host, go };
