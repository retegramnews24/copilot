// Binotto GT, salite e discese vere (docs/binotto-gt.md): quote, pendenze, fisica in salita, piste piane come prima.
import assert from 'node:assert/strict';
import { PISTE, pistaDa } from '../public/binotto-gt/circuiti.js';
import { QUOTE } from '../public/binotto-gt/quote.js';
import { AUSTIN } from '../public/binotto-gt/austin.js';
import { FUJI } from '../public/binotto-gt/fuji.js';
import { BAHRAIN } from '../public/binotto-gt/bahrain.js';
import { PAULRICARD } from '../public/binotto-gt/paulricard.js';
import { AUTODROMO } from '../public/binotto-gt/autodromo.js';
import { BRANDSHATCH } from '../public/binotto-gt/brandshatch.js';
import { MISANO } from '../public/binotto-gt/misano.js';
import { MAGNYCOURS } from '../public/binotto-gt/magnycours.js';
import { fondo, terreno, localizza, partenza, urtaBarriere, LARGHEZZA } from '../public/binotto-gt/pista.js';
import { nuovaAuto, passo, PASSO } from '../public/binotto-gt/guida.js';
import { VEICOLI } from '../public/binotto-gt/veicoli.js';
import { tocco } from '../public/binotto-gt/contatti.js';

// dislivello di ogni pista (metri): Spa da Formula1.com; le altre misurate da scripts/quote-piste.mjs e confrontate col
// satellite (docs/binotto-gt.md), qui solo perché non cambino per sbaglio
const DISLIVELLO = {
  spa: 102.2,
  monza: 12.4,
  imola: 34.5,
  suzuka: 40.3,
  canada: 5.2,
  melbourne: 2.5,
  barcellona: 29.9,
  silverstone: 11.3,
  hockenheim: 4.2,
  nurburgring: 56.3,
  interlagos: 43.1,
  redbullring: 63.5,
  monaco: 41.8,
  lusail: 4.2,
  austin: 31,
  fuji: 37,
  bahrain: 16.7,
  paulricard: 29.7,
  brandshatch: 35,
  misano: 8.3,
  magnycours: 30.5,
  autodromo: 41.3
};
// (le loro stanno nel loro file: scripts/austin.py, fuji.py, bahrain.py, paulricard.py, brandshatch.py, misano.py e magnycours.py; l'Autodromo è
// inventato: autodromo.js)
const CON_QUOTE = {
  ...QUOTE,
  austin: AUSTIN.quote,
  fuji: FUJI.quote,
  bahrain: BAHRAIN.quote,
  paulricard: PAULRICARD.quote,
  brandshatch: BRANDSHATCH.quote,
  misano: MISANO.quote,
  magnycours: MAGNYCOURS.quote,
  autodromo: AUTODROMO.quote
};
assert.deepEqual(Object.keys(CON_QUOTE).sort(), Object.keys(DISLIVELLO).sort());

for (const [id, vero] of Object.entries(DISLIVELLO)) {
  const pista = pistaDa(id),
    P = pista.punti,
    y = P.map(p => p.y);
  assert.ok(pista.salite && Math.abs(P[0].y) < 1e-9, id + ': il traguardo è a quota 0');
  assert.ok(Math.abs(Math.max(...y) - Math.min(...y) - vero) < 2, id + ': dislivello vero');
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    assert.ok(
      Math.abs((q.y - p.y) / pista.passo - (p.pend + q.pend) / 2) < 1e-3,
      id + ': la pendenza è quella della quota, senza scalini, a ' + p.s.toFixed(0) + ' m'
    );
    // (in fondo alla discesa di Paddock Hill l'avvallamento è più secco: misurato col laser)
    assert.ok(
      Math.abs(p.pend) < 0.2 && Math.abs(p.dosso) < (id === 'brandshatch' ? 0.005 : 0.004),
      id + ': pendenze da pista vera'
    );
    // solo nel tornante di Monaco il muro interno è più vicino di 3 m (e giusto 3 sulla punta della curva 12 di Austin)
    const [da, a] = { monaco: [1110, 1350], austin: [3480, 3490] }[id] || [0, 0];
    assert.ok(p.stretto ? p.s > da && p.s < a : p.erbaSx >= 3 && p.erbaDx >= 3);
  });
}
// le piste lunghe: la Nordschleife (nordschleife.js) scende e risale di 293 m, Le Mans (lemans.js) di 38. Qui il guardrail è
// vero e può stare a un metro e mezzo dalla strada
for (const { id } of PISTE.filter(p => p.lunga)) {
  const pista = pistaDa(id),
    P = pista.punti,
    y = P.map(p => p.y);
  assert.ok(pista.salite && Math.abs(P[0].y) < 1e-9, id + ': il traguardo è a quota 0');
  assert.ok(
    Math.abs(Math.max(...y) - Math.min(...y) - (id === 'lemans' ? 37.7 : 292.8)) < 2,
    id + ': dislivello vero'
  );
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    assert.ok(
      Math.abs((q.y - p.y) / pista.passo - (p.pend + q.pend) / 2) < 1e-3 &&
        Math.hypot(q.x - p.x, q.z - p.z) < 2.6,
      id + ': niente scalini, neanche dove si attaccano i pezzi, a ' + p.s.toFixed(0) + ' m'
    );
    assert.ok(Math.abs(p.pend) < 0.2 && Math.abs(p.dosso) < 0.004, id + ': pendenze da pista vera');
    assert.ok(
      p.mezza > 3.5 && p.mezza < 8 && p.erbaSx >= 1.4 && p.erbaDx >= 1.4,
      id + ': strada e guardrail'
    );
  });
  // Fuchsröhre giù e Bergwerk-Klostertal su
  const ripida = id === 'lemans' ? [-0.05, 0.05] : [-0.13, 0.14];
  assert.ok(
    Math.min(...P.map(p => p.pend)) < ripida[0] && Math.max(...P.map(p => p.pend)) > ripida[1],
    id + ': ripida'
  );
}
for (const { id } of PISTE.filter(p => !CON_QUOTE[p.id] && !p.lunga))
  assert.ok(!pistaDa(id).salite && pistaDa(id).punti.every(p => p.y === 0 && p.pend === 0), id + ' piana');

// il ponte di Suzuka, l'unico: la pista passa sopra sé stessa e ognuno resta alla quota del suo ramo
for (const { id } of PISTE) assert.equal(pistaDa(id).ponti.length, id === 'suzuka' ? 1 : 0, id + ': ponti');
const suzuka = pistaDa('suzuka'),
  [{ sotto, sopra }] = suzuka.ponti,
  [giu, su] = [suzuka.punti[sotto], suzuka.punti[sopra]];
assert.ok(su.y - giu.y > 5.5 && su.y - giu.y < 7, 'sei metri tra le due strade');
for (let k = -12; k <= 12; k++) {
  const p = suzuka.punti[sotto + k],
    q = suzuka.punti[sopra + k];
  assert.ok(Math.abs(terreno(suzuka, p.x, p.z, sotto + k - 2).y - p.y) < 0.5, 'chi passa sotto resta sotto');
  assert.ok(Math.abs(terreno(suzuka, q.x, q.z, sopra + k - 2).y - q.y) < 0.5, 'chi passa sopra resta sopra');
}
const incrociata = y => ({ x: giu.x, z: giu.z, h: 0, y, def: VEICOLI.gt });
assert.ok(
  tocco(incrociata(0), incrociata(0.3)) && !tocco(incrociata(giu.y), incrociata(su.y)),
  'non si toccano'
);

// Monaco: nel tornante il muro in mezzo non si attraversa, nemmeno sulla punta
const monaco = pistaDa('monaco');
for (let i = 570; i < 674; i++) {
  const p = monaco.punti[i],
    a = { x: p.x + p.sx * 9, z: p.z + p.sz * 9, h: 0, u: 0, v: 0, r: 0, indice: i };
  urtaBarriere(monaco, a);
  const l = localizza(monaco, a.x, a.z, a.indice);
  assert.ok(l.lat <= LARGHEZZA / 2 + l.p.erbaSx - 1 + 0.6, 'dentro il muro a ' + p.s.toFixed(0) + ' m');
}

// il Raidillon: sotto l'Eau Rouge si scende, poi si sale al 15% circa
const spa = pistaDa('spa'),
  suolo = (x, z, i) => fondo(spa, x, z, i);
const tratto = spa.punti.filter(p => p.s > 870 && p.s < 1180);
assert.ok(Math.max(...tratto.map(p => p.pend)) > 0.14, 'Raidillon ripido');
const metti = (s, k = 'gt', verso = 0) => {
  const i = Math.round(s / spa.passo),
    p = spa.punti[i],
    a = nuovaAuto(p.x, p.z, Math.atan2(p.tx, p.tz) + verso, VEICOLI[k]);
  a.indice = i;
  return a;
};
const niente = { sterzo: 0, gas: 0, freno: 0, aiuti: { abs: true, trazione: true } };

// in folle in salita si perde più velocità che in discesa, della differenza che dice il peso
const lascia = verso => {
  const a = metti(1726, 'gt', verso);
  a.u = 40;
  a.marcia = 6;
  for (let t = 0; t < 1; t += PASSO) passo(a, niente, suolo);
  return a.u;
};
const pend = spa.punti[Math.round(1746 / spa.passo)].pend;
assert.ok(Math.abs(lascia(Math.PI) - lascia(0) - 2 * 9.81 * pend) < 0.15, 'il peso tira verso valle');

// nell'avvallamento l'Eau Rouge schiaccia, sul dosso della Source ci si alleggerisce
const carico = s => {
  const a = metti(s - 30);
  a.u = 50;
  a.marcia = 5;
  for (let t = 0; t < 0.6; t += PASSO) passo(a, { ...niente, gas: 0.3 }, suolo);
  return a.ruote.reduce((q, w) => q + w.carico, 0) / (a.def.massa * 9.81);
};
assert.ok(carico(970) > 1.35 && carico(220) < 0.85, "compressione all'Eau Rouge, leggeri sul dosso");

// da fermi in salita con le ruote dritte non si scivola indietro; il terreno sotto l'auto è quello della pista
const ferma = metti(1024);
for (let t = 0; t < 1; t += PASSO) passo(ferma, niente, suolo);
assert.equal(ferma.u, 0);
const l = localizza(spa, ferma.x, ferma.z, ferma.indice);
assert.ok(Math.abs(terreno(spa, ferma.x, ferma.z, l.i).y - l.p.y) < 0.2);
assert.ok(partenza(spa).indice > 0);
console.log(
  'PASS Binotto GT, salite e discese: quote vere, pendenze senza scalini, peso, dossi e avvallamenti.'
);
