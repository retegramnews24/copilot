// Binotto GT da soli (club-wallet.js; docs/binotto-gt.md, «Piste»): Singolo gratis (niente gettone) e un record di
// tutti per pista; chi lo batte vince 5 gettoni, al massimo un premio al giorno per pista. Il record dell'Autodromo di
// prima (chiave «binotto-gt») passa alla pista la prima volta.
import assert from 'node:assert/strict';
import { useWallet, walletCost, RECORDS_KEY, PRIZE_GETTONI } from '../server/club/club-wallet.js';
import { COIN_GAMES } from '../public/coin-games.js';
import { giroMinimo } from '../public/binotto-gt/circuiti.js';

assert.ok(!COIN_GAMES.includes('binotto-gt'), 'il Singolo è gratis');
const store = new Map([[RECORDS_KEY, { 'binotto-gt': { score: 70000, id: '99', at: 1 } }]]);
const ctx = { storage: { get: async k => store.get(k), put: async (k, v) => store.set(k, v) } };
const anna = { user: { id: 11, name: 'Anna' } },
  bruno = { user: { id: 12, name: 'Bruno' } };
const gettoniVassoio = w => w.vassoio?.coin?.gettoni || 0;
let T = 1_000_000_000;

// tempi impossibili o pista sbagliata
assert.equal(walletCost({ type: 'wallet-record', game: 'binotto-gt', score: 30000, pista: 'autodromo' }), null);
assert.equal(walletCost({ type: 'wallet-record', game: 'binotto-gt', score: giroMinimo('spa') - 1, pista: 'spa' }), null);
assert.equal(
  walletCost({ type: 'wallet-record', game: 'binotto-gt', score: 200000, pista: 'pista-finta' }).pista,
  'autodromo'
);

// Autodromo: il record di prima (70 s) vale ancora; 71 s non lo batte, 69 s sì → 5 gettoni
let w = await useWallet(ctx, anna, { type: 'wallet-record', game: 'binotto-gt', score: 71000, pista: 'autodromo' }, T);
assert.equal(gettoniVassoio(w), 0);
w = await useWallet(ctx, anna, { type: 'wallet-record', game: 'binotto-gt', score: 69000, pista: 'autodromo' }, (T += 1000));
assert.equal(gettoniVassoio(w), PRIZE_GETTONI, 'record battuto: 5 gettoni');
// lo stesso giorno, battuto di nuovo: il record sale ma niente secondo premio sulla stessa pista
w = await useWallet(ctx, anna, { type: 'wallet-record', game: 'binotto-gt', score: 68000, pista: 'autodromo' }, (T += 1000));
assert.equal(gettoniVassoio(w), PRIZE_GETTONI);
assert.equal(store.get(RECORDS_KEY)['binotto-gt:autodromo'].score, 68000);
// un'altra pista ha il suo record: il primo tempo lo fissa e basta, chi lo batte vince
w = await useWallet(ctx, anna, { type: 'wallet-record', game: 'binotto-gt', score: 150000, pista: 'monza' }, (T += 1000));
assert.equal(gettoniVassoio(w), PRIZE_GETTONI);
w = await useWallet(ctx, bruno, { type: 'wallet-record', game: 'binotto-gt', score: 149000, pista: 'monza' }, (T += 1000));
assert.equal(gettoniVassoio(w), PRIZE_GETTONI, 'Bruno batte Anna a Monza');
// il giorno dopo Anna può vincere di nuovo all'Autodromo
w = await useWallet(ctx, anna, { type: 'wallet-record', game: 'binotto-gt', score: 67000, pista: 'autodromo' }, (T += 25 * 3600000));
assert.equal(gettoniVassoio(w), 2 * PRIZE_GETTONI);
console.log('PASS Binotto GT, record per pista: gratis, 5 gettoni a chi lo batte, un premio al giorno per pista.');
