// תמונת המשתמש כראש הדמות: בחירה, מיקום בעיגול, פרסום לחברים והסתרה.
// התמונה נשמרת במכשיר. בשרת היא קיימת רק בזמן שנמצאים בכפר, ונמחקת ביציאה.
const SIZE = 192, LIMIT = 28000;
export const okFace = s => typeof s === 'string' && s.length <= 30000 && /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s) ? s : '';

function cut(im, v) { // חיתוך לריבוע קטן. הציור מחדש מסיר גם מיקום ופרטי צילום שבקובץ
  const c = document.createElement('canvas'); c.width = c.height = SIZE; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, SIZE, SIZE); x.imageSmoothingQuality = 'high'; draw(x, im, v, SIZE);
  for (let q = .85; q > .2; q -= .1) { let s = c.toDataURL('image/webp', q); if (!s.startsWith('data:image/webp')) s = c.toDataURL('image/jpeg', q); if (s.length <= LIMIT) return s; } throw Error('size');
}
// v: מרכז התצוגה בתמונה (0 עד 1) והגדלה. שוליים ריקים לא נכנסים לעיגול
const side = (im, v) => Math.min(im.naturalWidth, im.naturalHeight) / v.z;
function hold(im, v) { const s = side(im, v) / 2, fx = s / im.naturalWidth, fy = s / im.naturalHeight; v.x = Math.min(1 - fx, Math.max(fx, v.x)); v.y = Math.min(1 - fy, Math.max(fy, v.y)); }
function draw(x, im, v, n) { const s = side(im, v); x.drawImage(im, v.x * im.naturalWidth - s / 2, v.y * im.naturalHeight - s / 2, s, s, 0, 0, n, n); }

export function createFaces({ net, get, has, set, show, changed, sheet, toast }) {
  let blocked = false, known = false, hidden = {}, told = false; const seen = new Map(); // seen: מי שנמצא איתנו בחדר
  async function publish(entry) { const n = net(); if (!n) return; try { await n.setFace(blocked ? null : get() || null); } catch (e) { console.info('face', e.code || e.message); if (get() && !told) { told = true; setTimeout(toast, entry ? 6000 : 0, 'התמונה נשמרה אצלכם, אבל החברים עדיין לא רואים אותה.'); } } }
  function save(f) { set(f); changed(); publish(); const b = back; back = null; b?.(); }

  function display(v) { show(v); changed(); publish(); const b = back; back = null; b?.(); } // מציגים או מסתירים בלי למחוק את התמונה מהמכשיר

  function editor(im) {
    const box = document.createElement('div'), c = document.createElement('canvas'), l = document.createElement('label'), z = document.createElement('input'), p = document.createElement('p'), v = { x: .5, y: .42, z: 1.3 }, pts = new Map(); let gap = 0;
    box.className = 'crop'; c.width = c.height = 480; c.tabIndex = 0; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'מיקום הפנים בעיגול. אפשר להזיז גם במקשי החצים');
    Object.assign(z, { type: 'range', min: 1, max: 5, step: .01, value: v.z, name: 'zoom' }); l.append('להגדיל', z); p.className = 'note-line'; p.textContent = 'גררו את התמונה עד שהפנים ממלאות את העיגול.'; box.append(p, c, l);
    const x = c.getContext('2d'), paint = () => { hold(im, v); x.clearRect(0, 0, 480, 480); draw(x, im, v, 480); }, zoom = k => { v.z = Math.min(5, Math.max(1, k)); z.value = v.z; paint(); };
    const shift = (dx, dy) => { const s = side(im, v) / c.clientWidth; v.x -= dx * s / im.naturalWidth; v.y -= dy * s / im.naturalHeight; paint(); };
    const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    c.onpointerdown = e => { c.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) gap = spread(); };
    c.onpointermove = e => { const o = pts.get(e.pointerId); if (!o) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const g = spread(); if (gap) zoom(v.z * g / gap); gap = g; } else if (pts.size === 1) shift(e.clientX - o[0], e.clientY - o[1]); };
    c.onpointerup = c.onpointercancel = e => { pts.delete(e.pointerId); gap = 0; };
    c.onwheel = e => { e.preventDefault(); zoom(v.z * (e.deltaY < 0 ? 1.08 : .93)); };
    c.onkeydown = e => { const d = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (d) { e.preventDefault(); shift(...d); } };
    z.oninput = () => zoom(+z.value); paint();
    sheet({ title: 'הפנים בעיגול', body: box, actions: [{ label: 'זה הראש שלי', main: true, run: () => { try { save(cut(im, v)); } catch (e) { console.warn(e); toast('לא הצלחנו להכין את התמונה. נסו תמונה אחרת.'); } } }, { label: 'לבחור תמונה אחרת', keep: true, run: () => choose(true) }] });
  }
  async function load(file) {
    const url = URL.createObjectURL(file), im = new Image();
    try { im.src = url; await im.decode(); if (!im.naturalWidth) throw Error('empty'); editor(im); } catch (e) { console.info('face file', e.name); toast('אי אפשר לפתוח את הקובץ הזה. נסו תמונה אחרת.'); } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
  }
  let back = null; // לאן חוזרים אחרי השמירה
  function choose(done) { if (typeof done === 'function') back = done; else if (done !== true) back = null;
    const box = document.createElement('div'), l = document.createElement('label'), i = document.createElement('input'), p = document.createElement('p');
    Object.assign(i, { type: 'file', accept: 'image/*', name: 'face' }); l.append('תמונה שלכם, עם הפנים במרכז', i); p.className = 'note-line'; p.textContent = 'כל מי שנמצא איתכם בכפר יראה את התמונה. היא נמחקת מהשרת כשאתם יוצאים, ונשארת רק במכשיר שלכם. העלו רק תמונה של עצמכם.';
    i.onchange = () => { if (i.files[0]) load(i.files[0]); }; box.append(p, l);
    sheet({ title: 'התמונה שלי כראש', body: box, actions: has() ? [get() ? { label: 'להישאר בלי תמונה', run: () => display(false) } : { label: 'להציג את התמונה שלי', run: () => display(true) }, { label: 'למחוק את התמונה מהמכשיר', run: () => save('') }] : [] });
  }
  return {
    choose, publish: () => publish(),
    mine: () => blocked ? '' : get(), of: id => hidden[id] ? '' : seen.get(id)?.face || '',
    sync(ids) { const now = new Set(ids); for (const [id, s] of seen) if (!now.has(id)) { s.off(); seen.delete(id); } for (const id of now) if (!seen.has(id)) { const s = { face: '', off() {} }; seen.set(id, s); s.off = net().watchFace(id, f => { f = okFace(f); if (f !== s.face) { s.face = f; changed(); } }); } },
    clear() { for (const s of seen.values()) s.off(); seen.clear(); },
    // השרת מודיע אם בעל המקום הסתיר את התמונה שלנו. בעל המקום מקבל את רשימת המוסתרים
    state(b, map) { const was = blocked; blocked = b; hidden = map || {}; if (b && !was && get()) toast('בעל המקום הסתיר את התמונה שלכם. הדמות חזרה למראה הרגיל.'); if (b !== was || !known) publish(true); known = true; changed(); },
    hidden: id => !!hidden[id], hide: (id, v) => net().hideFace(id, v),
    reset() { this.clear(); blocked = known = false; hidden = {}; told = false; }
  };
}
