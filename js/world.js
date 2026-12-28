// הזירה: ציור החדר, מצלמה, תנועה, עומק. לא יודעת דבר על רשת או קול.
import { SIZE, rooms } from '../data/rooms.js';
import { roomSVG, plantSVG, plantKinds, glowSVG, beingSVG, rng } from './art.js';
import { objectTypes } from './objects/index.js';
const el = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; parent?.append(e); return e; };
const still = matchMedia('(prefers-reduced-motion:reduce)');
const SPEED = 270;

export function createWorld(view, hooks) {
  const cam = el('div', 'cam', view), bg = el('div', 'bg', cam), layer = el('div', 'layer', cam);
  let room, roomId, scale = 1, beings = new Map(), objs = new Map(), greens = [], me = null, last = 0, goal = null, keys = new Set(), zone = '', camX = 0, camY = 0;

  function fit() { scale = Math.max(view.clientWidth / SIZE.w, view.clientHeight / SIZE.h, .68); follow(1); }
  addEventListener('resize', fit);

  function load(id) {
    roomId = id; room = rooms[id]; bg.innerHTML = roomSVG(room); layer.textContent = ''; beings.clear(); objs.clear(); greens = []; me = null; goal = null; zone = '';
    const r = rng(room.seed + 5), busy = [...room.fixed.map(o => [o.x, o.y, 120]), ...room.corners.map(c => [c.x, c.y, c.r + 95]), [room.stage.x, room.stage.y + 30, 225], [...room.spawn, 210], ...room.blocks.map(b => [b.x, b.y, b.rx + (room.glow ? 215 : 100)]), ...[.2, .4, .6, .8].map(t => { const d = room.fixed.find(o => o.type === 'door'); return [room.spawn[0] + (d.x - room.spawn[0]) * t, room.spawn[1] + (d.y - room.spawn[1]) * t + 40, 100]; })];
    const put = (x, y, s, kind) => { const g = el('div', 'green', layer); g.innerHTML = plantSVG(kind || plantKinds[Math.floor(r() * plantKinds.length)], room.colors.plants[Math.floor(r() * 6)]); g.style.cssText = `left:${x - 100 * s}px;top:${y - 210 * s}px;width:${200 * s}px;z-index:${Math.round(y)}`; greens.push({ g, x, y, lean: 0 }); };
    for (let x = -10; x < SIZE.w + 40; x += 82) put(x + r() * 30, SIZE.horizon + 34 + r() * 24, .75 + r() * .5);
    for (let y = 520; y < SIZE.h; y += 105) { put(18 + r() * 34, y, .9 + r() * .4); put(SIZE.w - 18 - r() * 34, y + 40, .9 + r() * .4); }
    for (let x = 30; x < SIZE.w; x += 118) put(x + r() * 40, SIZE.h + 20 + r() * 34, .95 + r() * .4);
    for (let i = 0; i < 60; i++) { const x = 130 + r() * (SIZE.w - 260), y = 500 + r() * 800; if (busy.every(b => Math.hypot(x - b[0], (y - b[1]) * 1.5) > b[2]) && greens.every(g => Math.hypot(x - g.x, y - g.y) > 105)) put(x, y, .42 + r() * .28); }
    if (room.glow) { const g = el('div', 'glow', layer); g.innerHTML = glowSVG(); g.style.cssText = `left:${room.glow.x - 110}px;top:${room.glow.y - 178}px;z-index:${room.glow.y + 20}`; }
    for (const z of [...room.corners, room.stage]) { const s = el('div', 'sign', layer); s.textContent = z.name; s.style.cssText = `left:${z.x}px;top:${z.y - z.r * .56 - 14}px;z-index:${Math.round(z.y - z.r * .56)}`; }
    for (const o of room.fixed) addObject(o);
    fit();
  }

  /* חפצים */
  function addObject(o) {
    const t = objectTypes[o.type]; if (!t || objs.has(o.id)) return;
    const b = el('button', 'obj ' + o.type, layer); b.type = 'button'; b.style.left = o.x + 'px'; b.style.top = o.y + 'px'; b.style.zIndex = Math.round(o.y);
    t.draw(b, o); b.addEventListener('click', e => { e.stopPropagation(); goTo(o.x, o.y + (t.standoff ?? 34), () => hooks.open(o, b)); });
    objs.set(o.id, { o, b, fixed: !!room.fixed.find(f => f.id === o.id) });
  }
  function syncObjects(list) {
    const ids = new Set(list.map(o => o.id));
    for (const [id, v] of objs) if (!v.fixed && !ids.has(id)) { v.b.remove(); objs.delete(id); }
    list.forEach(addObject);
  }

  /* תושבים */
  function being(id, d, mine) {
    let b = beings.get(id);
    if (!b) {
      const e = el('div', 'being' + (mine ? ' me' : ''), layer); el('i', 'ripple', e); el('i', 'ripple two', e);
      const art = el('div', 'art', e), tag = el('span', 'tag', e), say = el('span', 'say', e);
      b = { id, e, art, tag, say, x: d.x, y: d.y, tx: d.x, ty: d.y }; beings.set(id, b);
      if (mine) me = b;
    }
    if (b.look !== d.look + ':' + d.skin) { b.look = d.look + ':' + d.skin; b.art.innerHTML = beingSVG(d.look, d.skin); }
    b.tag.textContent = d.name; b.e.classList.toggle('talk', !!d.talk); b.e.classList.toggle('mute', !d.mic);
    if (d.say?.t && d.say.t !== b.sayT) { b.sayT = d.say.t; b.say.textContent = d.say.text; b.say.classList.add('on'); clearTimeout(b.sayC); b.sayC = setTimeout(() => b.say.classList.remove('on'), 4000 + d.say.text.length * 70); }
    if (d.act?.t && d.act.t !== b.actT) { b.actT = d.act.t; b.art.dataset.act = ''; void b.art.offsetWidth; b.art.dataset.act = d.act.k; }
    if (!mine) { b.tx = d.x; b.ty = d.y; }
    b.data = d; return b;
  }
  function syncBeings(map) { for (const id of [...beings.keys()]) if (beings.get(id) !== me && !map[id]) { beings.get(id).e.remove(); beings.delete(id); } for (const id in map) being(id, map[id]); }

  /* תנועה */
  function clampPoint(x, y) {
    x = Math.min(SIZE.w - 70, Math.max(70, x)); y = Math.min(SIZE.h - 60, Math.max(SIZE.horizon + 70, y));
    for (const b of room.blocks) { const dx = (x - b.x) / (b.rx + 22), dy = (y - b.y) / (b.ry + 16), q = Math.hypot(dx, dy); if (q < 1) { const a = q ? Math.atan2(dy, dx) : 1.57; x = b.x + Math.cos(a) * (b.rx + 22); y = b.y + Math.sin(a) * (b.ry + 16); } }
    return [x, y];
  }
  function goTo(x, y, then) { [x, y] = clampPoint(x, y); goal = { x, y, then, stuck: 0 }; }
  view.addEventListener('click', e => { if (!me) return; const r = cam.getBoundingClientRect(); goTo((e.clientX - r.left) / scale, (e.clientY - r.top) / scale); const [gx, gy] = [goal.x, goal.y], m = el('i', 'mark', layer); m.style.cssText = `left:${gx}px;top:${gy}px`; setTimeout(() => m.remove(), 700); });
  const dirs = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  addEventListener('keydown', e => { if (dirs[e.key] && !e.target.closest?.('input,textarea,dialog')) { keys.add(e.key); e.preventDefault(); } });
  addEventListener('keyup', e => keys.delete(e.key)); addEventListener('blur', () => keys.clear());

  function findZone() {
    const inside = z => Math.hypot(me.x - z.x, (me.y - z.y) / .56) < z.r;
    const c = room.corners.find(inside); return c ? c.id : inside(room.stage) ? 'stage' : '';
  }
  function step(dt) {
    let dx = 0, dy = 0;
    for (const k of keys) { dx += dirs[k][0]; dy += dirs[k][1]; }
    const px = me.x, py = me.y;
    if (dx || dy) { goal = null; const q = Math.hypot(dx, dy); [me.x, me.y] = clampPoint(me.x + dx / q * SPEED * dt, me.y + dy / q * SPEED * .8 * dt); }
    else if (goal) {
      const gx = goal.x - me.x, gy = goal.y - me.y, q = Math.hypot(gx, gy), s = SPEED * dt;
      if (q <= s) { me.x = goal.x; me.y = goal.y; const f = goal.then; goal = null; f?.(); if (!me) return; }
      else {
        let ux = gx / q, uy = gy / q, [nx, ny] = clampPoint(me.x + ux * s, me.y + uy * s);
        const bar = room.blocks.find(b => Math.hypot((nx - b.x) / (b.rx + 22), (ny - b.y) / (b.ry + 16)) < 1.02);
        if (bar) { // עוקפים מכשול לאורך ההיקף, לכיוון הקצר
          const A = bar.rx + 24, B = bar.ry + 18, a = Math.atan2((me.y - bar.y) / B, (me.x - bar.x) / A), g = Math.atan2((goal.y - bar.y) / B, (goal.x - bar.x) / A);
          const d = Math.atan2(Math.sin(g - a), Math.cos(g - a));
          if (Math.abs(d) > .12) { const v = Math.hypot(A * Math.sin(a), B * Math.cos(a)) || 1, na = a + Math.sign(d) * s / v; nx = bar.x + Math.cos(na) * A; ny = bar.y + Math.sin(na) * B; }
        }
        me.x = nx; me.y = ny;
        if (Math.hypot(me.x - px, me.y - py) < s * .1 && ++goal.stuck > 20) { const f = goal.then; goal = null; f?.(); }
      }
    }
    if (!me) return;
    if (me.x !== px || me.y !== py) hooks.moved(me.x, me.y);
    const z = findZone(); if (z !== zone) { zone = z; hooks.zone(z); }
  }
  function follow(k) {
    if (!room) return; const vw = view.clientWidth, vh = view.clientHeight, x = me ? me.x : room.spawn[0], y = me ? me.y : room.spawn[1];
    const tx = Math.min(0, Math.max(vw - SIZE.w * scale, vw / 2 - x * scale)), ty = Math.min(0, Math.max(vh - SIZE.h * scale, vh * .54 - y * scale));
    camX += (tx - camX) * k; camY += (ty - camY) * k; cam.style.transform = `translate(${camX.toFixed(1)}px,${camY.toFixed(1)}px) scale(${scale})`;
  }
  function frame(t) {
    const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    if (me) step(dt);
    for (const b of beings.values()) {
      const ox = b.x; if (b !== me) { const k = Math.min(1, dt * 9); b.x += (b.tx - b.x) * k; b.y += (b.ty - b.y) * k; }
      const vx = b.x - (b.px ?? b.x), vy = b.y - (b.py ?? b.y); b.px = b.x; b.py = b.y;
      b.e.classList.toggle('walk', Math.abs(vx) + Math.abs(vy) > .35); if (Math.abs(vx) > .4) b.art.classList.toggle('flip', vx < 0);
      b.e.style.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px)`; b.e.style.zIndex = Math.round(b.y);
    }
    if (!still.matches) for (const p of greens) { // הצמחים נוטים מפני מי שעובר
      let l = 0; for (const b of beings.values()) { const dx = p.x - b.x, dy = p.y - b.y; if (Math.abs(dx) < 105 && Math.abs(dy) < 75) l = (dx < 0 ? -1 : 1) * (1 - Math.abs(dx) / 105) * 16; }
      l = Math.round(l); if (l !== p.lean) { p.lean = l; p.g.style.transform = `rotate(${l}deg)`; }
    }
    follow(still.matches ? 1 : Math.min(1, dt * 6)); requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { load, fit, being, syncBeings, syncObjects, goTo, get me() { return me; }, get room() { return room; }, get roomId() { return roomId; }, get zone() { return zone; }, beings };
}
