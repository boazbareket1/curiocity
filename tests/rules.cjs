// בדיקת כללי האבטחה. הרצה: npm i targaryen && node tests/rules.cjs
const T = require('targaryen'), rules = require('../firebase/database.rules.json');
const H = 'abcdefghijkmnpqrst23', R = `worlds/live/houses/${H}`;
const P = (x = {}) => ({ name: 'דנה', x: 700, y: 900, sid: 'abc', look: 1, skin: 1, mic: false, talk: false, zone: '', ...x });
const N = by => ({ id: 'o1', type: 'note', x: 1, y: 1, data: { text: 'א' }, by, byName: 'דנה', t: 1 });
const S = f => ({ from: f, sid: 'a', toSid: 'b', msg: '{}' });
const db = T.database(rules, { worlds: { live: { houses: { [H]: { owner: 'boss', banned: { bad: true }, presence: { clearing: { ann: P(), bob: P() } }, objects: { clearing: { o1: N('ann') } }, signal: { bob: { s1: S('ann') } } } } } } });
let bad = 0; const as = u => db.as(u ? { uid: u } : null);
const w = (t, u, p, v, want) => show(t, as(u).write(p, v).allowed, want), r = (t, u, p, want) => show(t, as(u).read(p).allowed, want);
function show(t, got, want) { if (got !== want) bad++; console.log((got === want ? 'עבר  ' : 'נכשל ') + t); }
r('אי אפשר לרשום את כל הבתים', 'ann', 'worlds/live/houses', false); r('אי אפשר לקרוא בית שלם', 'ann', R, false); r('בלי כניסה אין קריאה', null, R + '/presence/clearing', false);
r('אורח רואה מי בחדר', 'ann', R + '/presence/clearing', true); r('מי שהוצא לא רואה', 'bad', R + '/presence/clearing', false);
w('מעדכנים את עצמנו', 'ann', R + '/presence/clearing/ann', P({ x: 5 }), true); w('לא מעדכנים אחרים', 'ann', R + '/presence/clearing/bob', P(), false); w('מי שהוצא לא חוזר', 'bad', R + '/presence/clearing/bad', P(), false);
w('שם ארוך נדחה', 'ann', R + '/presence/clearing/ann', P({ name: 'א'.repeat(30) }), false); w('שדה זר נדחה', 'ann', R + '/presence/clearing/ann', P({ hack: 1 }), false);
w('בעל הבית מוציא', 'boss', R + '/banned/ann', true, true); w('אורח לא מוציא', 'ann', R + '/banned/bob', true, false); w('לא משתלטים על בית', 'ann', R + '/owner', 'ann', false); w('בית חדש', 'ann', 'worlds/live/houses/zzzzzzzzzzzzzzzzzzzz/owner', 'ann', true); w('מפתח קצר נדחה', 'ann', 'worlds/live/houses/short/owner', 'ann', false);
w('מניחים פתק', 'bob', R + '/objects/clearing/o2', { ...N('bob'), id: 'o2' }, true); w('לא מניחים בשם אחר', 'bob', R + '/objects/clearing/o2', { ...N('ann'), id: 'o2' }, false); w('לא מסירים פתק של אחר', 'bob', R + '/objects/clearing/o1', null, false); w('היוצר מסיר', 'ann', R + '/objects/clearing/o1', null, true); w('בעל הבית מסיר', 'boss', R + '/objects/clearing/o1', null, true); w('לא משכתבים פתק', 'bob', R + '/objects/clearing/o1', N('bob'), false);
r('אותות קול נקראים רק על ידי הנמען', 'ann', R + '/signal/bob', false); r('הנמען קורא', 'bob', R + '/signal/bob', true); w('שולחים אות', 'ann', R + '/signal/bob/s2', S('ann'), true); w('לא מתחזים באות', 'ann', R + '/signal/bob/s2', S('boss'), false); w('הנמען מוחק', 'bob', R + '/signal/bob', null, true);
const D = { id: 'i1', place: 'drawer', title: 'סוד', text: '', url: '', media: false, t: 1 }, W = { ...D, place: 'wall', slot: 0 };
w('בעל הבית תולה על הקיר', 'boss', R + '/items/shared/i1', W, true); w('אורח לא תולה', 'ann', R + '/items/shared/i1', W, false); r('אורח רואה את הקיר', 'ann', R + '/items/shared', true); r('מי שהוצא לא רואה את הקיר', 'bad', R + '/items/shared', false);
w('בעל הבית שם במגירה', 'boss', R + '/items/private/i1', D, true); r('אורח לא רואה את המגירה', 'ann', R + '/items/private', false); r('בעל הבית רואה את המגירה', 'boss', R + '/items/private', true); w('פריט מגירה לא נשמר בקיר', 'boss', R + '/items/shared/i1', D, false);
w('תמונה פרטית נשמרת', 'boss', R + '/media/private/i1', 'data:image/webp;base64,AAAA', true); r('אורח לא רואה תמונה פרטית', 'ann', R + '/media/private/i1', false); w('קובץ שאינו תמונה נדחה', 'boss', R + '/media/shared/i1', 'data:text/html;base64,AAAA', false);
w('בעל הבית קובע שם ומראה', 'boss', R + '/meta', { scene: 'hut', name: 'הבית', out: 'stilts' }, true); w('אורח לא משנה את הבית', 'ann', R + '/meta', { scene: 'hut', name: 'הבית' }, false);
w('מציגים בית בכפר', 'ann', R + '/homes/ann', { h: H, name: 'הבית', scene: 'hut' }, true); w('לא מציגים בשם אחר', 'ann', R + '/homes/bob', { h: H, name: 'הבית', scene: 'hut' }, false);
w('פרופיל שלי', 'ann', 'worlds/live/users/ann', { home: H }, true); r('לא קוראים פרופיל של אחר', 'ann', 'worlds/live/users/bob', false);
w('תמונה במסגרת בכפר', 'bob', R + '/objects/clearing/o2', { ...N('bob'), id: 'o2', type: 'frame', data: { img: 'data:image/webp;base64,AAAA', title: '' } }, true);
console.log(bad ? bad + ' נכשלו' : 'כל הכללים תקינים'); process.exit(bad);
