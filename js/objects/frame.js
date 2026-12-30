import { yt, safe, poster, player, shrink } from '../media.js';
export default {
  name: 'מסגרת', hint: 'תמונה מהטלפון, קישור או סרטון יוטיוב',
  fields: [{ id: 'file', label: 'תמונה או צילום מסך', file: true }, { id: 'url', label: 'או קישור לתמונה או לסרטון יוטיוב', max: 500, url: true }, { id: 'title', label: 'שם', max: 60 }],
  async make(v) { if (v.file) return { img: await shrink(v.file, 560, 62000), title: v.title || '' }; const u = safe(v.url); return u ? { url: u, title: v.title || '' } : 'בחרו תמונה, או הדביקו קישור מלא שמתחיל ב־https'; },
  draw(b, o) { const f = document.createElement('span'); f.className = 'pic'; f.append(poster(o.data)); b.append(f); b.setAttribute('aria-label', (o.data.title || 'מסגרת') + ', הביא ' + o.byName); },
  open(o, app) { app.sheet({ title: o.data.title || 'מסגרת של ' + o.byName, media: player(o.data), text: o.data.img && o.data.url ? o.data.url : '', links: true, owned: o }); }
};
