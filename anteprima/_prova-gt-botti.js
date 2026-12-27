// Binotto GT, il suono degli urti (docs/binotto-gt.md, «Fisica da pista»): per ora solo nella pagina di prova. Un urto vero
// sono più rumori insieme: il tonfo della scocca, la lamiera che si accartoccia, la plastica che si spezza e i pezzi che
// cadono; contro le gomme quasi solo tonfo. Finché si struscia c'è il raschio. Tutto fatto di rumore, mai note che
// suonano: registrato una volta coi numeri a caso fissi, poi ogni colpo ne prende uno diverso.
const dado = seme => () => {
  seme = (seme * 1664525 + 1013904223) >>> 0;
  return seme / 4294967296;
};
const limita = (x, a, b) => Math.max(a, Math.min(b, x));

// filtro passa banda che si può muovere (due poli)
function banda(hz) {
  let b = 0,
    l = 0;
  return (x, f, q) => {
    const k = 2 * Math.sin((Math.PI * Math.min(f, hz / 6)) / hz);
    l += k * b;
    b += k * (x - l - b / q);
    return b / q;
  };
}
function normale(d, quanto = 0.9) {
  const m = d.reduce((a, x) => Math.max(a, Math.abs(x)), 0);
  if (m) for (let i = 0; i < d.length; i++) d[i] *= quanto / m;
  return d;
}

// il tonfo: la scocca che incassa. Un colpo d'aria basso che scende, sporcato di rumore; sordo = contro le gomme
export function registraTonfo(hz, seme, sordo) {
  const r = dado(seme),
    n = Math.round(hz * 0.42),
    d = new Float32Array(n),
    basso = banda(hz),
    corpo = banda(hz);
  let fase = 0;
  const f0 = (sordo ? 74 : 96) * (0.9 + 0.2 * r());
  for (let i = 0; i < n; i++) {
    const t = i / hz,
      w = r() * 2 - 1;
    fase += (2 * Math.PI * (f0 * Math.exp(-t * 7) + 34)) / hz;
    const sale = Math.min(1, t / 0.0025);
    d[i] =
      sale *
      (Math.sin(fase) * Math.exp(-t * (sordo ? 13 : 17)) * 0.75 +
        basso(w, sordo ? 120 : 170, 0.8) * Math.exp(-t * 14) * 2.6 +
        corpo(w, sordo ? 260 : 480, 0.7) * Math.exp(-t * (sordo ? 26 : 34)) * (sordo ? 0.9 : 1.7));
  }
  return normale(d);
}

// lamiera che si accartoccia: tanti piccoli cedimenti fitti all'inizio e poi sempre più radi, ognuno un rumore corto con
// la sua altezza; dura di più se il colpo è forte
export function registraLamiera(hz, seme, dura) {
  const r = dado(seme),
    n = Math.round(hz * (dura + 0.15)),
    d = new Float32Array(n);
  let t = 0;
  while (t < dura) {
    const passato = t / dura,
      f = 260 * 2 ** (r() * 3.3), // da 260 a 2600
      lungo = 0.006 + 0.03 * r() * r(),
      forte = (1 - passato) ** 1.6 * (0.35 + 0.65 * r()),
      b = banda(hz),
      c = banda(hz),
      da = Math.round(t * hz),
      quanti = Math.min(n - da, Math.round(lungo * 5 * hz));
    const f2 = f * (1.4 + r() * 0.9);
    for (let i = 0; i < quanti; i++) {
      const s = i / hz,
        w = r() * 2 - 1;
      // la lamiera piegandosi cambia altezza: così non suona come una campana
      const piega = 1 - 0.35 * Math.min(1, s / (lungo * 3));
      d[da + i] +=
        Math.min(1, i / 30) *
        Math.exp(-s / lungo) *
        forte *
        (b(w, f * piega, 1.6) + 0.6 * c(w, f2 * piega, 2.2));
    }
    t += (0.0015 + 0.012 * passato + 0.03 * passato * passato) * (0.4 + 1.2 * r());
  }
  return normale(d);
}

// plastica e fibra che si spezzano: schiocchi secchi
export function registraSchianto(hz, seme) {
  const r = dado(seme),
    n = Math.round(hz * 0.3),
    d = new Float32Array(n);
  for (let k = 0; k < 16; k++) {
    const da = Math.round((k ? 0.13 * r() ** 1.7 : 0) * hz),
      f = 1300 + 2700 * r(),
      lungo = 0.0015 + 0.006 * r(),
      forte = k ? 0.2 + 0.6 * r() : 1,
      b = banda(hz);
    for (let i = 0; i < lungo * 6 * hz && da + i < n; i++)
      d[da + i] += b(r() * 2 - 1, f, 0.9) * Math.exp(-i / hz / lungo) * forte;
  }
  return normale(d);
}

// pezzi che ricadono sull'asfalto e rotolano via
export function registraPezzi(hz, seme) {
  const r = dado(seme),
    n = Math.round(hz * 1.3),
    d = new Float32Array(n);
  for (let k = 0; k < 13; k++) {
    let t = 0.08 + 0.55 * r(),
      salto = 0.09 + 0.12 * r(),
      forte = 0.25 + 0.75 * r() ** 2;
    const f = 1100 + 3000 * r();
    // ogni pezzo rimbalza due o tre volte, sempre più piano e più in fretta
    for (let q = 0; q < 4; q++) {
      const b = banda(hz),
        da = Math.round(t * hz),
        lungo = 0.002 + 0.004 * r();
      for (let i = 0; i < lungo * 6 * hz && da + i < n; i++)
        d[da + i] += b(r() * 2 - 1, f * (0.85 + 0.3 * r()), 1.1) * Math.exp(-i / hz / lungo) * forte;
      t += salto * (0.8 + 0.4 * r());
      salto *= 0.6;
      forte *= 0.5;
    }
  }
  return normale(d);
}

// il raschio, da far girare in tondo: carrozzeria che striscia su lamiera o cemento (dura), o sulle gomme (molle)
export function registraRaschio(hz, seme, molle) {
  const r = dado(seme),
    n = Math.round(hz * 1.9),
    coda = Math.round(hz * 0.12),
    d = new Float32Array(n + coda),
    bassa = banda(hz),
    media = banda(hz),
    alta = banda(hz);
  let grana = 0,
    onda = 0.5,
    verso = 0.5;
  for (let i = 0; i < n + coda; i++) {
    const w = r() * 2 - 1;
    // la pressione cambia di continuo e a scatti: è quello che fa sentire il contatto e non un soffio
    if (r() < (molle ? 22 : 60) / hz) verso = r();
    onda += (verso - onda) * (molle ? 0.0007 : 0.0016);
    if (r() < (molle ? 120 : 420) / hz) grana = 0.4 + r();
    grana *= molle ? 0.9985 : 0.996;
    const preme = 0.25 + 0.75 * onda,
      g = w * (0.35 + grana);
    d[i] = molle
      ? preme * (bassa(g, 150 + 60 * onda, 0.8) * 1.5 + media(g, 420 + 160 * onda, 0.9))
      : preme *
        (bassa(g, 300 + 120 * onda, 0.8) +
          media(g, 950 + 500 * onda, 1.3) * 1.1 +
          alta(g, 2500 + 900 * onda, 1.2) * 0.55);
  }
  for (let i = 0; i < coda; i++) d[i] = d[i] * Math.sqrt(i / coda) + d[n + i] * Math.sqrt(1 - i / coda);
  return normale(d.slice(0, n), 0.8);
}

export function creaBotti(suoni) {
  let voci = null,
    volume = 1,
    ultimo = 0,
    prima = 0, // forza dell'ultimo colpo sentito
    lato = 0;
  function prepara() {
    const ctx = suoni.contesto;
    if (voci || !ctx || !suoni.uscita) return !!voci;
    const hz = ctx.sampleRate,
      nastro = dati => {
        const b = ctx.createBuffer(1, dati.length, hz);
        b.copyToChannel(dati, 0);
        return b;
      },
      tre = f => [1, 2, 3].map(k => nastro(f(k * 97)));
    const giro = dati => {
      const s = ctx.createBufferSource(),
        g = ctx.createGain(),
        p = ctx.createStereoPanner();
      s.buffer = nastro(dati);
      s.loop = true;
      g.gain.value = 0;
      s.connect(g).connect(p).connect(suoni.uscita);
      s.start();
      return { g: g.gain, r: s.playbackRate, p: p.pan };
    };
    voci = {
      tonfo: tre(k => registraTonfo(hz, k, false)),
      sordo: tre(k => registraTonfo(hz, k, true)),
      ammacca: tre(k => registraLamiera(hz, k, 0.16)),
      accartoccia: tre(k => registraLamiera(hz, k + 5, 0.5)),
      schianto: tre(k => registraSchianto(hz, k)),
      pezzi: tre(k => registraPezzi(hz, k)),
      duro: giro(registraRaschio(hz, 7, false)),
      molle: giro(registraRaschio(hz, 8, true))
    };
    return true;
  }
  function suona(nome, forte, { alto = 1, dopo = 0, largo = 9000 } = {}) {
    if (forte < 0.01) return;
    const ctx = suoni.contesto,
      t = ctx.currentTime + dopo,
      s = ctx.createBufferSource(),
      g = ctx.createGain(),
      f = ctx.createBiquadFilter(),
      p = ctx.createStereoPanner();
    s.buffer = voci[nome][Math.floor(Math.random() * 3)];
    s.playbackRate.value = alto * (0.92 + 0.16 * Math.random());
    f.type = 'lowpass';
    f.frequency.value = largo;
    g.gain.value = forte * volume;
    p.pan.value = lato;
    s.connect(f).connect(g).connect(p).connect(suoni.uscita);
    s.start(t);
  }
  return {
    prepara,
    mescola: v => (volume = v),
    // una botta { tipo, forza (m/s), striscia, lato }; quanto = 1 per chi guida, meno se è lontana
    colpo(b, quanto = 1) {
      if (b.forza < 0.5 || !prepara()) return;
      const t = suoni.contesto.currentTime;
      // lo stesso urto dura più passi: si sente di nuovo solo se arriva qualcosa di più forte
      if (t - ultimo < 0.13 && b.forza < prima * 1.5) return;
      ultimo = t;
      prima = b.forza;
      lato = limita(-b.lato * 0.55, -0.6, 0.6);
      const f = b.forza,
        molle = b.tipo === 'gomme',
        // da un tocco (1 m/s) a un botto (20 m/s e oltre)
        k = limita(Math.sqrt(f / 20), 0, 1.25) * quanto,
        opaco = 1400 + 420 * Math.min(18, f);
      suona(molle ? 'sordo' : 'tonfo', 1.5 * k, { alto: 1.12 - 0.22 * Math.min(1, f / 15), largo: opaco });
      suona('ammacca', (molle ? 0.4 : 0.95) * k * limita((f - 0.5) / 3, 0.15, 1), { largo: opaco * 1.3 });
      suona('schianto', (molle ? 0.25 : 0.6) * k * limita((f - 2.5) / 5, 0, 1), { largo: 7500 });
      suona('accartoccia', (molle ? 0.45 : 1.05) * k * limita((f - 5) / 8, 0, 1), { alto: 0.9, dopo: 0.012 });
      suona('pezzi', 0.42 * k * limita((f - 7) / 9, 0, 1), { largo: 8000 });
    },
    // ogni fotogramma: quanto si sta strusciando (m/s) e contro cosa; null = niente
    raschia(b) {
      if (!voci) return;
      const t = suoni.contesto.currentTime;
      for (const [nome, molle] of [
        ['duro', false],
        ['molle', true]
      ]) {
        const v = voci[nome],
          si = b && (b.tipo === 'gomme') === molle ? Math.min(1, b.striscia / 22) : 0;
        v.g.setTargetAtTime((molle ? 0.62 : 0.5) * volume * Math.sqrt(si), t, si ? 0.02 : 0.07);
        if (!si) continue;
        v.r.setTargetAtTime(0.75 + 0.4 * si, t, 0.05);
        v.p.setTargetAtTime(limita(-b.lato * 0.55, -0.6, 0.6), t, 0.05);
      }
    }
  };
}
