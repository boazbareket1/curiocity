import { doorSVG } from '../art.js';
export default {
  name: 'דלת', standoff: 14,
  draw(b, o) { b.innerHTML = doorSVG(o.data.color); const s = document.createElement('span'); s.className = 'plate'; s.textContent = o.data.label; b.append(s); },
  open(o, app) { app.teleport(o.data.to); }
};
