// כל הציור של הכוכב. פונקציות שמחזירות SVG כמחרוזת, בלי תמונות חיצוניות.
import { SIZE } from '../data/rooms.js';
export function rng(seed) { let a = seed * 7919 + 13; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const n = v => Math.round(v * 10) / 10;
function shade(hex, k) { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); return '#' + c.map(v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0')).join(''); }
function leaf(x, y, len, w, ang, fill, vein = true) {
  const d = `M0 0C${n(w)} ${n(-len * .3)} ${n(w * .8)} ${n(-len * .75)} 0 ${n(-len)}C${n(-w * .8)} ${n(-len * .75)} ${n(-w)} ${n(-len * .3)} 0 0Z`;
  const half = `M0 0C${n(w)} ${n(-len * .3)} ${n(w * .8)} ${n(-len * .75)} 0 ${n(-len)}Z`;
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(ang)})"><path d="${d}" fill="${fill}"/>${vein ? `<path d="${half}" fill="${shade(fill, -.18)}"/>` : ''}</g>`;
}

/* ---------- צמחים: ציור בתיבה 200x220, הבסיס ב-(100,210) ---------- */
const plants = {
  fan: c => [-72, 72, -48, 48, -24, 24, 0].map(a => leaf(100, 208, 150 - Math.abs(a) * .55, 17, a, c)).join(''),
  split: c => { // עלה רחב מחורץ
    const one = (x, a, s) => `<g transform="translate(${x} 208) rotate(${a}) scale(${s})"><path d="M0 0V-60" stroke="${shade(c, -.35)}" stroke-width="7" stroke-linecap="round"/><path d="M0-50C40-52 66-84 60-122L34-112 56-140C50-160 40-172 26-180L16-150 14-186C8-190 4-193 0-196C-4-193-8-190-14-186L-16-150-26-180C-40-172-50-160-56-140L-34-112-60-122C-66-84-40-52 0-50Z" fill="${c}"/><path d="M0-52V-184" stroke="${shade(c, .35)}" stroke-width="4" stroke-linecap="round"/></g>`;
    return one(70, -34, .72) + one(130, 34, .72) + one(100, 0, .95); },
  curl: c => [[60, -1, .8], [140, 1, .8], [100, 1, 1.1]].map(([x, d, s]) => `<g transform="translate(${x} 208) scale(${d * s} ${s})" fill="none" stroke="${c}" stroke-linecap="round"><path d="M0 0C-6-60-22-110 6-140C32-164 62-138 46-114C34-98 14-108 22-122" stroke-width="13"/><path d="M-4-40L-24-52M-9-68L-32-76M-10-96L-34-102M-2-122L-22-138" stroke-width="7"/></g>`).join(''),
  bulb: c => [[62, 96, 20, -8], [140, 116, 24, 8], [100, 150, 30, 0]].map(([x, h, r, l]) => `<path d="M100 208Q${x} ${208 - h * .4} ${x + l} ${208 - h}" stroke="${shade(c, -.4)}" stroke-width="6" fill="none"/><path d="M${x + l} ${208 - h - r * 1.7}C${x + l + r * 1.5} ${208 - h - r * .3} ${x + l + r} ${208 - h + r} ${x + l} ${208 - h + r}C${x + l - r} ${208 - h + r} ${x + l - r * 1.5} ${208 - h - r * .3} ${x + l} ${208 - h - r * 1.7}Z" fill="${c}"/><circle cx="${x + l - r * .35}" cy="${208 - h + r * .1}" r="${r * .22}" fill="#fff6d2"/><circle cx="${x + l + r * .3}" cy="${208 - h + r * .45}" r="${r * .15}" fill="#fff6d2"/>`).join('') + leaf(100, 210, 60, 12, -62, shade(c, -.4), false) + leaf(100, 210, 60, 12, 62, shade(c, -.4), false),
  cup: c => `<path d="M100 208C96 170 104 140 100 108" stroke="${shade(c, -.45)}" stroke-width="8" fill="none"/>` + leaf(100, 200, 80, 15, -58, shade(c, -.45)) + leaf(100, 200, 80, 15, 58, shade(c, -.45)) + [-62, 62, -34, 34, 0].map(a => leaf(100, 124, 82, 20, a, Math.abs(a) > 40 ? shade(c, -.12) : c)).join('') + `<path d="M88 74Q100 30 104 20M100 74Q112 44 122 34M96 76Q84 48 76 40" stroke="#fff0b8" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="104" cy="18" r="6" fill="#ffe05a"/><circle cx="124" cy="32" r="5" fill="#ffe05a"/><circle cx="75" cy="38" r="5" fill="#ffe05a"/>`,
  tuft: c => [-40, 40, -20, 20, 0].map((a, i) => leaf(100 + a * .4, 210, 58 + i * 9, 7, a, c)).join('')
};
export const plantKinds = Object.keys(plants);
export const plantSVG = (kind, color) => `<svg viewBox="0 0 200 220" aria-hidden="true">${plants[kind](color)}</svg>`;

/* ---------- רקע החדר ---------- */
let serial = 0;
export function roomSVG(room) {
  const uid = 'r' + ++serial; // מזהים ייחודיים, כי כמה ציורים חיים באותו דף
  const { w, h, horizon: H } = SIZE, c = room.colors, r = rng(room.seed); let s = '';
  s += `<defs><linearGradient id="${uid}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.sky[0]}"/><stop offset=".6" stop-color="${c.sky[1]}"/><stop offset="1" stop-color="${c.sky[2]}"/></linearGradient><clipPath id="${uid}ball"><circle cx="1090" cy="120" r="96"/></clipPath></defs>`;
  s += `<rect width="${w}" height="${H + 60}" fill="url(#${uid}sky)"/>`;
  // כוכב השכן עם טבעת, וירח
  s += `<g><path d="M930 172C880 200 960 206 1090 166S1300 66 1250 72" fill="none" stroke="#fff3c9" stroke-width="12" stroke-linecap="round" opacity=".75"/><circle cx="1090" cy="120" r="96" fill="#2aa79c"/><g clip-path="url(#${uid}ball)"><path d="M980 70Q1080 100 1200 50V84Q1080 134 980 104Z" fill="#6fd0b4"/><path d="M980 150Q1090 180 1200 130V146Q1090 200 980 172Z" fill="#157f80"/><path d="M1130 0C1190 90 1160 190 1080 230H1220V0Z" fill="#0d5e66" opacity=".45"/></g><path d="M930 172C960 200 1220 110 1250 72" fill="none" stroke="#fff3c9" stroke-width="12" stroke-linecap="round"/></g>`;
  s += `<circle cx="380" cy="104" r="38" fill="#ff6f61"/><circle cx="368" cy="94" r="8" fill="#e4504f"/><circle cx="394" cy="118" r="6" fill="#e4504f"/>`;
  // ציפורי עלה
  for (const [x, y, k] of [[600, 110, 1], [670, 150, .7], [548, 164, .6]]) s += `<path transform="translate(${x} ${y}) scale(${k})" d="M0 0C-16-26-44-26-58-12C-36-14-18-4 0 12C18-4 36-14 58-12C44-26 16-26 0 0Z" fill="${c.far[2]}"/>`;
  // שלוש שכבות ג'ונגל רחוק
  c.far.forEach((col, k) => {
    const base = 300 + k * 44; let d = `M0 ${H + 60}V${base}`;
    for (let x = 0; x <= w; x += 60) d += `Q${x + 30} ${n(base - 50 - r() * 50)} ${x + 60} ${n(base - r() * 24)}`;
    s += `<path d="${d}V${H + 60}Z" fill="${col}"/>`;
    for (let i = 0; i < 9 - k; i++) { // עצי מטרייה
      const x = 40 + r() * (w - 80), ht = 90 + r() * 110 - k * 14, W = 44 + r() * 46;
      s += `<path d="M${n(x)} ${base + 20}Q${n(x + 14)} ${n(base - ht / 2)} ${n(x)} ${n(base - ht)}" stroke="${col}" stroke-width="${11 - k}" fill="none"/>`;
      if (i % 3) s += `<path d="M${n(x - W)} ${n(base - ht + 14)}Q${n(x)} ${n(base - ht - 62)} ${n(x + W)} ${n(base - ht + 14)}Q${n(x + W / 2)} ${n(base - ht)} ${n(x)} ${n(base - ht + 14)}Q${n(x - W / 2)} ${n(base - ht)} ${n(x - W)} ${n(base - ht + 14)}Z" fill="${col}"/>`;
      else for (const a of [-105, -70, -35, 0, 35, 70, 105]) s += leaf(x, base - ht + 4, 62, 10, a, col, false);
    }
  });
  // קרקע
  s += `<path d="M0 ${H + 14}Q${w * .25} ${H - 16} ${w * .5} ${H + 6}T${w} ${H + 4}V${h}H0Z" fill="${c.ground}"/>`;
  for (let i = 0; i < 46; i++) { const x = r() * w, y = H + 50 + r() * (h - H - 60), a = 40 + r() * 120; s += `<path transform="translate(${n(x)} ${n(y)}) scale(${n(a / 100)} ${n(a / 230)})" d="M-100 0C-96-60-30-86 20-74S108-30 98 18S30 82-30 72S-104 50-100 0Z" fill="${c.moss[i % 3]}" opacity=".55"/>`; }
  // שביל אבני דרך מנקודת הנחיתה אל הדלת
  const door = room.fixed.find(o => o.type === 'door'), [sx, sy] = room.spawn;
  for (let i = 1; i < 7; i++) { const t = i / 7, x = sx + (door.x - sx) * t, y = sy + (door.y + 26 - sy) * t + Math.sin(t * 6) * 16; s += `<ellipse cx="${n(x)}" cy="${n(y + 5)}" rx="29" ry="14" fill="#000" opacity=".14"/><ellipse cx="${n(x)}" cy="${n(y)}" rx="28" ry="13" fill="${c.path}"/>`; }
  for (const k of room.corners) { // טבעת אזוב
    s += `<ellipse cx="${k.x}" cy="${k.y}" rx="${k.r}" ry="${k.r * .56}" fill="${c.plants[5]}" opacity=".5"/><ellipse cx="${k.x}" cy="${k.y}" rx="${k.r - 12}" ry="${k.r * .56 - 9}" fill="${c.plants[0]}" opacity=".5"/>`;
    for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; s += `<ellipse cx="${n(k.x + Math.cos(a) * k.r)}" cy="${n(k.y + Math.sin(a) * k.r * .56)}" rx="12" ry="8" fill="${c.plants[i % 2 ? 0 : 3]}"/>`; } }
  if (room.stage) { const k = room.stage, col = c.plants[3]; // עלה צף ענק
    s += `<ellipse cx="${k.x}" cy="${k.y + 14}" rx="${k.r + 6}" ry="${k.r * .56 + 4}" fill="#000" opacity=".2"/><ellipse cx="${k.x}" cy="${k.y + 6}" rx="${k.r + 6}" ry="${k.r * .56 + 3}" fill="${shade(col, -.4)}"/><ellipse cx="${k.x}" cy="${k.y}" rx="${k.r + 6}" ry="${k.r * .56 + 3}" fill="${shade(col, .25)}"/><ellipse cx="${k.x}" cy="${k.y}" rx="${k.r - 6}" ry="${k.r * .56 - 5}" fill="${col}"/>`;
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + .2; s += `<path d="M${k.x} ${k.y}L${n(k.x + Math.cos(a) * (k.r - 16))} ${n(k.y + Math.sin(a) * (k.r - 16) * .56)}" stroke="${shade(col, -.16)}" stroke-width="4" stroke-linecap="round"/>`; } }
  if (room.water) { const k = room.water;
    s += `<ellipse cx="${k.x}" cy="${k.y}" rx="${k.rx + 26}" ry="${k.ry + 20}" fill="${c.path}"/><ellipse cx="${k.x}" cy="${k.y}" rx="${k.rx}" ry="${k.ry}" fill="#1fb3ae"/><ellipse cx="${k.x + 20}" cy="${k.y + 14}" rx="${k.rx - 60}" ry="${k.ry - 42}" fill="#0f8f98"/><ellipse cx="${k.x + 40}" cy="${k.y + 24}" rx="${k.rx - 170}" ry="${k.ry - 96}" fill="#0b6f82"/>`;
    for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .35 + (i % 4) * .15, x = k.x + Math.cos(a) * k.rx * q, y = k.y + Math.sin(a) * k.ry * q; s += `<path d="M${n(x - 32)} ${n(y)}q16-10 32 0t32 0" stroke="#bff3e6" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>`; }
    for (const [dx, dy, z] of [[-210, -60, 1], [-150, 60, .7], [190, 80, .9]]) s += `<g transform="translate(${k.x + dx} ${k.y + dy}) scale(${z})"><ellipse rx="52" ry="24" fill="${c.plants[4]}"/><path d="M0 0L60-10 54 14Z" fill="#0f8f98"/>${[-50, 50, -25, 25, 0].map(a => leaf(-8, 2, 34, 9, a, c.plants[1])).join('')}</g>`; }
  if (room.glow) { const { x, y } = room.glow; // פרח האש במרכז, ומושבי אבן סביבו
    s += `<ellipse cx="${x}" cy="${y}" rx="260" ry="146" fill="${c.path}" opacity=".32"/><ellipse cx="${x}" cy="${y}" rx="170" ry="94" fill="#ffd977" opacity=".45"/>`;
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39, X = n(x + Math.cos(a) * 232), Y = n(y + Math.sin(a) * 130); s += `<ellipse cx="${X}" cy="${Y + 12}" rx="38" ry="19" fill="#073d42" opacity=".4"/><path d="M${X - 36} ${Y}v10a36 17 0 0 0 72 0v-10Z" fill="#8f5a68"/><ellipse cx="${X}" cy="${Y}" rx="36" ry="17" fill="#d99a8d"/>`; } }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${s}</svg>`;
}
export const glowSVG = () => `<svg viewBox="0 0 240 230" aria-hidden="true"><g>${[-84, 84, -58, 58].map(a => leaf(120, 200, 112, 24, a, '#b3205f')).join('')}</g><g class="flame"><path d="M120 28C150 70 176 104 170 144C166 178 146 194 120 194S74 178 70 144C64 104 96 84 120 28Z" fill="#ff8a3c"/><path d="M122 74C140 100 156 122 150 150C146 172 136 184 120 184S94 172 92 150C88 122 110 112 122 74Z" fill="#ffd04f"/><path d="M120 120C132 136 138 146 134 162C131 174 127 180 120 180S109 174 106 162C104 146 114 140 120 120Z" fill="#fff6cf"/></g>${[-36, 36, -12, 12].map(a => leaf(120, 214, 74, 22, a, '#e23c78')).join('')}</svg>`;
export const doorSVG = color => `<svg viewBox="0 0 240 280" aria-hidden="true"><ellipse cx="120" cy="258" rx="96" ry="18" fill="#000" opacity=".2"/><g>${Array.from({ length: 11 }, (_, i) => leaf(120, 148, 128 - (i % 2) * 14, 25, -125 + i * 25, i % 2 ? '#ff6b4a' : '#d92b73')).join('')}</g><path d="M58 256V150A62 66 0 0 1 182 150V256Z" fill="#2a1c5a"/><path d="M70 256V152A50 54 0 0 1 170 152V256Z" fill="${color}"/><path class="whirl" d="M120 118C150 118 158 156 134 172C112 186 88 166 100 146C110 132 132 142 124 156" fill="none" stroke="#fffbe6" stroke-width="7" stroke-linecap="round"/><path d="M58 258C40 210 34 160 60 118M182 258C200 210 206 160 180 118" stroke="#3b2a78" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M52 200l-22-12M190 212l20-16" stroke="#3b2a78" stroke-width="8" stroke-linecap="round"/></svg>`;
export const podSVG = () => `<svg viewBox="0 0 140 160" aria-hidden="true"><ellipse cx="70" cy="146" rx="42" ry="10" fill="#000" opacity=".2"/>${leaf(70, 148, 62, 12, -70, '#0a5a55')}${leaf(70, 148, 62, 12, 70, '#0a5a55')}<g class="seed"><circle cx="70" cy="90" r="22" fill="#fff3b0"/><path d="M60 84C60 70 82 70 81 84C80 93 70 92 70 101" fill="none" stroke="#2b2c7c" stroke-width="6" stroke-linecap="round"/><circle cx="70" cy="111" r="4" fill="#2b2c7c"/></g><g class="half r"><path d="M70 40C112 56 116 128 70 148Z" fill="#8f7bea"/><path d="M80 66C96 82 98 112 84 130" stroke="#c4b8ff" stroke-width="5" fill="none" stroke-linecap="round"/></g><g class="half l"><path d="M70 40C28 56 24 128 70 148Z" fill="#6f58d6"/><path d="M60 66C44 82 42 112 56 130" stroke="#a796f5" stroke-width="5" fill="none" stroke-linecap="round"/></g></svg>`;

/* ---------- תושבי הכוכב: זרעונים ---------- */
export const skins = ['#ffcf4a', '#ff7a5c', '#5fd3c4', '#f178a8', '#a98cf0', '#b9dd4e'];
const bodies = ['M50 34C78 34 88 62 86 88C84 110 70 116 50 116S16 110 14 88C12 62 22 34 50 34Z', 'M50 30C66 30 72 50 80 74C90 104 74 116 50 116S10 104 20 74C28 50 34 30 50 30Z', 'M50 44C84 44 94 66 90 90C86 112 70 116 50 116S14 112 10 90C6 66 16 44 50 44Z'];
const crest = [
  c => leaf(48, 40, 38, 9, -28, '#118f6c') + leaf(52, 40, 34, 9, 32, '#1cab7d'),
  c => `<path d="M50 40C48 20 60 6 72 14C80 22 68 32 62 24" fill="none" stroke="#d92b73" stroke-width="7" stroke-linecap="round"/>`,
  c => [0, 72, 144, 216, 288].map(a => leaf(50, 26, 20, 7, a, '#ff6b4a', false)).join('') + '<circle cx="50" cy="26" r="6" fill="#ffe27a"/>',
  c => `<path d="M12 48C14 18 36 8 50 8S86 18 88 48Q50 34 12 48Z" fill="#3a2f86"/><circle cx="36" cy="26" r="5" fill="#ffd34f"/><circle cx="60" cy="20" r="4" fill="#ffd34f"/><circle cx="70" cy="34" r="4" fill="#ffd34f"/>`,
  c => `<path d="M42 42Q34 22 26 18M58 42Q66 22 74 18" stroke="${shade(c, -.35)}" stroke-width="5" fill="none"/><circle cx="25" cy="16" r="8" fill="#fff3b0"/><circle cx="75" cy="16" r="8" fill="#fff3b0"/>`,
  c => [-60, 60, -30, 30, 0].map(a => leaf(50, 42, 36, 8, a, a % 60 ? '#e2366f' : '#b3205f', false)).join('')
];
export const LOOKS = crest.length;
export function beingSVG(look = 0, skin = 0) {
  const c = skins[skin % skins.length], b = bodies[look % 3];
  return `<svg viewBox="0 0 100 126" aria-hidden="true"><ellipse cx="50" cy="118" rx="32" ry="7" fill="#000" opacity=".22"/><g class="body"><path d="M34 108v10M66 108v10" stroke="${shade(c, -.4)}" stroke-width="9" stroke-linecap="round"/><path d="${b}" fill="${c}"/><path d="${b}" fill="${shade(c, -.2)}" clip-path="inset(0 0 0 68%)"/><ellipse cx="46" cy="98" rx="20" ry="13" fill="${shade(c, .45)}"/><g class="eyes"><ellipse cx="37" cy="70" rx="8" ry="9.5" fill="#fff"/><ellipse cx="61" cy="70" rx="8" ry="9.5" fill="#fff"/><circle cx="38.5" cy="71" r="4.4" fill="#1a1a45"/><circle cx="62.5" cy="71" r="4.4" fill="#1a1a45"/></g><path class="mouth" d="M43 85Q50 91 57 85" stroke="#1a1a45" stroke-width="3.4" fill="none" stroke-linecap="round"/>${crest[look % LOOKS](c)}</g></svg>`;
}
export const noteSVG = () => `<svg viewBox="0 0 110 110" aria-hidden="true"><ellipse cx="55" cy="102" rx="30" ry="7" fill="#000" opacity=".2"/><path d="M55 104V50" stroke="#5a3a4e" stroke-width="7" stroke-linecap="round"/><path d="M10 18Q56 6 100 16Q104 42 98 68Q54 78 12 68Q6 42 10 18Z" fill="#fff3cf"/><path d="M26 32h56M24 44h60M34 56h42" stroke="#8b6a7c" stroke-width="4" stroke-linecap="round"/></svg>`;

/* ---------- סמלים: קו אחיד 2, קצה עגול ---------- */
const ic = d => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const icons = {
  mic: ic('<path d="M12 3C15 5 15.500 11 12 14C8.500 11 9 5 12 3Z"/><path d="M6 11c0 4 2.500 6.500 6 6.500s6-2.500 6-6.500M12 17.500V21M9 21h6"/>'),
  micOff: ic('<path d="M12 3C15 5 15.500 11 12 14C8.500 11 9 5 12 3Z"/><path d="M6 11c0 4 2.500 6.500 6 6.500s6-2.500 6-6.500M12 17.500V21M9 21h6M4 4l16 16"/>'),
  write: ic('<path d="M4 6C9 3.500 15 3.500 20 6v9c-3 1.500-6 2-9 1.800L6.500 20.500V16C5.500 15.800 4.600 15.400 4 15Z"/><path d="M8.500 9.500h7M8.500 12.500h4"/>'),
  move: ic('<path d="M12 20c-4 0-6-2.500-6-6s2-7 6-7 6 3.500 6 7-2 6-6 6Z"/><path d="M12 7c0-2 1-3.500 3-4M3 9c1-2 2-3 3-3.500M21 9c-1-2-2-3-3-3.500M10 13v.5M14 13v.5"/>'),
  add: ic('<path d="M12 21v-9M12 14c-5 0-7-3-7-7 5 0 7 3 7 7ZM12 12c0-4 2-7 7-8 0 5-2 8-7 8Z"/>'),
  invite: ic('<path d="M3 12C7 11 9 9 10 4c5 1 9 4 11 8-4 1-7 3-8 8-2-4-5-7-10-8Z"/><path d="M8 13c3-1 5-2 7-4"/>'),
  people: ic('<path d="M8.500 11.500c-2 0-3-1.300-3-3.200S6.500 5 8.500 5s3 1.400 3 3.300-1 3.200-3 3.200ZM3 19c0-3 2-5 5.500-5s5.500 2 5.500 5M16 6c1.700 0 2.800 1.200 2.800 2.800S17.700 11.600 16 11.600M17 14.300c2.500.300 4 2 4 4.700"/>'),
  close: ic('<path d="M6 6l12 12M18 6L6 18"/>'),
  leave: ic('<path d="M10 4C6 5 4 8 4 12s2 7 6 8M20 12H10M16.500 8.500L20 12l-3.500 3.500"/>')
};
