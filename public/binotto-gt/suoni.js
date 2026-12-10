// Binotto GT: suoni fatti al volo (niente file): motore a sei cilindri che segue i giri, fischio delle gomme quando
// scivolano, rombo sull'erba e colpo sulle barriere. Rispetta il suono spento dell'app (sound-pref.js).
import { soundAllowed } from '../sound-pref.js?v=b00ce87801';

export function creaSuoni() {
  let ctx = null,
    uscita,
    motore,
    basso,
    filtro,
    voceMotore,
    fischio,
    erba,
    rumore;
  let acceso = soundAllowed();

  function prepara() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx = new Audio();
    uscita = ctx.createGain();
    uscita.gain.value = acceso ? 0.8 : 0;
    uscita.connect(ctx.destination);
    // motore: dente di sega + quadra un'ottava sotto, passa-basso che si apre col gas
    filtro = ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.Q.value = 2;
    voceMotore = ctx.createGain();
    voceMotore.gain.value = 0;
    filtro.connect(voceMotore).connect(uscita);
    motore = ctx.createOscillator();
    motore.type = 'sawtooth';
    basso = ctx.createOscillator();
    basso.type = 'square';
    const mixBasso = ctx.createGain();
    mixBasso.gain.value = 0.35;
    motore.connect(filtro);
    basso.connect(mixBasso).connect(filtro);
    motore.start();
    basso.start();
    // rumore bianco per gomme ed erba
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    rumore = ctx.createBufferSource();
    rumore.buffer = buf;
    rumore.loop = true;
    const banda = ctx.createBiquadFilter();
    banda.type = 'bandpass';
    banda.frequency.value = 1100;
    banda.Q.value = 6;
    fischio = ctx.createGain();
    fischio.gain.value = 0;
    rumore.connect(banda).connect(fischio).connect(uscita);
    const cupo = ctx.createBiquadFilter();
    cupo.type = 'lowpass';
    cupo.frequency.value = 220;
    erba = ctx.createGain();
    erba.gain.value = 0;
    rumore.connect(cupo).connect(erba).connect(uscita);
    rumore.start();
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
      if (ctx) uscita.gain.setTargetAtTime(si ? 0.8 : 0, ctx.currentTime, 0.05);
    },
    pausa(si) {
      if (!ctx) return;
      if (si) ctx.suspend();
      else ctx.resume();
    },
    aggiorna(giri, gas, scivola, sullErba, vel) {
      if (!ctx || !acceso) return;
      const t = ctx.currentTime;
      const f = giri / 20; // sei cilindri: tre scoppi a giro
      motore.frequency.setTargetAtTime(f, t, 0.02);
      basso.frequency.setTargetAtTime(f / 2, t, 0.02);
      filtro.frequency.setTargetAtTime(250 + giri * 0.18 + gas * 900, t, 0.05);
      voceMotore.gain.setTargetAtTime(0.07 + gas * 0.08, t, 0.05);
      fischio.gain.setTargetAtTime(Math.min(0.12, scivola * 0.09) * Math.min(1, vel / 8), t, 0.04);
      erba.gain.setTargetAtTime(sullErba ? Math.min(0.5, vel / 30) : 0, t, 0.08);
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
    }
  };
}
