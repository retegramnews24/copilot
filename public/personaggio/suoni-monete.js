// Suoni delle macchinette e delle monete, usati dalla Lobby 3D e dal Lunapark (prima in lobby3d/vending.js;
// docs/pulizia-codice.md, tappa 14.27).
// Suoni della macchinetta, fatti al momento con Web Audio (niente file). ctx(): l'AudioContext da usare, o null se
// i suoni sono spenti. Nomi: tasto, errore, motore, caduta, sportello, presa, bicchiere, erogazione, pronto, morso, sorso;
// per il carrello dei popcorn anche scoppio, sfrigolio, versa; per la macchinetta dei gettoni moneta, gettone, cambio
export function vendingSounds(ctx) {
  let noiseBuf = null;
  const noise = ac => {
    if (!noiseBuf || noiseBuf.sampleRate !== ac.sampleRate) {
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ac.createBufferSource();
    s.buffer = noiseBuf;
    return s;
  };
  // inviluppo: sale in `a` secondi, resta fino a `d`, poi si spegne in `r`
  const env = (ac, t, peak, a, d, r) => {
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + d);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d + r);
    g.connect(ac.destination);
    return g;
  };
  const tone = (ac, t, type, freq, peak, dur, to) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    o.connect(env(ac, t, peak, 0.005, dur * 0.3, dur * 0.7));
    o.start(t);
    o.stop(t + dur + 0.05);
  };
  const hiss = (ac, t, type, freq, q, peak, a, d, r, sweep) => {
    const s = noise(ac),
      f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + d + r);
    f.Q.value = q;
    s.connect(f).connect(env(ac, t, peak, a, d, r));
    s.start(t, Math.random());
    s.stop(t + d + r + 0.05);
  };
  // urto di una moneta: un clic brillante e le parziali di un disco di metallo che risuonano
  const clink = (ac, t, f, peak, dur) => {
    hiss(ac, t, 'highpass', 6000, 0.8, peak * 0.6, 0.001, 0.004, 0.025);
    [
      [1, 1],
      [2.76, 0.7],
      [5.4, 0.45],
      [8.93, 0.25]
    ].forEach(([r, v], i) => {
      // parziali oltre il limite della scheda audio (metà della frequenza di campionamento): non si sentono e il
      // browser avvisa nella Console a ogni moneta
      if (f * r >= ac.sampleRate * 0.45) return;
      const o = ac.createOscillator(),
        g = ac.createGain(),
        d = dur / (1 + i * 0.6);
      o.type = 'sine';
      o.frequency.setValueAtTime(f * r, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak * v, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + d + 0.02);
    });
  };
  const SOUNDS = {
    tasto: (ac, t) => tone(ac, t, 'sine', 1320, 0.06, 0.07),
    errore: (ac, t) => (
      tone(ac, t, 'square', 300, 0.03, 0.12),
      tone(ac, t + 0.16, 'square', 240, 0.03, 0.16)
    ),
    motore(ac, t) {
      // il motorino della spirale: ronzio basso che oscilla, poi uno scatto
      for (const [f, v] of [
        [70, 0.05],
        [140, 0.025]
      ]) {
        const o = ac.createOscillator(),
          lp = ac.createBiquadFilter(),
          g = env(ac, t, v, 0.08, 1.4, 0.15),
          wob = ac.createOscillator(),
          depth = ac.createGain();
        o.type = 'sawtooth';
        o.frequency.value = f;
        lp.type = 'lowpass';
        lp.frequency.value = 500;
        wob.frequency.value = 7;
        depth.gain.value = f * 0.04;
        wob.connect(depth).connect(o.frequency);
        o.connect(lp).connect(g);
        o.start(t);
        wob.start(t);
        o.stop(t + 1.7);
        wob.stop(t + 1.7);
      }
      hiss(ac, t + 1.55, 'bandpass', 2500, 3, 0.05, 0.003, 0.01, 0.05);
    },
    caduta: (ac, t) => (
      tone(ac, t, 'sine', 110, 0.12, 0.18, 45),
      hiss(ac, t, 'lowpass', 500, 0.7, 0.12, 0.003, 0.02, 0.12)
    ),
    sportello: (ac, t) => (
      hiss(ac, t, 'bandpass', 1400, 2, 0.08, 0.003, 0.02, 0.06),
      tone(ac, t + 0.05, 'sine', 180, 0.05, 0.08, 90)
    ),
    presa: (ac, t) => hiss(ac, t, 'bandpass', 900, 1.5, 0.04, 0.01, 0.03, 0.08),
    bicchiere: (ac, t) => (
      tone(ac, t, 'triangle', 950, 0.05, 0.05),
      hiss(ac, t, 'highpass', 3000, 1, 0.03, 0.002, 0.01, 0.04)
    ),
    erogazione(ac, t) {
      // pompa che ronza e getto che scende nel bicchiere (2,4 secondi)
      const o = ac.createOscillator(),
        lp = ac.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.value = 52;
      lp.type = 'lowpass';
      lp.frequency.value = 320;
      o.connect(lp).connect(env(ac, t, 0.05, 0.1, 2.1, 0.25));
      o.start(t);
      o.stop(t + 2.5);
      hiss(ac, t + 0.1, 'bandpass', 700, 0.9, 0.05, 0.2, 1.9, 0.3, 1100);
    },
    pronto: (ac, t) => (tone(ac, t, 'sine', 880, 0.07, 0.25), tone(ac, t + 0.18, 'sine', 1320, 0.07, 0.4)),
    morso(ac, t) {
      for (let k = 0; k < 4; k++)
        hiss(ac, t + k * 0.05 + Math.random() * 0.02, 'highpass', 1800, 1, 0.07, 0.002, 0.015, 0.04);
    },
    // carrello dei popcorn: uno scoppio (colpetto secco e un clic), l'olio che sfrigola nel pentolino (4,5 s),
    // i popcorn versati che frusciano
    scoppio: (ac, t) => (
      hiss(
        ac,
        t,
        'bandpass',
        1500 + Math.random() * 1800,
        2.5,
        0.06 + Math.random() * 0.05,
        0.001,
        0.005,
        0.03
      ),
      tone(ac, t, 'sine', 380 + Math.random() * 380, 0.025, 0.03, 180)
    ),
    sfrigolio: (ac, t) => hiss(ac, t, 'highpass', 4200, 0.7, 0.025, 0.6, 3.4, 0.5),
    versa: (ac, t) => hiss(ac, t, 'bandpass', 2600, 0.8, 0.05, 0.05, 0.7, 0.4, 1200),
    // macchinetta degli hot dog: il motorino del braccio (un ronzio che sale) e la salsa spremuta dal flacone
    servo: (ac, t) => (
      tone(ac, t, 'sawtooth', 210, 0.012, 0.32, 300),
      hiss(ac, t, 'bandpass', 1800, 4, 0.008, 0.03, 0.2, 0.1)
    ),
    // macchinetta cambia-gettoni (gettoni.js): la moneta che rotola nella fessura e cade dentro, il gettone che
    // tintinna nella vaschetta (ogni volta un po' diverso), il «din-din» di fine cambio
    // (squillanti: ogni urto di metallo suona con le parziali di un disco, 1 · 2,76 · 5,40 · 8,93, che si spengono
    // piano; scelta del proprietario «suoni più squillanti da monete»)
    moneta: (ac, t) => (
      hiss(ac, t, 'bandpass', 3600, 5, 0.03, 0.01, 0.18, 0.05, 2600), // rotola nella fessura
      clink(ac, t + 0.22, 2350, 0.09, 0.7),
      clink(ac, t + 0.36, 2420, 0.05, 0.45), // rimbalza dentro
      clink(ac, t + 0.44, 2380, 0.03, 0.35)
    ),
    gettone: (ac, t) => clink(ac, t, 2600 + Math.random() * 1500, 0.07, 0.4 + Math.random() * 0.2),
    cambio(ac, t) {
      // «din-din-din» da sala giochi e una pioggia di monete
      [1046, 1318, 1568, 2093].forEach((f, i) =>
        tone(ac, t + i * 0.09, 'square', f, 0.03, i === 3 ? 0.35 : 0.1)
      );
      for (let k = 0; k < 7; k++)
        clink(ac, t + 0.1 + k * 0.06 + Math.random() * 0.03, 2800 + Math.random() * 1800, 0.035, 0.35);
    },
    spremi: (ac, t) => (
      hiss(ac, t, 'bandpass', 500, 2, 0.06, 0.02, 0.35, 0.3, 260),
      tone(ac, t + 0.1, 'sine', 140, 0.025, 0.3, 90)
    ),
    // distributore delle birre (birre.js): la lattina che cade nel vano e rimbalza, il «pssst» quando si apre
    lattina: (ac, t) => (
      tone(ac, t, 'sine', 160, 0.1, 0.12, 70),
      clink(ac, t, 1250, 0.05, 0.3),
      clink(ac, t + 0.13, 1320, 0.025, 0.2),
      hiss(ac, t + 0.15, 'bandpass', 2200, 4, 0.015, 0.02, 0.25, 0.1, 1600) // rotola
    ),
    pssst: (ac, t) => (
      hiss(ac, t, 'highpass', 2500, 0.7, 0.09, 0.004, 0.05, 0.4, 6000),
      tone(ac, t, 'square', 2400, 0.012, 0.02)
    ),
    sorso: (ac, t) => (
      hiss(ac, t, 'bandpass', 350, 3, 0.07, 0.03, 0.12, 0.12, 900),
      tone(ac, t + 0.2, 'sine', 160, 0.03, 0.12, 110)
    )
  };
  return name => {
    const ac = ctx();
    if (!ac || ac.state !== 'running' || !SOUNDS[name]) return;
    try {
      SOUNDS[name](ac, ac.currentTime + 0.01);
    } catch {}
  };
}
