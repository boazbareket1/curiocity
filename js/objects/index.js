// רישום החפצים. חפץ חדש = קובץ חדש עם draw ו-open, ושורה אחת כאן.
import pod from './pod.js'; import note from './note.js'; import frame from './frame.js';
export const objectTypes = { pod, note, frame };
export const addable = ['note', 'frame'];
