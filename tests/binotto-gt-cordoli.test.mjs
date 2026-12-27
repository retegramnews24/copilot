// Binotto GT, i cordoli (docs/binotto-gt.md, «Cordoli»): su tutte le piste misure dentro quelle vere, forma a filo della
// strada, niente scalini, niente sovrapposizioni, e le gomme sentono proprio quello che si vede.
import assert from 'node:assert/strict';
import { PISTE, pistaDa } from '../public/binotto-gt/circuiti.js';
import { appoggio, fondo, terreno } from '../public/binotto-gt/pista.js';
import { TIPI, curveDi, largoA, profilo, rialzo } from '../public/binotto-gt/cordoli.js';
import { MISURE } from '../public/binotto-gt/cordoli-misure.js';
import { VEICOLI } from '../public/binotto-gt/veicoli.js';

// le forme: partono a filo dell'asfalto e arrivano all'altezza delle norme
for (const [nome, cm] of Object.entries({
  vallelunga: 5,
  smussato: 5,
  melbourne: -5,
  doppio: -5,
  basso: -2.5
})) {
  assert.deepEqual(TIPI[nome][0], [0, 0], nome + ': a filo della strada');
  assert.equal(TIPI[nome].at(-1)[0], 1);
  assert.ok(Math.abs(TIPI[nome].at(-1)[1] * 100 - cm) < 1e-9, nome + ': altezza');
}

for (const { id } of PISTE) {
  const pista = pistaDa(id),
    P = pista.punti,
    n = P.length,
    L = pista.lunghezza;
  assert.ok(pista.cordoli.length >= 12, id + ': cordoli');
  assert.ok(pista.coloreCordoli > 0 && pista.tinteCordoli?.length >= 2, id + ': colori dei blocchi');
  for (const q of pista.cordoli) {
    const dove = `${id}, ${q.dove} a ${q.da.toFixed(0)} m`,
      lungo = q.a - q.da;
    assert.ok(lungo >= 5 && lungo < 500, `${dove}: lungo ${lungo.toFixed(1)}`);
    assert.ok(q.largo >= 0.4 && q.largo <= (q.larghi ? 5 : 3), `${dove}: largo ${q.largo}`);
    for (const f of [0.1, 0.3, 0.5, 0.8, 1])
      assert.ok(Math.abs(profilo(q, f).k) < 0.2, dove + ': inclinazione da cordolo');
    // a metà cordolo: gomma sul cordolo, terreno alto come la forma; un metro prima e dopo le estremità, no
    const s = (q.da + q.a) / 2,
      p = P[Math.round(s / pista.passo) % n],
      punto = l => [p.x + p.sx * q.lato * (p.mezza + l), p.z + p.sz * q.lato * (p.mezza + l)],
      i = P.indexOf(p),
      largo = largoA(q, p.s);
    assert.equal(fondo(pista, ...punto(largo * 0.9), i).tipo, 'cordolo', dove);
    // (all'Adelaide di Magny-Cours il bordo interno è uno spigolo, come nella foto: lì dietro c'è già il cordolo dei metri dopo)
    const spigolo = id === 'magnycours' && q.lato < 0 && s > 1825 && s < 1840;
    if (!spigolo) assert.notEqual(fondo(pista, ...punto(largo + 0.1), i).tipo, 'cordolo', dove);
    const base = terreno(pista, ...punto(-0.05), i).y,
      dietro = terreno(pista, ...punto(largo - 0.001), i).y;
    if (!p.banca && lungo > 8 && !spigolo)
      assert.ok(Math.abs(dietro - base - TIPI[q.tipo].at(-1)[1]) < 0.003, dove + ': altezza sotto la gomma');
  }
  // sullo stesso lato non si accavallano
  for (const lato of [1, -1]) {
    const c = pista.cordoli.filter(q => q.lato === lato);
    c.forEach((q, k) => {
      const dopo = c[(k + 1) % c.length].da + (k + 1 === c.length ? L : 0);
      assert.ok(q.a <= dopo + 1e-6, `${id}: due cordoli uno sull'altro a ${q.a.toFixed(0)} m`);
    });
  }
  // di traverso e in lungo il terreno non ha gradini: al massimo 2,5 cm ogni 10 cm e ogni punto della pista
  for (let i = 0; i < n; i++)
    for (const lato of [1, -1]) {
      if (!P[i].cordoli[lato]) continue;
      for (let d = 0; d < 4.5; d += 0.1) {
        const h = x => rialzo(P[i], lato * (P[i].mezza + d + x)).h;
        assert.ok(Math.abs(h(0.1) - h(0)) < 0.025, `${id}: gradino a ${P[i].s.toFixed(0)} m`);
      }
    }
  // sulle piste non misurate ogni curva stretta ha il suo cordolo all'interno (non il Karussell; Fuji è misurata, e
  // alla curva 2 non c'è; non dove il muro tocca la strada)
  if (
    !MISURE[id] &&
    id !== 'monaco' &&
    id !== 'fuji' &&
    id !== 'bahrain' &&
    id !== 'paulricard' &&
    id !== 'brandshatch' &&
    id !== 'misano' &&
    id !== 'magnycours'
  )
    for (const c of curveDi(pista).filter(c => c.raggio < 90)) {
      const s = c.fatta(0.5) % L;
      assert.ok(
        pista.cordoli.some(q => q.lato === c.lato && [s, s + L].some(v => v > q.da - 15 && v < q.a + 15)),
        `${id}: curva a ${s.toFixed(0)} m senza cordolo all'interno`
      );
    }
}

// l'auto con le due ruote di sinistra su un cordolo alto 5 cm: sale di 2,5 cm e si piega di quanto è alto
const pista = pistaDa('autodromo'),
  q = pista.cordoli.find(q => q.tipo === 'vallelunga' && q.dove === 'interno'),
  D = VEICOLI.gt,
  p = pista.punti[Math.round((q.da + q.a) / 2 / pista.passo) % pista.punti.length],
  lat = q.lato * (p.mezza + q.largo * 0.95 - D.carreggiata / 2),
  sta = appoggio(pista, {
    def: D,
    x: p.x + p.sx * lat,
    z: p.z + p.sz * lat,
    h: Math.atan2(p.tx, p.tz),
    indice: pista.punti.indexOf(p)
  });
assert.ok(sta.alto > 0.012 && sta.alto < 0.026, 'mezza auto sul cordolo: ' + sta.alto);
assert.ok(
  Math.sign(sta.piega) === q.lato && Math.abs(sta.piega) > 0.01 && Math.abs(sta.piega) < 0.035,
  'si inclina verso la strada: ' + sta.piega
);
// Eau Rouge: il primo cordolo si allarga verso l'uscita; Imola: strisce dentro e in entrata, denti sui larghi in uscita
const eau = pistaDa('spa').cordoli.find(q => q.lato === 1 && Math.abs(q.da - 898) < 2);
assert.ok(largoA(eau, 900) < 1 && Math.abs(largoA(eau, 915) - 1.7) < 0.01 && largoA(eau, 941) > 4.6);
for (const { id } of PISTE)
  for (const q of pistaDa(id).cordoli)
    assert.equal(q.strisce, id === 'imola' && q.largo < 1.5, id + ': cordoli a strisce');
console.log('PASS Binotto GT, cordoli: misure, forme e quote su ' + PISTE.length + ' piste.');
