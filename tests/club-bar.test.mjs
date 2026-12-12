// Bar della sala poker (server/club/club-bar.js, public/bar-menu.js, docs/poker.md «Bar»): si ordina solo da dentro la
// sala, una bevanda per volta a testa, in fila; il barman prepara (gesti di Blender), e quando la bevanda è pronta
// decide dove portarla (scelta del proprietario, 12 dicembre 2026): seduto al bar sul bancone davanti allo sgabello,
// seduto al tavolo nel portabicchieri del posto, in piedi in mano; chi è andato via la trova al suo posto del torneo o
// sul bancone davanti a uno sgabello libero. Il barman ritira i bicchieri vuoti. Si annulla solo prima che cominci; un
// ordine già cominciato tiene il suo inizio anche quando quelli prima escono dalla fila. Nomi finti.
import assert from 'node:assert/strict';
import { barMessage, barState } from '../server/club/club-bar.js';
import { readFileSync } from 'node:fs';
import {
  BEVANDA,
  BOTTIGLIE,
  MENU,
  MOSSE,
  SP,
  conGhiaccio,
  sequenza,
  consegna,
  cronologia,
  strada,
  lunghezza,
  postoBicchiere,
  posatiDa,
  sottoBanco
} from '../public/bar-menu.js';

let clock = 1_800_000_000_000;
Date.now = () => clock;
const store = new Map();
const persone = [];
const room = {
  ctx: {
    storage: {
      get: async k => structuredClone(store.get(k)),
      put: async (k, v) => void store.set(k, structuredClone(v))
    },
    getWebSockets: () => persone.map(a => ({ deserializeAttachment: () => a }))
  },
  lobbyHub: { lobbyBroadcast: async () => {} }
};
const ws = { send: () => {} };
const persona = (id, x, z, station = 'walk') => {
  const a = { inClub: true, user: { id, name: 'Persona ' + id }, clubPose: { x, z, station } };
  persone.push(a);
  return a;
};
const sposta = (a, x, z, station) => (a.clubPose = { x, z, station });
const anna = persona(1, SP.x + 1.86, SP.z - 0.85, 'seat'); // seduta al bancone, sgabello 3
const bruno = persona(2, SP.x - 2.15, SP.z + 0.25, 'seat'); // seduto al tavolo, poltroncina 4
const carlo = persona(4, SP.x - 2.5, SP.z + 2.4); // in piedi vicino alle vetrate
const fuori = persona(3, -15, 3); // in sala giochi
const stato = (t = clock) => barState(room.ctx.storage, t, room.ctx);
const voce = async id => cronologia((await stato()).ordini).find(o => o.id === id);

// il menu: ogni bevanda ha le sue bottiglie e una sequenza di gesti fatti in Blender; più passaggi del lavoro e
// niente scaletta (le bottiglie lontane stanno sotto il piano di lavoro)
assert.equal(new Set(MENU.map(b => b.k)).size, MENU.length);
for (const b of MENU) {
  for (const s of b.s) assert.ok(BOTTIGLIE[s], `${b.k}: la bottiglia ${s} sta sulle mensole`);
  const { passi, durata } = sequenza(b, conGhiaccio(b, true));
  assert.ok(durata > 4 && durata < 60, `${b.k}: ${durata.toFixed(1)} s`);
  for (const p of passi) {
    if (p.m !== 'cammina') assert.ok(MOSSE[p.m], `${b.k}: mossa ${p.m}`);
    assert.ok(!/sali_|spingi/.test(p.m), `${b.k}: niente scala`);
  }
}
const passiDi = (k, g = true) => sequenza(BEVANDA.get(k), g).passi.map(p => p.m);
assert.ok(passiDi('martini', false).includes('raffredda') && passiDi('martini', false).includes('svuota'));
assert.ok(passiDi('margarita', false).includes('spreme'), 'il lime si spreme');
assert.ok(passiDi('gin_tonic').includes('taglia'), 'la fetta di lime si taglia');
assert.ok(passiDi('negroni').includes('scorza_destra'), "scorza d'arancia e ultimo giro");
assert.equal(passiDi('spremuta').filter(m => m === 'spreme').length, 2, 'due mezze arance');
assert.ok(sottoBanco('gin') && sottoBanco('prosecco') && !sottoBanco('scotch'));
// i fotogrammi delle mosse (che servono al server per i tempi) sono quelli del file esportato da Blender
const file = JSON.parse(
  readFileSync(new URL('../public/lobby3d/models/barman-mosse.json', import.meta.url), 'utf8')
);
assert.deepEqual(
  Object.fromEntries(Object.entries(file.mosse).map(([k, v]) => [k, v.quadri.length - 1])),
  MOSSE,
  'MOSSE in bar-menu.js come in barman-mosse.json'
);

// dove consegna: al bancone da dietro, sul piano davanti allo sgabello; al tavolo entra tra la poltroncina e quella
// dopo (fuori dal bordo del tavolo e lontano dalle due poltroncine), girando attorno al tavolo
const alBanco = consegna({ x: 1.86, z: -0.85 });
assert.equal(alBanco.banco, true);
assert.equal(alBanco.posto, 'b3');
assert.deepEqual(postoBicchiere('b3'), { x: 2.55, y: 1.101, z: -0.85 });
const alTavolo = consegna({ x: -2.03, z: -0.3 }); // la poltroncina 4 (a ovest del tavolo, verso la porta)
assert.equal(alTavolo.banco, false);
assert.equal(alTavolo.posto, 't4');
assert.ok(Math.hypot(alTavolo.x + 1.075, alTavolo.z - 0.25) > 1.1, 'fuori dal bordo del tavolo');
for (const k of [4, 5]) {
  const a = -Math.PI / 2 + (Math.PI / 3) * k;
  const sedia = { x: -1.075 + 1.1 * Math.cos(a), z: 0.25 - 1.1 * Math.sin(a) };
  assert.ok(Math.hypot(alTavolo.x - sedia.x, alTavolo.z - sedia.z) > 0.5, 'lontano dalla poltroncina ' + k);
}
const coppa = postoBicchiere('t4');
assert.ok(
  Math.hypot(coppa.x - alTavolo.x, coppa.z - alTavolo.z) < 0.65,
  'il portabicchieri a portata di mano'
);
assert.equal(postoBicchiere('x1'), null);
assert.equal(consegna({ x: -3, z: 2.5 }).posto, undefined, 'in piedi niente posto');
assert.equal(consegna({ x: -2.03, z: -0.3 }, false).posto, undefined, 'in piedi accanto al tavolo: in mano');
// i bicchieri ai posti: l'ultimo per posto, per mezz'ora
const p0 = posatiDa(
  [
    { id: 1, k: 'negroni', g: true, at: 0, s: 0, d: alTavolo },
    { id: 2, k: 'spritz', g: true, at: 1, s: 1, d: alTavolo }
  ],
  [],
  10 * 60 * 1000
);
assert.deepEqual(
  p0.map(p => [p.id, p.posto]),
  [[2, 't4']]
);
assert.equal(posatiDa([], p0, 50 * 60 * 1000).length, 0, 'dopo mezz’ora il bicchiere sparisce');
const giro = strada(alTavolo);
for (const p of giro.slice(3, -1)) assert.ok(Math.hypot(p.x + 1.075, p.z - 0.25) > 1.9, 'attorno al tavolo');
assert.ok(lunghezza(giro) > 6);

// da fuori dalla sala non si ordina; bevanda sconosciuta no
await barMessage(room, ws, fuori, { type: 'bar', action: 'ordina', k: 'negroni' });
await barMessage(room, ws, anna, { type: 'bar', action: 'ordina', k: 'acqua_di_colonia' });
assert.equal((await stato()).ordini.length, 0);

// Anna (al bancone) e Bruno (al tavolo) ordinano: in fila; dove portarle si decide quando sono pronte
await barMessage(room, ws, anna, { type: 'bar', action: 'ordina', k: 'negroni' });
await barMessage(room, ws, anna, { type: 'bar', action: 'ordina', k: 'spritz' }); // una per volta: ignorato
await barMessage(room, ws, bruno, { type: 'bar', action: 'ordina', k: 'scotch', g: false });
let s = await stato();
assert.deepEqual(
  s.ordini.map(o => o.k),
  ['negroni', 'scotch']
);
assert.equal(s.ordini[0].d, undefined, 'non ancora deciso');
assert.equal(s.ordini[1].g, false, 'scotch senza ghiaccio');
assert.equal(s.ordini[0].g, true, 'il Negroni ha sempre il ghiaccio');
// Bruno annulla: si può, il barman non ha ancora cominciato il suo
await barMessage(room, ws, bruno, { type: 'bar', action: 'annulla' });
assert.equal((await stato()).ordini.length, 1);
await barMessage(room, ws, bruno, { type: 'bar', action: 'ordina', k: 'champagne' });

// il Negroni è pronto: Anna è seduta al bancone, sgabello 3
let [a1, b1] = cronologia((await stato()).ordini);
assert.equal(a1.fine, Infinity, 'finché non è deciso chi viene dopo aspetta');
clock = a1.pronto + 200;
await barMessage(room, ws, anna, { type: 'bar', action: 'tempo' });
[a1, b1] = cronologia((await stato()).ordini);
assert.equal(a1.posto, 'b3');
assert.equal(a1.d.banco, true);
assert.equal(b1.start, a1.fine, 'Bruno comincia quando il barman è tornato da Anna');
assert.ok(a1.consegna > a1.arriva && a1.fine > a1.consegna);

// Bruno è iscritto al torneo al posto 4 e se ne va prima che lo champagne sia pronto: glielo mette lì
store.set('poker', { posti: [null, null, null, null, { id: '2' }, null] });
clock = b1.start + 1000;
await barMessage(room, ws, bruno, { type: 'bar', action: 'annulla' }); // già cominciato: non si annulla più
assert.equal((await stato()).ordini.length, 1);
sposta(bruno, -15, 3, 'walk');
clock = b1.pronto + 100;
assert.equal((await voce(b1.id)).posto, 't4', 'al suo posto del torneo');
assert.equal(BEVANDA.get('champagne').tipo, 'bollicine');
clock = (await voce(b1.id)).fine + 10;
let posati = (await stato()).posati;
assert.deepEqual(posati.map(p => p.posto).sort(), ['b3', 't4']);

// Carlo in piedi ordina un gin tonic: in mano. Ma quando il barman arriva se n'è andato: lo mette su uno sgabello
// libero (non il 3, dove siede Anna)
await barMessage(room, ws, carlo, { type: 'bar', action: 'ordina', k: 'gin_tonic' });
let c1 = cronologia((await stato()).ordini).find(o => o.u === '4');
clock = c1.pronto + 100;
c1 = await voce(c1.id);
assert.equal(c1.posto, undefined, 'in piedi: in mano');
assert.ok(c1.d && !c1.d.posto);
clock = c1.arriva + 100;
sposta(carlo, -15, 3, 'walk');
await barMessage(room, ws, anna, { type: 'bar', action: 'tempo' });
c1 = await voce(c1.id);
assert.ok(c1.d2 && c1.d2[0] === 'b' && c1.d2 !== 'b3', 'sul bancone, a uno sgabello libero: ' + c1.d2);
assert.equal(c1.posto, c1.d2);
clock = c1.fine + 10;
posati = (await stato()).posati;
assert.ok(posati.some(p => p.posto === c1.d2 && p.u === '4'));

// Anna beve tutto il Negroni: finito l'ultimo sorso il barman va a ritirare il bicchiere vuoto
for (let i = 0; i < BEVANDA.get('negroni').sorsi; i++) {
  clock += 1500;
  await barMessage(room, ws, anna, { type: 'bar', action: 'sorso' });
}
s = await stato();
const ritiro = cronologia(s.ordini).find(o => o.rit === 'b3');
assert.ok(ritiro, 'ritiro in fila');
assert.equal(s.posati.find(p => p.posto === 'b3').r, 0);
clock = ritiro.preso + 10;
s = await stato();
assert.ok(!s.posati.some(p => p.posto === 'b3'), 'il bicchiere vuoto non c’è più');
console.log(
  'PASS Bar della sala poker: fila, tempi, consegna decisa quando è pronto, ripiego, ritiro dei vuoti.'
);
