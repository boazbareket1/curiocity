// שכבת הרשת. שני מימושים עם אותן פונקציות: Firebase לעולם האמיתי, ומקומי להדגמה ולבדיקות.
import { firebaseConfig } from '../config.js';
export const online = !!(window.CURIOCITY_FIREBASE || firebaseConfig);
export async function connect() { return online ? (await import('./firebase.js')).default(window.CURIOCITY_FIREBASE || firebaseConfig) : (await import('./local.js')).default(); }
