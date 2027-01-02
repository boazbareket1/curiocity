// הלוח שברחבת השוק: כל מה שיש בדוכנים, עם חיפוש. התוכן עצמו ב-js/market.js
import { thing } from '../art.js';
export default {
  name: 'כל השוק',
  draw(b) { b.classList.add('board'); b.innerHTML = thing('board'); const s = document.createElement('span'); s.textContent = this.name; b.append(s); b.setAttribute('aria-label', 'כל מה שיש בשוק, עם חיפוש'); },
  open(o, app) { app.market(); }
};
