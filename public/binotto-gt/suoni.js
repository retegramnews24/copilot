// Binotto GT: suoni fatti al volo (niente file): motore a sei cilindri che segue i giri, fischio delle gomme quando
// scivolano, rombo sull'erba e colpo sulle barriere. Rispetta il suono spento dell'app (sound-pref.js).
// Più curato (10 dicembre 2026, il proprietario: «cura un po' di più l'audio, senza sconvolgere troppo»): motore più
// pieno (un'armonica in più e una saturazione leggera) con lo scarico che soffia col gas, il motore che cala un attimo
// al cambio marcia, qualche scoppiettio rilasciando il gas ai giri alti, vento che sale con la velocità, fischio delle
// gomme che cambia un po' di tono, un suono a fine giro e uno per il giro migliore. In uscita un limitatore: sul
// telefono (altoparlante piccolo, WebView di Telegram) niente suono rotto quando tutto suona insieme.
import { soundAllowed } from '../sound-pref.js?v=b00ce87801';

const VOLUME = 0.8;

// curva di saturazione morbida (il motore «ringhia» un po' senza gracchiare)
function curva(k = 2.2, n = 1024) {
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    c[i] = Math.tanh(k * x) / Math.tanh(k);
  }
  return c;
}

// scoppiGiro: scoppi del motore a ogni giro (3 = sei cilindri di Binotto GT; 2 = quattro cilindri di Binotto Rally)
export function creaSuoni({ scoppiGiro = 3 } = {}) {
  let ctx = null,
    uscita,
    motore,
    basso,
    armonica,
    filtro,
    voceMotore,
    taglio, // calo del motore al cambio marcia
    scarico,
    bandaScarico,
    fischio,
    bandaFischio,
    erba,
    vento,
    rumore;
  let acceso = soundAllowed();
  let livello = 1; // volume scelto nel menu (0-1), per GT e per Binotto Rally (richiesta del proprietario)
  let marciaPrima = null,
    gasPrima = 0,
    scoppiAt = 0;

  function prepara() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx = new Audio();
    // limitatore in uscita
    const limita = ctx.createDynamicsCompressor();
    limita.threshold.value = -10;
    limita.knee.value = 8;
    limita.ratio.value = 6;
    limita.attack.value = 0.004;
    limita.release.value = 0.2;
    uscita = ctx.createGain();
    uscita.gain.value = acceso ? VOLUME * livello : 0;
    uscita.connect(limita).connect(ctx.destination);
    // motore: dente di sega + quadra un'ottava sotto + triangolo un'ottava sopra (appena stonato), una saturazione
    // leggera e un passa-basso che si apre col gas
    filtro = ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.Q.value = 2;
    const satura = ctx.createWaveShaper();
    satura.curve = curva();
    satura.oversample = '2x';
    voceMotore = ctx.createGain();
    voceMotore.gain.value = 0;
    taglio = ctx.createGain();
    taglio.gain.value = 1;
    satura.connect(filtro).connect(voceMotore).connect(taglio).connect(uscita);
    motore = ctx.createOscillator();
    motore.type = 'sawtooth';
    basso = ctx.createOscillator();
    basso.type = 'square';
    armonica = ctx.createOscillator();
    armonica.type = 'triangle';
    armonica.detune.value = 9;
    const mixBasso = ctx.createGain(),
      mixArmonica = ctx.createGain();
    mixBasso.gain.value = 0.35;
    mixArmonica.gain.value = 0.18;
    motore.connect(satura);
    basso.connect(mixBasso).connect(satura);
    armonica.connect(mixArmonica).connect(satura);
    motore.start();
    basso.start();
    armonica.start();
    // rumore bianco per gomme, erba, scarico e vento
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    rumore = ctx.createBufferSource();
    rumore.buffer = buf;
    rumore.loop = true;
    bandaFischio = ctx.createBiquadFilter();
    bandaFischio.type = 'bandpass';
    bandaFischio.frequency.value = 1100;
    bandaFischio.Q.value = 6;
    fischio = ctx.createGain();
    fischio.gain.value = 0;
    rumore.connect(bandaFischio).connect(fischio).connect(uscita);
    const cupo = ctx.createBiquadFilter();
    cupo.type = 'lowpass';
    cupo.frequency.value = 220;
    erba = ctx.createGain();
    erba.gain.value = 0;
    rumore.connect(cupo).connect(erba).connect(uscita);
    // scarico: soffio che segue i giri, più forte col gas
    bandaScarico = ctx.createBiquadFilter();
    bandaScarico.type = 'bandpass';
    bandaScarico.Q.value = 1.4;
    bandaScarico.frequency.value = 400;
    scarico = ctx.createGain();
    scarico.gain.value = 0;
    rumore.connect(bandaScarico).connect(scarico).connect(taglio);
    // vento: fruscio alto che sale con la velocità
    const alto = ctx.createBiquadFilter();
    alto.type = 'highpass';
    alto.frequency.value = 1800;
    vento = ctx.createGain();
    vento.gain.value = 0;
    rumore.connect(alto).connect(vento).connect(uscita);
    rumore.start();
  }

  // un colpetto breve (scoppiettio dello scarico, cambio marcia)
  function colpo(t, freq, forza, durata = 0.06) {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * 0.5, t + durata);
    g.gain.setValueAtTime(forza, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + durata);
    o.connect(g).connect(uscita);
    o.start(t);
    o.stop(t + durata + 0.02);
  }
  // una nota con l'inviluppo (segnali del giro)
  function nota(t, freq, dur, forza = 0.12, tipo = 'sine') {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = tipo;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(forza, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(uscita);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  return {
    // da chiamare al primo tocco o tasto (i browser fanno partire l'audio solo dopo un gesto)
    avvia() {
      try {
        if (!ctx) prepara();
        if (ctx?.state === 'suspended') ctx.resume();
      } catch {
        ctx = null;
      }
    },
    get acceso() {
      return acceso;
    },
    accendi(si) {
      acceso = si;
      if (ctx) uscita.gain.setTargetAtTime(si ? VOLUME * livello : 0, ctx.currentTime, 0.05);
    },
    // volume da 0 a 1 (cursore «Volume» nel menu del gioco)
    get volume() {
      return livello;
    },
    regolaVolume(v) {
      livello = Math.max(0, Math.min(1, Number(v) || 0));
      if (ctx) uscita.gain.setTargetAtTime(acceso ? VOLUME * livello : 0, ctx.currentTime, 0.05);
    },
    pausa(si) {
      if (!ctx) return;
      if (si) ctx.suspend();
      else ctx.resume();
    },
    // marcia: facoltativa (il calo al cambio)
    aggiorna(giri, gas, scivola, sullErba, vel, marcia) {
      if (!ctx || !acceso) return;
      const t = ctx.currentTime;
      const f = (giri * scoppiGiro) / 60; // sei cilindri: tre scoppi a giro
      motore.frequency.setTargetAtTime(f, t, 0.02);
      basso.frequency.setTargetAtTime(f / 2, t, 0.02);
      armonica.frequency.setTargetAtTime(f * 2, t, 0.02);
      filtro.frequency.setTargetAtTime(250 + giri * 0.18 + gas * 900, t, 0.05);
      voceMotore.gain.setTargetAtTime(0.07 + gas * 0.08, t, 0.05);
      bandaScarico.frequency.setTargetAtTime(180 + f * 3, t, 0.05);
      scarico.gain.setTargetAtTime(0.012 + gas * 0.035 * Math.min(1, giri / 3000), t, 0.06);
      // gomme: il tono sale un po' quando scivolano di più
      bandaFischio.frequency.setTargetAtTime(950 + Math.min(1, scivola) * 450, t, 0.08);
      fischio.gain.setTargetAtTime(Math.min(0.12, scivola * 0.09) * Math.min(1, vel / 8), t, 0.04);
      erba.gain.setTargetAtTime(sullErba ? Math.min(0.5, vel / 30) : 0, t, 0.08);
      vento.gain.setTargetAtTime(Math.min(0.05, (vel / 75) ** 2 * 0.05), t, 0.2);
      // cambio marcia: il motore cala per 80 ms e si sente l'innesto
      if (marcia != null && marciaPrima != null && marcia !== marciaPrima && vel > 3) {
        taglio.gain.cancelScheduledValues(t);
        taglio.gain.setValueAtTime(0.35, t);
        taglio.gain.linearRampToValueAtTime(1, t + 0.12);
        colpo(t, 70, 0.05, 0.05);
      }
      marciaPrima = marcia;
      // rilasciando il gas ai giri alti: due o tre scoppiettii dello scarico
      if (gasPrima > 0.6 && gas < 0.1 && giri > 5200 && performance.now() - scoppiAt > 900) {
        scoppiAt = performance.now();
        const n = 2 + Math.floor(Math.random() * 2);
        for (let k = 0; k < n; k++)
          colpo(t + 0.05 + k * (0.07 + Math.random() * 0.05), 140 + Math.random() * 90, 0.08);
      }
      gasPrima = gas;
    },
    urto(forza) {
      if (!ctx || !acceso || forza < 1) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator(),
        g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(90, t);
      o.frequency.exponentialRampToValueAtTime(35, t + 0.25);
      g.gain.setValueAtTime(Math.min(0.6, forza / 15), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(g).connect(uscita);
      o.start(t);
      o.stop(t + 0.32);
    },
    // segnali: «giro» (due note), «record» (tre note che salgono), «settore» (una nota corta), «semaforo», «via»
    segnale(tipo) {
      if (!ctx || !acceso) return;
      const t = ctx.currentTime;
      if (tipo === 'giro') {
        nota(t, 784, 0.16);
        nota(t + 0.14, 1047, 0.22);
      } else if (tipo === 'record')
        [784, 988, 1319].forEach((f, i) => nota(t + i * 0.12, f, 0.3, 0.14, 'triangle'));
      else if (tipo === 'settore') nota(t, 1175, 0.1, 0.06);
      else if (tipo === 'semaforo') nota(t, 440, 0.25, 0.12, 'square');
      else if (tipo === 'via') nota(t, 880, 0.5, 0.14, 'square');
    }
  };
}
