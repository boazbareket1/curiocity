// רשת אמיתית מעל Firebase Realtime Database עם כניסה אנונימית.
import { FIREBASE_SDK as V, env } from '../config.js';
export default async function (config) {
  const base = window.CURIOCITY_SDK || `https://www.gstatic.com/firebasejs/${V}/`;
  const [A, U, D] = await Promise.all(['app', 'auth', 'database'].map(m => import(`${base}firebase-${m}.js`)));
  const app = A.initializeApp(config), auth = U.getAuth(app), db = D.getDatabase(app);
  if (window.CURIOCITY_EMULATOR) window.CURIOCITY_EMULATOR(U, D, auth, db);
  await auth.authStateReady(); if (!auth.currentUser) await U.signInAnonymously(auth);
  const uid = auth.currentUser.uid; let root, room, mine, state, cb = {}, offs = [], houseOffs = [], ready = false, canClose = false, landed = false; // landed: הרשומה המלאה כבר נשלחה, ומותר לעדכן חלק ממנה
 
  const top = p => D.ref(db, `worlds/${env}/${p}`), at = p => D.ref(db, `${root}/${p}`), report = e => cb.error?.(e);
  return {
    uid,
    async open(h) {
      root = `worlds/${env}/houses/${h}`; let owner = (await D.get(at('owner'))).val();
      if (!owner) { try { await D.set(at('owner'), uid); owner = uid; } catch { owner = (await D.get(at('owner'))).val(); } }
      let closed = false; canClose = true; try { closed = (await D.get(at('closed'))).val() === true; } catch { canClose = false; } // הכללים בשרת עוד לא עודכנו לביטול קישור
      if (closed && owner !== uid) throw Object.assign(Error('closed'), { code: 'closed' });
      if (canClose) houseOffs.push(D.onValue(at('closed'), v => cb.closed?.(v.val() === true), () => {}));
      let meta = null; ready = true; try { meta = (await D.get(at('meta'))).val(); } catch { ready = false; } // הכללים בשרת עוד לא עודכנו לבתים
      if (meta?.scene === 'therapy' && owner !== uid && (await D.get(at('members/' + uid))).val() !== true) throw Object.assign(Error('private'), { code: 'private' });
      await D.remove(at('signal/' + uid)); const list = v => Object.values(v.val() || {}), quiet = () => {};
      if (ready) { houseOffs.push(D.onValue(at('meta'), v => cb.meta?.(v.val()), quiet)); if (meta) { houseOffs.push(D.onValue(at('items/shared'), v => cb.items?.('shared', list(v)), quiet)); if (owner === uid) houseOffs.push(D.onValue(at('items/private'), v => cb.items?.('private', list(v)), quiet)); } else houseOffs.push(D.onValue(at('homes'), v => cb.homes?.(v.val() || {}), quiet)); }
      houseOffs.push(
        D.onValue(at('banned/' + uid), s => s.exists() && cb.kicked?.()),
        D.onChildAdded(at('signal/' + uid), s => { const v = s.val(); cb.signal?.(v.from, v.sid, v.toSid, JSON.parse(v.msg)); D.remove(s.ref); }),
        D.onValue(D.ref(db, '.info/connected'), async s => { cb.link?.(s.val()); if (s.val() && mine && landed) { try { await D.onDisconnect(mine).remove(); await D.set(mine, state); } catch (e) { report(e); } } }));
      return { owner, meta, closed };
    },
    on(o) { cb = o; },
    async enter(r, s) {
      room = r; state = { ...s }; mine = at(`presence/${r}/${uid}`); await D.onDisconnect(mine).remove(); landed = true; await D.set(mine, { ...state });
      offs.push(
        D.onValue(at('presence/' + r), v => { const all = v.val() || {}; delete all[uid]; cb.peers?.(all); }, report),
        D.onValue(at('objects/' + r), v => cb.objects?.(Object.values(v.val() || {})), report));
    },
    update(p) { if (!mine) return; Object.assign(state, p); if (landed) D.update(mine, p).catch(report); },
    async leave() { offs.splice(0).forEach(f => f()); const m = mine; mine = null; landed = false; if (m) { await D.remove(m).catch(() => {}); D.onDisconnect(m).cancel(); } },
    async close() { await this.leave(); houseOffs.splice(0).forEach(f => f()); },
    addObject: o => D.set(at(`objects/${room}/${o.id}`), o),
    removeObject: id => D.remove(at(`objects/${room}/${id}`)),
    signal(to, toSid, msg) { D.push(at('signal/' + to), { from: uid, sid: state.sid, toSid, msg: JSON.stringify(msg) }).catch(report); },
    /* בתים ותכנים */
    get ready() { return ready; },
    async profile() { return (await D.get(top('users/' + uid))).val() || {}; },
    async createHome(h, meta) { await D.set(top(`houses/${h}/owner`), uid); await D.set(top(`houses/${h}/meta`), meta); await D.set(top('users/' + uid), { home: h }); },
    async homeMeta(h) { return (await D.get(top(`houses/${h}/meta`))).val(); },
    setMeta: (h, meta) => D.set(top(`houses/${h}/meta`), meta),
    listHome: (village, entry) => D.set(top(`houses/${village}/homes/${uid}`), entry),
    async peek(h) { return Object.values((await D.get(top(`houses/${h}/items/shared`))).val() || {}); },
    async saveItem(box, item, media) { if (media) await D.set(at(`media/${box}/${item.id}`), media); await D.set(at(`items/${box}/${item.id}`), item); },
    saveItemTo: (h, item) => D.set(top(`houses/${h}/items/shared/${item.id}`), item),
    addObjectTo: (h, r, o) => D.set(top(`houses/${h}/objects/${r}/${o.id}`), o),
    async removeItem(box, id) { await D.remove(at(`items/${box}/${id}`)); await D.remove(at(`media/${box}/${id}`)); },
    async media(box, id) { return (await D.get(at(`media/${box}/${id}`))).val(); },
    account: () => ({ google: !auth.currentUser.isAnonymous, email: auth.currentUser.email || '' }),
    async google() { const p = new U.GoogleAuthProvider(); try { await U.linkWithPopup(auth.currentUser, p); await auth.currentUser.getIdToken(true); return 'linked'; } catch (e) { if (e.code !== 'auth/credential-already-in-use') throw e; await U.signInWithCredential(auth, U.GoogleAuthProvider.credentialFromError(e)); return 'switched'; } },
    // מרחב הטיפולים: talks/<מטפל>/<מטופל> נקרא רק על ידי שניהם, ו-links אומר למטופל אילו פגישות לפתוח
    watchHealing(f, no) {
      const t = {}, mine = {}, off = [], on = (p, g, bad = no) => D.onValue(at('healing/' + p), v => g(v.val() || {}), bad), quiet = () => {};
      off.push(on('cards', v => f('cards', v)), on('ok', v => f('ok', v)), on('talks/' + uid, v => f('inbox', v)), on('links/' + uid, v => { for (const h of Object.keys(v)) t[h] ||= on(`talks/${h}/${uid}`, x => { if (x.ask || x.answer) mine[h] = x; else delete mine[h]; f('mine', { ...mine }); }, quiet); }));
      return () => { off.forEach(g => g()); Object.values(t).forEach(g => g()); };
    },
    async saveCard(o) { await D.remove(at('healing/ok/' + uid)); await D.set(at('healing/cards/' + uid), o); }, approveHealer: id => D.set(at('healing/ok/' + id), true),
    async dropCard(id = uid) { await D.remove(at('healing/ok/' + id)); await D.remove(at('healing/cards/' + id)); },
    async askHealer(h, o) { await D.set(at(`healing/talks/${h}/${uid}/ask`), o); await D.set(at(`healing/links/${uid}/${h}`), true); },
    answerTalk: (who, o) => D.set(at(`healing/talks/${uid}/${who}/answer`), o), dropTalk: (h, who) => D.remove(at(`healing/talks/${h}/${who}`)),
    async privateRoom(h, who) { const p = k => top(`houses/${h}/${k}`); await D.set(p('owner'), uid); await D.set(p('private'), true); await D.set(p('members/' + who), true); await D.set(p('meta'), { scene: 'therapy', name: 'חדר טיפול' }); },
    async letIn(h, who, v) { await D.set(top(`houses/${h}/members/${who}`), v || null); if (!v) await D.remove(top(`houses/${h}/presence/therapy/${who}`)); },
    // לוח המודעות: המודעות שייכות לכפר, וההצעות נשמרות בתיבה אחת לכל הכפרים
    watchBoard: (f, no) => D.onValue(at('board'), v => f(v.val() || {}), no),
    addPost: (b, o) => D.set(at(`board/${b}/${o.id}`), o), removePost: (b, id) => D.remove(at(`board/${b}/${id}`)),
    sendIdea: o => D.set(top(`suggestions/${uid}/${o.id}`), o), removeIdea: (by, id) => D.remove(top(`suggestions/${by}/${id}`)),
    async myIdeas() { return (await D.get(top('suggestions/' + uid))).val() || {}; },
    async allIdeas() { try { return (await D.get(top('suggestions'))).val() || {}; } catch { return null; } }, // null: החשבון הזה אינו מנהל הכפר
    // השוק: פרטי הקשר והתמונות נטענים רק כשמבקשים אותם. הדיווחים נקראים רק על ידי בעל הכפר
    watchMarket(f, no, boss) { const on = (k, bad) => D.onValue(at('market/' + k), v => f(k, v.val() || {}), bad), off = [on('stalls', no), on('items', no), ...(boss ? [on('reports', () => {})] : [])]; return () => off.forEach(g => g()); },
    openStall: (s, o, how) => D.update(at('market'), { ['stalls/' + s]: o, ['contact/' + s]: how || null }), closeStall: s => D.update(at('market'), Object.fromEntries(['stalls', 'contact', 'items', 'pics'].map(k => [`${k}/${s}`, null]))),
    saveGood: (s, o, img) => D.update(at('market'), { [`items/${s}/${o.id}`]: o, ...(img !== undefined ? { [`pics/${s}/${o.id}`]: img } : {}) }), removeGood: (s, id) => D.update(at('market'), { [`items/${s}/${id}`]: null, [`pics/${s}/${id}`]: null }),
    async goodPic(s, id) { return (await D.get(at(`market/pics/${s}/${id}`))).val(); }, async stallContact(s) { return (await D.get(at('market/contact/' + s))).val(); },
    reportGood: (s, id, t) => D.set(at(`market/reports/${s}/${id}/${uid}`), t), clearReports: (s, id) => D.remove(at(`market/reports/${s}/${id}`)),
    get canClose() { return canClose; }, setClosed: v => D.set(at('closed'), v),
    async kick(id) { await D.set(at('banned/' + id), true); await D.remove(at(`presence/${room}/${id}`)); }
  };
}
