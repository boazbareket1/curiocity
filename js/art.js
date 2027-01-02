// התמונות של הדמויות והחפצים, והסמלים. הדמויות פוסלו ב-Blender (הקוד ב-tools/sculpt.py).
export const LOOKS = 6;
export const skins = ['#c58a17', '#b5431c', '#1f7a69', '#b44258', '#4c4f9a', '#cfc4a0'];
// ראש מתמונה: לכל דמות מרכז ורדיוס של הראש, גובה החיתוך של הגוף והכתר, וכמה הכתר עולה. הכול בפיקסלים של הציור, 330 על 420
const HEADS = [[196, 73, 157, -30], [184, 70, 134, -17], [222, 75, 190, -39], [202, 72, 189, -36], [184, 70, 138, -20], [222, 75, 189, -37]];
export const beingHTML = (look = 0, skin = 0, face = '') => {
  const l = Math.abs(look | 0) % LOOKS, k = Math.abs(skin | 0) % skins.length, img = (c, s = '') => `<img class="${c}" src="assets/beings/${l}${k}.webp" style="${s}" alt="" draggable="false">`; if (!face) return img('body');
  const [y, r, cut, up] = HEADS[l], pc = (v, n) => (v / n * 100).toFixed(2) + '%';
  return `<span class="fig">${img('trunk', `clip-path:inset(${pc(y, 420)} 0 0)`)}<span class="face" style="left:${pc(165 - r, 330)};top:${pc(y - r, 420)};width:${pc(r * 2, 330)};--rim:${skins[k]}"><img src="${face}" alt="" draggable="false"></span>${img('crown', `clip-path:inset(0 0 ${pc(420 - cut, 420)});top:${pc(up, 420)}`)}</span>`;
};
export const thing = n => `<img src="assets/things/${n}.webp" alt="" draggable="false">`;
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
  sound: ic('<path d="M4 10v4h3.500L12 18V6L7.500 10Z"/><path d="M15.500 9.500c1.500 1.500 1.500 3.500 0 5M18 7c3 3 3 7 0 10"/>'), soundOff: ic('<path d="M4 10v4h3.500L12 18V6L7.500 10Z"/><path d="M16 10l4.500 4.500M20.500 10L16 14.500"/>'),
  radio: ic('<rect x="3" y="8" width="18" height="12" rx="3"/><path d="M8 8c1-3 7-3 8 0M6.500 12h5M6.500 14.500h5M6.500 17h5"/><circle cx="16.500" cy="14" r="2"/>'),
  play: ic('<path d="M8 5.500v13L18.500 12Z"/>'), pause: ic('<path d="M8.500 6v12M15.500 6v12"/>'),
  flute: ic('<path d="M3.500 18.500L18.500 3.500l2 2L5.500 20.500Z"/><path d="M9 15v.01M11.500 12.500v.01M14 10v.01"/>'),
  birds: ic('<path d="M3 13c3 .500 5-1 6-3.500C10 7 12 5.500 14.500 5.500S18.500 7 18.500 9L21 10l-2.700 1.200C18 15.500 15 18 11 18c-3.500 0-6.500-2-8-5Z"/><path d="M8.500 13.500c2 1.200 4.500.500 5.500-1.500M15.500 8.800v.01M11.500 18v3"/>'),
  harp: ic('<path d="M6 20.500V6c0-2 3-3 4.500-1.200S14 8 19 5.500c.500 6-4 12-13 15Z"/><path d="M9 8v10M12 9.500v7M15 9.500v4.500"/>'),
  pad: ic('<path d="M3 9c3-3 6-3 9 0s6 3 9 0M3 15c3-3 6-3 9 0s6 3 9 0"/>'),
  mine: ic('<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M11 15.500V9l3-1v6"/><circle cx="10" cy="15.500" r="1"/><circle cx="13" cy="14" r="1"/>'),
  leave: ic('<path d="M10 4C6 5 4 8 4 12s2 7 6 8M20 12H10M16.500 8.500L20 12l-3.500 3.500"/>')
};
