// Binotto GT, urti della fisica nuova (public/binotto-gt/urti-pista.js; docs/binotto-gt.md, «Fisica da pista»): conta dove si
// viene toccati, contro il muro si struscia o ci si ferma secondo l'angolo, nessun urto dà velocità dal nulla. E poi il
// muretto dei box, gli urti raccontati da un altro telefono, cordoli, suoni, scia, vibrazione e regolazioni.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { VEICOLI } from '../public/binotto-gt/veicoli.js';
import { LARGHEZZA, fondo as sotto, localizza } from '../public/binotto-gt/pista.js';
import { PISTE, pistaDa } from '../public/binotto-gt/circuiti.js';
import * as F from '../public/binotto-gt/fisica-pista.js';
import { urtaMuri, urtaAuto, riceviUrto } from '../public/binotto-gt/urti-pista.js';
import * as B from '../public/binotto-gt/botti.js';
import { cuciCordolo, pesi, DENTI } from '../public/binotto-gt/cordolo-suono.js';
import { sciaDa, preparaScia } from '../public/binotto-gt/scia.js';
import { controllo, messaggio, comandiDa } from '../public/binotto-gt/pad.js';
import { QUANTE } from '../public/binotto-gt/registrazioni.js';
import { creaAuto, defDi, eNuova } from '../public/binotto-gt/fisiche.js';

const fondo = () => ({ tipo: 'asfalto', presa: 1, rotola: 0.012, i: -1 });
const dritta = largo => ({
  id: 'prova',
  passo: 2,
  lunghezza: 4000,
  punti: Array.from({ length: 2000 }, (_, i) => ({
    x: 0,
    y: 0,
    z: i * 2,
    s: i * 2,
    tx: 0,
    tz: 1,
    sx: 1,
    sz: 0,
    mezza: 6,
    erbaSx: largo,
    erbaDx: largo
  }))
});
function nuova(x, z, h, u) {
  const a = Object.assign(F.nuovaAuto(x, z, h, VEICOLI.gt), { u, y: 0, marcia: u > 40 ? 5 : 3 });
  for (const w of a.ruote) w.giro = u / a.def.raggio;
  return a;
}
const energia = a => (a.def.massa * (a.u ** 2 + a.v ** 2) + a.def.inerzia * a.r ** 2) / 2;

{
  // di fianco in mezzo si sposta senza girare; sull'angolo dietro gira, e davanti gira dall'altra parte
  const colpita = z => {
    const a = nuova(0, 0, 0, 0),
      b = nuova(3.2, z, -Math.PI / 2, 5); // di muso contro la fiancata sinistra
    b.x = a.def.sagoma.largo / 2 + b.def.sagoma.davanti - 0.02;
    assert.ok(urtaAuto(a, b));
    return a;
  };
  assert.ok(Math.abs(colpita(0).r) < 0.1);
  assert.ok(colpita(-1.6).r > 0.5 && colpita(1.6).r < -0.5);
}
function muro(gradi, kmh) {
  const pista = dritta(10),
    a = nuova(LARGHEZZA / 2 + 3, 1500, gradi / 57.3, kmh / 3.6);
  a.indice = 750;
  let botta = null,
    gira = 0;
  for (let i = 0; i < 480; i++) {
    F.passo(a, { sterzo: 0, gas: 0, freno: 0, aiuti: { abs: true, trazione: 1 } }, fondo);
    const prima = energia(a),
      b = urtaMuri(pista, a);
    if (b) assert.ok(energia(a) <= prima + 1);
    if (b && (!botta || b.forza > botta.forza)) botta = b;
    if (botta) gira = Math.max(gira, Math.abs(a.r));
    assert.ok(a.x < LARGHEZZA / 2 + 10.2, 'non passa il muro');
  }
  return { a, botta, gira, resta: (Math.hypot(a.u, a.v) * 3.6) / kmh };
}
{
  const sfiora = muro(5, 200),
    spigolo = muro(45, 100),
    pieno = muro(90, 150);
  assert.ok(sfiora.resta > 0.8 && sfiora.botta.striscia > 40, 'di striscio si continua');
  assert.ok(spigolo.gira > 2, 'di spigolo si gira');
  assert.ok(pieno.resta < 0.2 && pieno.gira < 0.3 && pieno.botta.avanti > 0.9, 'di muso ci si ferma dritti');
}
// i suoni: più forte il colpo, più registrazioni insieme; contro le gomme la lamiera resta cupa; il raschio non ha buchi
{
  const nomi = (tipo, f) => B.strati(tipo, f).map(x => x[0]);
  for (const tipo of ['auto', 'muro', 'gomme'])
    for (const f of [0.5, 1.5, 5, 14, 40])
      for (const [nome, forte] of B.strati(tipo, f)) assert.ok(QUANTE[nome] > 1 && forte < 3, nome);
  assert.ok(!nomi('auto', 1).includes('scontro') && nomi('auto', 14).includes('scontro'));
  assert.ok(B.strati('gomme', 10).every(x => x[3] < 2300));
  const finto = [1, 2].map(k =>
      Float32Array.from({ length: 48000 }, (_, i) => Math.sin(i * i * k) * Math.exp(-i / 9000))
    ),
    d = B.cuciRaschio(finto, 48000);
  assert.ok(d.every(x => Math.abs(x) <= 0.55));
  for (let i = 0; i < d.length; i += 4800)
    assert.ok(d.slice(i, i + 4800).reduce((t, x) => t + x * x, 0) / 4800 > 0.001, 'raschio continuo');
}
// i cordoli in rilievo: salirci carica la ruota, scenderci la scarica; a zero si torna piatti e l'auto non si gira da sola
{
  const corre = (alto, quanto) => {
    const a = nuova(0, 0, 0, 40);
    a.guida.cordoli = quanto;
    let su = 0,
      giu = 9;
    for (let k = 0; k < 240; k++) {
      F.passo(a, { sterzo: 0, gas: 0.3, freno: 0, aiuti: { abs: true, trazione: 1 } }, (x, z) =>
        x > a.x && z > 20
          ? { tipo: 'cordolo', presa: 0.92, rotola: 0.02, i: -1, alto: alto * Math.min(1, (z - 20) / 2) }
          : { tipo: 'asfalto', presa: 1, rotola: 0.012, i: -1 }
      );
      const peso = a.ruote[0].carico / ((a.def.massa * 9.81) / 4);
      ((su = Math.max(su, peso)), (giu = Math.min(giu, peso)));
    }
    return { su, giu, gira: a.traverso };
  };
  const sale = corre(0.05, 1),
    scende = corre(-0.05, 1),
    piatto = corre(0.05, 0);
  assert.ok(sale.su > 1.6 && scende.giu < 0.6, JSON.stringify([sale, scende]));
  assert.ok(piatto.su < 1.3 && piatto.giu > 0.8, JSON.stringify(piatto));
  assert.ok(sale.gira < 0.05 && scende.gira < 0.05, 'dritti non ci si gira');
}
// il suono dei cordoli: più si va forte più i colpi sono fitti, e passando da un giro all'altro il volume non cala
{
  const colpo = [
      Float32Array.from({ length: 60 }, (_, i) => 1 - i / 60),
      Float32Array.from({ length: 60 }, () => 0.5)
    ],
    hz = 24000;
  for (const vel of [9, 18]) {
    const d = cuciCordolo(colpo, hz, vel),
      attesi = Math.round((d.length / hz) * (vel / DENTI));
    let colpi = 0;
    for (let k = 1; k < d.length; k++) if (d[k] > 0.02 && d[k - 1] <= 0.02) colpi++;
    assert.ok(Math.abs(colpi - attesi) <= 2, `${colpi} colpi invece di ${attesi} a ${vel} m/s`);
  }
  for (let vel = 2; vel < 80; vel += 3)
    assert.ok(Math.abs(pesi(vel).reduce((t, p) => t + p.forte ** 2, 0) - 1) < 1e-6, 'volume a ' + vel);
}
// la scia: piena in coda, meno da lontano e di lato, niente davanti; a parità di gas si va più forte
{
  const pista = dritta(1e6),
    davanti = nuova(0, 1000, 0, 60),
    dietro = (z, x = 0) =>
      sciaDa(pista, Object.assign(nuova(x, z, 0, 60), { indice: Math.round(z / 2) }), davanti);
  davanti.indice = 500;
  assert.ok(dietro(991) > 0.95 && dietro(970) > 0.4 && dietro(970) < 0.8 && dietro(945) === 0);
  // graduale: mai uno scalino tra un metro e il successivo
  for (let z = 940; z < 992; z++)
    assert.ok(dietro(z + 1) - dietro(z) >= 0 && dietro(z + 1) - dietro(z) < 0.05, 'scalino a ' + z);
  assert.ok(dietro(990, 3) < 0.05, 'di lato si esce');
  assert.equal(dietro(1010), 0, 'chi sta davanti non ne prende');
  const corre = scia => {
    const a = nuova(0, 0, 0, 55);
    a.marcia = 5;
    for (let i = 0; i < 240 * 8; i++) {
      a.scia = scia;
      F.passo(a, { sterzo: 0, gas: 1, freno: 0, aiuti: { abs: true, trazione: 2 } }, fondo);
    }
    return a.u * 3.6;
  };
  const guadagna = corre(1) - corre(0);
  assert.ok(guadagna > 12 && guadagna < 40, 'scia ' + guadagna);
}
// la vibrazione del DualSense: messaggi via cavo e via Bluetooth (con la somma di controllo), e i tasti letti da lì
{
  assert.equal(controllo([...'123456789'].map(c => c.charCodeAt(0))), 0xcbf43926);
  const cavo = messaggio(1, 0.5, { radio: false, edge: true, lungo: 63 });
  assert.ok(cavo.id === 2 && cavo.dati.length === 63);
  assert.deepEqual([cavo.dati[0], cavo.dati[2], cavo.dati[3], cavo.dati[38]], [2, 128, 255, 4]);
  const radio = messaggio(1, 0, { radio: true, edge: false }).dati;
  assert.ok(radio.length === 77 && radio[0] === 2 && radio[1] === 3 && radio[4] === 255);
  assert.equal(
    new DataView(radio.buffer).getUint32(73, true),
    controllo([0xa2, 0x31, ...radio.subarray(0, 73)])
  );
  const letti = new Uint8Array(77).fill(0);
  letti.set([0, 255, 127, 127, 127, 0, 255, 0, 0x20 | 8, 0x20, 0]);
  const p = comandiDa(new DataView(letti.buffer));
  assert.ok(p.axes[0] === 1 && p.buttons[7].value === 1 && p.buttons[0].pressed && p.buttons[9].pressed);
  assert.ok(![12, 13, 14, 15].some(i => p.buttons[i].pressed), 'croce ferma');
}
// la GT e le hypercar hanno la fisica nuova, e chi la vede da un altro telefono usa gli stessi numeri
assert.deepEqual(Object.keys(VEICOLI).filter(eNuova), ['gt', 'f499', 'valkyrie', 'toyota', 'genesis']);
assert.equal(defDi('gt').sterzoMax, creaAuto('gt', 0, 0, 0).def.sterzoMax);
assert.deepEqual(defDi('muscle'), VEICOLI.muscle);
// in corsa: la spinta raccontata da un altro telefono scompone l'auto come se l'urto fosse successo qui
{
  const mette = () => [nuova(0, 0, 0, 30), nuova(1.75, -2.5, -0.25, 34)],
    [a, b] = mette(),
    prima = { ...b };
  assert.ok(urtaAuto(a, b), 'si toccano');
  const s = Math.sin(b.h),
    c = Math.cos(b.h),
    du = b.u - prima.u,
    dv = b.v - prima.v,
    lontana = mette()[1],
    botta = riceviUrto(lontana, { x: s * du + c * dv, z: c * du - s * dv, r: b.r - prima.r }, a);
  for (const k of ['u', 'v', 'r']) assert.ok(Math.abs(lontana[k] - b[k]) < 1e-9, k);
  b.ruote.forEach((w, i) => assert.ok(Math.abs(w.scossa - lontana.ruote[i].scossa) < 1e-9));
  assert.ok(botta.forza > 0.5 && Math.abs(botta.lato) <= 1);
}
// il muretto dei box ferma dalle due parti e non si attraversa; le registrazioni ci sono tutte
{
  const con = PISTE.map(p => pistaDa(p.id)).filter(p => p.muretto);
  assert.ok(con.length);
  for (const pista of con)
    for (const daPista of [1, -1]) {
      const P = pista.punti.filter(p => p.muretto?.largo === 1),
        p = P[P.length >> 1],
        { lato, da, a: fino } = p.muretto,
        dove = lato * (p.mezza + (daPista > 0 ? da - 1.5 : fino + 1.5)),
        q = nuova(p.x + p.sx * dove, p.z + p.sz * dove, Math.atan2(p.tx, p.tz) + 0.25 * lato * daPista, 25);
      q.indice = pista.punti.indexOf(p);
      let botta = null;
      for (let i = 0; i < 120; i++) {
        F.passo(q, { sterzo: 0, gas: 0, freno: 0, aiuti: { abs: true, trazione: 1 } }, (x, z, k) =>
          sotto(pista, x, z, k)
        );
        botta = urtaMuri(pista, q) || botta;
        // (il muretto lì accanto: a Misano gira con l'ultima curva)
        const l = localizza(pista, q.x, q.z, q.indice),
          m = l.p.muretto;
        assert.ok(
          !m || Math.sign((m.da + m.a) / 2 - (l.lat * lato - l.p.mezza)) === daPista,
          pista.id + ': attraversa il muretto'
        );
      }
      assert.equal(botta?.tipo, 'muro', pista.id + ' muretto');
    }
  for (const [nome, n] of Object.entries(QUANTE))
    for (let i = 1; i <= n; i++)
      assert.ok(
        existsSync(new URL(`../public/binotto-gt/suoni/${nome}-${i}.mp3`, import.meta.url)),
        nome + i
      );
}
// la traiettoria per la scia si fa a pezzi e finisce
{
  let volte = 0;
  while (!preparaScia(pistaDa('autodromo'), 2)) assert.ok(++volte < 5000);
}
// auto diverse (ognuno la sua, 1° gennaio 2027): l'altra è solo posizione, velocità e numeri del suo veicolo. Il furgone
// di traverso ferma la Ferrari più di quanto la Ferrari sposti il furgone, e niente numeri rotti nelle due direzioni
{
  const { creaAuto, defDi, eNuova } = await import('../public/binotto-gt/fisiche.js');
  const { contatto, nelMondo: mondo } = await import('../public/binotto-gt/contatti.js');
  for (const [mio, suo] of [
    ['f499', 'furgone'],
    ['furgone', 'f499'],
    ['gt', 'f499'],
    ['valkyrie', 'f499'],
    ['furgone', 'valkyrie'],
    ['toyota', 'f499'],
    ['genesis', 'valkyrie'],
    ['utilitaria', 'muscle']
  ]) {
    const mia = creaAuto(mio, 0, 0, 0),
      altra = mondo({ x: 0.3, z: 2.5, h: Math.PI / 2, u: 0, v: 0, r: 0, def: defDi(suo) });
    mia.u = 15;
    let forza;
    if (eNuova(mio)) {
      forza = urtaAuto(mia, altra)?.forza;
      mondo(altra);
    } else forza = contatto(mondo(mia), altra);
    assert.ok(forza > 5, mio + ' contro ' + suo + ': ' + forza);
    assert.ok(
      [mia.x, mia.z, mia.vx ?? mia.u, mia.r, altra.x, altra.z, altra.vx, altra.r].every(Number.isFinite)
    );
    if (suo === 'furgone')
      assert.ok(15 - mia.u > Math.hypot(altra.vx, altra.vz), 'il più pesante si sposta meno');
  }
}
console.log(
  'PASS Binotto GT, urti nuovi: conta dove si tocca, muri e muretto, urti in corsa, suoni, scia e pad.'
);
