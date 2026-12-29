import { thing } from '../art.js'; import { questions } from '../../data/rooms.js';
export default {
  name: 'תרמיל סקרנות', standoff: 30,
  draw(b) { b.innerHTML = '<i class="shut">' + thing('pod') + '</i><i class="wide">' + thing('pod-open') + '</i>'; b.setAttribute('aria-label', 'תרמיל סקרנות. נגיעה פותחת שאלה'); },
  open(o, app, b) {
    const set = questions[o.data.set], i = (b.turn = (b.turn ?? Math.floor(Math.random() * set.length)) + 1) % set.length;
    b.classList.add('open'); app.sheet({ title: 'שאלה מהתרמיל', text: set[i], onClose: () => b.classList.remove('open'), actions: [{ label: 'לשאול את כולם', main: true, run: () => app.say(set[i]) }, { label: 'שאלה אחרת', keep: true, run: () => this.open(o, app, b) }] });
  }
};
