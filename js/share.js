// שיתוף: גלויה מצוירת, וואטסאפ, קישור וקוד לסריקה.
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function postcard(src, title) {
  const W = 1200, H = 1000, B = 230, c = el('canvas', { width: W, height: H }), x = c.getContext('2d'), im = await load(src); try { await document.fonts.load('70px Suez', title); } catch {}
  const k = Math.max(W / im.width, (H - B) / im.height), w = im.width * k, h = im.height * k; x.drawImage(im, (W - w) / 2, (H - B - h) / 2, w, h);
  const g = x.createLinearGradient(0, H - B, 0, H); g.addColorStop(0, '#6d4227'); g.addColorStop(1, '#4a2a17'); x.fillStyle = g; x.fillRect(0, H - B, W, B);
  x.fillStyle = '#f6e3b8'; x.textAlign = 'center'; x.direction = 'rtl'; let s = 76; do x.font = `400 ${s}px Suez, serif`; while (x.measureText(title).width > W - 100 && (s -= 4) > 30); x.fillText(title, W / 2, H - 125); x.direction = 'ltr'; x.font = '400 42px Suez, serif'; x.globalAlpha = .8; x.fillText('Curiocity', W / 2, H - 48); return c;
}
// בטלפון ובטאבלט wa.me פותח את האפליקציה. במחשב הולכים ישר לוואטסאפ ווב, בלי דף הביניים.
const handheld = () => navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const waLink = msg => (handheld() ? 'https://wa.me/?text=' : 'https://web.whatsapp.com/send?text=') + encodeURIComponent(msg);
export async function shareSheet(ctx, { title, card, text, url, src, note, revoke, more = [] }) {
  const body = el('div'), box = el('div', { className: 'postcard' }); body.append(box); if (note) body.append(el('p', { className: 'note-line', textContent: note }));
  const msg = `${text}\n${url}`, wa = el('a', { className: 'main', textContent: 'לשלוח בוואטסאפ', href: waLink(msg), target: '_blank', rel: 'noopener' }), acts = el('div', { className: 'acts' }, wa); body.append(acts); let file = null;
  const add = (label, run) => { const b = el('button', { type: 'button', textContent: label, onclick: run }); acts.append(b); return b; };
  if (navigator.share) add('לשתף עם הגלויה', async () => { try { await navigator.share(file && navigator.canShare?.({ files: [file] }) ? { files: [file], text: msg } : { title, text, url }); } catch (e) { if (e.name !== 'AbortError') ctx.toast('השיתוף לא נפתח. אפשר להעתיק את הקישור.'); } });
  add('להעתיק קישור', async () => { try { await navigator.clipboard.writeText(url); ctx.toast('הקישור הועתק.'); } catch { body.append(el('p', { className: 'big', textContent: url, dir: 'ltr' })); } });
  const qb = add('קוד לסריקה', async () => { if (body.querySelector('.qr')) return; if (!window.qrcode) await new Promise((ok, no) => document.head.append(el('script', { src: 'js/vendor/qrcode.js', onload: ok, onerror: no }))); const q = window.qrcode(0, 'M'); q.addData(url); q.make(); const d = el('div', { className: 'qr' }); d.innerHTML = q.createSvgTag({ cellSize: 6, margin: 12, scalable: true }); box.replaceChildren(d); qb.remove(); });
  for (const m of more) add(m.label, m.run);
  if (revoke) add('לבטל את הקישור', revoke);
  ctx.sheet({ title, body });
  try { const c = await postcard(src, card); box.append(el('img', { src: c.toDataURL('image/jpeg', .85), alt: card })); c.toBlob(b => { file = new File([b], 'curiocity.jpg', { type: 'image/jpeg' }); }, 'image/jpeg', .88); } catch (e) { console.warn(e); box.remove(); }
}
