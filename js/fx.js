// מה שחי בתוך הצילום: אש, ניצוצות, אבק זהוב באוויר ונצנוצים על המים.
const still = matchMedia('(prefers-reduced-motion:reduce)');
export function createFx(layer, room) {
  const mk = (cls, w, h, css) => { const c = document.createElement('canvas'); c.className = cls; c.width = w; c.height = h; c.style.cssText = css; layer.append(c); return c.getContext('2d'); };
  const f = room.fire, W = 170, H = 210, fire = f && mk('fx fire', W, H, `left:${f.x - W / 2}px;top:${f.y - H + 26}px;width:${W}px;height:${H}px;z-index:${f.y}`);
  const air = mk('fx air', room.w / 2, room.h / 2, `left:0;top:0;width:${room.w}px;height:${room.h}px;z-index:1900`);
  if (f) { const g = document.createElement('div'); g.className = 'firelight'; g.style.cssText = `left:${f.x}px;top:${f.y}px;z-index:${f.y - 40}`; layer.append(g); }
  const soft = (r, stops) => { const c = document.createElement('canvas'); c.width = c.height = r * 2; const x = c.getContext('2d'), g = x.createRadialGradient(r, r, 0, r, r, r); stops.forEach(([o, s]) => g.addColorStop(o, s)); x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2); return c; };
  const hot = soft(32, [[0, 'rgba(255,236,170,.85)'], [.3, 'rgba(255,170,50,.5)'], [1, 'rgba(255,80,0,0)']]), cool = soft(32, [[0, 'rgba(255,120,25,.55)'], [.5, 'rgba(215,50,5,.28)'], [1, 'rgba(120,10,0,0)']]), smoke = soft(32, [[0, 'rgba(205,205,195,.10)'], [1, 'rgba(200,200,190,0)']]), dot = soft(8, [[0, 'rgba(255,240,190,1)'], [1, 'rgba(255,225,140,0)']]);
  const white = soft(8, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(235,245,255,0)']]), drops = (room.falls || []).flatMap(([x, y, w, h]) => Array.from({ length: Math.round(12 + w * h / 160) }, () => ({ x: x + Math.random() * w, y0: y, h, p: Math.random(), v: 70 + Math.random() * 60, l: 7 + Math.random() * 12, s: 1.5 + Math.random() * 2 }))); // מים נופלים
  let flames = [], sparks = [], puffs = [], motes = Array.from({ length: 46 }, () => ({ x: Math.random() * room.w / 2, y: Math.random() * room.h / 2, p: Math.random() * 6.3, s: .6 + Math.random() * 1.6 })), t0 = 0, acc = 0;
  function burn(dt, t) {
    fire.clearRect(0, 0, W, H); const cx = W / 2, by = H - 34;
    for (let i = 0; i < 6; i++) { const o = Math.random() + Math.random() - 1; flames.push({ x: cx + o * 44, y: by + 4 - Math.abs(o) * 5 + Math.random() * 6, l: 1, r: 7 + Math.random() * 9 * (1 - Math.abs(o) * .5), v: (95 + Math.random() * 85) * (1 - Math.abs(o) * .55), w: Math.random() * 6.3 }); }
    if (Math.random() < .10) sparks.push({ x: cx + (Math.random() - .5) * 26, y: by - 24, l: 1, vx: (Math.random() - .5) * 26, v: 70 + Math.random() * 70 }); if (Math.random() < .12) puffs.push({ x: cx, y: by - 62, l: 1 });
    fire.globalCompositeOperation = 'source-over'; for (const p of puffs) { p.l -= dt * .4; p.y -= 38 * dt; p.x += Math.sin(t * 1.3) * 7 * dt; const r = 18 + (1 - p.l) * 26; fire.globalAlpha = Math.max(0, p.l); fire.drawImage(smoke, p.x - r, p.y - r, r * 2, r * 2); }
    fire.globalCompositeOperation = 'lighter';
    for (const p of flames) { p.l -= dt * 1.02; p.y -= p.v * dt * (.45 + (1 - p.l) * .9); p.x += (cx - p.x) * dt * 1.7 + Math.sin(t * 6 + p.y * .075 + p.w * .25) * 40 * dt; const k = Math.max(0, p.l), r = p.r * (.18 + k * .9); fire.globalAlpha = Math.min(1, k * 1.2) * .33; fire.drawImage(k > .58 ? hot : cool, p.x - r * .62, p.y - r * 2, r * 1.24, r * 4); }
    for (const p of sparks) { p.l -= dt * .8; p.y -= p.v * dt; p.x += (p.vx + Math.sin(t * 5 + p.y) * 20) * dt; fire.globalAlpha = Math.max(0, p.l); fire.drawImage(dot, p.x - 2.5, p.y - 2.5, 5, 5); }
    fire.globalAlpha = 1; flames = flames.filter(p => p.l > 0); sparks = sparks.filter(p => p.l > 0); puffs = puffs.filter(p => p.l > 0);
  }
  function drift(t) {
    air.clearRect(0, 0, room.w, room.h);
    for (const m of motes) { m.x += Math.sin(t * .25 + m.p) * .10 + .04; m.y += Math.cos(t * .3 + m.p * 2) * .09 - .02; if (m.x > room.w / 2) m.x = 0; if (m.y < 0) m.y = room.h / 2; air.globalAlpha = .25 + .45 * Math.max(0, Math.sin(t * .9 + m.p * 3)); air.drawImage(dot, m.x - m.s * 1.6, m.y - m.s * 1.6, m.s * 3.2, m.s * 3.2); }
    for (const d of drops) { const q = (d.p + t * d.v / d.h) % 1; air.globalAlpha = .42 * Math.sin(Math.PI * q); air.drawImage(white, (d.x - d.s) / 2, (d.y0 + q * d.h - d.l) / 2, d.s, d.l); }
    (room.glints || []).forEach(([x, y, rx, ry], j) => { for (let i = 0; i < 13; i++) { const a = i * 2.4 + j, q = Math.sqrt((i + .5) / 13), b = Math.sin(t * (1.1 + i % 4 * .35) + i * 1.7); if (b > .35) { air.globalAlpha = (b - .35) * .75; air.drawImage(dot, (x + Math.cos(a) * rx * q) / 2 - 7, (y + Math.sin(a) * ry * q) / 2 - 1.3, 14, 2.6); } } }); air.globalAlpha = 1;
  }
  if (fire) for (let i = 0; i < 40; i++) burn(.03, i * .03); drift(1);
  return now => { if (still.matches || document.hidden) return; const t = now / 1000; acc += t - t0; t0 = t; if (acc < .03) return; const dt = Math.min(.06, acc); acc = 0; if (fire) burn(dt, t); drift(t); };
}
