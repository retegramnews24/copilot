// Binotto GT da soli (club-wallet.js; docs/binotto-gt.md, «Piste»): Singolo gratis (niente gettone) e un record di
// tutti per pista; chi lo batte vince 5 gettoni, al massimo un premio al giorno per pista. Il record dell'Autodromo di
// prima (chiave «binotto-gt») passa alla pista la prima volta.
import assert from 'node:assert/strict';
import { useWallet, walletCost, RECORDS_KEY, PRIZE_GETTONI } from '../server/club/club-wallet.js';
import { COIN_GAMES } from '../public/coin-games.js';
import { giroMinimo } from '../public/binotto-gt/circuiti.js';
import { LobbyHub } from '../server/lobby/lobby-hub.js';

assert.ok(!COIN_GAMES.includes('binotto-gt'), 'il Singolo è gratis');
const store = new Map([[RECORDS_KEY, { 'binotto-gt': { score: 70000, id: '99', at: 1 } }]]);
const ctx = { storage: { get: async k => store.get(k), put: async (k, v) => store.set(k, v) } };
const anna = { user: { id: 11, name: 'Anna' } },
  bruno = { user: { id: 12, name: 'Bruno' } };
const gettoniVassoio = w => w.vassoio?.coin?.gettoni || 0;
let T = 1_000_000_000;

// tempi impossibili o pista sbagliata
assert.equal(
  walletCost({ type: 'wallet-record', game: 'binotto-gt', score: 30000, pista: 'autodromo' }),
  null
);
assert.equal(
  walletCost({ type: 'wallet-record', game: 'binotto-gt', score: giroMinimo('spa') - 1, pista: 'spa' }),
  null
);
assert.equal(
  walletCost({ type: 'wallet-record', game: 'binotto-gt', score: 200000, pista: 'pista-finta' }).pista,
  'autodromo'
);

// Autodromo: il record di prima (70 s) vale ancora; 71 s non lo batte, 69 s sì → 5 gettoni
let w = await useWallet(
  ctx,
  anna,
  { type: 'wallet-record', game: 'binotto-gt', score: 71000, pista: 'autodromo' },
  T
);
assert.equal(gettoniVassoio(w), 0);
w = await useWallet(
  ctx,
  anna,
  { type: 'wallet-record', game: 'binotto-gt', score: 69000, pista: 'autodromo' },
  (T += 1000)
);
assert.equal(gettoniVassoio(w), PRIZE_GETTONI, 'record battuto: 5 gettoni');
// lo stesso giorno, battuto di nuovo: il record sale ma niente secondo premio sulla stessa pista
w = await useWallet(
  ctx,
  anna,
  { type: 'wallet-record', game: 'binotto-gt', score: 68000, pista: 'autodromo' },
  (T += 1000)
);
assert.equal(gettoniVassoio(w), PRIZE_GETTONI);
assert.equal(store.get(RECORDS_KEY)['binotto-gt:autodromo'].score, 68000);
// un'altra pista ha il suo record: il primo tempo lo fissa e basta, chi lo batte vince
w = await useWallet(
  ctx,
  anna,
  { type: 'wallet-record', game: 'binotto-gt', score: 150000, pista: 'monza' },
  (T += 1000)
);
assert.equal(gettoniVassoio(w), PRIZE_GETTONI);
w = await useWallet(
  ctx,
  bruno,
  { type: 'wallet-record', game: 'binotto-gt', score: 149000, pista: 'monza' },
  (T += 1000)
);
assert.equal(gettoniVassoio(w), PRIZE_GETTONI, 'Bruno batte Anna a Monza');
// il giorno dopo Anna può vincere di nuovo all'Autodromo
w = await useWallet(
  ctx,
  anna,
  { type: 'wallet-record', game: 'binotto-gt', score: 67000, pista: 'autodromo' },
  (T += 25 * 3600000)
);
assert.equal(gettoniVassoio(w), 2 * PRIZE_GETTONI);
// guida nuova: un record per pista e veicolo, da zero; quelli di prima restano
const nuovo = (chi, score, auto, quando) =>
  useWallet(ctx, chi, { type: 'wallet-record', game: 'binotto-gt', score, pista: 'autodromo', auto }, quando);
const prima = gettoniVassoio(w);
T += 25 * 3600000;
w = await nuovo(anna, 80000, 'gt', T);
assert.equal(gettoniVassoio(w), prima, 'il primo tempo fissa il record e basta');
w = await nuovo(anna, 79000, 'gt', (T += 1000));
assert.equal(gettoniVassoio(w), prima + PRIZE_GETTONI);
// un altro veicolo ha il suo record, ma il premio resta uno al giorno per pista
w = await nuovo(anna, 95000, 'furgone', (T += 1000));
w = await nuovo(anna, 94000, 'furgone', (T += 1000));
assert.equal(gettoniVassoio(w), prima + PRIZE_GETTONI);
const tutti = store.get(RECORDS_KEY);
assert.equal(tutti['binotto-gt:autodromo'].score, 67000, 'il record della guida di prima resta');
assert.equal(tutti['binotto-gt:autodromo:gt'].score, 79000);
assert.equal(tutti['binotto-gt:autodromo:furgone'].score, 94000);
// piste con le salite vere: record da zero; quello della pista piana resta com'è e non si confronta più
const spa = (score, altro = {}) =>
  useWallet(
    ctx,
    bruno,
    { type: 'wallet-record', game: 'binotto-gt', score, pista: 'spa', auto: 'gt', ...altro },
    (T += 25 * 3600000)
  );
w = await spa(180000);
const primaDiSpa = gettoniVassoio(w);
w = await spa(190000, { salite: true });
assert.equal(gettoniVassoio(w), primaDiSpa, 'il primo tempo con le salite fissa il record e basta');
w = await spa(189000, { salite: true });
assert.equal(gettoniVassoio(w), primaDiSpa + PRIZE_GETTONI, 'si batte il record nuovo, non quello piano');
// un gioco rimasto aperto con la pista piana non tocca il record nuovo
await spa(170000);
assert.equal(store.get(RECORDS_KEY)['binotto-gt:spa:gt:salite'].score, 189000);
assert.equal(store.get(RECORDS_KEY)['binotto-gt:spa:gt'].score, 170000);
// la GT con la fisica nuova: record da zero, quelli di prima restano e non si confrontano; le altre auto non cambiano
const primaDiFisica = gettoniVassoio(await spa(188000, { salite: true }));
w = await spa(200000, { salite: true, fisica: true });
assert.equal(gettoniVassoio(w), primaDiFisica, 'il primo tempo fissa il record e basta');
w = await spa(199000, { salite: true, fisica: true });
assert.equal(gettoniVassoio(w), primaDiFisica + PRIZE_GETTONI);
assert.equal(store.get(RECORDS_KEY)['binotto-gt:spa:gt:salite:pista'].score, 199000);
assert.equal(store.get(RECORDS_KEY)['binotto-gt:spa:gt:salite'].score, 188000);
await spa(210000, { auto: 'muscle', salite: true, fisica: true });
assert.equal(store.get(RECORDS_KEY)['binotto-gt:spa:muscle:salite'].score, 210000);
// anche l'Autodromo ha le salite (27 dicembre 2026): i record nuovi ripartono, quelli di prima restano
assert.equal(
  walletCost({
    type: 'wallet-record',
    game: 'binotto-gt',
    score: 80000,
    pista: 'autodromo',
    auto: 'gt',
    salite: true
  }).salite,
  true
);
// la strada vera, quella dell'app (/api/record → recordRoute): «salite» e «fisica» devono arrivare fin qui. Il 30 dicembre
// 2026 si perdevano per strada e tutti i tempi finivano nei record vecchi (analisi di Fable, 16.28)
{
  const memoria = new Map(),
    leggi = async k => (Array.isArray(k) ? new Map(k.map(x => [x, memoria.get(x)])) : memoria.get(k)),
    hub = {
      ctx: {
        storage: {
          get: leggi,
          put: async (k, v) =>
            typeof k === 'object' ? Object.entries(k).forEach(e => memoria.set(...e)) : memoria.set(k, v),
          delete: async k => memoria.delete(k),
          list: async ({ prefix = '' } = {}) => new Map([...memoria].filter(([k]) => k.startsWith(prefix)))
        }
      }
    };
  const manda = async altro => {
    const body = { game: 'binotto-gt', pista: 'spa', score: 200000, ...altro },
      req = new Request('https://x/lobby/record', {
        method: 'POST',
        headers: { 'X-Checkmate-User': JSON.stringify(anna.user) }
      });
    const r = await LobbyHub.prototype.recordRoute.call(hub, req, '/lobby/record', body);
    assert.equal(r.status, 200, await r.clone().text());
  };
  await manda({ auto: 'gt', salite: true, fisica: true });
  await manda({ auto: 'muscle', salite: true, fisica: false, score: 210000 });
  await manda({ auto: 'gt', score: 190000 }); // un gioco rimasto aperto da prima
  const tutti = memoria.get(RECORDS_KEY);
  assert.equal(tutti['binotto-gt:spa:gt:salite:pista']?.score, 200000);
  assert.equal(tutti['binotto-gt:spa:muscle:salite']?.score, 210000);
  assert.equal(tutti['binotto-gt:spa:gt']?.score, 190000);
  assert.ok(!tutti['binotto-gt:spa:muscle']);
}
console.log(
  'PASS Binotto GT, record per pista e veicolo: gratis, 5 gettoni a chi lo batte, un premio al giorno per pista.'
);
