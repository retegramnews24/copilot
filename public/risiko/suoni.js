// Suoni di Risiko fatti al momento (niente file): dadi, conquista, turno, vittoria, sconfitta.
const CHIAVE = 'binottoland-risiko-suoni';
let ctx = null;
export const acceso = () => {
  try {
    return localStorage.getItem(CHIAVE) !== 'no' && localStorage.getItem('binottoland-sound') !== 'off';
  } catch {
    return true;
  }
};
export function accendi(si) {
  try {
    localStorage.setItem(CHIAVE, si ? 'si' : 'no');
  } catch {}
}
function nota(f, quando, dura, forza = 0.12, tipo = 'triangle') {
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime + quando;
  o.type = tipo;
  o.frequency.value = f;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(forza, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dura);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dura + 0.05);
}
// un dado che batte sul legno
function colpo(quando, forza) {
  const n = Math.floor(ctx.sampleRate * 0.035),
    b = ctx.createBuffer(1, n, ctx.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const s = ctx.createBufferSource(),
    f = ctx.createBiquadFilter(),
    g = ctx.createGain();
  s.buffer = b;
  f.type = 'bandpass';
  f.frequency.value = 1500 + Math.random() * 1300;
  f.Q.value = 2;
  g.gain.value = forza;
  s.connect(f).connect(g).connect(ctx.destination);
  s.start(ctx.currentTime + quando);
}
export function suona(cosa) {
  if (!acceso()) return;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    if (cosa === 'dadi') for (let i = 0; i < 6; i++) colpo(i * 0.045 + Math.random() * 0.02, 0.7 - i * 0.08);
    else if (cosa === 'metti') colpo(0, 0.4);
    else if (cosa === 'conquista') [392, 523].forEach((f, i) => nota(f, i * 0.09, 0.3));
    else if (cosa === 'turno') [587, 784].forEach((f, i) => nota(f, i * 0.13, 0.5, 0.09, 'sine'));
    else if (cosa === 'carte') [523, 659, 784].forEach((f, i) => nota(f, i * 0.07, 0.3, 0.09));
    else if (cosa === 'vince') [392, 523, 659, 784, 1047].forEach((f, i) => nota(f, i * 0.14, 0.6));
    else if (cosa === 'perde') [330, 262, 196].forEach((f, i) => nota(f, i * 0.2, 0.6));
  } catch {}
}
