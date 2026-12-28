// שכבת הרשת. שני מימושים עם אותן פונקציות: Firebase לעולם האמיתי, ומקומי להדגמה ולבדיקות.
import { firebaseConfig } from '../config.js';
// ?demo=1 פותח הדגמה מקומית בלי שרת
export const online = !new URLSearchParams(location.search).has('demo') && !!(window.CURIOCITY_FIREBASE || firebaseConfig);
export async function connect() { return online ? (await import('./firebase.js')).default(window.CURIOCITY_FIREBASE || firebaseConfig) : (await import('./local.js')).default(); }
