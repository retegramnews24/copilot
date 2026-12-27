// Binotto GT, il suono degli urti (docs/binotto-gt.md, «Fisica da pista»): per ora solo nella pagina di prova. Sono
// registrazioni vere (_prova-gt-registrati.js) messe insieme secondo il colpo: un tocco è un pannello che incassa, un botto è
// uno scontro d'auto intero coi suoi pezzi; contro le gomme il colpo è sordo e la lamiera si sente appena. Il raschio,
// finché si struscia, è cucito coi pezzetti della lamiera che cede nelle stesse registrazioni.
import { REGISTRATI } from '/_prova-gt-registrati.js';

const limita = (x, a, b) => Math.max(a, Math.min(b, x));
const dado = seme => () => {
  seme = (seme * 1664525 + 1013904223) >>> 0;
  return seme / 4294967296;
};

// da registrazioni di scontri a un raschio continuo: pezzetti presi dove la lamiera cede, sovrapposti uno sull'altro e
// portati tutti alla stessa forza (la pressione, che va e viene, la mette chi li cuce). Si fa girare in tondo
export function cuciRaschio(fonti, hz, seme = 7) {
  const r = dado(seme),
    n = Math.round(hz * 2.6),
    d = new Float32Array(n);
  let preme = 0.6;
  for (let da = 0; da < n;) {
    const f = fonti[Math.floor(r() * fonti.length)],
      lungo = Math.round(hz * (0.07 + 0.09 * r())),
      // il primo colpo non serve: solo quello che viene dopo, finché è ancora fitto
      inizio = Math.round(hz * (0.05 + 0.6 * r())),
      passo = 0.85 + 0.3 * r();
    let e = 0;
    const pezzo = new Float32Array(lungo);
    for (let i = 0; i < lungo; i++) {
      const p = inizio + i * passo,
        k = Math.floor(p),
        x = (f[k] || 0) + ((f[k + 1] || 0) - (f[k] || 0)) * (p - k);
      pezzo[i] = x;
      e += x * x;
    }
    const giusto = 1 / Math.max(0.01, Math.sqrt(e / lungo));
    preme += (0.35 + 0.65 * r() - preme) * 0.6;
    for (let i = 0; i < lungo; i++)
      d[(da + i) % n] += pezzo[i] * giusto * preme * Math.sin((Math.PI * i) / lungo) ** 2;
    da += Math.round(lungo * 0.3);
  }
  // i colpi più alti si schiacciano: deve grattare, non battere
  let q = 0;
  for (const x of d) q += x * x;
  q = Math.sqrt(q / n);
  for (let i = 0; i < n; i++) d[i] = 0.55 * Math.tanh(d[i] / (2.2 * q));
  return d;
}

// quali registrazioni e quanto forti: [nome, volume, altezza, taglio degli acuti (Hz), quanto dura (s, 0 = tutta)]
export function strati(tipo, forza) {
  const fra = (a, b) => limita((forza - a) / (b - a), 0, 1),
    molle = tipo === 'gomme',
    k = limita(Math.sqrt(forza / 20), 0, 1.25);
  return (
    molle
      ? [
          ['sordo', 1.9 * k, 0.85, 900, 0],
          ['pieno', 1.9 * k * fra(0, 4), 0.8, 1300, 0],
          ['pannello', 1.1 * k, 0.72, 1600, 0],
          ['scontro', 1.1 * k * fra(4, 14), 0.86, 900 + 130 * Math.min(20, forza), 0]
        ]
      : [
          // suonate più lente del vero: una scocca da 1300 chili è più grossa e più cupa delle lamiere registrate
          ['sordo', 1.5 * k, 0.95, 1200, 0],
          ['pannello', 1.3 * k * (1.6 - 0.6 * fra(1, 5)), 0.68, 1400 + 600 * Math.min(12, forza), 0],
          ['pieno', 1.1 * k * fra(1, 6), 0.72, 1100, 0],
          // l'ammaccatura: solo l'attacco di uno scontro vero, corto finché il colpo è medio
          [
            'scontro',
            1.95 * k * fra(1.2, 7),
            0.8,
            1300 + 700 * Math.min(14, forza),
            forza > 9 ? 0 : 0.14 + 0.07 * forza
          ],
          ['lamiera', 0.4 * k * fra(2.5, 8), 0.6, 3500, 0],
          ['ferro', 0.5 * k * fra(6, 14), 0.62, 4500, 0]
        ]
  ).filter(s => s[1] > 0.01);
}

export function creaBotti(suoni) {
  let voci = null,
    arriva = null,
    volume = 1,
    ultimo = -1,
    prima = 0, // forza dell'ultimo colpo sentito
    lato = 0;
  const usati = {};
  function prepara() {
    const ctx = suoni.contesto;
    if (arriva || !ctx || !suoni.uscita) return arriva;
    const apri = async testo => {
      const b = await ctx.decodeAudioData(Uint8Array.from(atob(testo), c => c.charCodeAt(0)).buffer),
        d = b.getChannelData(0);
      // via il silenzio che l'MP3 mette in testa: l'urto deve suonare quando si vede
      let da = 0;
      while (da < d.length && Math.abs(d[da]) < 0.03) da++;
      return { b, da: Math.max(0, da / b.sampleRate - 0.002) };
    };
    arriva = (async () => {
      const tutte = {};
      for (const [nome, lista] of Object.entries(REGISTRATI))
        tutte[nome] = await Promise.all(lista.map(apri));
      const giro = taglio => {
        const dati = cuciRaschio(
            tutte.scontro.map(v => v.b.getChannelData(0)),
            ctx.sampleRate
          ),
          b = ctx.createBuffer(1, dati.length, ctx.sampleRate),
          s = ctx.createBufferSource(),
          f = ctx.createBiquadFilter(),
          g = ctx.createGain(),
          p = ctx.createStereoPanner();
        b.copyToChannel(dati, 0);
        s.buffer = b;
        s.loop = true;
        f.type = 'lowpass';
        f.frequency.value = taglio;
        g.gain.value = 0;
        s.connect(f).connect(g).connect(p).connect(suoni.uscita);
        s.start();
        return { g: g.gain, r: s.playbackRate, p: p.pan, f: f.frequency };
      };
      tutte.duro = giro(5000);
      tutte.molle = giro(600);
      voci = tutte;
      return true;
    })();
    arriva.catch(e => console.warn('Binotto GT, suoni degli urti non pronti', e));
    return arriva;
  }
  function suona([nome, forte, alto, taglio, dura]) {
    const ctx = suoni.contesto,
      t = ctx.currentTime,
      // mai due volte di fila la stessa
      n = voci[nome].length,
      quale = (usati[nome] =
        ((usati[nome] ?? Math.floor(Math.random() * n)) + 1 + Math.floor(Math.random() * (n - 1))) % n),
      { b, da } = voci[nome][quale],
      s = ctx.createBufferSource(),
      g = ctx.createGain(),
      f = ctx.createBiquadFilter(),
      p = ctx.createStereoPanner();
    s.buffer = b;
    s.playbackRate.value = alto * (0.94 + 0.12 * Math.random());
    f.type = 'lowpass';
    f.frequency.value = taglio;
    f.Q.value = 0.5;
    g.gain.value = forte * volume * (0.9 + 0.2 * Math.random());
    if (dura) {
      g.gain.setValueAtTime(g.gain.value, t + dura * 0.4);
      g.gain.setTargetAtTime(0, t + dura * 0.4, dura * 0.3);
    }
    p.pan.value = lato;
    s.connect(f).connect(g).connect(p).connect(suoni.uscita);
    s.start(t, da);
    if (dura) s.stop(t + dura * 2.4);
  }
  return {
    prepara,
    get pronti() {
      return !!voci;
    },
    mescola: v => (volume = v),
    // una botta { tipo, forza (m/s), striscia, lato }
    colpo(b) {
      if (b.forza < 0.5) return;
      prepara();
      if (!voci) return;
      const t = suoni.contesto.currentTime;
      // lo stesso urto dura più passi: si sente di nuovo solo se arriva qualcosa di più forte
      if (ultimo >= 0 && t - ultimo < 0.13 && b.forza < prima * 1.5) return;
      ultimo = t;
      prima = b.forza;
      lato = limita(-b.lato * 0.55, -0.6, 0.6);
      strati(b.tipo, b.forza).forEach(suona);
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
          si = b && (b.tipo === 'gomme') === molle ? Math.min(1, b.striscia / 25) : 0;
        v.g.setTargetAtTime((molle ? 0.56 : 0.41) * volume * Math.sqrt(si), t, si ? 0.025 : 0.08);
        if (!si) continue;
        // più in fretta si struscia, più il raschio è acuto e aperto
        v.r.setTargetAtTime(0.7 + 0.4 * si, t, 0.06);
        v.f.setTargetAtTime(molle ? 350 + 500 * si : 1500 + 4500 * si, t, 0.06);
        v.p.setTargetAtTime(limita(-b.lato * 0.55, -0.6, 0.6), t, 0.05);
      }
    }
  };
}
