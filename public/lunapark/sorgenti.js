// Motore unico dei suoni del Lunapark (piano dei suoni, tappa 1: docs/lunapark.md). Ogni suono del parco esce da una
// sorgente dichiarata qui, nella tabella SUONI, con una legge sola per tutti:
// - −6 dB ogni volta che la distanza raddoppia (come nella realtà), a partire dal «raggio» della sorgente: più vicino
//   del raggio il suono non cresce più (una giostra grande non è un punto);
// - gli acuti si perdono da lontano (l'aria: un filtro che chiude piano oltre i 10 m);
// - oltre la distanza massima (`max`, di solito 32 volte il raggio: 30 dB sotto) la sorgente si spegne.
// Una voce può avere una legge sua (legge: {model, rolloff}); oggi nessuna (mare e gabbiani, che l'avevano, sono tolti).
// I moduli chiedono una sorgente con sorgente(a, id, posizione) e ricevono il panner, a cui collegano i suoni e di cui
// spostano la posizione quando la sorgente si muove (vagoni, macchinine, seggiolini) come facevano prima.
// I raggi sono quelli che ogni file usava prima della tappa 1: vicino si sente come prima.
// volume (dB, tappa 2): quanto alzare o abbassare quel suono rispetto a com'è fatto nel suo file; 0 se non c'è. È il
// numero da tarare ascoltando (pagina di ascolto locale public/_prova-ascolto-suoni.js).

// gruppo, raggio (m), oggetto del modello da cui esce; max (m) se diverso da 32 × raggio; legge se non è quella di tutti
export const SUONI = {
  // giostre
  'ruota-colpo': { gruppo: 'giostre', raggio: 4, volume: -30.1, oggetto: 'cabina o cancello della ruota' },
  'calcinculo-motore': {
    gruppo: 'giostre',
    raggio: 5,
    volume: -15.5,
    oggetto: 'colonna del calcinculo, a metà altezza'
  },
  'calcinculo-aria': { gruppo: 'giostre', raggio: 3, volume: -17.7, oggetto: 'il seggiolino più vicino' },
  'calcinculo-catena': { gruppo: 'giostre', raggio: 2, volume: 6.3, oggetto: 'catena del seggiolino' },
  'calcinculo-colpo': {
    gruppo: 'giostre',
    raggio: 4,
    volume: 0,
    oggetto: 'seggiolino o cancello del calcinculo'
  },
  'montagne-vagone': {
    gruppo: 'giostre',
    raggio: 6,
    volume: -37.5,
    oggetto: 'ogni treno delle montagne russe (segue il vagone)'
  },
  'montagne-catena': {
    gruppo: 'giostre',
    raggio: 6,
    volume: -10.5,
    oggetto: 'motore della catena in cima alla salita'
  },
  'autoscontri-urto': {
    gruppo: 'giostre',
    raggio: 6,
    volume: -13.4,
    oggetto: "punto dell'urto tra due macchinine"
  },
  'autoscontri-scintille': { gruppo: 'giostre', raggio: 5, volume: -12.4, oggetto: "rete sopra l'urto" },
  'autoscontri-crepitio': {
    gruppo: 'giostre',
    raggio: 4,
    volume: -10.5,
    oggetto: 'asta della macchinina sulla rete'
  },
  'autoscontri-campanello': {
    gruppo: 'giostre',
    raggio: 20,
    volume: -17.7,
    max: 200,
    oggetto: 'centro della pista degli autoscontri'
  },
  'autoscontri-motore': {
    gruppo: 'giostre',
    raggio: 3,
    volume: -6.9,
    oggetto: 'ogni macchinina (segue la macchinina)'
  },
  // bancarelle e giochi a premio
  'bancarella-banco': {
    gruppo: 'bancarelle',
    raggio: 3,
    volume: -7.8,
    oggetto: 'banco della bancarella (campana del premio)'
  },
  'tiro-colpo': {
    gruppo: 'giochi',
    raggio: 2,
    volume: -6.1,
    oggetto: 'fucile, tappo o lattina del tiro a segno'
  },
  'pesca-colpo': { gruppo: 'giochi', raggio: 2, volume: -7.8, oggetto: 'paperella o canna della pesca' },
  'anelli-colpo': { gruppo: 'giochi', raggio: 2, volume: -4.4, oggetto: 'anello o bottiglia' },
  'pugno-colpo': { gruppo: 'giochi', raggio: 3, volume: -2.9, oggetto: 'cassa del pugno forte' },
  chiosco: {
    gruppo: 'chioschi',
    raggio: 2,
    volume: -18.9,
    oggetto: 'macchina del chiosco (piastra, frullatore…)'
  }
  // ambiente: mare, gabbiani e musica degli altoparlanti tolti (proprietario, 30 novembre 2026: si riparte da zero)
};

// l'aria: fino a 10 m passa tutto, poi gli acuti calano (20 kHz a 10 m, circa 6,6 kHz a 40 m, 3,2 kHz a 100 m)
export const aria = d => Math.max(1500, Math.min(20000, 20000 * Math.pow(10 / Math.max(10, d), 0.8)));
// la legge di tutti: quanto arriva (0-1) alla distanza d da una sorgente col suo raggio
export function calo(id, d) {
  const s = SUONI[id];
  const ref = s.raggio,
    max = s.max ?? ref * 32;
  if (d > max) return 0;
  const x = Math.max(d, ref);
  if (s.legge?.model === 'exponential') return Math.pow(x / ref, -s.legge.rolloff);
  return ref / x;
}

const vive = new Set(); // sorgenti da aggiornare: {p, lp, gate, id, at, fissa}
const BREVE = 12; // s: le sorgenti dei suoni brevi si aggiornano solo per questo tempo

function ascoltatore(a) {
  const L = a.listener;
  return L.positionX ? [L.positionX.value, L.positionY.value, L.positionZ.value] : [0, 0, 0];
}
function regola(e, a, now) {
  const [x, y, z] = ascoltatore(a);
  const d = Math.hypot(e.p.positionX.value - x, e.p.positionY.value - y, e.p.positionZ.value - z);
  const s = SUONI[e.id];
  const on = d <= (s.max ?? s.raggio * 32) ? Math.pow(10, (s.volume ?? 0) / 20) : 0;
  if (now == null) {
    e.lp.frequency.value = aria(d);
    e.gate.gain.value = on;
  } else {
    e.lp.frequency.setTargetAtTime(aria(d), now, 0.1);
    e.gate.gain.setTargetAtTime(on, now, 0.15);
  }
}

// una sorgente del parco: il panner a cui collegare il suono (posizione in pos, se c'è). fissa: un suono che resta
// acceso (motori, ronzii, musica), da aggiornare sempre; gli altri sono brevi. dest: dove va il suono (di solito il
// mixer; alcuni moduli hanno un loro volume generale che si azzera coi suoni spenti).
export function sorgente(a, id, pos = null, { fissa = false, dest = a.destination } = {}) {
  const s = SUONI[id];
  if (!s) throw new Error('Suono del parco non in tabella: ' + id);
  const p = a.createPanner();
  p.panningModel = 'equalpower';
  p.distanceModel = s.legge?.model ?? 'inverse';
  p.refDistance = s.raggio;
  p.rolloffFactor = s.legge?.rolloff ?? 1;
  p.maxDistance = 10000; // lo spegnimento lo fa il motore (max della tabella)
  if (pos) {
    p.positionX.value = pos.x ?? pos[0];
    p.positionY.value = pos.y ?? pos[1];
    p.positionZ.value = pos.z ?? pos[2];
  }
  const lp = a.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 0.5;
  const gate = a.createGain();
  p.connect(lp).connect(gate).connect(dest);
  const e = { p, lp, gate, id, at: a.currentTime, fissa };
  regola(e, a, null);
  vive.add(e);
  return p;
}

// Prove d'ascolto (pagina di ascolto locale, richiesta del proprietario: un tasto «suona» per ogni suono, che suona
// dal suo posto vero nel parco mentre lui si muove col personaggio): ogni file del parco dice qui come far partire i
// suoi suoni dal loro posto (fn(a)); avviaProva li ripete ogni 3 secondi finché fermaProva li ferma. I suoni continui
// (motori, aria, treno) suonano 3 secondi per volta.
const PROVE = {};
const attive = new Map();
let ultimo = null; // l'audio del parco (visto da aggiornaSorgenti)
export function registraProva(id, fn) {
  PROVE[id] = fn;
}
export function avviaProva(id, ogni = 3000) {
  fermaProva(id);
  if (!PROVE[id]) return false;
  const go = () => {
    const a = ultimo;
    if (a && a.state === 'running') PROVE[id](a);
  };
  go();
  attive.set(id, setInterval(go, ogni));
  return !!ultimo && ultimo.state === 'running';
}
export function fermaProva(id) {
  clearInterval(attive.get(id));
  attive.delete(id);
}
// un suono continuo di prova: build(a, uscita) crea e fa partire i nodi e li restituisce; si fermano dopo secs
export function provaContinua(a, id, pos, build, secs = 3) {
  const out = sorgente(a, id, pos);
  const env = a.createGain();
  const t0 = a.currentTime;
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(1, t0 + 0.3);
  env.gain.setValueAtTime(1, t0 + secs - 0.5);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + secs);
  env.connect(out);
  for (const n of build(a, env)) n.stop?.(t0 + secs + 0.05);
}

// le sorgenti vive adesso, una per suono (per la pagina di ascolto: dove andare per sentirla)
export function elencoSorgenti() {
  const out = new Map();
  for (const e of vive)
    if (!out.has(e.id)) out.set(e.id, [e.p.positionX.value, e.p.positionY.value, e.p.positionZ.value]);
  return out;
}

// a ogni fotogramma (main.js), dopo aver messo l'ascoltatore al suo posto
export function aggiornaSorgenti(a) {
  if (!a || a.state !== 'running') return;
  ultimo = a;
  const now = a.currentTime;
  for (const e of vive) {
    if (!e.fissa && now - e.at > BREVE) {
      vive.delete(e);
      continue;
    }
    regola(e, a, now);
  }
}
