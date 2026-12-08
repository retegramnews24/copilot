// Bar della sala poker (server/club/club-bar.js, public/bar-menu.js, docs/poker.md «Bar»): si ordina solo da dentro la
// sala, una bevanda per volta a testa, in fila; il barman prepara (tempi per tipo), porta il bicchiere dove eri
// (al bancone da dietro il bancone, al tavolo girando attorno) e torna; si annulla solo prima che cominci; un ordine
// già cominciato tiene il suo inizio anche quando quelli prima escono dalla fila. Nomi finti.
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
  posatiDa
} from '../public/bar-menu.js';

const store = new Map();
const room = {
  ctx: {
    storage: {
      get: async k => structuredClone(store.get(k)),
      put: async (k, v) => void store.set(k, structuredClone(v))
    }
  },
  lobbyHub: { lobbyBroadcast: async () => {} }
};
const ws = { send: () => {} };
const persona = (id, x, z) => ({
  inClub: true,
  user: { id, name: 'Persona ' + id },
  clubPose: { x, z, station: 'walk' }
});
const anna = persona(1, SP.x + 1.86, SP.z - 0.85); // seduta al bancone
const bruno = persona(2, SP.x - 2.15, SP.z + 0.25); // al tavolo
const fuori = persona(3, -15, 3); // in sala giochi

// il menu: ogni bevanda ha le sue bottiglie sulle mensole e una sequenza di gesti fatti in Blender, lenta (scelta del
// proprietario) ma non infinita
assert.equal(new Set(MENU.map(b => b.k)).size, MENU.length);
for (const b of MENU) {
  for (const s of b.s) assert.ok(BOTTIGLIE[s], `${b.k}: la bottiglia ${s} sta sulle mensole`);
  const { passi, durata } = sequenza(b, conGhiaccio(b, true));
  assert.ok(durata > 4 && durata < 140, `${b.k}: ${durata.toFixed(1)} s`);
  for (const p of passi)
    if (!['cammina', 'spingi'].includes(p.m)) assert.ok(MOSSE[p.m], `${b.k}: mossa ${p.m}`);
}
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
// in piedi niente posto: il bicchiere passa in mano
assert.equal(consegna({ x: -3, z: 2.5 }).posto, undefined);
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
assert.equal((await barState(room.ctx.storage)).ordini.length, 0);

// Anna (al bancone) e Bruno (al tavolo) ordinano: in fila
await barMessage(room, ws, anna, { type: 'bar', action: 'ordina', k: 'negroni' });
await barMessage(room, ws, anna, { type: 'bar', action: 'ordina', k: 'spritz' }); // una per volta: ignorato
await barMessage(room, ws, bruno, { type: 'bar', action: 'ordina', k: 'scotch', g: false });
let s = await barState(room.ctx.storage);
assert.deepEqual(
  s.ordini.map(o => o.k),
  ['negroni', 'scotch']
);
assert.equal(s.ordini[0].d.banco, true);
assert.equal(s.ordini[1].g, false, 'scotch senza ghiaccio');
assert.equal(s.ordini[0].g, true, 'il Negroni ha sempre il ghiaccio');
const [a1, b1] = cronologia(s.ordini);
assert.equal(b1.start, a1.fine, 'Bruno comincia quando il barman è tornato da Anna');
assert.ok(Math.abs(a1.pronto - a1.start - sequenza(BEVANDA.get('negroni'), true).durata * 1000) < 1);
assert.ok(a1.consegna > a1.arriva && a1.fine > a1.consegna);

// Bruno annulla: si può, il barman non ha ancora cominciato il suo
await barMessage(room, ws, bruno, { type: 'bar', action: 'annulla' });
assert.equal((await barState(room.ctx.storage)).ordini.length, 1);
await barMessage(room, ws, bruno, { type: 'bar', action: 'ordina', k: 'champagne' });

// passato tutto il Negroni: Anna è fuori dalla fila, lo champagne di Bruno tiene l'inizio che aveva
const dopo = a1.fine + 1000;
s = await barState(room.ctx.storage, dopo);
assert.deepEqual(
  s.ordini.map(o => o.k),
  ['champagne']
);
const [b2] = cronologia(s.ordini);
assert.equal(b2.start, a1.fine);
// già cominciato: non si annulla più
const annullaTardi = { ...bruno };
const realeNow = Date.now;
Date.now = () => dopo;
await barMessage(room, ws, annullaTardi, { type: 'bar', action: 'annulla' });
Date.now = realeNow;
assert.equal((await barState(room.ctx.storage, dopo)).ordini.length, 1);
assert.equal(BEVANDA.get('champagne').tipo, 'bollicine');
console.log('PASS Bar della sala poker: fila, tempi, strada del barman, annulla.');
