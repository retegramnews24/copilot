// Poker della sala segreta (docs/poker.md): regole (public/poker-rules.js: valore delle mani, piatti, mosse), torneo
// (public/poker-torneo.js) e server (server/club/club-poker.js): iscrizioni coi BTN e quota resa a chi si alza, «Pronto»,
// bui, carte coperte solo a chi le ha, una mano intera fino allo showdown, tempo scaduto, assente, all-in coi piatti
// laterali, rientro, fine del torneo col premio, e tante mosse a caso senza che il tavolo si blocchi o perda fiches.
import assert from 'node:assert/strict';
import {
  valuta,
  piatti,
  mosse,
  bui,
  START,
  TURNO,
  PAUSA,
  LIVELLO,
  RIENTRO,
  FINE_TORNEO,
  nuovoMazzo
} from '../public/poker-rules.js';
import { nuovoTorneo, azione, tempo } from '../public/poker-torneo.js';
import { pokerMessage, readPoker, POKER_KEY } from '../server/club/club-poker.js';
import { readWallet } from '../server/club/club-wallet.js';

// Sempre lo stesso caso (13 dicembre 2026, rilascio 1.1.5): il server mescola il mazzo con Math.random, e circa una
// volta su 15 la mano col giocatore assente andava in modo diverso; nella mano «tutti dentro» Bruno vinceva col suo K-Q
// e la prova cadeva (356 fiches ad Anna invece di 400), senza nessun guasto nel gioco. Con un seme fisso ogni giro
// della prova è uguale.
let semeProva = 20261213;
Math.random = () => (semeProva = (semeProva * 1103515245 + 12345) % 2147483648) / 2147483648;
// Il server del poker non usa Math.random ma crypto.getRandomValues (club-poker.js, rand): va fissato anche quello, se no
// il mazzo resta a caso e la prova cade lo stesso una volta ogni tanto (corretto il 30 dicembre 2026).
crypto.getRandomValues = a => {
  for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 4294967296);
  return a;
};

// carte: seme = floor(c / 13) (0 picche, 1 cuori, 2 quadri, 3 fiori), c % 13: 0 asso, 1 il 2 … 12 il re
const C = (v, s = 0) => s * 13 + (v === 14 || v === 1 ? 0 : v - 1);
const nome = cs => valuta(cs).nome;
// ---------- valore delle mani ----------
assert.equal(nome([C(14), C(13), C(12), C(11), C(10), C(2, 1), C(3, 2)]), 'Scala reale');
assert.equal(nome([C(9, 1), C(8, 1), C(7, 1), C(6, 1), C(5, 1), C(14, 1), C(2)]), 'Scala colore al 9');
assert.equal(nome([C(14, 2), C(2, 2), C(3, 2), C(4, 2), C(5, 2), C(13), C(13, 1)]), 'Scala colore al 5');
assert.equal(nome([C(7), C(7, 1), C(7, 2), C(7, 3), C(2), C(14), C(3)]), 'Poker di 7');
assert.equal(nome([C(13), C(13, 1), C(13, 2), C(7), C(7, 1), C(7, 2), C(2)]), 'Full di K e 7');
assert.equal(nome([C(2, 3), C(9, 3), C(11, 3), C(4, 3), C(6, 3), C(14), C(14, 1)]), 'Colore al J');
assert.equal(nome([C(14), C(2, 1), C(3, 2), C(4), C(5, 3), C(13), C(9)]), 'Scala al 5');
assert.equal(nome([C(10), C(11, 1), C(12, 2), C(13), C(14, 3), C(2), C(9)]), 'Scala al A');
assert.equal(nome([C(5), C(5, 1), C(5, 2), C(13), C(2, 1), C(9), C(8, 3)]), 'Tris di 5');
assert.equal(nome([C(13), C(13, 1), C(4), C(4, 2), C(9), C(9, 3), C(2)]), 'Doppia coppia, K e 9');
assert.equal(nome([C(12), C(12, 1), C(4), C(7, 2), C(9), C(2, 3), C(3)]), 'Coppia di Q');
assert.equal(nome([C(14), C(12, 1), C(4), C(7, 2), C(9), C(2, 3), C(3)]), 'Carta alta A');
// confronti: la categoria, poi i valori, poi la carta in più (kicker); la ruota A-5 è la scala più bassa
const meglio = (a, b) => valuta(a).punti > valuta(b).punti;
const board = [C(13, 1), C(9, 2), C(4, 3), C(2), C(7, 1)];
assert.ok(meglio([C(13), C(14, 2), ...board], [C(13, 3), C(12), ...board])); // coppia di K, kicker A contro Q
assert.ok(meglio([C(6), C(6, 1), C(6, 2), C(3), C(3, 1)], [C(14), C(2, 1), C(3, 2), C(4), C(5, 3)])); // full > scala
assert.ok(meglio([C(6), C(2, 1), C(3, 2), C(4), C(5, 3)], [C(14), C(2, 1), C(3, 2), C(4), C(5, 3)]));
assert.equal(valuta([C(9), C(9, 1), ...board]).punti, valuta([C(9, 3), C(9, 0), ...board]).punti);
// 7 carte: sceglie le 5 migliori
assert.equal(valuta([C(2), C(2, 1), C(2, 2), C(9), C(9, 1), C(9, 2), C(14)]).nome, 'Full di 9 e 2');
// mazzo: 52 carte diverse
const mz = nuovoMazzo(n => Math.floor(Math.random() * n));
assert.equal(new Set(mz).size, 52);
assert.deepEqual(bui(0), [1, 2]);
assert.deepEqual(bui(3), [8, 16]);

// ---------- piatti ----------
// tre giocatori: A all-in con 50, B e C con 120: principale da 150 per tutti, laterale da 140 per B e C
let p = piatti({ 0: 50, 1: 120, 2: 120 }, [0, 1, 2]);
assert.deepEqual(p.piatti, [
  { tot: 150, chi: [0, 1, 2] },
  { tot: 140, chi: [1, 2] }
]);
assert.equal(p.reso, null);
// la parte non chiamata torna a chi l'ha puntata (B punta 200, A è all-in con 80)
p = piatti({ 0: 80, 1: 200 }, [0, 1]);
assert.deepEqual(p.piatti, [{ tot: 160, chi: [0, 1] }]);
assert.deepEqual(p.reso, { posto: 1, f: 120 });
// chi ha lasciato lascia le fiches nel piatto ma non lo vince
p = piatti({ 0: 30, 1: 60, 2: 60 }, [1, 2]);
assert.deepEqual(p.piatti, [{ tot: 150, chi: [1, 2] }]);
// le mosse: senza puntate check; davanti a una puntata chiama o rilancia (almeno il doppio)
assert.deepEqual(mosse({ puntate: {}, alto: 0, minRilancio: 2, agito: {} }, 0, 100), {
  check: true,
  chiama: 0,
  rilancio: { min: 2, max: 100 },
  punta: true
});
assert.deepEqual(mosse({ puntate: { 1: 10 }, alto: 10, minRilancio: 8, agito: {} }, 0, 100).rilancio, {
  min: 18,
  max: 100
});
assert.equal(mosse({ puntate: { 1: 10 }, alto: 10, minRilancio: 8, agito: {} }, 0, 6).chiama, 6);
// chi ha già parlato e ha davanti un all-in corto non può rilanciare (solo chiamare o lasciare)
assert.equal(
  mosse({ puntate: { 0: 10, 1: 14 }, alto: 14, minRilancio: 10, agito: { 0: true } }, 0, 90).rilancio,
  null
);

// ---------- server ----------
const store = new Map();
const sockets = [];
const ctx = {
  storage: {
    get: async k => structuredClone(store.get(k)),
    put: async (k, v) => store.set(k, structuredClone(v))
  },
  getWebSockets: () => sockets
};
const SALA = { x: -14.7, z: 9.6 }; // dentro la sala poker
const sock = (id, name) => {
  const a = { user: { id, name }, inClub: true, seen: Date.now(), clubPose: { ...SALA } };
  const s = { a, got: [], deserializeAttachment: () => a, send: m => s.got.push(JSON.parse(m)) };
  sockets.push(s);
  return s;
};
const anna = sock(51, 'Anna'),
  bruno = sock(52, 'Bruno'),
  carla = sock(53, 'Carla');
let clock = Date.now();
const io = s => ({
  send: m => s.got.push(m),
  sendTo: (id, m) => sockets.filter(x => String(x.a.user.id) === id).forEach(x => x.got.push(m)),
  ognuno: per => sockets.filter(x => x.a.inClub).forEach(x => x.got.push(per(String(x.a.user.id))))
});
const msg = (s, b, t = clock) => {
  sockets.forEach(x => x.a.inClub && (x.a.seen = t));
  return pokerMessage(ctx, s.a, { type: 'poker', ...b }, io(s), t);
};
const refused = async (s, b, t) => {
  s.got = [];
  await msg(s, b, t);
  return s.got.find(m => m.type === 'poker-no')?.why || false;
};
const last = s => s.got.filter(m => m.type === 'poker').at(-1);
const btn = async s => (await readWallet(ctx, s.a)).btn;
const st = () => readPoker(ctx);
const fichesTot = s => s.posti.reduce((t, p) => t + (p?.fiches || 0), 0);
const inGiocoTot = s => Object.values(s.mano?.messe || {}).reduce((a, b) => a + b, 0);
// mette le carte: coperte di ogni posto e le comuni (in ordine: flop, turn, river)
const carte = async (coperte, comuni, corto) => {
  const s = await st();
  // corto: il posto che resta con poche fiches (le altre passano al posto 0), così l'all-in lo fa uscire
  if (corto != null && s.posti[corto].fiches > 20) {
    s.posti[0].fiches += s.posti[corto].fiches - 20;
    s.posti[corto].fiches = 20;
  }
  for (const [k, c] of Object.entries(coperte)) s.mano.carte[k] = c;
  const ordine = [99, ...comuni.slice(0, 3), 98, comuni[3], 97, comuni[4]];
  s.mano.mazzo = [...ordine].reverse();
  store.set(POKER_KEY, s);
};
const tick = (ms = 3000) => (clock += ms);

const a0 = await btn(anna),
  b0 = await btn(bruno),
  c0 = await btn(carla);
// iscrizioni: Anna sceglie 5 BTN al posto 0; Bruno paga la stessa quota anche se chiede 10
assert.equal(await refused(anna, { action: 'iscriviti', seat: 0, btn: 7 }), 'occupato');
await msg(anna, { action: 'iscriviti', seat: 0, btn: 5 });
assert.equal(await btn(anna), a0 - 5);
assert.equal(await refused(bruno, { action: 'iscriviti', seat: 0, btn: 5 }), 'occupato');
await msg(bruno, { action: 'iscriviti', seat: 3, btn: 10 });
assert.equal(await btn(bruno), b0 - 5);
assert.equal((await st()).premio, 10);
// chi è fuori dalla sala non si iscrive
carla.a.clubPose = { x: 0, z: 0 };
assert.ok(await refused(carla, { action: 'iscriviti', seat: 2 }));
assert.equal(await btn(carla), c0);
carla.a.clubPose = { ...SALA };
await msg(carla, { action: 'iscriviti', seat: 2 });
assert.equal(await btn(carla), c0 - 5);
// Carla si alza prima che cominci: la quota torna
await msg(carla, { action: 'alzati' });
assert.equal(await btn(carla), c0);
assert.equal((await st()).posti[2], null);
// pronti: parte quando lo sono tutti
await msg(anna, { action: 'pronto' });
assert.equal((await st()).fase, 'iscrizioni');
await msg(bruno, { action: 'pronto' });
let s = await st();
assert.equal(s.fase, 'torneo');
assert.equal(fichesTot(s) + inGiocoTot(s), 2 * START);
// in due il bottone fa il piccolo buio (1) e l'altro il grande (2)
const sb = s.bottone,
  bb = sb === 0 ? 3 : 0;
assert.equal(s.mano.sb, sb);
assert.equal(s.mano.messe[sb], 1);
assert.equal(s.mano.messe[bb], 2);
// le carte coperte: ognuno riceve solo le sue
const di = k => (k === 0 ? anna : bruno);
const ma = last(anna),
  mb = last(bruno);
assert.equal(ma.mie.posto, 0);
assert.equal(mb.mie.posto, 3);
assert.deepEqual(ma.mie.carte, s.mano.carte[0]);
assert.ok(!('carte' in ma.mano) && !('mazzo' in ma.mano));
assert.ok(!JSON.stringify(ma).includes('"mazzo"'));
assert.equal(last(carla).mie, null); // Carla guarda: niente carte
// prima che le carte arrivino sul tavolo non si gioca
assert.equal(await refused(di(sb), { action: 'chiama' }), 'turno');
tick();
// fuori turno no
assert.equal(await refused(di(bb), { action: 'check' }), 'turno');
// una mano intera: Anna con la coppia d'assi vince allo showdown
await carte({ [sb]: [C(14), C(14, 1)], [bb]: [C(13), C(12, 1)] }, [C(2), C(7, 1), C(9, 2), C(4, 3), C(3, 1)]);
await msg(di(sb), { action: 'chiama' }); // completa il grande buio
assert.equal(await refused(di(bb), { action: 'punta', a: 3 }), 'rilancio'); // rilancio minimo: a 4
await msg(di(bb), { action: 'check' });
s = await st();
assert.equal(s.mano.giro, 1);
assert.equal(s.mano.board.length, 3);
assert.equal(s.mano.turno, bb); // dopo il flop parla per primo chi non ha il bottone
tick();
await msg(di(bb), { action: 'check' });
await msg(di(sb), { action: 'check' });
tick();
await msg(di(bb), { action: 'punta', a: 10 });
assert.equal(await refused(di(sb), { action: 'punta', a: 15 }), 'rilancio'); // almeno 20
await msg(di(sb), { action: 'chiama' });
tick();
await msg(di(bb), { action: 'check' });
await msg(di(sb), { action: 'check' });
s = await st();
assert.ok(s.mano.fine?.showdown);
assert.deepEqual(s.mano.fine.vinto, { [sb]: 24 });
assert.equal(s.mano.fine.nomi[sb], 'Coppia di A');
assert.equal(s.posti[sb].fiches, START + 12);
assert.equal(fichesTot(s), 2 * START);
// le carte scoperte allo showdown le vedono tutti
assert.deepEqual(last(carla).mano.fine.mostra[bb], [C(13), C(12, 1)]);
// la mano dopo arriva dopo la pausa; il bottone passa all'altro
assert.equal((await tempo(structuredClone(s), clock + 1000, () => 0)).cambiato, undefined);
tick(PAUSA + 100);
await msg(carla, { action: 'tempo' });
s = await st();
assert.equal(s.mano.n, 2);
assert.equal(s.bottone, bb);
// tempo scaduto: chi deve pagare lascia
tick(TURNO + 3000);
await msg(carla, { action: 'tempo' });
s = await st();
assert.ok(s.mano.fine && !s.mano.fine.showdown);
assert.equal(fichesTot(s), 2 * START);
// chi vince senza showdown può mostrare
const vincitore = Number(Object.keys(s.mano.fine.vinto)[0]);
await msg(di(vincitore), { action: 'mostra' });
assert.equal((await st()).mano.fine.mostra[vincitore].length, 2);
// assente: Bruno si alza; quando tocca a lui fa da solo (check o lascia) e paga i bui
tick(PAUSA + 100);
await msg(bruno, { action: 'alzati' });
await msg(anna, { action: 'tempo' });
s = await st();
assert.ok(s.posti[3].via);
tick();
if (s.mano.turno === 0) await msg(anna, { action: 'chiama' });
s = await st();
assert.ok(!s.mano.fine || s.mano.fine.vinto[0] || s.mano.fine.showdown, 'Bruno assente non vince da solo');
assert.equal(fichesTot(s) + inGiocoTot(s) - (s.mano.fine ? inGiocoTot(s) : 0), 2 * START);
// torna a sedersi: di nuovo in gioco
await msg(bruno, { action: 'siedi', seat: 3 });
assert.ok(!(await st()).posti[3].via);
// all-in: Anna vince tutto, Bruno può rientrare (nei primi 20 minuti) pagando la quota
const nuovaManoA = async () => {
  for (let i = 0; i < 30 && !((await st()).mano && !(await st()).mano.fine); i++) {
    tick(PAUSA + 100);
    await msg(carla, { action: 'tempo' });
  }
};
await nuovaManoA();
s = await st();
await carte({ 0: [C(14), C(14, 1)], 3: [C(13), C(12, 1)] }, [C(2), C(7, 1), C(9, 2), C(4, 3), C(3, 1)], 3);
tick();
const allin = async () => {
  for (let i = 0; i < 6; i++) {
    const x = await st();
    if (!x.mano || x.mano.fine) return;
    await msg(di(x.mano.turno), { action: 'allin' });
  }
};
await allin();
s = await st();
assert.ok(s.mano.fine.showdown);
assert.equal(s.posti[0].fiches, 2 * START);
assert.equal(s.posti[3].fiches, 0);
// le carte comuni si girano una dopo l'altra (fino a fine.at)
assert.ok(s.mano.boardAt[4] > s.mano.boardAt[0]);
tick(PAUSA + 3000); // dopo l'ultima carta comune girata
await msg(carla, { action: 'tempo' });
s = await st();
assert.ok(s.attesa && s.fase === 'torneo', 'si aspetta il rientro di Bruno');
const bPrima = await btn(bruno);
await msg(bruno, { action: 'rientra' });
assert.equal(await btn(bruno), bPrima - 5);
s = await st();
assert.equal(s.premio, 15);
assert.equal(s.posti[3].fiches + s.posti[3].rientri + (inGiocoTot(s) ? 0 : 0) > 0, true);
assert.ok(s.mano && !s.mano.fine);
assert.equal(fichesTot(s) + inGiocoTot(s), 3 * START);
assert.equal(await refused(bruno, { action: 'rientra' }), 'rientro'); // una volta sola
// dopo 20 minuti non si rientra più: Bruno finisce le fiches e il torneo è finito, Anna prende 15 BTN
tick(RIENTRO);
await carte({ 0: [C(14), C(14, 1)], 3: [C(13), C(12, 1)] }, [C(2), C(7, 1), C(9, 2), C(4, 3), C(3, 1)], 3);
await allin();
s = await st();
for (let i = 0; i < 40 && (await st()).fase === 'torneo'; i++) {
  tick(PAUSA + 3000);
  await msg(carla, { action: 'tempo' });
  const x = await st();
  if (x.mano && !x.mano.fine) {
    await carte(
      { 0: [C(14), C(14, 1)], 3: [C(13), C(12, 1)] },
      [C(2), C(7, 1), C(9, 2), C(4, 3), C(3, 1)],
      3
    );
    assert.ok(x.mano.livello >= 2); // i bui sono saliti (2 livelli passati)
    tick();
    await allin();
  }
}
s = await st();
assert.equal(s.fase, 'finito');
assert.equal(s.vincitore.name, 'Anna');
assert.equal(s.vincitore.btn, 15);
assert.equal(await btn(anna), a0 - 5 + 15);
assert.equal(await btn(bruno), b0 - 10);
// dopo un po' si torna alle iscrizioni
tick(FINE_TORNEO + 100);
await msg(carla, { action: 'tempo' });
assert.equal((await st()).fase, 'iscrizioni');
assert.equal((await st()).quota, null);

// chi chiude l'app durante le iscrizioni perde il posto e riavrà la quota
await msg(anna, { action: 'iscriviti', seat: 1, btn: 1 });
const aPrima = await btn(anna);
anna.a.inClub = false;
await msg(carla, { action: 'stato' }, clock + 70000);
anna.a.inClub = true;
assert.equal((await st()).posti[1], null);
assert.equal(await btn(anna), aPrima + 1);

// ---------- tante mosse a caso: da 2 a 6 persone, il tavolo non si blocca e le fiches non si perdono ----------
const giocatori = Array.from({ length: 6 }, (_, i) => ({ id: 'p' + i, name: 'G' + i }));
let semeR = 12345;
const rnd = () => (semeR = (semeR * 1103515245 + 12345) % 2147483648) / 2147483648;
const rand = n => Math.floor(rnd() * n);
let finiti = 0,
  mani = 0;
for (let torneo = 0; torneo < 60; torneo++) {
  const t = nuovoTorneo();
  let now = 1_000_000 + torneo * 1e8;
  const quanti = 2 + rand(5);
  for (let i = 0; i < quanti; i++)
    azione(t, giocatori[i], { action: 'iscriviti', seat: i, btn: [1, 5, 10, 20][rand(4)] }, now, rand);
  for (let i = 0; i < quanti; i++) azione(t, giocatori[i], { action: 'pronto' }, now, rand);
  assert.equal(t.fase, 'torneo');
  let entrate = quanti;
  let premio = 0;
  for (let passo = 0; passo < 20000 && t.fase === 'torneo'; passo++) {
    now += rand(4) === 0 ? TURNO + 1000 : 1500 + rand(3000);
    const g = giocatori[rand(quanti)];
    const r = rand(20);
    const b =
      r < 4
        ? { action: 'chiama' }
        : r < 6
          ? { action: 'check' }
          : r < 8
            ? { action: 'lascia' }
            : r < 10
              ? { action: 'punta', a: rand(80) }
              : r < 11
                ? { action: 'allin' }
                : r < 12
                  ? { action: 'alzati' }
                  : r < 13
                    ? { action: 'siedi', seat: giocatori.indexOf(g) }
                    : r < 14
                      ? { action: 'rientra' }
                      : r < 15
                        ? { action: 'mostra' }
                        : { action: 'tempo' };
    const prima = t.premio;
    const out = azione(t, g, b, now, rand);
    if (b.action === 'rientra' && t.premio > prima) entrate++;
    for (const x of out.soldi) premio += x.btn;
    if (t.fase === 'torneo') {
      const tot = fichesTot(t) + (t.mano && !t.mano.fine ? inGiocoTot(t) : 0);
      assert.equal(tot, entrate * START, 'fiches perse al passo ' + passo);
      if (t.mano?.n > mani) mani = t.mano.n;
    }
  }
  if (t.fase === 'finito') {
    finiti++;
    assert.equal(premio, t.premio);
    assert.equal(t.posti.filter(p => p && !p.fuori).length, 1);
  }
}
assert.ok(finiti >= 55, 'tornei finiti: ' + finiti);
console.log(
  'PASS poker: mani, piatti, torneo e server (' +
    finiti +
    ' tornei a caso finiti, ' +
    LIVELLO / 60000 +
    ' min a livello)'
);
