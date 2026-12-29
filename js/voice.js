// קול לפי קרבה בחיבור ישיר בין דפדפנים (WebRTC).
// כדי לעבור בעתיד לשרת קול: קובץ אחר שמחזיר את אותן פונקציות.
import { voice as cfg } from './config.js';

// כמה שומעים זה את זה, מ-0 עד 1. סימטרי, לכן אותו חישוב קובע גם אם לשלוח.
export function loudness(a, b) {
  const ca = a.zone || '', cb = b.zone || '', isC = z => /^c\d/.test(z);
  if (isC(ca) || isC(cb)) return ca === cb ? 1 : 0;          // פינת לחישה סגורה לחלוטין
  if (b.speaker || cb === 'stage') return 1;                  // על הבמה נשמעים בכל החדר
  if (ca === 'circle' && cb === 'circle') return 1;           // במעגל כולם נשמעים שווה
  const d = Math.hypot(a.x - b.x, (a.y - b.y) * 2.2);
  return d <= cfg.near ? 1 : d >= cfg.far ? 0 : Math.pow(1 - (d - cfg.near) / (cfg.far - cfg.near), 1.6);
}

export function createVoice({ send, onTalk, onState }) {
  const peers = new Map(); let ctx, mic, track = null, on = false, me = null, probe, talkT = 0, talking = false, waiting = new Map();

  function audio() { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); return ctx; }
  async function setMic(want) {
    audio();
    if (want && !mic) {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
      mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      track = mic.getAudioTracks()[0]; track.addEventListener('ended', () => { mic = track = null; on = false; route(); onState(); });
      probe = ctx.createAnalyser(); probe.fftSize = 512; ctx.createMediaStreamSource(mic).connect(probe);
    }
    on = want; if (track) track.enabled = want; route(); return on;
  }
  function make(id, sid) {
    const pc = new RTCPeerConnection({ iceServers: cfg.iceServers }), p = { id, sid, pc, tx: null, ice: [], gain: null, pan: null, tried: Date.now(), sending: null };
    peers.set(id, p);
    pc.onicecandidate = e => e.candidate && send(id, sid, { ice: e.candidate.toJSON() });
    pc.onconnectionstatechange = () => { onState(); if (pc.connectionState === 'connected') route(); };
    pc.ontrack = e => {
      const stream = e.streams[0] || new MediaStream([e.track]);
      p.sink = new Audio(); p.sink.srcObject = stream; p.sink.muted = true; p.sink.play().catch(() => {}); // כרום דורש אלמנט פעיל
      const c = audio(); p.gain = c.createGain(); p.gain.gain.value = 0; p.pan = c.createStereoPanner?.();
      const src = c.createMediaStreamSource(stream); src.connect(p.gain); p.ear = c.createAnalyser(); p.gain.connect(p.ear); p.pan ? (p.gain.connect(p.pan), p.pan.connect(c.destination)) : p.gain.connect(c.destination); route();
    };
    return p;
  }
  function drop(id) { const p = peers.get(id); if (!p) return; peers.delete(id); p.pc.onconnectionstatechange = null; p.pc.close(); p.gain?.disconnect(); p.pan?.disconnect(); if (p.sink) p.sink.srcObject = null; }
  async function call(p) { p.tx = p.pc.addTransceiver('audio', { direction: 'sendrecv' }); await p.pc.setLocalDescription(await p.pc.createOffer()); send(p.id, p.sid, { sdp: p.pc.localDescription.toJSON() }); route(); }

  // מתאים את רשימת החיבורים למי שנמצא בחדר. הצד בעל המזהה הקטן יוזם.
  function sync(self, others) {
    me = self; const keep = Object.entries(others).filter(([, d]) => !d.bot).sort(([a], [b]) => a < b ? -1 : 1).slice(0, cfg.maxPeers);
    const now = Object.fromEntries(keep);
    for (const [id, p] of peers) if (!now[id] || now[id].sid !== p.sid) drop(id);
    for (const [id, d] of keep) {
      let p = peers.get(id);
      if (p && self.id < id && (p.pc.connectionState === 'failed' || (p.pc.connectionState !== 'connected' && Date.now() - p.tried > 15000))) { drop(id); p = null; }
      if (!p && self.id < id) call(make(id, d.sid)).catch(console.warn);
    }
    for (const [k, list] of waiting) { const [id, sid] = k.split('|'); if (now[id]?.sid === sid) { waiting.delete(k); list.forEach(m => signal(id, sid, m)); } }
    route(others);
  }
  let chain = Promise.resolve();
  function signal(from, sid, msg) { chain = chain.then(() => handle(from, sid, msg)).catch(e => console.warn('voice', e)); }
  async function handle(from, sid, msg) {
    if (!known[from] || known[from].sid !== sid) { const k = from + '|' + sid; waiting.set(k, [...(waiting.get(k) || []), msg].slice(-40)); return; }
    let p = peers.get(from);
    if (msg.sdp?.type === 'offer') {
      if (p) drop(from); p = make(from, sid); await p.pc.setRemoteDescription(msg.sdp);
      p.tx = p.pc.getTransceivers()[0]; p.tx.direction = 'sendrecv'; await p.pc.setLocalDescription(await p.pc.createAnswer()); send(from, sid, { sdp: p.pc.localDescription.toJSON() });
    } else if (msg.sdp && p) await p.pc.setRemoteDescription(msg.sdp);
    else if (msg.ice && p) { if (p.pc.remoteDescription) await p.pc.addIceCandidate(msg.ice); else p.ice.push(msg.ice); return; }
    if (p?.pc.remoteDescription) { for (const c of p.ice.splice(0)) await p.pc.addIceCandidate(c); route(); }
  }
  let known = {};
  // מכוון עוצמות, וגם מפסיק לשלוח קול למי שלא אמור לשמוע.
  function route(others = known) {
    known = others; if (!me) return;
    for (const p of peers.values()) {
      const d = known[p.id]; if (!d) continue;
      if (p.gain) { p.gain.gain.setTargetAtTime(loudness(me, d), ctx.currentTime, .08); p.pan?.pan.setTargetAtTime(Math.max(-.7, Math.min(.7, (d.x - me.x) / 600)), ctx.currentTime, .1); }
      const want = on && track && loudness(d, me) > 0 ? track : null;
      if (p.tx && p.sending !== want) { p.sending = want; p.tx.sender.replaceTrack(want).catch(() => { p.sending = undefined; }); }
    }
  }
  const buf = new Uint8Array(512);
  setInterval(() => {
    let loud = false; if (on && probe) { probe.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); loud = m > 9; }
    if (loud) talkT = Date.now(); const t = on && Date.now() - talkT < 450; if (t !== talking) { talking = t; onTalk(t); }
  }, 120);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ctx) audio(); });
  return {
    audio, setMic, sync, signal, route, closeAll() { [...peers.keys()].forEach(drop); waiting.clear(); known = {}; me = null; }, stop() { this.closeAll(); mic?.getTracks().forEach(t => t.stop()); mic = track = null; on = false; },
    get on() { return on; }, state: id => peers.get(id)?.pc.connectionState || 'none',
    level(id) { const e = peers.get(id)?.ear; if (!e) return 0; const f = new Float32Array(e.fftSize); e.getFloatTimeDomainData(f); return Math.max(...f.map(Math.abs)); }, // עוצמה אחרי קרבה
    async stats(id) { const p = peers.get(id); if (!p) return null; let o = {}; (await p.pc.getStats()).forEach(s => { if (s.type === 'candidate-pair' && s.nominated) o.rtt = Math.round((s.currentRoundTripTime || 0) * 1000); if (s.type === 'inbound-rtp') { o.lost = s.packetsLost; o.got = s.packetsReceived; } }); return o; }
  };
}
