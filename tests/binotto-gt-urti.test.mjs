// Binotto GT, urti della fisica nuova (anteprima/_prova-gt-urti.js; docs/binotto-gt.md, «Fisica da pista»): conta dove si
// viene toccati. In curva un tocco lieve dietro fa scivolare, uno forte gira l'auto; contro il muro si struscia o ci si
// ferma secondo l'angolo; nessun urto dà velocità dal nulla.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { VEICOLI } from '../public/binotto-gt/veicoli.js';
import { LARGHEZZA } from '../public/binotto-gt/pista.js';
const radice = new URL('../', import.meta.url).href;
registerHooks({
  resolve(s, contesto, dopo) {
    if (s.startsWith('/_prova-')) s = radice + 'anteprima' + s;
    else if (s.startsWith('/binotto-gt/')) s = radice + 'public' + s;
    return dopo(s, contesto);
  }
});
const F = await import('/_prova-gt-fisica.js'),
  { urtaMuri, urtaAuto } = await import('/_prova-gt-urti.js'),
  { creaRivali } = await import('/_prova-gt-rivali.js'),
  B = await import('/_prova-gt-botti.js'),
  { sciaDa } = await import('/_prova-gt-scia.js'),
  { controllo, messaggio, comandiDa } = await import('/_prova-gt-pad.js'),
  { REGISTRATI } = await import('/_prova-gt-registrati.js');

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

// un'auto tocca chi gioca in quel punto: quanto va di traverso senza che il guidatore reagisca
function tocca(come, forza, sterzo) {
  const pista = dritta(1e6),
    a = nuova(0, 1000, 0, 33);
  a.indice = 500;
  const c = { sterzo, gas: 0.45, freno: 0, cambioAMano: true, aiuti: { abs: true, trazione: 1 } };
  for (let i = 0; i < 300; i++) F.passo(a, c, fondo);
  const q = creaRivali(pista, fondo, VEICOLI.gt).tocca(a, come, forza);
  let traverso = 0,
    botta = null;
  for (let i = 0; i < 600; i++) {
    F.passo(a, c, fondo);
    if (i < 90) F.passo(q, { ...c, cambioAMano: false }, fondo);
    const prima = energia(a) + energia(q),
      b = urtaAuto(a, q);
    if (b) assert.ok(energia(a) + energia(q) <= prima + 1, 'un urto non dà velocità dal nulla');
    if (b && (!botta || b.forza > botta.forza)) botta = b;
    traverso = Math.max(traverso, a.traverso * 57.3);
  }
  return { traverso, botta };
}
{
  // curva a sinistra, colpita dietro dall'interno: il posteriore parte in proporzione
  const [lieve, medio, forte] = [0.8, 1.6, 6].map(f => tocca('dietroSx', f, 0.5));
  assert.ok(lieve.botta.avanti < -0.4 && lieve.botta.lato > 0.8, 'dietro a sinistra');
  assert.ok(medio.traverso > 11 && medio.traverso < 30, 'tocco: si scompone ma torna ' + medio.traverso);
  assert.ok(lieve.traverso < medio.traverso && forte.traverso > 80, 'più forte, più scivola');
  // lo stesso colpo in dritto, dall'altra parte o in coda conta molto meno
  for (const [come, sterzo] of [
    ['dietroSx', 0],
    ['dietroDx', 0.5],
    ['tampona', 0.5],
    ['fianco', 0.5]
  ])
    assert.ok(tocca(come, 1.6, sterzo).traverso < medio.traverso * 0.7, come + ' ' + sterzo);
}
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
{
  // chi guida da solo, toccato, resta un secondo senza l'aiuto contro il testacoda e poi lo ritrova
  const a = nuova(0, 1000, 0, 33),
    R = creaRivali(dritta(1e6), fondo, VEICOLI.gt, () => 1),
    c = { sterzo: 0, gas: 0.4, freno: 0, aiuti: { abs: true, trazione: 1 } };
  a.indice = 500;
  R.tocca(a, 'fianco', 2);
  const q = R.auto[0],
    gira = secondi => {
      for (let i = 0; i < secondi * 240; i++) (F.passo(a, c, fondo), R.passo(a, c, () => (colpi += 1)));
    };
  let colpi = 0;
  assert.equal(q.guida.stabile, 0.8);
  gira(0.1);
  assert.ok(colpi > 0, 'si toccano');
  a.x -= 40; // lontani: niente altri contatti
  gira(0.8);
  assert.equal(q.guida.stabile, 0, 'toccata, resta senza aiuto');
  gira(0.8);
  assert.equal(q.guida.stabile, 0.8, 'e poi lo ritrova');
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
      for (const [nome, forte] of B.strati(tipo, f))
        assert.ok(REGISTRATI[nome]?.length > 1 && forte < 3, nome);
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
// il pilota delle altre auto: un giro di Spa pulito, e l'Eau Rouge fatta forte (sua richiesta: usciva troppo piano)
{
  const { creaPilota, traiettoria } = await import('/_prova-gt-pilota.js'),
    { pistaDa } = await import('/binotto-gt/circuiti.js'),
    { fondo: sotto } = await import('/binotto-gt/pista.js'),
    pista = pistaDa('spa'),
    { e, verso } = traiettoria(pista),
    guida = creaPilota(pista),
    i = Math.round(520 / pista.passo),
    p = pista.punti[i],
    a = F.nuovaAuto(p.x + p.sx * e[i], p.z + p.sz * e[i], verso[i], VEICOLI.gt);
  Object.assign(a, { indice: i, u: 50, marcia: 4 });
  Object.assign(a.guida, { contro: 1, stabile: 0.8, limite: 1 });
  for (const w of a.ruote) w.giro = 50 / a.def.raggio;
  let lenta = 999,
    svelta = 0,
    fuori = 0;
  for (let k = 0; k < 240 * 45 && pista.punti[a.indice].s < 2300; k++) {
    F.passo(a, { ...guida(a), aiuti: { abs: true, trazione: 2 } }, (x, z, da) => sotto(pista, x, z, da));
    assert.ok(!urtaMuri(pista, a), 'il pilota tocca un muro');
    const s = pista.punti[a.indice].s;
    if (s > 950 && s < 1250) lenta = Math.min(lenta, a.u * 3.6);
    if (s > 1500) svelta = Math.max(svelta, a.u * 3.6);
    if (a.ruote.some(w => w.fondo === 'erba' || w.fondo === 'ghiaia')) fuori++;
  }
  assert.ok(lenta > 190, 'Eau Rouge a ' + lenta);
  assert.ok(svelta > 250 && svelta < 268, 'Kemmel a ' + svelta);
  assert.equal(fuori, 0, 'resta in pista');
}
// il Karussell: la strada inclinata schiaccia l'auto e la fa girare; in piano, alla stessa velocità, si finisce fuori
{
  const { creaPilota, traiettoria } = await import('/_prova-gt-pilota.js'),
    { pistaDa } = await import('/binotto-gt/circuiti.js'),
    { fondo: sotto } = await import('/binotto-gt/pista.js'),
    pista = pistaDa('nordschleife'),
    { e, verso } = traiettoria(pista),
    guida = creaPilota(pista, () => 1, null),
    i = pista.punti.findIndex(q => q.banca?.lastre) - 150,
    p = pista.punti[i];
  const gira = piatta => {
    const a = F.nuovaAuto(p.x + p.sx * e[i], p.z + p.sz * e[i], verso[i], VEICOLI.gt);
    Object.assign(a, { indice: i, u: 25, marcia: 3 });
    Object.assign(a.guida, { contro: 1, stabile: 0.8, limite: 1 });
    for (const w of a.ruote) w.giro = 25 / a.def.raggio;
    let peso = 0,
      muri = 0,
      cemento = 0;
    for (let k = 0; k < 240 * 25 && pista.punti[a.indice].s < p.s + 520; k++) {
      F.passo(a, { ...guida(a), aiuti: { abs: true, trazione: 2 } }, (x, z, da) => {
        const f = sotto(pista, x, z, da);
        return piatta ? { ...f, lato: 0 } : f;
      });
      if (urtaMuri(pista, a)) muri++;
      if (a.ruote.some(w => w.fondo === 'cemento')) cemento += F.PASSO;
      if (pista.punti[a.indice].banca)
        peso = Math.max(peso, a.ruote.reduce((t, w) => t + w.carico, 0) / (a.def.massa * 9.81));
    }
    return { peso, muri, cemento };
  };
  const vera = gira(false),
    piana = gira(true);
  assert.ok(vera.muri === 0 && vera.cemento > 3 && vera.peso > 1.2, 'Karussell ' + JSON.stringify(vera));
  assert.ok(piana.muri > 0, 'in piano non ci starebbe');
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
  const { cuciCordolo, pesi, DENTI } = await import('/_prova-gt-cordolo.js'),
    colpo = [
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
console.log('PASS Binotto GT, urti nuovi: conta dove si tocca, in curva il dietro parte, muri e suoni.');
