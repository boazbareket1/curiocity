// רישום החפצים. חפץ חדש = קובץ חדש עם draw ו-open, ושורה אחת כאן.
import door from './door.js'; import pod from './pod.js'; import note from './note.js'; import frame from './frame.js';
export const objectTypes = { door, pod, note, frame };
export const addable = ['note', 'frame'];
