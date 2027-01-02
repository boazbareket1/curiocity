// לוח המודעות שבמעגל האש. התוכן עצמו ב-js/boards.js
import { thing } from '../art.js';
export default {
  name: 'לוח המודעות',
  draw(b) { b.innerHTML = thing('board'); const s = document.createElement('span'); s.textContent = this.name; b.append(s); b.setAttribute('aria-label', this.name); },
  open(o, app) { app.boards(); }
};
