// Sbinno Kart online, la rete (public/sbinno-kart/corsa.js, docs/kart.md): dove si vedono i kart degli altri rispetto
// a dove sono davvero, con ritardo e tremolio, e un urto tra due telefoni sentito da tutti e due una volta sola.
import assert from 'node:assert/strict';
import * as F from '../public/sbinno-kart/fisica.js';
import kartodromo from '../public/sbinno-kart/pista-kartodromo.js';

// la pagina finta: a corsa.js servono solo gli elementi della sala d'attesa
const finto = () =>
  new Proxy(function () {}, {
    get: (_, k) => (k === Symbol.iterator ? [][Symbol.iterator].bind([]) : k === 'hidden' ? true : finto()),
    set: () => true,
    apply: () => finto()
  });
globalThis.document = { getElementById: finto, createElement: finto };
globalThis.performance = { now: () => ora };
let ora = 0;
const { creaCorsa } = await import('../public/sbinno-kart/corsa.js');
let seme = 7;
const caso = () => ((seme = (seme * 16807) % 2147483647), seme / 2147483647);

// due telefoni (e il server in mezzo, che gira i messaggi): ognuno ha il suo kart e vede l'altro
function telefoni(viaggio, tremolio) {
  const posta = [],
    T = [];
  for (const nome of ['a', 'b']) {
    const t = { nome, tempo: 0, coda: 0 };
    t.corsa = creaCorsa({
      tempo: () => t.tempo,
      parti() {},
      aggiorna() {},
      fine() {},
      avvisa() {},
      invia(p) {
        t.coda = Math.max(t.coda, ora + 2 * viaggio + caso() * tremolio);
        if (p.type === 'ora') posta.push([ora + 2 * viaggio, t, { ...p, v: ora + viaggio }]);
        else posta.push([t.coda, T.find(q => q !== t), JSON.parse(JSON.stringify(p))]);
      }
    });
    T.push(t);
  }
  const stato = {
    fase: 'corsa',
    corsa: 1,
    viaTra: 0,
    creatore: 'a',
    piloti: [
      { id: 'a', inGara: true },
      { id: 'b', inGara: true }
    ],
    griglia: []
  };
  for (const t of T) t.corsa.nuovoStato(stato, t.nome, true);
  return { T, posta };
}
function corri({ T, posta }, passi, comandi, pista, ogni) {
  for (let i = 0; i < passi; i++) {
    ora += F.PASSO * 1000;
    posta.sort((x, y) => x[0] - y[0]);
    while (posta.length && posta[0][0] <= ora) {
      const [, a, p] = posta.shift();
      if (p.type === 'ora') a.corsa.ora(p);
      else if (p.type === 'pose') a.corsa.ricevi(a.altro, p.p, p.t / 1000, a.tempo);
      else if (p.type === 'urto') a.sentiti.push(a.corsa.urtoDaFuori(a.mio, a.altro.id, p));
    }
    for (const t of T) {
      t.tempo = ora / 1000;
      const { mio, altro } = t;
      F.passo(mio.k, comandi(t, i), pista);
      t.corsa.muovi(altro, t.tempo, F.PASSO);
      altro.k.indice = F.localizza(pista, altro.k.x, altro.k.z, altro.k.indice).i;
      if (altro.rete) {
        const era = { x: altro.k.x, z: altro.k.z, vx: altro.k.vx, vz: altro.k.vz, r: altro.k.r };
        const f = F.contatto(mio.k, altro.k);
        if (f) (t.corsa.urtato(mio, altro, era), t.visti.push(f));
      }
      if (i % 2 === 0) t.corsa.manda([mio], t.tempo);
    }
    ogni?.(i);
  }
}
const kart = (t, k, altro) =>
  Object.assign(t, {
    mio: { id: t.nome, io: true, k },
    altro: { id: t.nome === 'a' ? 'b' : 'a', k: altro },
    sentiti: [],
    visti: []
  });

// 1. un giro in pista: quanto è lontano il kart che vedo da quello vero
const righe = [];
for (const [viaggio, tremolio, medio, peggio] of [
  [25, 15, 0.25, 1.2],
  [60, 40, 0.5, 2.2],
  [120, 60, 1, 4]
]) {
  ora = 0;
  const pista = F.creaPista(kartodromo),
    velocita = F.tabellaVelocita(pista);
  const R = telefoni(viaggio, tremolio),
    [a, b] = R.T;
  const ga = F.inGriglia(pista, 0),
    gb = F.inGriglia(pista, 5);
  kart(a, ga, F.inGriglia(pista, 5));
  kart(b, gb, F.inGriglia(pista, 0));
  const pa = F.pilota(pista, velocita, 1),
    pb = F.pilota(pista, velocita, 0.9);
  const errori = [];
  corri(
    R,
    120 * 40,
    t => (t === a ? pa(t.mio.k) : pb(t.mio.k)),
    pista,
    i => {
      if (i > 240) errori.push(Math.hypot(b.altro.k.x - ga.x, b.altro.k.z - ga.z));
    }
  );
  errori.sort((x, y) => x - y);
  const m = errori.reduce((x, y) => x + y) / errori.length,
    p99 = errori[Math.floor(errori.length * 0.99)];
  righe.push(`${viaggio * 2} ms: ${m.toFixed(2)} m di media, ${p99.toFixed(2)} al peggio`);
  assert.ok(m < medio && p99 < peggio, righe.at(-1));
}
console.log('scarto degli altri kart, ' + righe.join('; '));

// 2. A tampona B su un rettilineo, col ritardo: lo sentono tutti e due, una volta, e nessuno schizza via
{
  ora = 0;
  const pista = F.creaPista({
    larghezza: 4000,
    passo: 1,
    lunghezza: 4000,
    punti: Array.from({ length: 4000 }, (_, i) => [0, i - 200, 0, 1, 0, 0, 3000, 3000, 0])
  });
  const R = telefoni(50, 30),
    [a, b] = R.T;
  const nuovo = (z, v) => Object.assign(F.nuovoKart(0, z, 0), { vz: v, u: v });
  kart(a, nuovo(0, 26), nuovo(9, 18));
  kart(b, nuovo(9, 18), nuovo(0, 26));
  let massima = 0;
  corri(
    R,
    240,
    t => ({ sterzo: 0, gas: t === a ? 0.6 : 0.3, freno: 0 }),
    pista,
    () => {
      massima = Math.max(massima, Math.abs(b.mio.k.vz), Math.abs(a.mio.k.vz));
    }
  );
  const spinte = [...b.sentiti, ...b.visti].filter(f => f > 0.5);
  assert.ok(a.visti.length > 0, 'A sente l’urto');
  assert.ok(spinte.length > 0, 'B sente l’urto');
  assert.ok(
    b.mio.k.vz > 18.5 && a.mio.k.vz < 25,
    `chi tampona rallenta (${a.mio.k.vz.toFixed(1)}), chi le prende accelera (${b.mio.k.vz.toFixed(1)})`
  );
  assert.ok(massima < 28.5, 'nessuna spinta doppia: ' + massima.toFixed(1));
  assert.ok(b.mio.k.z - a.mio.k.z > 1.2, 'non si passano attraverso: ' + (b.mio.k.z - a.mio.k.z).toFixed(1));
  console.log(
    `tamponamento a 100 ms: A ${a.mio.k.vz.toFixed(1)} m/s, B ${b.mio.k.vz.toFixed(1)} m/s, distanza ${(b.mio.k.z - a.mio.k.z).toFixed(1)} m`
  );
}
console.log('PASS Sbinno Kart, rete e urti tra telefoni.');
