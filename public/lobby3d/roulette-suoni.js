// Suoni della roulette (docs/roulette.md), fatti al volo con l'audio del browser: soprattutto la pallina.
// - rotolio: mentre gira sulla pista un fruscio continuo che sale e scende con la velocità, col battito del giro;
//   quando scende verso il piatto si fa più sordo e più piano;
// - colpi presi dalla fisica (roulette-fisica.js, suoni del giro), al momento giusto: rombo di metallo, ricaduta sul
//   legno, entrata nelle caselle, paletta (tic metallico), l'ultimo tic quando si ferma;
// - il lancio (fruscio) e il clic leggero della fiche sul panno.
// createRouletteSounds(audio): audio() dà l'AudioContext se si può suonare (suoni accesi, vicino al tavolo), se no null.
export function createRouletteSounds(audio) {
  let noiseBuf = null,
    roll = null; // {src, bp, lp, g, lfo, lfoG}
  const ctxNow = () => {
    const ctx = audio();
    return ctx && ctx.state === 'running' ? ctx : null;
  };
  function noise(ctx) {
    if (noiseBuf?.sampleRate === ctx.sampleRate) return noiseBuf;
    const n = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }
  // un colpo: rumore filtrato che si spegne in fretta, più un suono puro per il metallo
  function hit(ctx, { f, q = 3, dur = 0.04, vol = 0.3, ping = 0, pingDur = 0.08, at = 0 }) {
    const t = ctx.currentTime + at;
    const src = ctx.createBufferSource(),
      bp = ctx.createBiquadFilter(),
      g = ctx.createGain();
    src.buffer = noise(ctx);
    bp.type = 'bandpass';
    bp.frequency.value = f;
    bp.Q.value = q;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp).connect(g).connect(ctx.destination);
    src.start(t, Math.random(), dur + 0.02);
    if (ping) {
      const o = ctx.createOscillator(),
        og = ctx.createGain();
      o.frequency.value = ping;
      og.gain.setValueAtTime(vol * 0.35, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + pingDur);
      o.connect(og).connect(ctx.destination);
      o.start(t);
      o.stop(t + pingDur + 0.02);
    }
  }
  // i colpi del giro (e = tipo, p = forza da 0 a 1)
  function event(e, p = 0.5) {
    const ctx = ctxNow();
    if (!ctx) return;
    const r = 0.9 + Math.random() * 0.2;
    if (e === 'rombo') hit(ctx, { f: 3200 * r, q: 6, dur: 0.035, vol: 0.18 + 0.35 * p, ping: 2650 * r, pingDur: 0.12 });
    else if (e === 'tocca') hit(ctx, { f: 1100 * r, q: 2.5, dur: 0.05, vol: 0.1 + 0.3 * p });
    else if (e === 'scende') hit(ctx, { f: 1500, q: 1.5, dur: 0.12, vol: 0.12 });
    else if (e === 'casella') {
      hit(ctx, { f: 2200 * r, q: 4, dur: 0.03, vol: 0.25, ping: 3400 * r, pingDur: 0.06 });
      hit(ctx, { f: 1800 * r, q: 4, dur: 0.03, vol: 0.18, at: 0.045 });
    } else if (e === 'paletta')
      hit(ctx, { f: 3800 * r, q: 7, dur: 0.025, vol: 0.12 + 0.3 * p, ping: 4300 * r, pingDur: 0.05 });
    else if (e === 'ferma') {
      hit(ctx, { f: 2600, q: 5, dur: 0.025, vol: 0.14, ping: 3900, pingDur: 0.04 });
      hit(ctx, { f: 2400, q: 5, dur: 0.02, vol: 0.08, at: 0.11 });
    } else if (e === 'lancio') {
      // la pallina lanciata lungo la pista: fruscio che sale
      const t = ctx.currentTime,
        src = ctx.createBufferSource(),
        bp = ctx.createBiquadFilter(),
        g = ctx.createGain();
      src.buffer = noise(ctx);
      bp.type = 'bandpass';
      bp.Q.value = 1.2;
      bp.frequency.setValueAtTime(700, t);
      bp.frequency.exponentialRampToValueAtTime(2600, t + 0.35);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      src.connect(bp).connect(g).connect(ctx.destination);
      src.start(t, 0, 0.5);
    } else if (e === 'fiche') {
      // fiche d'argilla sul panno: due tocchi vicini, sordi
      hit(ctx, { f: 2600 * r, q: 3, dur: 0.03, vol: 0.12 });
      hit(ctx, { f: 2900 * r, q: 3, dur: 0.025, vol: 0.07, at: 0.035 });
    }
  }
  // rotolio continuo: speed in m/s (lungo la pista), track = sulla pista (più chiaro) o sul piatto (più sordo)
  function rolling(speed, track) {
    const ctx = ctxNow();
    if (!ctx || speed < 0.05) return stopRolling();
    if (!roll) {
      const src = ctx.createBufferSource(),
        bp = ctx.createBiquadFilter(),
        lp = ctx.createBiquadFilter(),
        g = ctx.createGain(),
        lfo = ctx.createOscillator(),
        lfoG = ctx.createGain();
      src.buffer = noise(ctx);
      src.loop = true;
      bp.type = 'bandpass';
      bp.Q.value = 2.2;
      lp.type = 'lowpass';
      g.gain.value = 0;
      // il battito della pallina che gira (un po' su e giù del volume)
      lfo.frequency.value = 3;
      lfoG.gain.value = 0;
      lfo.connect(lfoG).connect(g.gain);
      src.connect(bp).connect(lp).connect(g).connect(ctx.destination);
      src.start();
      lfo.start();
      roll = { ctx, src, bp, lp, g, lfo, lfoG };
    }
    const t = ctx.currentTime,
      s = Math.min(1, speed / 3);
    const vol = (track ? 0.16 : 0.08) * s;
    roll.bp.frequency.setTargetAtTime(track ? 900 + 1500 * s : 600 + 700 * s, t, 0.05);
    roll.lp.frequency.setTargetAtTime(track ? 5000 : 2200, t, 0.1);
    roll.g.gain.setTargetAtTime(vol, t, 0.06);
    roll.lfoG.gain.setTargetAtTime(vol * 0.45, t, 0.06);
    // un giro sulla pista è lungo 1,7 m: il battito segue i giri al secondo
    roll.lfo.frequency.setTargetAtTime(Math.max(0.5, speed / 1.7), t, 0.1);
  }
  function stopRolling() {
    if (!roll) return;
    const { ctx, src, lfo, g } = roll;
    roll = null;
    const t = ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setTargetAtTime(0, t, 0.05);
    src.stop(t + 0.3);
    lfo.stop(t + 0.3);
  }
  return { event, rolling, stopRolling };
}
