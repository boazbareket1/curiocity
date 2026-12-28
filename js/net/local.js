// רשת מקומית: לשוניות באותו דפדפן רואות זו את זו. בלי שרת.
export default async function () {
  const uid = (() => { const k = 'curio-uid'; try { let v = sessionStorage.getItem(k); if (!v) sessionStorage.setItem(k, v = 'u' + Math.random().toString(36).slice(2, 10)); return v; } catch { return 'u' + Math.random().toString(36).slice(2, 10); } })();
  let ch = null, house, room, state, peers = {}, seen = {}, cb = {}, mem = {}, beat;
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)) ?? mem[k]; } catch { return mem[k]; } }, set(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const post = m => { try { ch?.postMessage({ ...m, from: uid }); } catch {} };
  const key = () => `curio-${house}-${room}`, objs = () => Object.values(store.get(key()) || {});
  const tell = () => cb.peers?.({ ...peers }), here = () => post({ k: 'here', room, state });
  function got({ data: m }) {
    if (m.k === 'here') { if (m.room !== room) { if (peers[m.from]) { delete peers[m.from]; tell(); } return; } const fresh = !peers[m.from]; peers[m.from] = m.state; seen[m.from] = Date.now(); if (fresh) here(); tell(); }
    if (m.k === 'bye' && peers[m.from]) { delete peers[m.from]; tell(); }
    if (m.k === 'sig' && m.to === uid) cb.signal?.(m.from, m.sid, m.toSid, m.msg);
    if (m.k === 'obj' && m.room === room) { const all = store.get(key()) || {}; if (m.o) all[m.id] = m.o; else delete all[m.id]; mem[key()] = all; cb.objects?.(objs()); }
    if (m.k === 'kick' && m.to === uid) cb.kicked?.();
  }
  return {
    uid,
    async open(h) { house = h; try { ch = new BroadcastChannel('curio-' + h); ch.onmessage = got; } catch {} const own = store.get('curio-own-' + h) || uid; store.set('curio-own-' + h, own); beat = setInterval(() => { if (room) here(); const t = Date.now(); let gone = 0; for (const id in peers) if (t - seen[id] > 6000) { delete peers[id]; gone = 1; } if (gone) tell(); }, 2000); addEventListener('pagehide', () => post({ k: 'bye' })); return { owner: own }; },
    on(o) { cb = o; },
    async enter(r, s) { room = r; state = s; peers = {}; here(); tell(); cb.objects?.(objs()); },
    update(p) { Object.assign(state, p); here(); },
    async leave() { post({ k: 'bye' }); room = null; peers = {}; },
    async close() { await this.leave(); clearInterval(beat); ch?.close(); ch = null; },
    async addObject(o) { const all = store.get(key()) || {}; all[o.id] = o; store.set(key(), all); post({ k: 'obj', room, id: o.id, o }); cb.objects?.(objs()); },
    async removeObject(id) { const all = store.get(key()) || {}; delete all[id]; store.set(key(), all); post({ k: 'obj', room, id }); cb.objects?.(objs()); },
    signal(to, toSid, msg) { post({ k: 'sig', to, toSid, sid: state?.sid, msg }); },
    async kick(id) { post({ k: 'kick', to: id }); }
  };
}
