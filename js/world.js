// הזירה: הצילום, מצלמה, הליכה, ישיבה ועומק. לא יודעת דבר על רשת או קול.
import { rooms } from '../data/rooms.js';
import { beingHTML, thing } from './art.js';
import { objectTypes } from './objects/index.js';
import { createFx } from './fx.js';
const el = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; parent?.append(e); return e; };
const still = matchMedia('(prefers-reduced-motion:reduce)'), CELL = 9, BAR = 74; // BAR: רצועה מתחת לצילום לסרגל הכפתורים

export function createWorld(view, hooks) {
  const cam = el('div', 'cam', view), bg = el('img', 'bg', cam), layer = el('div', 'layer', cam); bg.alt = ''; bg.draggable = false;
  let room, roomId, scale = 1, beings = new Map(), objs = new Map(), seats = [], me = null, seat = null, last = 0, goal = null, keys = new Set(), zone = '', camX = 0, camY = 0, look = [0, 0], fx = null, grid, gw, gh, slots = [], shelfEls = [];
  const tall = y => Math.max(16, room.depth.k * (y - room.depth.y0));

  function fit() { if (!room) return; scale = Math.max(view.clientWidth / room.w, (view.clientHeight - BAR) / room.h); follow(1); }
  addEventListener('resize', fit);

  /* איפה אפשר ללכת */
  const inPoly = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  const free = (x, y) => room.walk.some(p => inPoly(p, x, y)) && !room.blocks.some(b => Math.hypot((x - b.x) / b.rx, (y - b.y) / b.ry) < 1);
  const open = (i, j) => i >= 0 && j >= 0 && i < gw && j < gh && grid[j * gw + i];
  function buildGrid() { gw = Math.ceil(room.w / CELL); gh = Math.ceil(room.h / CELL); grid = new Uint8Array(gw * gh); for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) grid[j * gw + i] = free((i + .5) * CELL, (j + .5) * CELL); }
  const cell = v => Math.floor(v / CELL), mid = i => (i + .5) * CELL;
  function near(x, y) { if (open(cell(x), cell(y))) return [x, y]; let best = [room.spawn[0], room.spawn[1]], d = 1e9; for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) if (grid[j * gw + i]) { const q = (mid(i) - x) ** 2 + ((mid(j) - y) * 1.6) ** 2; if (q < d) { d = q; best = [mid(i), mid(j)]; } } return best; }
  const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4); for (let i = 1; i < n; i++) if (!open(cell(a[0] + (b[0] - a[0]) * i / n), cell(a[1] + (b[1] - a[1]) * i / n))) return false; return true; };
  function route(from, to) { // A* על הרשת, ואז יישור הקו
    if (clear(from, to)) return [to];
    const s = cell(from[1]) * gw + cell(from[0]), g = cell(to[1]) * gw + cell(to[0]), gi = g % gw, gj = Math.floor(g / gw), cost = new Float32Array(gw * gh).fill(1e9), prev = new Int32Array(gw * gh).fill(-1), done = new Uint8Array(gw * gh); let list = [s]; cost[s] = 0;
    const est = k => Math.hypot(k % gw - gi, Math.floor(k / gw) - gj);
    while (list.length) { let bi = 0, bv = 1e9; for (let i = 0; i < list.length; i++) { const v = cost[list[i]] + est(list[i]); if (v < bv) { bv = v; bi = i; } } const k = list[bi]; list[bi] = list[list.length - 1]; list.pop(); if (k === g) break; if (done[k]) continue; done[k] = 1; const i = k % gw, j = Math.floor(k / gw);
      for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) { if (!di && !dj || !open(i + di, j + dj) || !open(i + di, j) || !open(i, j + dj)) continue; const n = (j + dj) * gw + i + di, c = cost[k] + (di && dj ? 1.414 : 1); if (c < cost[n]) { cost[n] = c; prev[n] = k; list.push(n); } } }
    if (prev[g] < 0) return []; const path = [to]; for (let k = prev[g]; k >= 0 && k !== s; k = prev[k]) path.push([mid(k % gw), mid(Math.floor(k / gw))]); path.reverse();
    const out = []; let at = from, i = 0; while (i < path.length) { let j = path.length - 1; while (j > i && !clear(at, path[j])) j--; out.push(at = path[j]); i = j + 1; } return out;
  }

  function load(id) {
    roomId = id; room = rooms[id]; layer.textContent = ''; beings.clear(); objs.clear(); me = seat = null; goal = null; zone = ''; look = [0, 0];
    cam.style.width = room.w + 'px'; cam.style.height = room.h + 'px'; bg.src = room.dir + 'scene.webp'; buildGrid();
    for (const f of room.front) { const i = el('img', 'front', layer); i.src = room.dir + f.src; i.alt = ''; i.draggable = false; i.style.cssText = `left:${f.x}px;top:${f.y}px;width:${f.w}px;z-index:${f.z}`; }
    seats = room.seats.map(s => {
      const h = tall(s.z) * s.size, b = el('button', 'seat', layer); b.type = 'button'; if (s.cushion === null) b.classList.add('bare'); else b.innerHTML = thing('c' + s.cushion); b.style.cssText = `left:${s.x}px;top:${s.y}px;width:${(h * .88).toFixed(1)}px;z-index:${s.z}`;
      b.addEventListener('click', e => { e.stopPropagation(); if (dragged) return; sit(s.id); }); const f = room.fire || s; return { ...s, h, b, from: near(s.x + (f.x - s.x) * (s.z - s.y > 3 ? .24 : 0), s.y + (f.y - s.y) * (s.z - s.y > 3 ? .24 : 0) + (s.z - s.y > 3 ? 0 : 6)) }; });
    for (const z of room.zones) if (z.sign) { const s = el('div', 'sign', layer); s.textContent = z.name; s.classList.add('way'); s.style.cssText = `left:${z.sign[0]}px;top:${z.sign[1]}px;z-index:${Math.round(z.sign[1])}`; s.addEventListener('click', e => { e.stopPropagation(); if (me && !dragged) goTo(z.x, z.y); }); }
    for (const s of room.spots || []) { const b = el('button', 'spot ' + s.kind, layer), [x, y, w, h] = s.rect; b.type = 'button'; b.setAttribute('aria-label', s.label); b.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; if (s.kind === 'radio') b.innerHTML = thing('radio') + thing('radio-on'); b.addEventListener('click', e => { e.stopPropagation(); if (dragged) return; if (s.door) { hooks.soon?.(s.to); goTo(x + w / 2, y + h, () => hooks.spot(s.kind, s), 900); } else hooks.spot(s.kind, s); }); if (s.at != null) { const g = el('span', 'sign hang', b); g.textContent = s.label; g.style.top = s.at * 100 + '%'; if (s.left) g.style.left = s.left * 100 + '%'; } // at: שלט שתלוי על המבנה עצמו. הוא חלק מהכפתור, לכן גם הוא נלחץ
      if (s.sign) { const g = el('div', 'sign', layer); g.textContent = s.label; g.style.cssText = `left:${s.sign[0]}px;top:${s.sign[1]}px;z-index:3`; } }
    slots = (room.slots || []).map(([x, y, w, h], i) => { const b = el('button', 'slot', layer); b.type = 'button'; b.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;--w:${w}px`; b.addEventListener('click', e => { e.stopPropagation(); if (!dragged) hooks.slot(i, b.item || null); }); return b; });
    shelfEls = (room.shelf || []).map(([x, y]) => { const i = el('i', 'token', layer); i.style.cssText = `left:${x}px;top:${y}px`; return i; });
    fx = createFx(layer, room); for (const o of room.fixed) addObject(o); seatUI(); fit();
  }

  /* כריות */
  const seatAt = (x, y) => seats.find(s => Math.abs(s.x - x) < 1.5 && Math.abs(s.y - y) < 1.5);
  const holder = s => [...beings.values()].find(b => b !== me && seatAt(b.tx, b.ty) === s);
  function seatUI() { for (const s of seats) { const who = seat === s ? me : holder(s); s.b.classList.toggle('taken', !!who); s.b.setAttribute('aria-label', who ? 'מקום תפוס' : 'לשבת כאן'); } }
  function sit(id) { const s = seats.find(q => q.id === id); if (!s || seat === s) return; if (holder(s)) return hooks.busy(); goTo(...s.from, () => { if (holder(s)) return hooks.busy(); seat = s; me.x = s.x; me.y = s.y; hop(me); seatUI(); hooks.moved(s.x, s.y); checkZone(); }); }
  function stand() { if (!seat) return; [me.x, me.y] = seat.from; seat = null; hop(me); seatUI(); hooks.moved(me.x, me.y); }
  function hop(b) { b.art.classList.remove('hop'); void b.art.offsetWidth; b.art.classList.add('hop'); }

  /* תכנים אישיים: מסגרות ומדף */
  function setItems(items, own, face) {
    slots.forEach((b, i) => { const it = items.find(o => o.place === 'wall' && o.slot === i) || null; b.item = it; b.classList.toggle('full', !!it); b.disabled = !it && !own; b.setAttribute('aria-label', it ? it.title || 'תמונה' : 'מסגרת ריקה. לתלות כאן'); b.replaceChildren(...(it ? [face(it)] : own ? [Object.assign(document.createElement('b'), { textContent: '+' })] : [])); });
    const s = items.filter(o => o.place === 'shelf'); shelfEls.forEach((e, i) => { e.innerHTML = s[i] ? thing(/youtu|spotify|soundcloud|music|podcast/.test(s[i].url || '') ? 'disc' : 'book') : ''; });
  }

  /* חפצים */
  function addObject(o) {
    const t = objectTypes[o.type]; if (!t || objs.has(o.id)) return; const [x, y] = near(o.x, Math.min(o.y, room.h - 14));
    const b = el('button', 'obj ' + o.type, layer); b.type = 'button'; b.style.cssText = `left:${x}px;top:${y}px;z-index:${Math.round(y)};--h:${tall(y).toFixed(1)}px`;
    t.draw(b, o); b.addEventListener('click', e => { e.stopPropagation(); if (dragged || hooks.tap(o, b, e, (then, ms) => goTo(x, y + 14, then, ms))) return; goTo(x, y + 14, () => hooks.open(o, b)); });
    objs.set(o.id, { b, fixed: room.fixed.some(f => f.id === o.id) });
  }
  function syncObjects(list) { const ids = new Set(list.map(o => o.id)); for (const [id, v] of objs) if (!v.fixed && !ids.has(id)) { v.b.remove(); objs.delete(id); } list.forEach(addObject); }

  /* תושבים */
  function being(id, d, mine) {
    let b = beings.get(id);
    if (!b) { const e = el('div', 'being' + (mine ? ' me' : ''), layer); el('i', 'shade', e); el('i', 'ripple', e); el('i', 'ripple two', e); const art = el('div', 'art', e), tag = el('span', 'tag', e), say = el('span', 'say', e); b = { id, e, art, tag, say, x: d.x, y: d.y, tx: d.x, ty: d.y }; beings.set(id, b); if (mine) me = b; }
    const face = hooks.face?.(id, mine) || ''; if (b.look !== d.look + ':' + d.skin || b.face !== face) { b.look = d.look + ':' + d.skin; b.face = face; b.art.innerHTML = beingHTML(d.look, d.skin, face); }
    b.tag.textContent = d.name; b.e.classList.toggle('talk', !!d.talk);
    if (d.say?.t && d.say.t !== b.sayT) { b.sayT = d.say.t; b.say.textContent = d.say.text; b.say.classList.add('on'); clearTimeout(b.sayC); b.sayC = setTimeout(() => b.say.classList.remove('on'), 4000 + d.say.text.length * 70); }
    if (d.act?.t && d.act.t !== b.actT) { b.actT = d.act.t; b.art.dataset.act = ''; void b.art.offsetWidth; b.art.dataset.act = d.act.k; }
    if (!mine && (b.tx !== d.x || b.ty !== d.y)) { const s = seatAt(d.x, d.y); if (s && !seatAt(b.tx, b.ty)) { b.x = s.x; b.y = s.y; hop(b); } b.tx = d.x; b.ty = d.y; }
    return b;
  }
  function syncBeings(map) { for (const id of [...beings.keys()]) if (beings.get(id) !== me && !map[id]) { beings.get(id).e.remove(); beings.delete(id); } for (const id in map) being(id, map[id]); seatUI(); }

  /* תנועה */
  // ms: לא מחכים יותר מזה. then מופעל תוך כדי הליכה, ונגיעה במקום אחר לפני כן מבטלת אותו
  function goTo(x, y, then, ms = Infinity) { const to = near(x, y); if (seat) stand(); look = [0, 0]; goal = { path: route(near(me.x, me.y), to), then, by: performance.now() + ms }; return to; }
  let drag = null, dragged = false;
  view.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, l: [...look] }; dragged = false; });
  addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!dragged && Math.hypot(dx, dy) < 10) return; dragged = true; look = [drag.l[0] - dx, drag.l[1] - dy]; follow(1); });
  addEventListener('pointerup', () => { if (dragged) clampLook(); drag = null; }); addEventListener('pointercancel', () => { drag = null; });
  view.addEventListener('click', e => { if (!me || dragged) return; const r = cam.getBoundingClientRect(), [x, y] = goTo((e.clientX - r.left) / scale, (e.clientY - r.top) / scale), m = el('i', 'mark', layer); m.style.cssText = `left:${x}px;top:${y}px;--h:${tall(y)}px`; setTimeout(() => m.remove(), 700); });
  const dirs = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  addEventListener('keydown', e => { if (dirs[e.key] && !e.target.closest?.('input,textarea,dialog')) { keys.add(e.key); e.preventDefault(); } });
  addEventListener('keyup', e => keys.delete(e.key)); addEventListener('blur', () => keys.clear());

  function checkZone() { const z = room.zones.find(z => Math.hypot((me.x - z.x) / z.rx, (me.y - z.y) / z.ry) < 1)?.id || ''; if (z !== zone) { zone = z; hooks.zone(z); } }
  function step(dt) {
    let dx = 0, dy = 0; const px = me.x, py = me.y, sp = 1.75 * tall(me.y) + 45;
    for (const k of keys) { dx += dirs[k][0]; dy += dirs[k][1]; }
    if (goal?.then && performance.now() > goal.by) { const f = goal.then; goal.then = null; f(); }
    if (dx || dy) { if (seat) stand(); goal = null; look = [0, 0]; const q = Math.hypot(dx, dy), nx = me.x + dx / q * sp * dt, ny = me.y + dy / q * sp * .6 * dt; if (open(cell(nx), cell(ny))) { me.x = nx; me.y = ny; } else if (open(cell(nx), cell(me.y))) me.x = nx; else if (open(cell(me.x), cell(ny))) me.y = ny; }
    else if (goal) {
      if (!goal.path.length) { const f = goal.then; goal = null; f?.(); if (!me) return; }
      else { let left = sp * dt; while (left > 0 && goal.path.length) { const [gx, gy] = goal.path[0], q = Math.hypot(gx - me.x, (gy - me.y) * 1.5); if (q <= left) { me.x = gx; me.y = gy; goal.path.shift(); left -= q; } else { me.x += (gx - me.x) * left / q; me.y += (gy - me.y) * left / q; left = 0; } } }
    }
    if (me.x !== px || me.y !== py) hooks.moved(me.x, me.y); checkZone();
  }
  const bounds = () => [view.clientWidth - room.w * scale, view.clientHeight - BAR - room.h * scale];
  function clampLook() { const [bx, by] = bounds(), x = view.clientWidth / 2 - me.x * scale, y = view.clientHeight * .56 - me.y * scale; look = [x - Math.min(0, Math.max(bx, x - look[0])), y - Math.min(0, Math.max(by, y - look[1]))]; }
  function follow(k) {
    if (!room) return; const x = me ? me.x : room.spawn[0], y = me ? me.y : room.spawn[1], [bx, by] = bounds();
    const tx = Math.min(0, Math.max(bx, view.clientWidth / 2 - x * scale - look[0])), ty = Math.min(0, Math.max(by, view.clientHeight * .56 - y * scale - look[1]));
    camX += (tx - camX) * k; camY += (ty - camY) * k; cam.style.transform = `translate(${camX.toFixed(1)}px,${camY.toFixed(1)}px) scale(${scale})`;
  }
  function frame(t) {
    const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (me) step(dt);
    for (const b of beings.values()) {
      if (b !== me) { const k = Math.min(1, dt * 9); b.x += (b.tx - b.x) * k; b.y += (b.ty - b.y) * k; }
      const vx = b.x - (b.px ?? b.x), vy = b.y - (b.py ?? b.y); b.px = b.x; b.py = b.y; const s = b === me ? seat : seatAt(b.tx, b.ty);
      b.e.classList.toggle('walk', !s && Math.abs(vx) + Math.abs(vy) > .3); b.e.classList.toggle('sits', !!s); if (Math.abs(vx) > .4 && !s) b.art.classList.toggle('flip', vx < 0);
      const h = s ? s.h : tall(b.y); if (Math.abs(h - (b.h || 0)) > .4) { b.h = h; b.e.style.setProperty('--h', h.toFixed(1) + 'px'); }
      b.e.style.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px)`; b.e.style.zIndex = s ? s.z + 1 : Math.round(b.y);
    }
    fx?.(t); follow(still.matches || dragged && drag ? 1 : Math.min(1, dt * 5)); requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { load, fit, shown: () => bg.decode().catch(() => {}), setItems, being, syncBeings, syncObjects, goTo, sit, near, get me() { return me; }, get seat() { return seat?.id || null; }, get room() { return room; }, get roomId() { return roomId; }, get zone() { return zone; }, beings };
}
