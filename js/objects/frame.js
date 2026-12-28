const yt = u => { try { const x = new URL(u); const h = x.hostname.replace(/^(www|m|music)\./, ''); const id = h === 'youtu.be' ? x.pathname.slice(1, 12) : h === 'youtube.com' ? (x.searchParams.get('v') || x.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/)?.[1]) : null; return /^[\w-]{11}$/.test(id || '') ? id : null; } catch { return null; } };
const safe = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : null; } catch { return null; } };
export default {
  name: 'מסגרת', hint: 'תמונה מקישור או סרטון יוטיוב', standoff: 30, yt, safe,
  fields: [{ id: 'url', label: 'קישור לתמונה או לסרטון יוטיוב', max: 500, url: true }, { id: 'title', label: 'שם', max: 60 }],
  make(v) { const u = safe(v.url); return u ? { url: u, title: v.title || '' } : 'צריך קישור מלא שמתחיל ב־https'; },
  draw(b, o) { const f = document.createElement('span'); f.className = 'pic'; const id = yt(o.data.url), im = new Image(); im.alt = ''; im.referrerPolicy = 'no-referrer'; im.src = id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : safe(o.data.url) || ''; im.onerror = () => { im.remove(); f.textContent = o.data.title || 'תמונה'; }; f.append(im); b.append(f); b.setAttribute('aria-label', (o.data.title || 'מסגרת') + ', הביא ' + o.byName); },
  open(o, app) { const id = yt(o.data.url); let m; if (id) { m = document.createElement('iframe'); m.src = `https://www.youtube-nocookie.com/embed/${id}`; m.allow = 'fullscreen; encrypted-media'; m.referrerPolicy = 'strict-origin-when-cross-origin'; m.title = o.data.title || 'סרטון'; } else { m = new Image(); m.referrerPolicy = 'no-referrer'; m.src = safe(o.data.url) || ''; m.alt = o.data.title || ''; } app.sheet({ title: o.data.title || 'מסגרת של ' + o.byName, media: m, owned: o }); }
};
