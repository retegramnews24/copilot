// Lunapark: i suoni attorno ai giochi a premio. Tutto sintetico (niente file), dalla sua bancarella, attraverso il
// motore unico dei suoni del parco (sorgenti.js). I suoni del gioco (tappi, lattine, paperelle, anelli, pugno) stanno
// nei loro moduli.
// Resta solo la campana del premio: quando vinci, la campana della bancarella e una fanfara breve.
// Tolti su richiesta del proprietario (30 novembre 2026, piano dei suoni: «i suoni logorroici devono essere tolti»):
// le musichette da imbonitore a giro, il ronzio delle luci, l'acqua e la pompa della vasca delle paperelle, il motorino
// e il tic-tic dei bersagli del tiro a segno.
import * as THREE from 'three';
import { sorgente, registraProva } from './sorgenti.js?v=6b7424c388';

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
    const at = new THREE.Vector3(0, s.id === 'pugno' ? 1.8 : 1.6, s.id === 'pugno' ? 0.3 : 0.4).applyMatrix4(
      o.matrixWorld
    );
    return { ...s, at };
  }).filter(Boolean);

  function ctx() {
    const a = audio?.();
    return a?.state === 'running' && soundOk?.() ? a : null;
  }
  function campana(a, st) {
    const out = sorgente(a, 'bancarella-banco', st.at);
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
      o.connect(g).connect(out);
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
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + 0.8);
    });
  }

  // prova d'ascolto (pagina di ascolto locale): la campana del premio, dalla prima bancarella (tiro a segno)
  registraProva('bancarella-banco', a => stalls[0] && campana(a, stalls[0]));

  return {
    // il premio vinto a un gioco: campana e fanfara dalla sua bancarella
    win(game) {
      const st = stalls.find(s => s.game === game);
      const a = ctx();
      if (st && a) campana(a, st);
    },
    // niente suoni sempre accesi: resta per chi la chiama a ogni fotogramma
    update() {}
  };
}
