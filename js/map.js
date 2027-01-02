// מפת הכפר: מחפשים חבר לפי שם, ומגיעים אליו ישר או בדרך הרפתקאות שעוברת בכמה מקומות.
// רואים רק את מי שנמצא במקומות הפתוחים של הכפר. מי שבתוך בית לא מופיע, ולבית נכנסים רק דרך הדלת שלו.
// חדר עם private: true ב-data/rooms.js: לא קוראים ולא מראים מי נמצא בו, גם לא למי שנמצא שם.
import { rooms, places } from '../data/rooms.js';
import { beingHTML } from './art.js';
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const W = 700, H = 760, SPARE = [[572, 672], [112, 690], [350, 250]]; // SPARE: למקום חדש שעוד אין לו at
const wait = ms => new Promise(r => setTimeout(r, ms)), shuffle = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const open = () => Object.keys(places).filter(k => rooms[places[k].room]);
const keyOf = room => open().find(k => places[k].room === room), nameOf = k => rooms[places[k].room].name, hidden = room => !!rooms[room]?.private;
const inside = n => /^ה/.test(n) ? 'ב' + n.slice(1) : 'ב' + n;                     // הנחל: בנחל
const plain = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f\u0591-\u05c7]/g, '').replace(/["'׳״\u200e\u200f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

// דרך הרפתקאות: מסלול על רשת השבילים עם שתיים או שלוש תחנות לפני היעד. from יכול להיות ריק, כשיוצאים מבית
export function adventure(from, to) {
  const all = open().filter(k => k === to || !hidden(places[k].room)), linked = (a, b) => places[a].to?.includes(b) || places[b].to?.includes(a), want = Math.min(2 + Math.round(Math.random()), all.filter(k => k !== from && k !== to).length);
  const walk = (at, path) => { if (path.length === want) return !at || linked(at, to) ? path : null; for (const k of shuffle(all)) if (k !== from && k !== to && !path.includes(k) && (!at || linked(at, k))) { const r = walk(k, [...path, k]); if (r) return r; } return null; };
  return [...(walk(from, []) || shuffle(all.filter(k => k !== from && k !== to)).slice(0, want)), to];
}

/* ---------- ציור המפה: יער ממעוף הציפור, נהר, הר ושבילים ---------- */
function layout() { let n = 0; return Object.fromEntries(open().map(k => [k, places[k].at || SPARE[n++ % SPARE.length]])); }
// הקשת זהה בשני הכיוונים, כדי שהמסלול המנוקד ייפול בדיוק על השביל המצויר
const curve = (a, b) => { const [p, q] = a[0] * 1e3 + a[1] < b[0] * 1e3 + b[1] ? [a, b] : [b, a], dx = q[0] - p[0], dy = q[1] - p[1], s = (p[0] + q[1]) % 2 ? .13 : -.13; return `M${a[0]} ${a[1]}Q${(p[0] + q[0]) / 2 - dy * s} ${(p[1] + q[1]) / 2 + dx * s} ${b[0]} ${b[1]}`; };
function terrain(at) {
  let seed = 11; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, spots = Object.values(at), river = [[150, 0], [138, 110], [60, 215], [125, 330], [225, 440], [245, 540], [205, 650], [255, 760]];
  const flow = river.slice(1).reduce((d, p, i) => { const q = river[i], m = (q[1] + p[1]) / 2; return d + `C${q[0]} ${m} ${p[0]} ${m} ${p[0]} ${p[1]}`; }, `M${river[0]}`);
  const done = new Set(), ways = []; for (const k in at) for (const t of places[k].to || []) { const id = [k, t].sort().join(); if (at[t] && !done.has(id) && Math.hypot(at[k][0] - at[t][0], at[k][1] - at[t][1]) < 430) { done.add(id); ways.push([at[k], at[t]]); } }
  const wet = (x, y) => river.some((p, i) => i && y >= river[i - 1][1] - 10 && y <= p[1] + 10 && Math.abs(x - (river[i - 1][0] + (p[0] - river[i - 1][0]) * (y - river[i - 1][1]) / (p[1] - river[i - 1][1]))) < 44);
  const trod = (x, y) => ways.some(([a, b]) => { const t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2))); return Math.hypot(x - a[0] - (b[0] - a[0]) * t, y - a[1] - (b[1] - a[1]) * t) < 30; });
  let trees = ''; for (let y = -10; y < H + 40; y += 31) for (let x = -10; x < W + 30; x += 37) { const px = x + r() * 26, py = y + r() * 22, s = .62 + r() * .55, a = r() * 360, kind = r(); if (spots.some(p => Math.hypot(px - p[0], py - p[1]) < 84) || wet(px, py) || trod(px, py) || (px > 455 && py < 250 && px + py < 860 && kind < .75)) continue; trees += `<use href="#${kind < .42 ? 'mp-palm' : kind < .8 ? 'mp-bush' : 'mp-bush2'}" transform="translate(${px.toFixed(0)} ${py.toFixed(0)}) scale(${s.toFixed(2)}) rotate(${a.toFixed(0)})"/>`; }
  const leaf = [0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => `<path transform="rotate(${a + i % 2 * 9})" d="M0 0C7-9 9-20 1-31C-7-20-6-9 0 0Z" fill="${i % 2 ? '#4f7f37' : '#6c9a42'}"/>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs>
<radialGradient id="mp-land" cx=".62" cy=".3" r=".95"><stop offset="0" stop-color="#5d8340"/><stop offset=".6" stop-color="#3c6231"/><stop offset="1" stop-color="#21401f"/></radialGradient>
<g id="mp-palm"><ellipse cx="-5" cy="8" rx="27" ry="23" fill="#10240f66"/>${leaf}<circle r="4" fill="#2f5426"/></g>
<g id="mp-bush"><ellipse cx="-5" cy="7" rx="24" ry="20" fill="#10240f66"/><path d="M-20 2C-25-12-12-22-2-19C8-27 24-14 20-2C26 12 10 22 0 18C-10 24-24 14-20 2Z" fill="#3f6f30"/><path d="M-4-4C-5-13 5-18 11-12C19-10 17 1 10 2C4 6-4 3-4-4Z" fill="#608f3d"/></g>
<g id="mp-bush2"><ellipse cx="-4" cy="6" rx="19" ry="16" fill="#10240f66"/><path d="M-15 0C-18-11-5-18 3-14C14-16 19-3 14 5C12 16-3 17-8 11C-15 12-18 6-15 0Z" fill="#2f5c2b"/><circle cx="-3" cy="-5" r="2.600" fill="#ef8a55"/><circle cx="6" cy="2" r="2.600" fill="#ef8a55"/><circle cx="-5" cy="5" r="2" fill="#f3c26a"/></g></defs>
<rect width="${W}" height="${H}" fill="url(#mp-land)"/>
<g stroke-linejoin="round"><path d="M455 245L478 128L520 72L556 20L604 44L668 12L720 70V330L640 262L560 282Z" fill="#14281699" transform="translate(-9 12)"/><path d="M455 245L478 128L520 72L556 20L604 44L668 12L720 70V330L640 262L560 282Z" fill="#6f6a5b"/><path d="M556 20L604 44L590 130L640 262L560 282L540 160Z" fill="#8d8671"/><path d="M604 44L668 12L720 70V180L650 120Z" fill="#a39b82"/><path d="M478 128L520 72L540 160L500 215Z" fill="#5a574b"/><path d="M640 262L650 120L720 180V330Z" fill="#7c7663"/></g>
<g fill="none" stroke-linecap="round"><path d="${flow}" stroke="#d6c58e" stroke-width="46"/><path d="${flow}" stroke="#2f7f80" stroke-width="35"/><path d="${flow}" stroke="#58aaa3" stroke-width="20"/><path d="${flow}" stroke="#d8f0e0" stroke-width="2.500" stroke-dasharray="16 34 7 46" transform="translate(5 0)"/><path d="${flow}" stroke="#d8f0e0" stroke-width="2" stroke-dasharray="9 51 21 30" transform="translate(-6 9)"/>
<path d="M124 0V70M138 0V84M152 0V74M166 0V64" stroke="#f2fbf4" stroke-width="6" opacity=".85"/>
${ways.map(([a, b]) => `<path d="${curve(a, b)}" stroke="#1a2f18" stroke-opacity=".45" stroke-width="19"/>`).join('')}${ways.map(([a, b]) => `<path d="${curve(a, b)}" stroke="#d9be83" stroke-width="12"/>`).join('')}</g>
${spots.map(p => `<ellipse cx="${p[0]}" cy="${p[1] + 12}" rx="82" ry="74" fill="#d9be83"/>`).join('')}${trees}<path class="route" fill="none"/></svg>`;
}

/* ---------- החיפוש והמסע ---------- */
export function createFinder(c) {
  const bar = document.getElementById('quest'), view = document.getElementById('view'); let trip = null, hopping = false;
  const face = d => el('span', { className: 'mini', innerHTML: beingHTML(d.look, d.skin) });
  const flat = seen => Object.entries(seen).flatMap(([room, l]) => Object.entries(l).filter(([id]) => id !== c.uid()).map(([id, d]) => ({ id, room, name: String(d.name || ''), look: d.look, skin: d.skin })));
  // מי נמצא איפה. בתוך בית מסתכלים על הכפר שממנו באנו, ומוסיפים את מי שיושב איתנו בחדר
  function watch(cb) {
    const s = { seen: {}, homes: {}, state: 'load' }, v = keyOf(c.world.roomId) ? c.house() : c.village(), now = () => { const near = Object.entries(hidden(c.world.roomId) ? {} : c.near()).map(([id, d]) => ({ id, room: c.world.roomId, name: String(d.name || ''), look: d.look, skin: d.skin })), ids = new Set(near.map(p => p.id)); return [...near, ...flat(s.seen).filter(p => !ids.has(p.id) && p.room !== c.world.roomId)]; };
    const off = v ? c.net().lookout(v, open().map(k => places[k].room).filter(r => !hidden(r)), { people: l => { s.seen = l; s.state = 'ok'; cb?.(); }, homes: l => { s.homes = l || {}; cb?.(); }, denied: () => { if (s.state === 'load') s.state = 'shut'; cb?.(); } }) : () => {};
    if (!v) s.state = 'none'; return { off, get people() { return now(); }, get homes() { return Object.entries(s.homes).filter(([id, h]) => id !== c.uid() && !hidden(h.scene)).map(([, h]) => h); }, get state() { return s.state; }, at: id => now().find(p => p.id === id) };
  }
  const where = p => rooms[p.room]?.home ? 'כאן איתכם בבית' : p.room === c.world.roomId ? 'כאן לידכם, ' + inside(rooms[p.room].name) : inside(rooms[p.room].name);

  function show() {
    stop(); const at = layout(), here = keyOf(c.world.roomId) || null; let picked = null, way = null, timer;
    const input = el('input', { id: 'seek', type: 'search', maxLength: 20, autocomplete: 'off', placeholder: 'שם של חבר', enterKeyHint: 'search' }), found = el('div', { className: 'found-list' }), map = el('div', { className: 'map', innerHTML: terrain(at) }), crowd = el('div', { className: 'crowd' });
    found.setAttribute('aria-live', 'polite'); const pos = (e, [x, y]) => { e.style.left = x / W * 100 + '%'; e.style.top = y / H * 100 + '%'; return e; };
    for (const k of Object.keys(at)) { const im = el('img', { alt: '', src: rooms[places[k].room].dir + 'small.webp' }); im.onerror = () => { im.onerror = null; im.src = rooms[places[k].room].dir + 'scene.webp'; }; const b = pos(el('button', { type: 'button', className: 'stop' + (k === here ? ' here' : '') }, el('span', {}, im), el('b', { textContent: nameOf(k) })), at[k]); b.dataset.k = k; b.setAttribute('aria-label', k === here ? nameOf(k) + ', אתם כאן' : 'לעבור אל ' + nameOf(k)); b.onclick = () => { if (k === here) return c.toast('אתם כבר כאן.'); c.closeSheet(); hop(places[k].room); }; map.append(b); }
    map.append(crowd); const body = el('div', { className: 'finder' }, el('label', { htmlFor: 'seek', textContent: 'את מי מחפשים?' }), input, found, map), w = watch(() => { clearTimeout(timer); timer = setTimeout(paint, 120); });
    function route() { const line = way && at[way[way.length - 1]] ? [...(here ? [here] : []), ...way] : []; map.querySelector('.route').setAttribute('d', line.slice(1).map((k, i) => curve(at[line[i]], at[k])).join('')); map.querySelectorAll('.stop').forEach(b => { const i = way ? way.indexOf(b.dataset.k) : -1; b.classList.toggle('goal', i >= 0 && i === way.length - 1); b.classList.toggle('via', i >= 0 && i < way.length - 1); }); }
    function pick(p) { picked = p.id; const k = keyOf(p.room); way = k ? adventure(here, k) : null; paint(); found.scrollIntoView({ block: 'nearest' }); }
    function card(p) {
      const k = keyOf(p.room), near = p.room === c.world.roomId; if (k && way?.[way.length - 1] !== k) way = adventure(here, k); const acts = el('div', { className: 'ways' }); const b = (cls, t, sub, run) => acts.append(el('button', { type: 'button', className: cls, onclick: () => { c.closeSheet(); run(); } }, el('b', { textContent: t }), el('small', { textContent: sub })));
      b('straight', near ? 'ללכת אל ' + p.name : 'ישר אל ' + p.name, near ? 'כמה צעדים מכם' : 'מעבר אחד ' + 'אל ' + nameOf(k), () => start(p, k ? [k] : []));
      if (k) { const l = [...way]; b('wander', 'בדרך ההרפתקאות', 'דרך ' + l.slice(0, -1).map(nameOf).join(', '), () => start(p, l)); }
      const back = el('button', { type: 'button', className: 'again', textContent: 'לחפש מישהו אחר', onclick: () => { picked = way = null; input.value = ''; paint(); input.focus(); } }); return [el('div', { className: 'who-found' }, face(p), el('span', {}, el('b', { textContent: p.name }), el('small', { textContent: where(p) }))), acts, back];
    }
    const line = t => el('p', { className: 'hint', textContent: t }), row = (pic, name, sub, label, run) => el('li', {}, pic, el('span', {}, el('b', { textContent: name }), el('small', { textContent: sub })), el('button', { type: 'button', textContent: label, onclick: run }));
    let drawn = ''; function paint() {
      if (!map.isConnected && drawn) return; const people = w.people, q = plain(input.value), now = picked && people.find(p => p.id === picked), sig = JSON.stringify([people.map(p => [p.id, p.name, p.room, p.look, p.skin]), w.homes, q, picked, w.state]); if (sig === drawn) return; drawn = sig;
      crowd.replaceChildren(...Object.keys(at).flatMap(k => { const l = people.filter(p => p.room === places[k].room).sort((a, b) => (b.id === picked) - (a.id === picked)), n = l.length > 3 ? 2 : l.length, out = l.slice(0, n).map((p, i) => { const b = pos(el('button', { type: 'button', className: 'pin' + (p.id === picked ? ' on' : ''), title: p.name, onclick: () => pick(p) }, face(p)), [at[k][0] + 62 - i * 50, at[k][1] - 44]); b.setAttribute('aria-label', p.name + ', ' + where(p)); return b; }); if (l.length > n) out.push(pos(el('span', { className: 'more', textContent: '+' + (l.length - n) }), [at[k][0] - 38, at[k][1] - 44])); return out; }));
      if (now) found.replaceChildren(...card(now));
      else {
        const lost = picked; picked = way = null;
        if (w.state === 'none' || w.state === 'shut') found.replaceChildren(line(w.state === 'none' ? 'עוד לא הייתם בכפר, ולכן אין את מי לחפש. נגיעה במקום על המפה לוקחת אליו.' : 'הכפר סגור עכשיו, ולכן אי אפשר לראות מי נמצא בו.'));
        else if (!q) found.replaceChildren(line(lost ? 'מי שחיפשתם כבר לא בכפר.' : w.state === 'load' ? 'מסתכלים מי נמצא בכפר…' : people.length ? 'כתבו שם, או געו בדמות על המפה. נגיעה במקום עוברת אליו.' : 'אין עכשיו עוד אף אחד בכפר. נגיעה במקום על המפה עוברת אליו.'));
        else {
          const hit = people.filter(p => plain(p.name).includes(q)).sort((a, b) => plain(b.name).startsWith(q) - plain(a.name).startsWith(q) || a.name.localeCompare(b.name, 'he')), doors = w.homes.filter(h => plain(h.name).includes(q)), ul = el('ul', { className: 'rows' });
          for (const p of hit.slice(0, 20)) ul.append(row(face(p), p.name, where(p), 'איך מגיעים', () => pick(p)));
          for (const h of doors.slice(0, 8)) ul.append(row(el('span', { className: 'thumb' }, el('img', { alt: '', src: `assets/outside/${/^(hut|pavilion|stilts|lodge)$/.test(h.out || h.scene) ? h.out || h.scene : 'hut'}.webp` })), h.name, 'בית בכפר. נכנסים אם הדלת פתוחה', 'לבקר', () => { c.closeSheet(); c.go(h.h); }));
          found.replaceChildren(...(hit.length ? [] : [line(`אין עכשיו בכפר מישהו בשם "${input.value.trim()}".` + (doors.length ? ' אולי בבית:' : ' מי שנמצא בתוך בית לא מופיע במפה.'))]), ...(ul.children.length ? [ul] : []));
        }
      }
      route();
    }
    input.oninput = () => { picked = way = null; paint(); }; input.onkeydown = e => { if (e.key !== 'Enter') return; e.preventDefault(); const hit = w.people.filter(p => plain(p.name).includes(plain(input.value))); if (input.value.trim() && hit.length === 1) { input.blur(); pick(hit[0]); } };
    c.sheet({ title: 'מפת הכפר', body, onClose: () => { clearTimeout(timer); w.off(); } }); paint();
  }

  /* מסע: trip חי עד שמגיעים, עוצרים, או בוחרים לבד ללכת למקום אחר */
  async function hop(room) { while (c.moving()) await wait(120); if (c.world.roomId === room) return true; hopping = true; try { await c.hop(room); } finally { hopping = false; } return c.world.roomId === room; }
  function stop() { if (!trip) return; const t = trip; trip = null; t.w.off(); t.next?.(); bar.hidden = true; }
  async function start(p, way) {
    stop(); const t = trip = { w: watch(), auto: 0, next: null }, n = way.length; way.forEach(k => c.warm(places[k].room));
    for (let i = 0; i < n - 1; i++) { if (!await hop(places[way[i]].room)) { if (trip === t) stop(); return; } if (trip !== t) return; if (await visit(t, p, way, i) === 'straight') break; if (trip !== t) return; }
    for (let tries = 0; tries < 3; tries++) { // החבר יכול לעבור מקום בזמן הדרך
      const now = t.w.at(p.id) || (tries ? null : { room: n ? places[way[n - 1]].room : c.world.roomId }); if (!now) break; if (!await hop(now.room)) { if (trip === t) stop(); return; } if (trip !== t) return;
      for (let k = 0; k < 25 && !c.near()[p.id]; k++) { await wait(160); if (trip !== t) return; if (t.w.at(p.id) && t.w.at(p.id).room !== now.room) break; }
      const d = c.near()[p.id]; if (d) { stop(); const side = d.x > c.world.me.x ? -1 : 1; c.world.goTo(d.x + side * 62, d.y + 8, () => { c.toast('הגעתם אל ' + p.name + '.'); glow(p.id); }, 12000); return; }
    }
    stop(); c.toast(p.name + ' כבר לא בכפר. אפשר לחפש שוב במפה.');
  }
  function glow(id) { const e = c.world.beings.get(id)?.e; if (!e) return; e.classList.add('found'); setTimeout(() => e.classList.remove('found'), 5000); }
  // תחנה בדרך: הדמות הולכת לפינה אחת במקום, ואז ממשיכים. נגיעה בקרקע עוצרת את ההמשך האוטומטי
  function visit(t, p, way, i) {
    return new Promise(done => {
      const k = way[i], r = rooms[places[k].room], spots = r.zones.filter(z => z.name && z.id !== 'circle'), z = spots[Math.floor(Math.random() * spots.length)]; let timer;
      const end = v => { clearTimeout(timer); t.next = t.hold = null; bar.hidden = true; done(v); }, say = el('p', { textContent: (places[k].about ? places[k].about + ' ' : '') }), note = el('small', { textContent: 'ממשיכים לבד עוד רגע. נגיעה בקרקע עוצרת, ואפשר לטייל.' });
      const b = (cls, text, run) => el('button', { type: 'button', className: cls, textContent: text, onclick: run });
      bar.replaceChildren(el('h3', { textContent: `תחנה ${i + 1} מתוך ${way.length - 1}: ${r.name}` }), say, note, el('div', {}, b('on', 'להמשיך אל ' + nameOf(way[i + 1]), () => end('next')), b('', 'ישר אל ' + p.name, () => end('straight')), b('', 'להישאר כאן', () => stop()))); bar.hidden = false;
      t.next = () => end('stop'); t.hold = () => { clearTimeout(timer); t.hold = null; note.textContent = 'מטיילים בקצב שלכם. כשתרצו, ממשיכים.'; };
      const on = () => { timer = setTimeout(() => { if (document.querySelector('dialog[open]')) t.hold?.(); else if (t.hold) end('next'); }, 4500); };
      if (z) c.world.goTo(z.x, z.y, () => { if (trip === t && t.hold) on(); }, 9000); else on();
    });
  }
  view.addEventListener('click', e => { if (e.isTrusted) trip?.hold?.(); }, true); addEventListener('keydown', e => { if (/^Arrow/.test(e.key)) trip?.hold?.(); });
  return { show, stop, left() { if (!hopping) stop(); }, get trip() { return !!trip; } };
}
