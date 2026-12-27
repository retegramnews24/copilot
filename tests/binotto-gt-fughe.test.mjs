// Binotto GT: erba, ghiaia, vie di fuga, corsia dei box, cartelli delle frenate e tunnel (docs/binotto-gt.md)
import assert from 'node:assert/strict';
import { PISTE, pistaDa } from '../public/binotto-gt/circuiti.js';
import { fondo, localizza, urtaBarriere } from '../public/binotto-gt/pista.js';
import { FUGHE } from '../public/binotto-gt/fughe.js';

const SENZA_GHIAIA = ['canada', 'interlagos', 'monaco'];
for (const { id, lunga } of PISTE.slice(1)) {
  const pista = pistaDa(id),
    n = pista.punti.length,
    conta = {};
  // le piste lunghe hanno le loro in nordschleife.js, Austin, Fuji, Bahrain, Paul Ricard, Misano e Magny-Cours tutto il giro copiato dalla foto, Brands Hatch dal laser
  assert.equal(
    !!FUGHE[id],
    id !== 'monaco' &&
      id !== 'austin' &&
      id !== 'fuji' &&
      id !== 'bahrain' &&
      id !== 'paulricard' &&
      id !== 'brandshatch' &&
      id !== 'misano' &&
      id !== 'magnycours' &&
      !lunga,
    id + ': vie di fuga misurate'
  );
  for (let i = 0; i < n; i += 4)
    for (const lato of [1, -1]) {
      const p = pista.punti[i];
      for (let d = 1.6; d < (lato > 0 ? p.erbaSx : p.erbaDx); d += 3) {
        const f = fondo(pista, p.x + p.sx * lato * (p.mezza + d), p.z + p.sz * lato * (p.mezza + d), i);
        conta[f.tipo] = (conta[f.tipo] || 0) + 1;
        assert.ok(f.presa > 0.4 && f.rotola < 0.2, id + ': da qui si riparte sempre');
      }
    }
  assert.equal(!!conta.ghiaia, !SENZA_GHIAIA.includes(id), id + ": ghiaia dove c'è davvero");
  assert.ok(conta.fuga > 20 || id === 'nordschleife', id + ': asfalto di fuga');
  assert.equal(!!conta.erba, id !== 'monaco', id + ': erba');
  // le barriere non fanno scalini contro cui sbattere di muso (Monaco e i tornanti si stringono di più)
  for (let i = 0; i < n; i++)
    for (const lato of ['erbaSx', 'erbaDx'])
      assert.ok(
        Math.abs(pista.punti[(i + 1) % n][lato] - pista.punti[i][lato]) < 3,
        `${id}: scalino a ${i * 2} m`
      );
  // cartelli: almeno 4 frenate vere, all'esterno della curva, abbastanza lontane da non mescolarsi
  assert.ok(pista.frenate.length >= 4, id + ': frenate');
  for (const f of pista.frenate) {
    assert.ok(f.da - f.a >= 45, id + ': si frena davvero');
    const dopo = pista.punti.slice(f.i, f.i + 40).map(p => p.curva);
    assert.ok(
      Math.max(...dopo.map(c => -c * f.lato)) > 1 / 250,
      `${id}: cartello all'esterno a ${f.i * 2} m`
    );
  }
  const box =
    pista.punti.filter(p => [1, -1].some(l => p.fasce[l].some(f => f[0] === 6))).length * pista.passo;
  if (id === 'monaco' || id === 'nordschleife') assert.equal(box, 0);
  else
    assert.ok(
      box > (id === 'brandshatch' ? 500 : 550) && box < ({ spa: 1610, fuji: 1190 }[id] || 1100),
      `${id}: corsia dei box di ${box} m`
    );
  // l'effetto del tunnel: solo dove c'è, cresce piano
  assert.equal(
    pista.punti.some(p => p.chiuso > 0),
    id === 'monaco',
    id + ': tunnel'
  );
}
// Spa, gare GT: la corsia passa a destra dell'Eau Rouge e rientra dopo il Raidillon, senza interrompersi né toccare i muri
const spa = pistaDa('spa').punti.filter(p => p.fasce[-1].some(f => f[0] === 6));
assert.ok(Math.abs(spa.length * 2 - 1602) < 6);
const fine = Math.max(...spa.filter(p => p.s < 3000).map(p => p.s));
assert.ok(fine > 1390 && fine < 1440);
for (const p of spa) {
  const [, da, a] = p.fasce[-1].find(f => f[0] === 6);
  assert.ok(a > da && a < p.erbaDx, 'corsia dei box di Spa a ' + p.s.toFixed(0) + ' m');
  if (p.s > 760 && p.s < 1365)
    assert.ok(a - da > 3.4 && da > 1, 'staccata dalla pista a ' + p.s.toFixed(0) + ' m');
}
// il muretto di Spa: dalla Source a prima dell'Eau Rouge non si passa, né dalla pista ai box né al contrario; in corsia ci
// si sta; prima e dopo è aperto
{
  const pista = pistaDa('spa'),
    prova = (s, d, versoDestra) => {
      const i = Math.round(s / pista.passo),
        p = pista.punti[i],
        l = -(p.mezza + d),
        auto = {
          x: p.x + p.sx * l,
          z: p.z + p.sz * l,
          h: Math.atan2(p.tx, p.tz),
          u: 40,
          v: versoDestra,
          r: 0,
          indice: i
        };
      let botte = 0;
      for (let k = 0; k < 60; k++) {
        auto.x += (Math.sin(auto.h) * auto.u + Math.cos(auto.h) * auto.v) / 60;
        auto.z += (Math.cos(auto.h) * auto.u - Math.sin(auto.h) * auto.v) / 60;
        if (urtaBarriere(pista, auto) > 0.5) botte++;
      }
      const q = localizza(pista, auto.x, auto.z, auto.indice);
      return { botte, d: -q.lat - q.p.mezza };
    };
  // (`v` positivo sposta verso sinistra)
  for (const s of [400, 500, 620, 700, 780, 850]) {
    const fuori = prova(s, -3, -12),
      dentro = prova(s, 6, 12);
    assert.ok(fuori.botte && fuori.d < 0, `muretto a ${s} m, dalla pista: ${fuori.d}`);
    assert.ok(dentro.botte && dentro.d > 2, `muretto a ${s} m, dai box: ${dentro.d}`);
  }
  assert.ok(prova(320, -3, -8).d > 2, 'prima del muretto è aperto');
  for (const p of pista.punti.filter(p => p.muretto)) {
    const [, da, a] = p.fasce[-1].find(f => f[0] === 6);
    assert.ok(p.muretto.a < da + 0.05, 'la corsia comincia dietro il muretto a ' + p.s.toFixed(0) + ' m');
    assert.ok(
      (da + a) / 2 > p.muretto.a + p.muretto.largo,
      "in corsia ci sta un'auto a " + p.s.toFixed(0) + ' m'
    );
  }
}
// Eau Rouge e Raidillon copiati dalla foto: muri veri, onde dipinte dove si guida come sull'asfalto, prato all'interno
{
  const pista = pistaDa('spa'),
    a = s => pista.punti[Math.round(s / pista.passo)],
    che = (s, d) => {
      const p = a(s),
        l = Math.sign(d) * (p.mezza + Math.abs(d));
      return fondo(pista, p.x + p.sx * l, p.z + p.sz * l, pista.punti.indexOf(p)).tipo;
    };
  for (const [s, sx, dx] of [
    [942, 9, 9],
    [1020, 23.8, 20],
    [1140, 33.6, 18],
    [1240, 16.2, 21.6],
    [1370, 3.6, 8.5]
  ])
    assert.ok(
      Math.abs(a(s).erbaSx - sx) < 1 && Math.abs(a(s).erbaDx - dx) < 1,
      `Eau Rouge: muri a ${s} m: ${a(s).erbaSx}, ${a(s).erbaDx}`
    );
  assert.equal(che(1020, 10), 'fuga', 'onde rosse e gialle');
  assert.equal(che(1240, 6), 'fuga', 'fascia verde');
  assert.equal(che(1240, -10), 'fuga', 'onde del Raidillon');
  assert.equal(che(1000, -8), 'erba', "prato tra la pista e l'uscita dei box");
  assert.equal(che(1000, -18), 'fuga', 'uscita dei box');
  assert.equal(che(890, 8), 'erba');
}
// Austin copiata dalla foto: strisce e stelle dove si guida come sull'asfalto, poi la ghiaia vera; ai box è cemento
{
  const pista = pistaDa('austin'),
    che = (s, d) => {
      const p = pista.punti[Math.round(s / pista.passo)],
        l = Math.sign(d) * (p.mezza + Math.abs(d));
      return fondo(pista, p.x + p.sx * l, p.z + p.sz * l, pista.punti.indexOf(p)).tipo;
    };
  assert.equal(che(4430, 12), 'fuga', 'strisce blu della curva 17');
  assert.equal(che(4350, 40), 'ghiaia', 'ghiaia dietro le strisce');
  assert.equal(che(1050, 35), 'ghiaia');
  assert.equal(che(1980, -23), 'ghiaia');
  assert.equal(che(3680, -5), 'erba');
  for (let s = 5270; s < 5500; s += 10) assert.notEqual(che(s, 15), 'ghiaia', 'cemento ai box a ' + s + ' m');
}
// Fuji copiata dalla foto: vie di fuga d'asfalto larghissime, poca ghiaia, erba all'interno; ai box niente erba
{
  const pista = pistaDa('fuji'),
    che = (s, d) => {
      const p = pista.punti[Math.round(s / pista.passo)],
        l = Math.sign(d) * (p.mezza + Math.abs(d));
      return fondo(pista, p.x + p.sx * l, p.z + p.sz * l, pista.punti.indexOf(p)).tipo;
    };
  assert.equal(che(1300, 25), 'fuga', 'asfalto fuori dalla 100R');
  assert.equal(che(2150, 15), 'fuga', 'asfalto fuori dalla 300R');
  assert.equal(che(530, 20), 'ghiaia', 'ghiaia della curva 1');
  assert.equal(che(1728, -35), 'ghiaia', 'ghiaia del tornante');
  assert.equal(che(3500, 19), 'ghiaia', "ghiaia dell'ultima curva");
  assert.equal(che(460, -10), 'erba');
  assert.equal(che(2690, -20), 'erba');
  for (let s = 4240; s < 4540; s += 10) assert.notEqual(che(s, -5), 'erba', 'corsia dei box a ' + s + ' m');
}
// Paul Ricard copiata dalla foto: strisce blu e rosse d'asfalto, ghiaia vera dove ci sono i segni del rastrello, prato fuori dai muri
{
  const pista = pistaDa('paulricard'),
    che = (s, d) => {
      const p = pista.punti[Math.round(s / pista.passo) % pista.punti.length],
        l = Math.sign(d) * (p.mezza + Math.abs(d));
      return fondo(pista, p.x + p.sx * l, p.z + p.sz * l, pista.punti.indexOf(p)).tipo;
    };
  for (const [s, d] of [
    [916, 20],
    [916, 35],
    [1426, 30],
    [1726, 12],
    [2776, 10],
    [4076, 30],
    [4426, 20],
    [606, 10]
  ])
    assert.equal(che(s, d), 'fuga', 'strisce o cemento a ' + s + ' m, ' + d);
  for (const [s, d] of [
    [1226, -7],
    [1316, -14],
    [1976, -16],
    [4796, 25],
    [5076, 15],
    [5276, 30]
  ])
    assert.equal(che(s, d), 'ghiaia', 'ghiaia a ' + s + ' m, ' + d);
  // si corre in senso orario, col Mistral dritto: dalla fine dell'École a Signes non gira mai
  const P = pista.punti,
    gradi = s => {
      const p = P[Math.round(s / pista.passo)];
      return (Math.atan2(p.tz, p.tx) * 180) / Math.PI;
    };
  for (let s = 1976; s < 3676; s += 50)
    assert.ok(Math.abs(gradi(s + 50) - gradi(s)) < 0.3, 'Mistral dritto a ' + s);
  let giro = 0;
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    giro += Math.asin(Math.max(-1, Math.min(1, p.tx * q.tz - p.tz * q.tx)));
  });
  assert.ok(Math.abs(giro - 2 * Math.PI) < 0.1, 'senso orario');
}
// Brands Hatch copiata dal laser: ghiaia nelle vasche, prato attorno, asfalto nella corsia dei box, senso orario
{
  const pista = pistaDa('brandshatch'),
    P = pista.punti,
    che = (s, d) => {
      const p = P[Math.round(s / pista.passo) % P.length],
        l = Math.sign(d) * (p.mezza + Math.abs(d));
      return fondo(pista, p.x + p.sx * l, p.z + p.sz * l, P.indexOf(p)).tipo;
    };
  for (const [s, d] of [
    [350, 15],
    [1330, -10],
    [2050, 15],
    [2420, 15],
    [2820, 15],
    [3040, -10],
    [3600, 8]
  ])
    assert.equal(che(s, d), 'ghiaia', 'Brands Hatch, ghiaia a ' + s + ' m, ' + d);
  for (const [s, d] of [
    [700, 5],
    [1100, -5],
    [1500, 5],
    [2600, 5],
    [3200, -4]
  ])
    assert.equal(che(s, d), 'erba', 'Brands Hatch, erba a ' + s + ' m, ' + d);
  let giro = 0;
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    giro += Math.asin(Math.max(-1, Math.min(1, p.tx * q.tz - p.tz * q.tx)));
  });
  assert.ok(Math.abs(giro - 2 * Math.PI) < 0.1, 'Brands Hatch in senso orario');
}
// Misano copiata dalla foto: ghiaia nelle vasche, asfalto alle vie di fuga e ai box (a sinistra), prato, senso orario
{
  const pista = pistaDa('misano'),
    P = pista.punti,
    che = (s, d) => {
      const p = P[Math.round(s / pista.passo) % P.length],
        l = Math.sign(d) * (p.mezza + Math.abs(d));
      return fondo(pista, p.x + p.sx * l, p.z + p.sz * l, P.indexOf(p)).tipo;
    };
  for (const [s, d, tipo] of [
    [2150, 30, 'ghiaia'],
    [3000, 30, 'ghiaia'],
    [3400, 10, 'ghiaia'],
    [1050, -15, 'ghiaia'],
    [1700, -20, 'ghiaia'],
    [330, 15, 'fuga'],
    [430, -15, 'fuga'],
    [3700, -5, 'fuga'],
    [60, 8, 'fuga'],
    [60, -4, 'erba'],
    [900, 5, 'erba'],
    [1500, -6, 'erba'],
    [2700, 5, 'erba']
  ])
    assert.equal(che(s, d), tipo, 'Misano, ' + tipo + ' a ' + s + ' m, ' + d);
  let giro = 0;
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    giro += Math.asin(Math.max(-1, Math.min(1, p.tx * q.tz - p.tz * q.tx)));
  });
  assert.ok(Math.abs(giro - 2 * Math.PI) < 0.1, 'Misano in senso orario');
}
// Magny-Cours copiata dalla foto: ghiaia nelle vasche, asfalto alle vie di fuga e ai box (a sinistra), prato, senso orario
{
  const pista = pistaDa('magnycours'),
    P = pista.punti,
    che = (s, d) => {
      const p = P[Math.round(s / pista.passo) % P.length],
        l = Math.sign(d) * (p.mezza + Math.abs(d));
      return fondo(pista, p.x + p.sx * l, p.z + p.sz * l, P.indexOf(p)).tipo;
    };
  for (const [s, d, tipo] of [
    [470, -20, 'ghiaia'],
    [950, 20, 'ghiaia'],
    [1490, 15, 'ghiaia'],
    [2520, -10, 'ghiaia'],
    [3540, 15, 'ghiaia'],
    [3660, 10, 'ghiaia'],
    [4290, 10, 'ghiaia'],
    [800, 8, 'fuga'],
    [2420, 15, 'fuga'],
    [2690, -10, 'fuga'],
    [3460, -10, 'fuga'],
    [100, 10, 'fuga'],
    [800, -8, 'erba'],
    [1700, 8, 'erba'],
    [2700, 10, 'erba'],
    [4050, -10, 'erba']
  ])
    assert.equal(che(s, d), tipo, 'Magny-Cours, ' + tipo + ' a ' + s + ' m, ' + d);
  let giro = 0;
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    giro += Math.asin(Math.max(-1, Math.min(1, p.tx * q.tz - p.tz * q.tx)));
  });
  assert.ok(Math.abs(giro - 2 * Math.PI) < 0.1, 'Magny-Cours in senso orario');
}
// Bahrain copiata dalla foto dal satellite: asfalto e vernice color sabbia quasi dappertutto, ghiaia all'uscita della curva 4, prato
// attorno alle prime curve; ai box niente erba
{
  const pista = pistaDa('bahrain'),
    che = (s, d) => {
      const p = pista.punti[Math.round(s / pista.passo) % pista.punti.length],
        l = Math.sign(d) * (p.mezza + Math.abs(d));
      return fondo(pista, p.x + p.sx * l, p.z + p.sz * l, pista.punti.indexOf(p)).tipo;
    };
  assert.equal(che(1000, 8), 'fuga', 'asfalto fuori dalla curva 3');
  assert.equal(che(2060, 20), 'fuga', 'il murale turchese');
  assert.equal(che(3520, -30), 'fuga', 'asfalto fuori dalla curva 11');
  assert.equal(che(4600, -3), 'fuga', 'vernice color sabbia');
  assert.equal(che(1684, 10), 'ghiaia', 'ghiaia della curva 4');
  assert.equal(che(120, 3), 'erba', "la fascia verde del rettilineo d'arrivo");
  for (let s = 5200; s < 5400; s += 10) assert.notEqual(che(s, -5), 'erba', 'corsia dei box a ' + s + ' m');
}
const T = pistaDa('monaco').punti;
assert.equal(T[852].chiuso, 1);
for (let i = 0; i < T.length; i++)
  assert.ok(Math.abs(T[(i + 1) % T.length].chiuso - T[i].chiuso) < 0.2, 'senza salti');
// il traguardo dov'è davvero: metri da lì a dove comincia la prima curva (il primo cartello è 200 m prima)
for (const [id, prima] of Object.entries({
  spa: 240,
  suzuka: 346,
  canada: 240,
  nurburgring: 366,
  silverstone: 252,
  monaco: 158
})) {
  const s = pistaDa(id).frenate[0].i * pistaDa(id).passo;
  assert.ok(Math.abs(s - prima) < 25, `${id}: prima frenata a ${s.toFixed(0)} m dal traguardo`);
}
// le curve non si accorciano: ogni giro è lungo come quello vero (Monaco era 123 m più corta) e la S dopo il tunnel di
// Monaco c'è: sinistra, poi destra
for (const { id, km } of PISTE.slice(1))
  assert.ok(Math.abs(pistaDa(id).lunghezza / (km * 1000) - 1) < 0.012, id + ': giro lungo come quello vero');
const esse = T.filter(p => p.s > 2040 && p.s < 2170).map(p => p.curva);
const sinistra = esse.indexOf(Math.max(...esse)),
  destra = esse.indexOf(Math.min(...esse));
assert.ok(esse[sinistra] > 1 / 40 && esse[destra] < -1 / 40 && sinistra < destra, 'la S dopo il tunnel');
console.log('Binotto GT, erba ghiaia e vie di fuga: ok');
