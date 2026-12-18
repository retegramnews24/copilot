// Bowling (docs/bowling.md, «Fisica»): la fisica del tiro (public/bowling-fisica.js) rifà i tiri provati in Blender
// (blender/bowling_fisica.py) e dà sempre lo stesso risultato, a passi interi: è quella che userà anche il server.
import assert from 'node:assert/strict';
import {
  PASSO,
  PISTA,
  POSTI,
  abbattuti,
  avanza,
  inPiedi,
  lancia,
  lancioValido,
  nuovoTiro,
  passo,
  quantizza,
  rilascio,
  simula
} from '../public/bowling-fisica.js';

const tira = (t, birilli) => simula(rilascio(t), birilli === undefined ? {} : { birilli });
const TUTTI = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const vicino = (a, b, quanto, cosa) =>
  assert.ok(Math.abs(a - b) <= quanto, `${cosa}: ${a.toFixed(3)}, atteso ${b} ± ${quanto}`);

// ---------- i birilli: l'1 davanti, il 2 a sinistra e il 3 a destra, il 7 e il 10 agli angoli ----------
assert.equal(POSTI.length, 10);
assert.deepEqual(POSTI[0], [PISTA.lunga, 0]);
assert.ok(POSTI[1][1] < 0 && POSTI[2][1] > 0, 'il 2 a sinistra, il 3 a destra');
assert.ok(POSTI[6][1] < POSTI[9][1], 'il 7 a sinistra, il 10 a destra');

// ---------- dritto nella tasca 1-3 a 8 m/s, senza giri: strike (Blender: 7,96 → 6,27 m/s, 2,42 s) ----------
let r = tira({ z0: 0.3, mira: 0.065, v: 8 });
assert.deepEqual(r.giu, TUTTI, 'tasca 1-3: strike');
assert.equal(r.inPiedi, 0);
assert.equal(r.canalina, false);
vicino(r.arrivo.v, 6.27, 0.1, 'velocità ai birilli');
vicino(r.arrivo.t, 2.42, 0.06, 'tempo ai birilli');

// la stessa che rotola a 5 giri al secondo: perde meno velocità (Blender: 6,67 m/s), strike
r = tira({ z0: 0.3, mira: 0.065, v: 8, giri: 5 });
assert.deepEqual(r.giu, TUTTI, 'tasca 1-3 che rotola: strike');
vicino(r.arrivo.v, 6.67, 0.1, 'velocità ai birilli rotolando');

// nella tasca 1-2 (lo specchio): strike, e la pista è uguale dalle due parti
r = tira({ z0: -0.3, mira: -0.065, v: 8 });
assert.deepEqual(r.giu, TUTTI, 'tasca 1-2: strike');

// lenta (5,5 m/s): strike lo stesso (Blender: 5,46 → 3,92 m/s, 3,83 s)
r = tira({ z0: 0.3, mira: 0.065, v: 5.5 });
assert.deepEqual(r.giu, TUTTI, 'lenta nella tasca: strike');
vicino(r.arrivo.v, 3.92, 0.1, 'velocità ai birilli, lenta');
vicino(r.arrivo.t, 3.83, 0.08, 'tempo ai birilli, lenta');

// ---------- fuori dalla tasca restano birilli in piedi ----------
// In Blender il tiro in pieno sul birillo 1 ne lasciava quattro (4, 6, 7, 10). Qui il tiro perfettamente al centro è
// un caso a specchio che li abbatte tutti; appena fuori centro (2 cm) restano i birilli di un lato, come nel vero
r = tira({ z0: 0.02, mira: 0.02, v: 8 });
assert.ok(r.giu.includes(1) && r.giu.length >= 6 && r.giu.length <= 8, 'quasi in pieno: fra 6 e 8, ' + r.giu);
assert.ok(r.inPiedi !== 0);
const specchio = tira({ z0: -0.02, mira: -0.02, v: 8 });
assert.equal(specchio.giu.length, r.giu.length, 'a specchio cadono altrettanti birilli');
// troppo di lato: il birillo 1 resta in piedi
r = tira({ z0: 0.22, mira: 0.22, v: 8 });
assert.ok(!r.giu.includes(1) && r.giu.length >= 5 && r.giu.length <= 8, 'di lato: ' + r.giu);

// ---------- in canalina: zero, e la palla ci resta fino alla fossa ----------
r = tira({ z0: 0.3, mira: 1.6, v: 8 });
assert.deepEqual(r.giu, [], 'canalina: nessun birillo');
assert.equal(r.canalina, true);
assert.equal(r.inPiedi, 1023);
assert.ok(r.stato.fossa > 0, 'la palla arriva alla fossa');
vicino(Math.abs(r.arrivo.z), PISTA.mezza + PISTA.canalina / 2, 0.03, 'la palla sta nel mezzo della canalina');

// ---------- l'effetto: 5 giri al secondo con l'asse girato a metà curvano di circa 55 cm in 18 m ----------
{
  const s = nuovoTiro();
  lancia(s, rilascio({ z0: 0, mira: 0, v: 8, giri: 5, lato: -0.5 }));
  let z = 0;
  while (s.fase === 'corsa' && s.palla.px < 18) {
    passo(s);
    z = s.palla.pz;
  }
  vicino(-z, 0.55, 0.08, 'curva a sinistra di chi tira con la destra');
}
// gancio da destrorso (5 giri/s, effetto −0,45) che entra nella tasca 1-3: strike (Blender: 7,97 → 6,47 m/s)
r = tira({ z0: 0.35, mira: 0.62, v: 8, giri: 5, lato: -0.45 });
assert.deepEqual(r.giu, TUTTI, 'gancio nella tasca: strike');
vicino(r.arrivo.v, 6.47, 0.1, 'velocità ai birilli, gancio');
// il gancio che passa dall'altra parte del birillo 1 ne lascia in piedi
r = tira({ z0: 0.35, mira: 0.56, v: 8, giri: 5, lato: -0.45 });
assert.ok(r.giu.length >= 6 && r.giu.length <= 9, 'gancio oltre il birillo 1: ' + r.giu);

// ---------- secondo tiro: solo i birilli rimasti ----------
const primo = tira({ z0: 0.12, mira: 0.12, v: 8 });
assert.ok(primo.giu.length < 10 && primo.inPiedi > 0);
let rimasti = 0;
for (let i = 0; i < 10; i++) if ((primo.inPiedi >> i) & 1) rimasti++;
assert.equal(rimasti + primo.giu.length, 10);
const vuoto = tira({ z0: 0.3, mira: 1.6, v: 8 }, primo.inPiedi);
assert.equal(vuoto.inPiedi, primo.inPiedi, 'in canalina al secondo tiro: restano quelli');
const secondo = tira({ z0: -0.05, mira: -0.03, v: 8 }, primo.inPiedi);
assert.ok(
  secondo.giu.every(n => (primo.inPiedi >> (n - 1)) & 1),
  'cadono solo birilli che erano in piedi'
);

// ---------- sempre lo stesso risultato: due volte, e a fotogrammi di lunghezza diversa come sul telefono ----------
{
  const q = rilascio({ z0: 0.31, mira: 0.11, v: 7.3, giri: 3, lato: -0.3 });
  const a = simula(q);
  const s = nuovoTiro();
  lancia(s, q);
  let k = 0;
  while (s.fase === 'corsa') avanza(s, [1 / 60, 1 / 144, 0.031, 1 / 72][k++ % 4]);
  assert.deepEqual(abbattuti(s), a.giu, 'a fotogrammi: gli stessi birilli');
  assert.equal(inPiedi(s), a.inPiedi);
  assert.equal(s.n, a.stato.n, 'lo stesso numero di passi');
  for (let i = 0; i < 10; i++)
    for (const c of ['px', 'py', 'pz', 'qx', 'qy', 'qz', 'qw'])
      assert.equal(s.birilli[i][c], a.stato.birilli[i][c], `birillo ${i + 1}, ${c}: uguale al bit`);
}

// ---------- i numeri del lancio: interi, e controllati dal server ----------
{
  const q = rilascio({ z0: 0.3, mira: 0.065, v: 8, giri: 5, lato: -0.45 });
  assert.ok(Object.values(q).every(Number.isInteger), 'numeri interi');
  assert.ok(lancioValido(q));
  assert.deepEqual(quantizza({ x: 0.25, vx: 7.9996 }).vx, 8000);
  assert.ok(!lancioValido({ ...q, vx: 20000 }), 'troppo forte');
  assert.ok(!lancioValido({ ...q, vx: -3000 }), 'all’indietro');
  assert.ok(!lancioValido({ ...q, x: 5000 }), 'lasciata a metà pista');
  assert.ok(!lancioValido({ ...q, z: 2000 }), 'da un’altra pista');
  assert.ok(!lancioValido({ ...q, wx: 0.5 }), 'numeri non interi');
  assert.ok(!lancioValido(null));
}

// ---------- tanti tiri qualunque: niente numeri rotti, birilli dentro la pista, conti che tornano ----------
{
  let seme = 20261218;
  const caso = () => ((seme = (Math.imul(seme, 1664525) + 1013904223) >>> 0), seme / 4294967296);
  let strike = 0,
    canaline = 0,
    piuLungo = 0;
  const N = 40;
  for (let k = 0; k < N; k++) {
    const t = {
      z0: (caso() - 0.5) * 0.9,
      mira: (caso() - 0.5) * 1.1,
      v: 4 + caso() * 6,
      giri: caso() * 6,
      lato: (caso() - 0.5) * 1.2
    };
    const t0 = performance.now();
    r = tira(t);
    piuLungo = Math.max(piuLungo, performance.now() - t0);
    const dove = JSON.stringify(t);
    for (const b of [r.stato.palla, ...r.stato.birilli])
      for (const c of ['px', 'py', 'pz', 'vx', 'vy', 'vz', 'wx', 'wy', 'wz', 'qw'])
        assert.ok(Number.isFinite(b[c]), `numero rotto (${c}) con ${dove}`);
    for (const b of r.stato.birilli) {
      assert.ok(
        Math.abs(b.pz) < 0.95 && b.px > 15 && b.px < PISTA.fossa + 0.2,
        'birillo fuori pista con ' + dove
      );
      assert.ok(
        b.py > PISTA.fossaY - 0.02 && b.py < 1.5,
        'birillo sotto il pavimento o per aria con ' + dove
      );
    }
    let su = 0;
    for (let i = 0; i < 10; i++) if ((r.inPiedi >> i) & 1) su++;
    assert.equal(su + r.giu.length, 10);
    if (r.canalina) assert.equal(r.giu.length, 0, 'dalla canalina non si abbatte niente: ' + dove);
    if (r.giu.length === 10) strike++;
    if (r.canalina) canaline++;
    assert.ok(r.tempo < 23);
  }
  assert.ok(strike >= 1 && strike < N / 2, 'tirando a caso gli strike sono pochi: ' + strike);
  assert.ok(canaline >= 1, 'tirando a caso qualche palla va in canalina');
  assert.ok(piuLungo < 3000, 'un tiro si calcola in fretta: ' + piuLungo.toFixed(0) + ' ms');
  console.log(
    `PASS Fisica del bowling: tiri della tabella, effetto, secondo tiro, ${N} tiri a caso (${strike} strike, ${canaline} in canalina, al più ${piuLungo.toFixed(0)} ms a tiro, passo 1/${Math.round(1 / PASSO)} s).`
  );
}
