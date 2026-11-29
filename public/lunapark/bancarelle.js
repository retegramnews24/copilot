// Lunapark: i suoni attorno ai giochi a premio (richiesta del proprietario, 29 novembre: ambiente di ogni bancarella,
// gettone nella gettoniera, campana del premio, musichetta da imbonitore). Tutto sintetico (niente file), ognuno dalla
// sua bancarella e calante con la distanza come nella realtà (−6 dB ogni volta che la distanza raddoppia); passa dal
// mixer del parco (main.js). I suoni del gioco (tappi, lattine, paperelle, anelli, pugno) stanno nei loro moduli.
// - Ambiente, anche quando nessuno gioca: l'acqua che scorre nella vasca delle paperelle (con la pompa), il motorino e
//   il binario dei bersagli che scorrono, il ronzio delle luci delle bancarelle, il pugno forte che ogni tanto fa il suo
//   jingle per farsi notare.
// - Musichetta da imbonitore: un motivetto diverso per bancarella (carillon, organetto, vibrafono, chiptune), basso, a
//   giro con una pausa.
// - Campana del premio: quando vinci, la campana della bancarella e una fanfara breve.
import * as THREE from 'three';

// note in semitoni da La 440 (0 = A4); durata in battiti
const MOTIVI = {
  // tiro a segno: marcetta da organetto
  tiro: { bpm: 150, timbro: 'organetto', note: [[3, 1], [7, 1], [10, 1], [15, 2], [12, 1], [10, 1], [7, 2], [5, 1], [8, 1], [12, 1], [17, 2], [15, 1], [12, 1], [10, 2], [3, 1], [7, 1], [10, 1], [15, 1], [14, 1], [12, 1], [10, 1], [7, 1], [5, 1], [3, 3]] },
  // pesca: carillon dolce in tre
  pesca: { bpm: 120, timbro: 'carillon', note: [[12, 1], [16, 1], [19, 1], [24, 2], [19, 1], [17, 1], [16, 1], [14, 1], [12, 2], [7, 1], [11, 1], [14, 1], [19, 2], [17, 1], [16, 1], [14, 1], [11, 1], [12, 3]] },
  // anelli: vibrafono un po' jazz
  anelli: { bpm: 110, timbro: 'vibrafono', note: [[5, 1], [9, 1], [12, 1], [16, 1.5], [14, 0.5], [12, 1], [9, 1], [7, 2], [4, 1], [7, 1], [11, 1], [14, 1.5], [12, 0.5], [11, 1], [7, 1], [5, 3]] },
  // pugno forte: chiptune da sala giochi
  pugno: { bpm: 170, timbro: 'chip', note: [[0, 0.5], [7, 0.5], [12, 0.5], [7, 0.5], [3, 0.5], [10, 0.5], [15, 0.5], [10, 0.5], [5, 0.5], [12, 0.5], [17, 0.5], [12, 0.5], [7, 1], [19, 1], [12, 2]] }
};
const STALLS = [
  { id: 'tiro', obj: 'gioco_tiro_a_segno', game: 'luna-tiro' },
  { id: 'pesca', obj: 'gioco_pesca_paperelle', game: 'luna-pesca' },
  { id: 'anelli', obj: 'gioco_lancio_anelli', game: 'luna-anelli' },
  { id: 'pugno', obj: 'gioco_pugno_forte', game: 'luna-pugno' }
];

export function makeBancarelle({ park, audio, soundOk }) {
  const stalls = STALLS.map(s => {
    const o = park.getObjectByName(s.obj);
    if (!o) return null;
    o.updateWorldMatrix(true, false);
    // il banco: davanti alla bancarella (il pugno forte suona dalla sua cassa, più in alto)
    const at = new THREE.Vector3(0, s.id === 'pugno' ? 1.8 : 1.6, s.id === 'pugno' ? 0.3 : 0.4).applyMatrix4(o.matrixWorld);
    const water = s.id === 'pesca' ? new THREE.Vector3(0, 1.2, -1.25).applyMatrix4(o.matrixWorld) : null;
    const track = s.id === 'tiro' ? new THREE.Vector3(0, 2, -2.34).applyMatrix4(o.matrixWorld) : null;
    return { ...s, at, water, track, nextNote: 0, idx: 0, jingle: 0 };
  }).filter(Boolean);
  let snd = null;

  function ctx() {
    const a = audio?.();
    return a?.state === 'running' && soundOk?.() ? a : null;
  }
  function panner(a, p, ref = 3) {
    const n = a.createPanner();
    n.panningModel = 'equalpower';
    n.distanceModel = 'inverse';
    n.refDistance = ref;
    n.rolloffFactor = 1;
    n.positionX.value = p.x;
    n.positionY.value = p.y;
    n.positionZ.value = p.z;
    return n;
  }
  function noiseBuf(a) {
    const b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function setup(a) {
    const master = a.createGain();
    master.connect(a.destination);
    snd = { a, master, buf: noiseBuf(a) };
    for (const st of stalls) {
      st.out = panner(a, st.at);
      st.out.connect(master);
      // il ronzio delle luci della bancarella (100 Hz, appena)
      const h = a.createOscillator();
      h.frequency.value = 100;
      const hg = a.createGain();
      hg.gain.value = 0.004;
      h.connect(hg).connect(st.out);
      h.start();
      if (st.water) {
        // l'acqua che scorre nella vasca (gorgoglio: rumore filtrato che ondeggia) e la pompa
        const wp = panner(a, st.water, 2.5);
        wp.connect(master);
        const n = a.createBufferSource();
        n.buffer = snd.buf;
        n.loop = true;
        const bp = a.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1800;
        bp.Q.value = 1.4;
        const lfo = a.createOscillator();
        lfo.frequency.value = 3.3;
        const ld = a.createGain();
        ld.gain.value = 600;
        lfo.connect(ld).connect(bp.frequency);
        const g = a.createGain();
        g.gain.value = 0.05;
        n.connect(bp).connect(g).connect(wp);
        n.start(0, Math.random() * 2);
        lfo.start();
        const pump = a.createOscillator();
        pump.type = 'triangle';
        pump.frequency.value = 58;
        const pg = a.createGain();
        pg.gain.value = 0.012;
        pump.connect(pg).connect(wp);
        pump.start();
      }
      if (st.track) {
        // il motorino che fa scorrere i bersagli
        const tp = panner(a, st.track, 2.5);
        tp.connect(master);
        const m = a.createOscillator();
        m.type = 'sawtooth';
        m.frequency.value = 130;
        const lp = a.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 500;
        const g = a.createGain();
        g.gain.value = 0.008;
        m.connect(lp).connect(g).connect(tp);
        m.start();
        st.tp = tp;
      }
    }
  }
  // una nota del motivetto, col suo timbro
  function nota(st, semi, dur, t0) {
    const a = snd.a;
    const f = 440 * 2 ** (semi / 12);
    const g = a.createGain();
    g.connect(st.out);
    const tim = MOTIVI[st.id].timbro;
    const voce = (freq, type, lvl, dec) => {
      const o = a.createOscillator();
      o.type = type;
      o.frequency.value = freq;
      const og = a.createGain();
      og.gain.setValueAtTime(0.0001, t0);
      og.gain.exponentialRampToValueAtTime(lvl, t0 + 0.01);
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + dec);
      o.connect(og).connect(g);
      o.start(t0);
      o.stop(t0 + dec + 0.05);
    };
    if (tim === 'carillon') {
      voce(f * 2, 'sine', 0.05, 1.2);
      voce(f * 2 * 2.76, 'sine', 0.012, 0.4);
    } else if (tim === 'organetto') {
      voce(f, 'square', 0.018, dur * 0.9);
      voce(f * 2, 'sine', 0.012, dur * 0.9);
    } else if (tim === 'vibrafono') {
      voce(f, 'sine', 0.05, 1.6);
      voce(f * 4, 'sine', 0.008, 0.3);
    } else {
      voce(f, 'square', 0.02, dur * 0.8);
    }
  }
  function scheduleMusic(st, now) {
    const m = MOTIVI[st.id];
    const beat = 60 / m.bpm;
    if (!st.nextNote) st.nextNote = now + Math.random() * 3;
    // le note dei prossimi 0,3 s; alla fine del giro una pausa di 6-14 s
    while (st.nextNote < now + 0.3) {
      const [semi, d] = m.note[st.idx];
      nota(st, semi, d * beat, st.nextNote);
      st.nextNote += d * beat;
      st.idx++;
      if (st.idx >= m.note.length) {
        st.idx = 0;
        st.nextNote += 6 + Math.random() * 8;
      }
    }
  }
  function campana(st) {
    const a = snd.a;
    const t0 = a.currentTime;
    // la campana (parziali di una campana vera) e la fanfara: Do-Mi-Sol-Do in alto
    for (const [r, lvl, dec] of [
      [1, 0.25, 2.2],
      [2.4, 0.12, 1.6],
      [3, 0.1, 1.2],
      [4.5, 0.05, 0.8]
    ]) {
      const o = a.createOscillator();
      o.frequency.value = 880 * r;
      const g = a.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(lvl, t0 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dec);
      o.connect(g).connect(st.out);
      o.start(t0);
      o.stop(t0 + dec + 0.05);
    }
    [3, 7, 10, 15].forEach((s, i) => {
      const o = a.createOscillator();
      o.type = 'square';
      o.frequency.value = 440 * 2 ** (s / 12);
      const g = a.createGain();
      const t = t0 + 0.35 + i * 0.13;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (i === 3 ? 0.7 : 0.15));
      o.connect(g).connect(st.out);
      o.start(t);
      o.stop(t + 0.8);
    });
  }

  return {
    // il premio vinto a un gioco: campana e fanfara dalla sua bancarella
    win(game) {
      const st = stalls.find(s => s.game === game);
      if (st && snd && ctx()) campana(st);
    },
    update(dt, targets) {
      const a = ctx();
      if (!a) {
        if (snd) snd.master.gain.value = 0;
        return;
      }
      if (!snd || snd.a !== a) setup(a);
      snd.master.gain.value = 1;
      const now = a.currentTime;
      for (const st of stalls) {
        scheduleMusic(st, now);
        // il binario dei bersagli: tic tic mentre scorrono, dalla loro posizione
        if (st.tp && targets) {
          const p = new THREE.Vector3();
          targets.getWorldPosition(p);
          st.tp.positionX.setTargetAtTime(p.x, now, 0.1);
          st.tp.positionZ.setTargetAtTime(p.z, now, 0.1);
          if (Math.random() < dt * 4) {
            const o = a.createOscillator();
            o.frequency.value = 2600 + Math.random() * 800;
            const g = a.createGain();
            g.gain.setValueAtTime(0.012, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
            o.connect(g).connect(st.tp);
            o.start(now);
            o.stop(now + 0.05);
          }
        }
      }
    }
  };
}
