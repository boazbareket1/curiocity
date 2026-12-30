// תמונות, סרטונים וקישורים: בדיקת בטיחות, הקטנה והצגה.
export const safe = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : null; } catch { return null; } };
export const yt = u => { try { const x = new URL(u); const h = x.hostname.replace(/^(www|m|music)\./, ''); const id = h === 'youtu.be' ? x.pathname.slice(1, 12) : h === 'youtube.com' ? (x.searchParams.get('v') || x.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/)?.[1]) : null; return /^[\w-]{11}$/.test(id || '') ? id : null; } catch { return null; } };
const data = s => /^data:image\/(webp|jpeg|png);base64,/.test(s || '') ? s : null;
export async function shrink(file, max, limit) { // מקטין בדפדפן, לפני שמשהו נשלח
  if (!/^image\//.test(file.type)) throw new Error('type'); const url = URL.createObjectURL(file), im = new Image(); try { im.src = url; await im.decode(); } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
  for (let m = max, q = .82; ; m *= .85, q = Math.max(.5, q - .06)) { const k = Math.min(1, m / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, im.naturalWidth * k); c.height = Math.max(1, im.naturalHeight * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); let s = c.toDataURL('image/webp', q); if (!s.startsWith('data:image/webp')) s = c.toDataURL('image/jpeg', q); if (s.length <= limit) return s; if (m < 80) throw new Error('size'); }
}
export function poster(d) { // מה שרואים בתוך מסגרת
  const id = yt(d.url), src = data(d.img || d.thumb) || (id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : !d.place && safe(d.url)), card = () => Object.assign(document.createElement('span'), { className: 'card', textContent: d.title || d.text || 'קישור' });
  if (!src) return card(); const im = new Image(); im.alt = ''; im.draggable = false; im.referrerPolicy = 'no-referrer'; im.onerror = () => im.replaceWith(card()); im.src = src; return im;
}
export function player(d, big) {
  const id = yt(d.url); if (id && !d.img) { const m = document.createElement('iframe'); m.src = `https://www.youtube-nocookie.com/embed/${id}`; m.allow = 'fullscreen; encrypted-media'; m.referrerPolicy = 'strict-origin-when-cross-origin'; m.title = d.title || 'סרטון'; return m; }
  const src = data(big) || data(d.img || d.thumb) || (!d.place && safe(d.url)); if (!src) return null; const m = new Image(); m.referrerPolicy = 'no-referrer'; m.alt = d.title || ''; m.src = src; return m;
}
