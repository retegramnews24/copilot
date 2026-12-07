// Fisica del ping pong (public/pingpong-fisica.js): conti di controllo con i numeri veri.
import assert from 'node:assert/strict';
import { TAVOLO, PARAMETRI, nuovaPallina, avanza, lancio, vec } from '../public/pingpong-fisica.js';

const H = TAVOLO.H;
// gira finché succede un evento del tipo voluto (o passa il tempo)
function finoA(b, tipo, max = 3, racchette = []) {
  for (let t = 0; t < max; t += 0.002) {
    const ev = avanza(b, 0.002, PARAMETRI, racchette).find(e => e.tipo === tipo);
    if (ev) return ev;
  }
  return null;
}

// 1. regolamento: lasciata da 30,5 cm sul tavolo rimbalza a circa 23 cm (tra 22 e 25)
{
  const b = nuovaPallina([0.5, H + 0.305 + 0.02, 0]);
  assert.ok(finoA(b, 'tavolo'));
  let top = 0;
  for (let t = 0; t < 0.6; t += 0.001) {
    avanza(b, 0.001);
    top = Math.max(top, b.p[1] - 0.02 - H);
    if (b.v[1] < 0 && top > 0.05) break;
  }
  assert.ok(top > 0.22 && top < 0.25, 'rimbalzo da 30,5 cm: ' + top.toFixed(3));
}

// 2. effetto Magnus: col top la pallina scende prima, col taglio dopo
{
  const dove = top => {
    const b = nuovaPallina([-1.6, H + 0.3, 0], [6, 1.8, 0], [0, 0, -top * 2 * Math.PI]);
    const ev = finoA(b, 'tavolo');
    return ev ? ev.x : 99;
  };
  const piatta = dove(0),
    conTop = dove(40),
    conTaglio = dove(-40);
  assert.ok(
    conTop < piatta - 0.1 && conTaglio > piatta + 0.1,
    `top ${conTop} piatta ${piatta} taglio ${conTaglio}`
  );
}

// 3. lanciapalle: la pallina tocca il tavolo vicino al punto scelto
for (const [top, v0] of [
  [0, 6],
  [30, 9],
  [-20, 7]
]) {
  const b = lancio({ a: [0.8, 0.2], v0, top });
  const ev = finoA(b, 'tavolo');
  assert.ok(
    ev && Math.abs(ev.x - 0.8) < 0.03 && Math.abs(ev.z - 0.2) < 0.15,
    `lancio top ${top}: ${ev && ev.x}`
  );
}

// 4. racchetta che va incontro alla pallina (3 m/s) con la faccia nera verso la rete: la pallina torna indietro
{
  const b = lancio({ a: [0.9, 0], v0: 7, top: 10 });
  finoA(b, 'tavolo');
  const rk = { p: [1.55, H + 0.2, 0], n: [-1, 0.25, 0], u: [0, 1, 0], v: [-3, 1.5, 0], chi: 0 };
  rk.n = vec.norm(rk.n);
  rk.u = vec.norm(vec.sub(rk.u, vec.mul(rk.n, vec.dot(rk.u, rk.n))));
  // la racchetta aspetta all'altezza della pallina
  let colpo = null;
  for (let t = 0; t < 1.5 && !colpo; t += 0.002) {
    rk.p = [1.55, b.p[1], b.p[2]];
    colpo = avanza(b, 0.002, PARAMETRI, [rk]).find(e => e.tipo === 'racchetta');
  }
  assert.ok(colpo && colpo.faccia === 'nera', 'colpo di dritto con la nera');
  assert.ok(b.v[0] < -3, 'la pallina torna verso la rete: ' + b.v[0]);
}

// 5. nastro morbido: una pallina a 10 m/s che prende il nastro di fronte non schizza in su
{
  const b = nuovaPallina([0.3, H + TAVOLO.RETE_H + 0.012, 0], [-10, 0, 0]);
  const ev = finoA(b, 'rete', 0.2);
  assert.ok(ev && ev.sopra, 'presa sul nastro');
  assert.ok(b.v[1] <= 1.2 && vec.len(b.v) < 7.5, 'dopo il nastro: ' + b.v.map(x => x.toFixed(2)));
}

// 6. bordo della paletta: la pallina presa sul bordo esce più piano che al centro
{
  const esce = dz => {
    const b = nuovaPallina([1.2, H + 0.25, dz], [5, 0, 0]);
    const rk = { p: [1.3, H + 0.25, 0], n: [-1, 0, 0], u: [0, 1, 0], v: [0, 0, 0], chi: 0 };
    const ev = finoA(b, 'racchetta', 0.1, [rk]);
    return ev ? { v: -b.v[0], bordo: ev.bordo } : null;
  };
  const centro = esce(0),
    bordo = esce(0.082);
  assert.ok(centro && !centro.bordo && bordo && bordo.bordo, 'colpo al centro e sul bordo');
  assert.ok(bordo.v < centro.v * 0.75, `sul bordo ${bordo.v.toFixed(2)} contro ${centro.v.toFixed(2)} m/s`);
}

console.log(
  'PASS ping pong: rimbalzo regolamentare, effetto Magnus, lanciapalle, colpo con la racchetta, nastro morbido, bordo.'
);
