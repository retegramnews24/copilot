// Sbinno Kart: i suoni (docs/kart.md, «Suono»). Niente onde da sintetizzatore: all'avvio si simula un monocilindrico a
// due tempi, scoppio per scoppio (sbuffo dello scarico, marmitta a espansione che risuona, aspirazione, cassa, catena),
// a otto regimi e in due stati (gas aperto e chiuso). Si ottengono sedici registrazioni che il gioco sfuma una
// nell'altra seguendo i giri. Anche gomme, cordoli, urti e vento nascono da rumori filtrati, non da note.
export const REGIMI = [2600, 4200, 5800, 7600, 9400, 11200, 13000, 15000];

function caso(seme) {
  let a = seme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// filtro a risonanza (banda) in linea
function risonanza(f, q, sr) {
  const w = (2 * Math.PI * f) / sr,
    al = Math.sin(w) / (2 * q),
    a0 = 1 + al;
  const b0 = al / a0,
    a1 = (-2 * Math.cos(w)) / a0,
    a2 = (1 - al) / a0;
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  return x => {
    const y = b0 * (x - x2) - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}

// una registrazione del motore: giri al minuto, gas 0-1; torna un pezzo che si ripete senza stacchi
export function registraMotore(giri, gas, sr = 44100, secondi = 1.1) {
  const rnd = caso(Math.round(giri) * 7 + gas * 13 + 1);
  const periodo = (60 / giri) * sr, // un due tempi scoppia a ogni giro
    cicli = Math.max(8, Math.round((secondi * sr) / periodo)),
    lungo = Math.round(cicli * periodo),
    coda = Math.round(sr * 0.12);
  const N = lungo + coda * 2,
    out = new Float32Array(N);
  // quando arriva ogni scoppio e quanto è forte: mai due uguali; a gas chiuso il due tempi borbotta e salta colpi
  const scoppi = [];
  for (let i = -1; i * periodo < N; i++) {
    const salta = gas < 0.5 && rnd() < 0.3;
    scoppi.push({
      t: (i + (rnd() - 0.5) * (gas > 0.5 ? 0.018 : 0.05)) * periodo,
      f: (gas > 0.5 ? 0.88 + rnd() * 0.24 : 0.35 + rnd() * 0.75) * (salta ? 0.15 : 1)
    });
  }
  // marmitta a espansione: onda che va, torna rovesciata e smorzata (due tratti: cono e controcono)
  const L1 = Math.round((sr * 2 * 0.62) / 520),
    L2 = Math.round((sr * 2 * 1.02) / 520);
  const tubo = new Float32Array(L2 + 1);
  let p = 0,
    lp1 = 0,
    lp2 = 0,
    soffio = 0,
    dc = 0,
    dcx = 0,
    prima = 0;
  const cassa = [
    risonanza(310, 2.2, sr),
    risonanza(780, 2.6, sr),
    risonanza(1650, 3, sr),
    risonanza(3100, 2.6, sr),
    risonanza(5200, 2, sr)
  ];
  const peso = [1.2, 1.35, 2.1, 2.1, 1.3];
  const filtroBocca = risonanza(480, 1.4, sr);
  const catena = risonanza(2600, 5, sr);
  let k = 0;
  const apre = 0.0011 * sr, // lo sbuffo dura un tempo, non un angolo: ai regimi alti gli scoppi si toccano
    corpo = Math.min(0.0032 * sr, periodo * 0.42);
  for (let n = 0; n < N; n++) {
    while (k + 1 < scoppi.length && scoppi[k + 1].t <= n) k++;
    const s = scoppi[k],
      d = n - s.t;
    // sbuffo: fronte ripido, poi si svuota con una coda di turbolenza
    const fronte = d >= 0 ? (1 - Math.exp(-d / (apre * 0.12))) * Math.exp(-d / corpo) : 0;
    const bianco = rnd() * 2 - 1;
    soffio += (bianco - soffio) * 0.55;
    const sbuffo = s.f * fronte * (1 + soffio * (0.5 + 0.35 * gas)) + soffio * 0.035;
    const r1 = tubo[(p - L1 + tubo.length * 2) % tubo.length],
      r2 = tubo[(p - L2 + tubo.length * 2) % tubo.length];
    lp1 += (r1 - lp1) * 0.45;
    lp2 += (r2 - lp2) * 0.3;
    const onda = sbuffo + 0.34 * lp1 - 0.46 * lp2;
    tubo[p] = onda;
    p = (p + 1) % tubo.length;
    // aspirazione: a metà giro la valvola a lamelle schiocca e risucchia
    const dm = d - periodo * 0.5,
      lamelle = dm > 0 ? Math.exp(-dm / (periodo * 0.16)) : 0;
    const aria = filtroBocca(lamelle * (0.5 + bianco * 0.9)) * (0.35 + gas * 0.9);
    const x = onda * 0.55 + aria * 0.8;
    // lo scatto dello sbuffo (la differenza tra un istante e il prima) dà il graffio del due tempi
    let y = x * 0.3 + (x - prima) * 1.5;
    prima = x;
    for (let i = 0; i < 5; i++) y += cassa[i](x) * peso[i];
    y += catena(bianco * (0.4 + 0.6 * Math.abs(Math.sin((n / periodo) * Math.PI * 5.5)))) * 0.05;
    y = Math.tanh(y * (gas > 0.5 ? 1.7 : 1.1));
    dc = y - dcx + 0.995 * dc;
    dcx = y;
    out[n] = dc;
  }
  // il pezzo finisce dove comincia: l'ultimo tratto sfuma in quello prima dell'inizio
  const giro = new Float32Array(lungo);
  let somma = 0;
  for (let n = 0; n < lungo; n++) {
    let y = out[n + coda];
    const m = n - (lungo - coda);
    if (m >= 0) {
      const a = m / coda;
      y = y * Math.cos((a * Math.PI) / 2) + out[m] * Math.sin((a * Math.PI) / 2);
    }
    giro[n] = y;
    somma += y * y;
  }
  const k0 = 0.2 / Math.sqrt(somma / lungo); // tutte allo stesso livello
  for (let n = 0; n < lungo; n++) giro[n] = Math.max(-1, Math.min(1, giro[n] * k0));
  return giro;
}

// quanto pesa ogni registrazione ai giri dati: due vicine, a potenza costante
export function mescola(giri) {
  const pesi = REGIMI.map(() => 0);
  const g = Math.max(REGIMI[0], Math.min(REGIMI.at(-1), giri));
  let i = REGIMI.findIndex(r => r >= g);
  if (i <= 0) ((pesi[0] = 1), (i = 0));
  else {
    const a = (g - REGIMI[i - 1]) / (REGIMI[i] - REGIMI[i - 1]);
    pesi[i - 1] = Math.cos((a * Math.PI) / 2);
    pesi[i] = Math.sin((a * Math.PI) / 2);
  }
  return pesi;
}
// presa diretta con la frizione: da fermi il minimo, in partenza la frizione tiene il motore in coppia, poi i giri
// seguono la velocità
export const giriMotore = (v, gas, punta = 31) =>
  Math.max(2600 + gas * 5200 * Math.min(1, 0.35 + v / 6), 1200 + (Math.abs(v) / punta) * 13200);

export function creaSuoni() {
  let ctx,
    uscita,
    pronti = null,
    mio,
    altri = [],
    gomme,
    terra,
    vento,
    cordolo,
    eco,
    acceso = true,
    livello = 0.8,
    fase = 0;
  const memo = [];

  function rumore(secondi, colore) {
    const b = ctx.createBuffer(1, ctx.sampleRate * secondi, ctx.sampleRate),
      d = b.getChannelData(0);
    let l = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      l += (w - l) * colore;
      d[i] = colore < 1 ? l * (1 / Math.sqrt(colore)) * 0.6 : w;
    }
    for (let i = 0; i < 2000; i++)
      d[d.length - 2000 + i] = d[d.length - 2000 + i] * (1 - i / 2000) + d[i] * (i / 2000);
    return b;
  }
  function ciclo(buffer, dove) {
    const s = ctx.createBufferSource(),
      g = ctx.createGain();
    s.buffer = buffer;
    s.loop = true;
    g.gain.value = 0;
    s.connect(g).connect(dove);
    s.start(0, Math.random() * buffer.duration);
    return { s, g: g.gain, r: s.playbackRate };
  }
  const filtro = (tipo, f, q = 0.7) => {
    const b = ctx.createBiquadFilter();
    b.type = tipo;
    b.frequency.value = f;
    b.Q.value = q;
    return b;
  };
  function motore(dove, quanti) {
    const lp = filtro('lowpass', 9000),
      pan = ctx.createStereoPanner(),
      vol = ctx.createGain();
    lp.connect(vol).connect(pan).connect(dove);
    // gli avversari usano solo le registrazioni a gas aperto
    const voci = pronti.filter(p => p.gas || quanti === 2).map(p => ({ ...p, ...ciclo(p.buffer, lp) }));
    return { voci, lp, pan, vol, giri: 2600 };
  }
  function suona(m, giri, gas, volume, tono = 1) {
    const t = ctx.currentTime;
    m.giri += (giri - m.giri) * 0.28;
    const pesi = mescola(m.giri);
    for (const v of m.voci) {
      const i = REGIMI.indexOf(v.giri);
      const parte =
        m.voci.length > REGIMI.length
          ? v.gas
            ? Math.sqrt(gas)
            : Math.sqrt(1 - gas) * 0.55
          : 0.45 + 0.55 * gas;
      v.g.setTargetAtTime(pesi[i] * parte, t, 0.02);
      v.r.setTargetAtTime((m.giri / v.giri) * tono, t, 0.02);
    }
    m.vol.gain.setTargetAtTime(volume, t, 0.03);
  }

  return {
    // da chiamare in un tocco o in un tasto (il browser vuole così); le registrazioni si fanno una volta sola
    avvia() {
      if (ctx) return ctx.resume?.();
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ctx = new Audio();
      uscita = ctx.createGain();
      uscita.gain.value = acceso ? livello : 0;
      const limite = ctx.createDynamicsCompressor();
      limite.threshold.value = -12;
      limite.ratio.value = 5;
      limite.attack.value = 0.004;
      uscita.connect(limite).connect(ctx.destination);
      // un po' di aria aperta: il suono che torna da tribune e barriere
      eco = ctx.createConvolver();
      const n = Math.round(ctx.sampleRate * 0.55),
        ir = ctx.createBuffer(2, n, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        for (let i = 0; i < n; i++)
          d[i] = i < 900 ? 0 : (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.09)) * 0.5;
      }
      eco.buffer = ir;
      const ecoVol = ctx.createGain();
      ecoVol.gain.value = 0.16;
      eco.connect(ecoVol).connect(uscita);
      // le registrazioni si fanno una per volta, per non fermare il gioco
      const lista = REGIMI.flatMap(giri => [1, 0].map(gas => ({ giri, gas })));
      const fai = () => {
        const v = lista.shift();
        if (v) {
          const dati = registraMotore(v.giri, v.gas, ctx.sampleRate);
          const buffer = ctx.createBuffer(1, dati.length, ctx.sampleRate);
          buffer.copyToChannel(dati, 0);
          memo.push({ ...v, buffer });
          return setTimeout(fai, 0);
        }
        pronti = memo;
        const bus = ctx.createGain();
        bus.connect(uscita);
        bus.connect(eco);
        mio = motore(bus, 2);
        altri = [0, 1, 2].map(() => motore(bus, 1));
        const bianco = rumore(2.3, 1),
          scuro = rumore(2.9, 0.06);
        // gomme: due strisce di rumore strette che si spostano, come la gomma che stride davvero
        const a = filtro('bandpass', 900, 7),
          b = filtro('bandpass', 1420, 9),
          somma = ctx.createGain();
        gomme = { ...ciclo(bianco, a), a, b, c: ciclo(bianco, b), rotola: null };
        a.connect(somma);
        b.connect(somma);
        somma.connect(bus);
        const ft = filtro('lowpass', 520);
        ft.connect(bus);
        terra = ciclo(scuro, ft);
        const fv = filtro('bandpass', 620, 0.5);
        fv.connect(uscita);
        vento = { ...ciclo(bianco, fv), f: fv };
        const fc = filtro('lowpass', 190, 1.5);
        fc.connect(bus);
        cordolo = ciclo(scuro, fc);
      };
      fai();
    },
    // k: il mio kart; vicini: [{ distanza, lato (-1..1), avvicina (m/s), v, gas }] dal più vicino
    aggiorna(k, punta, vicini = []) {
      if (!pronti || !mio) return;
      const t = ctx.currentTime,
        V = Math.hypot(k.vx, k.vz);
      // quando il kart saltella le ruote girano a vuoto e il motore sale un attimo
      const vuoto = k.gas * Math.max(0, 1 - k.carico) * 1500;
      suona(mio, giriMotore(k.u, k.gas, punta) + vuoto + k.scivola * k.gas * 500, k.gas, 0.62);
      mio.lp.frequency.setTargetAtTime(2600 + k.gas * 7500, t, 0.04);
      altri.forEach((m, i) => {
        const o = vicini[i];
        if (!o) return suona(m, 3000, 0, 0);
        const vol = 0.5 / (1 + (o.distanza / 5) ** 1.5);
        suona(
          m,
          giriMotore(o.v, o.gas, punta),
          o.gas,
          vol,
          (1 + 0.012 * i) * (343 / (343 - Math.max(-40, Math.min(40, o.avvicina))))
        );
        m.lp.frequency.setTargetAtTime(9000 / (1 + o.distanza / 18), t, 0.05);
        m.pan.pan.setTargetAtTime(o.lato * 0.8, t, 0.05);
      });
      const duro = k.tipo === 'asfalto' || k.tipo === 'cordolo';
      const stride = duro ? k.scivola * Math.min(1, V / 9) : 0;
      gomme.g.setTargetAtTime(stride * 0.9, t, 0.03);
      gomme.c.g.setTargetAtTime(stride * stride * 0.7, t, 0.03);
      const balla = Math.sin(t * 23) * 40 + Math.sin(t * 61) * 25;
      gomme.a.frequency.setTargetAtTime(760 + V * 9 + balla, t, 0.02);
      gomme.b.frequency.setTargetAtTime(1250 + V * 13 + balla * 1.6, t, 0.02);
      const fuori = k.tipo === 'erba' || k.tipo === 'ghiaia';
      terra.g.setTargetAtTime(Math.min(1, V / 14) * (fuori ? (k.tipo === 'ghiaia' ? 1.5 : 1) : 0.1), t, 0.05);
      terra.r.setTargetAtTime(0.7 + V / 40, t, 0.05);
      // cordolo: un colpo a ogni dentino
      fase = k.tipo === 'cordolo' ? 0.5 + 0.5 * Math.sin(Math.PI * k.s) : 0;
      cordolo.g.setTargetAtTime(fase * Math.min(1, V / 8) * 2.6, t, 0.006);
      vento.g.setTargetAtTime((V / 31) ** 2 * (0.2 - 0.09 * k.abbassato), t, 0.1);
      vento.f.frequency.setTargetAtTime(420 + V * 22, t, 0.1);
    },
    urto(forza) {
      if (!pronti) return;
      const t = ctx.currentTime,
        s = ctx.createBufferSource(),
        b = rumore(0.35, 0.18),
        f = filtro('lowpass', 500 + forza * 190),
        g = ctx.createGain();
      s.buffer = b;
      g.gain.setValueAtTime(Math.min(1.3, 0.2 + forza * 0.13), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12 + Math.min(0.2, forza * 0.02));
      s.connect(f).connect(g).connect(uscita);
      s.start();
    },
    bip(alto) {
      if (!ctx) return;
      const t = ctx.currentTime,
        o = ctx.createOscillator(),
        g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = alto ? 1180 : 590;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (alto ? 0.6 : 0.2));
      o.connect(g).connect(uscita);
      o.start(t);
      o.stop(t + 0.7);
    },
    zitto(si) {
      if (ctx) uscita.gain.setTargetAtTime(si || !acceso ? 0 : livello, ctx.currentTime, 0.05);
    },
    regola(on, vol) {
      acceso = on;
      livello = vol;
      this.zitto(false);
    }
  };
}
