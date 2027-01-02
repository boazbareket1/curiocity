// רישום החפצים. חפץ חדש = קובץ חדש עם draw ו-open, ושורה אחת כאן.
import pod from './pod.js'; import note from './note.js'; import frame from './frame.js'; import trails from './trails.js'; import board from './board.js';
export const objectTypes = { pod, note, frame, trails, board };
export const addable = ['note', 'frame'];
