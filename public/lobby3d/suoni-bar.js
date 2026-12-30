// Suoni del bar della sala poker (docs/poker.md, «Suoni del bar»): registrazioni vere CC0 (fonti in
// blender/suoni_bar.py), in sounds/bar/. Ghiaccio, versare, shaker, ghiaccio che gira (mescola), tappo, bicchiere
// appoggiato, cin, macchina del caffè, sorso (il brusio della gente è stato tolto: scelta del proprietario). Più forti
// vicino a dove succedono; solo dentro la sala e coi suoni accesi (li decide chi li usa: sala-poker.js).
import { allaFine } from '../vita.js?v=d8b7afe642';
const NOMI = ['ghiaccio', 'versa', 'shaker', 'mescola', 'tappo', 'bicchiere', 'cin', 'caffe', 'sorso'];

export function creaSuoniBar() {
  let ctx = null;
  const buf = new Map(),
    giri = new Map(); // nome → { s, g, t } dei suoni in giro (shaker, mescola); t: l'ultima volta chiesto
  let giro = null;
  allaFine(() => (clearInterval(giro), ctx?.close()));
  function avvia() {
    if (ctx) return ctx;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    for (const n of NOMI)
      fetch(new URL('sounds/bar/' + n + '.mp3', import.meta.url).href)
        .then(r => r.arrayBuffer())
        .then(b => ctx.decodeAudioData(b))
        .then(x => buf.set(n, x))
        .catch(() => {});
    // un suono in giro che nessuno chiede più (mossa finita, Lobby 3D chiusa) tace da solo
    giro = setInterval(() => {
      const ora = performance.now();
      // 1,5 s: su un telefono lento (o a finestra nascosta) i passi arrivano radi e prima il suono ripartiva da capo
      for (const [n, x] of [...giri]) if (ora - x.t > 1500) ferma(n);
    }, 200);
    return ctx;
  }
  // si ferma sfumando in pochi centesimi di secondo (fermarlo di colpo fa un piccolo clic)
  function ferma(nome) {
    const x = giri.get(nome);
    if (!x) return;
    giri.delete(nome);
    x.g.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
    x.s.stop(ctx.currentTime + 0.15);
  }
  function parte(nome, vol, loop) {
    const c = avvia();
    if (!c) return null;
    if (c.state === 'suspended') c.resume().catch(() => {});
    const b = buf.get(nome);
    if (!b) return null;
    const s = c.createBufferSource();
    s.buffer = b;
    s.loop = loop;
    const g = c.createGain();
    g.gain.value = Math.max(0, Math.min(1, vol));
    s.connect(g).connect(c.destination);
    s.start();
    return { s, g };
  }
  return {
    // un suono una volta
    suona(nome, vol = 1) {
      if (vol > 0.01) parte(nome, vol, false);
    },
    // un suono in giro finché si chiama a ogni passo con vol > 0 (0: si ferma)
    giro(nome, vol) {
      const x = giri.get(nome);
      if (vol <= 0.01) return ferma(nome);
      if (x) {
        x.t = performance.now();
        x.g.gain.setTargetAtTime(Math.min(1, vol), ctx.currentTime, 0.1);
      } else {
        const n = parte(nome, vol, true);
        if (n) giri.set(nome, { ...n, t: performance.now() });
      }
    },
    fermaTutti() {
      for (const n of [...giri.keys()]) ferma(n);
    }
  };
}
