// Binotto GT, movimento regolare (docs/binotto-gt.md): a ogni frequenza dello schermo il mondo avanza a passi uguali.
import assert from 'node:assert/strict';
import { creaMezzo, creaRiposo, creaRitmo } from '../public/binotto-gt/ritmo.js';
import { creaNitidezza } from '../public/nitidezza.js';
import { pistaDa, tieniPiste } from '../public/binotto-gt/circuiti.js';

const PASSO = 1 / 240,
  VEL = 70;
for (const [hz, voluti] of [
  [60, 60],
  [90, 90],
  [120, 60],
  [144, 72],
  [165, 82.5]
]) {
  const ritmo = creaRitmo(),
    mezzo = creaMezzo(),
    auto = { x: 0, z: 0, h: 0, pitch: 0, roll: 0 };
  let resto = 0,
    prima = 1000,
    visto = null;
  const passi = [];
  for (let i = 1; i <= hz * 4; i++) {
    const ora = 1000 + (i * 1000) / hz;
    if (!ritmo(ora)) continue;
    resto += (ora - prima) / 1000;
    prima = ora;
    while (resto >= PASSO) {
      mezzo.segna(auto);
      auto.z += VEL * PASSO;
      resto -= PASSO;
    }
    const vera = auto.z;
    mezzo.sposta(auto, resto / PASSO);
    if (visto !== null && i > hz) passi.push(auto.z - visto);
    visto = auto.z;
    mezzo.rimetti(auto);
    assert.equal(auto.z, vera, 'la fisica ritrova i suoi valori');
  }
  assert.ok(Math.abs(passi.length / 3 - voluti) < 1.5, `${hz} Hz: ${passi.length / 3} fotogrammi al secondo`);
  assert.ok(Math.max(...passi) - Math.min(...passi) < 1e-6, `${hz} Hz: passi uguali`);
}

// spostata di colpo (rimessa in pista) o auto nuova: si disegna dov'è, senza scivolarci
{
  const mezzo = creaMezzo(),
    auto = { x: 0, z: 0, h: 0, pitch: 0, roll: 0 };
  mezzo.segna(auto);
  auto.z = 80;
  mezzo.sposta(auto, 0.5);
  assert.equal(auto.z, 80);
  mezzo.rimetti(auto);
  const altra = { x: 1, z: 0.5, h: 1, pitch: 0, roll: 0 };
  mezzo.sposta(altra, 0.5);
  assert.equal(altra.x, 1);
}
// menu e pausa: 30 disegni al secondo mentre si tocca, 4 da fermi, 30 se qualcosa si muove da sé; in gioco tutti
for (const hz of [60, 72, 90]) {
  const conta = (riposa, vivo, tocca) => {
    const riposo = creaRiposo();
    let n = 0;
    for (let i = 1; i <= hz * 4; i++) {
      const ora = 10000 + (i * 1000) / hz;
      if (tocca) riposo.tocca(ora);
      if (riposo.disegna(ora, riposa, vivo)) n++;
    }
    return n / 4;
  };
  assert.equal(conta(false, false, false), hz, `${hz} Hz: in gioco si disegna sempre`);
  assert.ok(conta(true, false, false) <= 4.5 && conta(true, false, false) >= 3, `${hz} Hz: fermo`);
  for (const [vivo, tocca] of [
    [true, false],
    [false, true]
  ]) {
    const n = conta(true, vivo, tocca);
    assert.ok(n >= 29 && n <= 36.5, `${hz} Hz: ${n} al secondo quando si muove qualcosa`);
  }
}
{
  const riposo = creaRiposo();
  assert.ok(riposo.disegna(5000, true, false));
  assert.ok(!riposo.disegna(5016, true, false));
  riposo.rifai(); // tela svuotata: non si aspetta
  assert.ok(riposo.disegna(5033, true, false));
  assert.ok(!riposo.disegna(5050, true, false));
  assert.ok(!riposo.disegna(5200, true, false));
  // si riprende a giocare: il tempo saltato in pausa non diventa strada
  assert.ok(riposo.disegna(5216, false, false));
  assert.equal(riposo.daQuando(5033, false), 5200);
  assert.equal(riposo.daQuando(5216, false), 5216);
}

// nitidezza automatica: un computer finto che ci mette «fisso» millisecondi più «video» per la quantità di punti, a 60 Hz
{
  const guida = (fisso, video, secondi, massimo = 1.5) => {
    const n = creaNitidezza();
    n.tetto(massimo);
    let ora = 1000,
      cambi = 0;
    while (ora < 1000 + secondi * 1000) {
      const costa = fisso + video * (n.punti / massimo) ** 2,
        dt = Math.max(1, Math.ceil(costa / 16.67)) * 16.67;
      ora += dt;
      if (n.guarda(dt, ora)) cambi++;
    }
    return { punti: n.punti, cambi, n, ora };
  };
  assert.deepEqual([guida(2, 8, 60).punti, guida(2, 8, 60).cambi], [1.5, 0], 'chi ce la fa vede come prima');
  const fatica = guida(2, 19, 60);
  assert.ok(fatica.punti < 1.5 && fatica.punti >= 0.9, 'la scheda video fatica: meno punti');
  const lungo = guida(2, 19, 600);
  assert.ok(lungo.cambi <= 14, `in dieci minuti non va su e giù (${lungo.cambi} cambi)`);
  assert.ok(guida(2, 200, 60, 1).punti >= 0.75, 'mai sotto 0,75');
  const altro = guida(40, 1, 30);
  assert.equal(altro.punti, 1.5, 'se il limite non è la scheda video resta nitido');
  const fermo = guida(40, 1, 600);
  assert.ok(fermo.cambi <= 8, `e dopo due prove smette (${fermo.cambi} cambi)`);
  // ... ma se poi è la scheda video a non farcela, i fotogrammi si allungano e si riprova
  let { ora: dopo } = fermo;
  for (let i = 0; i < 400; i++) fermo.n.guarda(70 * (fermo.n.punti / 1.5) ** 2, (dopo += 70));
  assert.ok(fermo.n.punti < 1.5, 'se peggiora si riprova');
  fatica.n.tetto(2); // dettaglio nuovo: si riparte dal suo tetto
  assert.equal(fatica.n.punti, 2);
  // un blocco non conta
  const n = creaNitidezza();
  n.tetto(1.5);
  for (let i = 1; i < 40; i++) assert.ok(!n.guarda(400, i * 400));
}
// la stessa regola nella Lobby 3D: chi sta fermo va a 30, chi si muove a 60. Passando dall'uno all'altro i tempi lunghi del riposo
// non sembrano fatica, e chi fatica davvero scende anche se si ferma ogni tanto
{
  const lobby = costa => {
    const n = creaNitidezza();
    n.tetto(1.5);
    let ora = 1000,
      minimo = 1.5;
    while (ora < 91000) {
      const voluto = ora % 9000 < 3000 ? 1000 / 30 : 1000 / 60, // tre secondi fermo, sei in giro
        dt = Math.max(voluto, Math.ceil(costa(n.punti) / 16.67) * 16.67);
      ora += dt;
      n.guarda(dt, ora, voluto);
      minimo = Math.min(minimo, n.punti);
    }
    return minimo;
  };
  assert.equal(
    lobby(() => 9),
    1.5,
    'fermarsi non abbassa la nitidezza'
  );
  assert.ok(
    lobby(p => 2 + 19 * (p / 1.5) ** 2) < 1.5,
    'la scheda video fatica: meno punti anche nella Lobby'
  );
}

// cambiando pista restano in memoria solo quelle chieste
{
  const a = pistaDa('autodromo'),
    b = pistaDa('monza');
  tieniPiste(['monza']);
  assert.equal(pistaDa('monza'), b, 'quella di adesso resta la stessa');
  assert.notEqual(pistaDa('autodromo'), a, "l'altra è stata lasciata andare");
}
console.log('Binotto GT, movimento regolare: a posto');
