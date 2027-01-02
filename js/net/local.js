// רשת מקומית: לשוניות באותו דפדפן רואות זו את זו. בלי שרת.
export default async function () {
  const uid = (() => { const k = 'curio-uid'; try { let v = sessionStorage.getItem(k); if (!v) sessionStorage.setItem(k, v = 'u' + Math.random().toString(36).slice(2, 10)); return v; } catch { return 'u' + Math.random().toString(36).slice(2, 10); } })();
  let boardCb = null, healCb = null, lastHidden, watch = new Map(), ch = null, house, room, state, peers = {}, seen = {}, cb = {}, mem = {}, beat, meta;
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)) ?? mem[k]; } catch { return mem[k]; } }, set(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const post = m => { try { ch?.postMessage({ ...m, from: uid }); } catch {} };
  const key = () => `curio-${house}-${room}`, objs = () => Object.values(store.get(key()) || {});
  const H = h => store.get('curio-house-' + h) || {}, put = (h, f) => { const d = H(h); f(d); store.set('curio-house-' + h, d); if (h === house) { push(); post({ k: 'sync' }); } };
  function push() { const d = H(house), no = JSON.stringify(d.faceless || {}); if (no !== lastHidden) { lastHidden = no; store.get('curio-own-' + house) === uid ? cb.faceless?.(false, d.faceless || {}) : cb.faceless?.(!!d.faceless?.[uid]); } for (const [f, id] of watch) f(d.faces?.[id] || null); boardCb?.(d.board || {}); heal(d); cb.closed?.(!!d.closed); cb.meta?.(d.meta || null); cb.homes?.(d.homes || {}); cb.items?.('shared', Object.values(d.shared || {})); cb.items?.('private', store.get('curio-own-' + house) === uid ? Object.values(d.private || {}) : []); }
  function heal(d) { const q = d.healing || {}, t = q.talks || {}; if (!healCb) return; healCb('cards', q.cards || {}); healCb('ok', q.ok || {}); healCb('inbox', t[uid] || {}); healCb('mine', Object.fromEntries(Object.entries(t).filter(([, l]) => l[uid]).map(([h, l]) => [h, l[uid]]))); }
  const care = f => put(house, d => { d.healing ||= {}; for (const k of ['cards', 'ok', 'talks']) d.healing[k] ||= {}; f(d.healing); });
  const tell = () => cb.peers?.({ ...peers }), here = () => post({ k: 'here', room, state });
  function got({ data: m }) {
    if (m.k === 'here') { if (m.room !== room) { if (peers[m.from]) { delete peers[m.from]; tell(); } return; } const fresh = !peers[m.from]; peers[m.from] = m.state; seen[m.from] = Date.now(); if (fresh) here(); tell(); }
    if (m.k === 'bye' && peers[m.from]) { delete peers[m.from]; tell(); }
    if (m.k === 'sig' && m.to === uid) cb.signal?.(m.from, m.sid, m.toSid, m.msg);
    if (m.k === 'obj' && m.room === room) { const all = store.get(key()) || {}; if (m.o) all[m.id] = m.o; else delete all[m.id]; mem[key()] = all; cb.objects?.(objs()); }
    if (m.k === 'sync') { push(); setTimeout(push, 250); } // האחסון מגיע ללשונית השנייה באיחור קל
    if (m.k === 'kick' && m.to === uid) cb.kicked?.();
  }
  return {
    uid,
    async open(h) { house = h; lastHidden = null; try { ch = new BroadcastChannel('curio-' + h); ch.onmessage = got; } catch {} const own = store.get('curio-own-' + h) || uid; if (H(h).closed && own !== uid) { ch?.close(); ch = null; throw Object.assign(Error('closed'), { code: 'closed' }); } if (H(h).members && own !== uid && !H(h).members[uid]) { ch?.close(); ch = null; throw Object.assign(Error('private'), { code: 'private' }); } store.set('curio-own-' + h, own); beat = setInterval(() => { if (room) here(); const t = Date.now(); let gone = 0; for (const id in peers) if (t - seen[id] > 6000) { delete peers[id]; gone = 1; } if (gone) tell(); }, 2000); addEventListener('pagehide', () => post({ k: 'bye' })); meta = H(h).meta || null; cb.meta?.(meta); setTimeout(push); return { owner: own, meta, closed: !!H(h).closed }; },
    on(o) { cb = o; },
    async enter(r, s) { room = r; state = s; peers = {}; here(); tell(); cb.objects?.(objs()); },
    update(p) { Object.assign(state, p); here(); },
    async leave() { post({ k: 'bye' }); room = null; peers = {}; },
    async close() { await this.leave(); await this.setFace(null); clearInterval(beat); ch?.close(); ch = null; },
    async addObject(o) { const all = store.get(key()) || {}; all[o.id] = o; store.set(key(), all); post({ k: 'obj', room, id: o.id, o }); cb.objects?.(objs()); },
    async removeObject(id) { const all = store.get(key()) || {}; delete all[id]; store.set(key(), all); post({ k: 'obj', room, id }); cb.objects?.(objs()); },
    signal(to, toSid, msg) { post({ k: 'sig', to, toSid, sid: state?.sid, msg }); },
    async setFace(img) { if ((H(house).faces?.[uid] || null) !== img) put(house, d => { d.faces ||= {}; if (img) d.faces[uid] = img; else delete d.faces[uid]; }); },
    watchFace(id, f) { const g = v => f(v); watch.set(g, id); setTimeout(() => watch.has(g) && g(H(house).faces?.[id] || null)); return () => watch.delete(g); },
    async hideFace(id, v) { put(house, d => { d.faceless ||= {}; if (v) { d.faceless[id] = true; delete d.faces?.[id]; } else delete d.faceless[id]; }); },
    ready: true,
    async profile() { return store.get('curio-user-' + uid) || {}; },
    async createHome(h, m) { store.set('curio-own-' + h, uid); put(h, d => { d.meta = m; }); store.set('curio-user-' + uid, { home: h }); },
    async homeMeta(h) { return H(h).meta || null; },
    async setMeta(h, m) { put(h, d => { d.meta = m; }); },
    async listHome(v, entry) { put(v, d => { d.homes ||= {}; if (entry) d.homes[uid] = entry; else delete d.homes[uid]; }); },
    async peek(h) { return Object.values(H(h).shared || {}); },
    async saveItem(box, item, media) { put(house, d => { (d[box] ||= {})[item.id] = item; if (media) (d.media ||= {})[box + item.id] = media; }); },
    async saveItemTo(h, item) { put(h, d => { (d.shared ||= {})[item.id] = item; }); },
    async addObjectTo(h, r, o) { const k = `curio-${h}-${r}`, all = store.get(k) || {}; all[o.id] = o; store.set(k, all); },
    async removeItem(box, id) { put(house, d => { delete d[box]?.[id]; delete d.media?.[box + id]; }); },
    async media(box, id) { return H(house).media?.[box + id] || null; },
    account: () => ({ google: true, email: '' }), async google() { return 'linked'; },
    watchBoard(f) { boardCb = f; setTimeout(push); return () => { boardCb = null; }; },
    async addPost(b, o) { put(house, d => { ((d.board ||= {})[b] ||= {})[o.id] = o; }); }, async removePost(b, id) { put(house, d => { delete d.board?.[b]?.[id]; }); },
    watchHealing(f) { healCb = f; setTimeout(push); return () => { healCb = null; }; },
    async saveCard(o) { care(q => { delete q.ok[uid]; q.cards[uid] = o; }); }, async approveHealer(id) { care(q => { q.ok[id] = true; }); }, async dropCard(id = uid) { care(q => { delete q.ok[id]; delete q.cards[id]; }); },
    async askHealer(h, o) { care(q => { (q.talks[h] ||= {})[uid] = { ...q.talks[h][uid], ask: o }; }); }, async answerTalk(who, o) { care(q => { q.talks[uid][who].answer = o; }); }, async dropTalk(h, who) { care(q => { delete q.talks[h]?.[who]; }); },
    async privateRoom(h, who) { store.set('curio-own-' + h, uid); put(h, d => { d.members = { [who]: true }; d.meta = { scene: 'therapy', name: 'חדר טיפול' }; }); }, async letIn(h, who, v) { put(h, d => { if (v) d.members[who] = true; else delete d.members[who]; }); },
    async sendIdea(o) { const all = store.get('curio-ideas') || {}; (all[uid] ||= {})[o.id] = o; store.set('curio-ideas', all); }, async removeIdea(by, id) { const all = store.get('curio-ideas') || {}; delete all[by]?.[id]; store.set('curio-ideas', all); },
    async myIdeas() { return store.get('curio-ideas')?.[uid] || {}; }, async allIdeas() { return store.get('curio-keeper') === uid ? store.get('curio-ideas') || {} : null; },
    canClose: true, async setClosed(v) { put(house, d => { d.closed = v; }); },
    async kick(id) { post({ k: 'kick', to: id }); }
  };
}
