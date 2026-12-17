// Suoni dello scivolo del portale (docs/portale.md; richiesta del proprietario: «metti un suono carino»), fatti al
// momento con Web Audio, niente file: il risucchio entrando nel portale (fruscio che sale e una nota che scende),
// la scivolata (fruscio di plastica che segue la velocità e un piccolo colpo a ogni giunto del tubo), la giravolta
// (un «uiii» che sale) e l'uscita (un «pop» e un rimbalzo). Suonano solo col suono acceso e l'audio della Lobby
// già sbloccato: ac() dà il contesto audio o null.
export function creaSuoniScivolo(ac) {
  let rumore = null; // un secondo di rumore bianco, fatto una volta per contesto
  let corsa = null; // i nodi del fruscio della scivolata
  const buffer = c => {
    if (rumore?.c === c) return rumore.b;
    const b = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    rumore = { c, b };
    return b;
  };
  const sorgente = c => {
    const s = c.createBufferSource();
    s.buffer = buffer(c);
    s.loop = true;
    return s;
  };
  const nota = (c, tipo, da, a, durata, forza, ritardo = 0) => {
    const t = c.currentTime + ritardo;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(da, t);
    o.frequency.exponentialRampToValueAtTime(a, t + durata);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(forza, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + durata);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + durata + 0.05);
  };

  // entrando: fruscio che sale e una nota che scende, come un risucchio
  function risucchio() {
    const c = ac();
    if (!c) return;
    const t = c.currentTime;
    const s = sorgente(c);
    const f = c.createBiquadFilter();
    const g = c.createGain();
    f.type = 'bandpass';
    f.Q.value = 2.5;
    f.frequency.setValueAtTime(300, t);
    f.frequency.exponentialRampToValueAtTime(2600, t + 0.45);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    s.connect(f).connect(g).connect(c.destination);
    s.start(t);
    s.stop(t + 0.65);
    nota(c, 'sine', 700, 140, 0.55, 0.18);
  }
  // la scivolata: v (m/s del tubo) cambia altezza e forza del fruscio
  function scivola(v) {
    const c = ac();
    if (!c) return ferma();
    if (!corsa) {
      const s = sorgente(c);
      const f = c.createBiquadFilter();
      const g = c.createGain();
      f.type = 'bandpass';
      f.Q.value = 0.9;
      g.gain.value = 0;
      s.connect(f).connect(g).connect(c.destination);
      s.start();
      corsa = { s, f, g, c };
    }
    const t = c.currentTime;
    const k = Math.min(1, v / 14);
    corsa.f.frequency.setTargetAtTime(350 + 900 * k, t, 0.08);
    corsa.g.gain.setTargetAtTime(0.05 + 0.13 * k, t, 0.08);
  }
  // a ogni giunto del tubo un colpetto sordo
  function giunto() {
    const c = ac();
    if (c) nota(c, 'sine', 120, 60, 0.09, 0.12);
  }
  function giravolta() {
    const c = ac();
    if (c) nota(c, 'triangle', 380, 1100, 0.5, 0.12);
  }
  function ferma() {
    if (!corsa) return;
    const { s, g, c } = corsa;
    g.gain.setTargetAtTime(0, c.currentTime, 0.05);
    s.stop(c.currentTime + 0.3);
    corsa = null;
  }
  // fuori: un «pop» e un piccolo rimbalzo
  function fuori() {
    ferma();
    const c = ac();
    if (!c) return;
    nota(c, 'sine', 220, 900, 0.12, 0.25);
    nota(c, 'sine', 520, 300, 0.18, 0.14, 0.13);
    nota(c, 'sine', 600, 360, 0.14, 0.08, 0.3);
  }
  return { risucchio, scivola, giunto, giravolta, fuori, ferma };
}
