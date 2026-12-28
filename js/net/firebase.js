// רשת אמיתית מעל Firebase Realtime Database עם כניסה אנונימית.
import { FIREBASE_SDK as V, env } from '../config.js';
export default async function (config) {
  const base = window.CURIOCITY_SDK || `https://www.gstatic.com/firebasejs/${V}/`;
  const [A, U, D] = await Promise.all(['app', 'auth', 'database'].map(m => import(`${base}firebase-${m}.js`)));
  const app = A.initializeApp(config), auth = U.getAuth(app), db = D.getDatabase(app);
  if (window.CURIOCITY_EMULATOR) window.CURIOCITY_EMULATOR(U, D, auth, db);
  await auth.authStateReady(); if (!auth.currentUser) await U.signInAnonymously(auth);
  const uid = auth.currentUser.uid; let root, room, mine, state, cb = {}, offs = [], houseOffs = [], sid;
  const at = p => D.ref(db, `${root}/${p}`), report = e => cb.error?.(e);
  return {
    uid,
    async open(h) {
      root = `worlds/${env}/houses/${h}`; let owner = (await D.get(at('owner'))).val();
      if (!owner) { try { await D.set(at('owner'), uid); owner = uid; } catch { owner = (await D.get(at('owner'))).val(); } }
      await D.remove(at('signal/' + uid));
      houseOffs.push(
        D.onValue(at('banned/' + uid), s => s.exists() && cb.kicked?.()),
        D.onChildAdded(at('signal/' + uid), s => { const v = s.val(); cb.signal?.(v.from, v.sid, v.toSid, JSON.parse(v.msg)); D.remove(s.ref); }),
        D.onValue(D.ref(db, '.info/connected'), async s => { cb.link?.(s.val()); if (s.val() && mine && state) { try { await D.onDisconnect(mine).remove(); await D.set(mine, state); } catch (e) { report(e); } } }));
      return { owner };
    },
    on(o) { cb = o; },
    async enter(r, s) {
      room = r; state = { ...s }; mine = at(`presence/${r}/${uid}`); await D.onDisconnect(mine).remove(); await D.set(mine, state);
      offs.push(
        D.onValue(at('presence/' + r), v => { const all = v.val() || {}; delete all[uid]; cb.peers?.(all); }, report),
        D.onValue(at('objects/' + r), v => cb.objects?.(Object.values(v.val() || {})), report));
    },
    update(p) { if (!mine) return; Object.assign(state, p); D.update(mine, p).catch(report); },
    async leave() { offs.splice(0).forEach(f => f()); const m = mine; mine = null; if (m) { await D.remove(m).catch(() => {}); D.onDisconnect(m).cancel(); } },
    async close() { await this.leave(); houseOffs.splice(0).forEach(f => f()); },
    addObject: o => D.set(at(`objects/${room}/${o.id}`), o),
    removeObject: id => D.remove(at(`objects/${room}/${id}`)),
    signal(to, toSid, msg) { D.push(at('signal/' + to), { from: uid, sid: state.sid, toSid, msg: JSON.stringify(msg) }).catch(report); },
    async kick(id) { await D.set(at('banned/' + id), true); await D.remove(at(`presence/${room}/${id}`)); }
  };
}
