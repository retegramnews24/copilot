// Memoria davanti allo spazio delle stanze (server/core/storage-cache.js): la seconda lettura non va allo spazio,
// le scritture arrivano sempre allo spazio e la memoria resta uguale a lui (righe lette, docs/stato.md).
import assert from 'node:assert/strict';
import { cachedStorage, withStorageCache } from '../server/core/storage-cache.js';

function fakeStorage() {
  const data = new Map();
  const calls = { get: 0, list: 0 };
  const sorted = () => new Map([...data].sort(([a], [b]) => (a < b ? -1 : 1)));
  return {
    data,
    calls,
    async get(k) {
      calls.get++;
      if (Array.isArray(k))
        return new Map(k.filter(x => data.has(x)).map(x => [x, structuredClone(data.get(x))]));
      return structuredClone(data.get(k));
    },
    async list(o = {}) {
      calls.list++;
      return new Map(
        [...sorted()]
          .filter(([k]) => !o.prefix || k.startsWith(o.prefix))
          .map(([k, v]) => [k, structuredClone(v)])
      );
    },
    async put(k, v) {
      if (typeof k === 'string') data.set(k, structuredClone(v));
      else for (const [x, y] of Object.entries(k)) data.set(x, structuredClone(y));
    },
    async delete(k) {
      for (const x of Array.isArray(k) ? k : [k]) data.delete(x);
      return true;
    },
    async deleteAll() {
      data.clear();
    },
    async transaction(f) {
      return f(this);
    },
    getAlarm: async () => 123
  };
}

// chiavi singole: una lettura sola, anche per una chiave che non c'è
{
  const real = fakeStorage(),
    s = cachedStorage(real);
  real.data.set('chat', [{ t: 'ciao' }]);
  assert.deepEqual(await s.get('chat'), [{ t: 'ciao' }]);
  const again = await s.get('chat');
  assert.equal(real.calls.get, 1, 'seconda lettura dalla memoria');
  again.push({ t: 'cambiato senza salvare' });
  assert.deepEqual(await s.get('chat'), [{ t: 'ciao' }], 'chi modifica il valore letto non tocca la memoria');
  assert.equal(await s.get('manca'), undefined);
  assert.equal(await s.get('manca'), undefined);
  assert.equal(real.calls.get, 2, 'anche una chiave che non c’è si ricorda');
  const v = { n: 1 };
  await s.put('manca', v);
  v.n = 2;
  assert.deepEqual(await s.get('manca'), { n: 1 }, 'la memoria tiene il valore scritto, non l’oggetto');
  assert.deepEqual(real.data.get('manca'), { n: 1 }, 'la scrittura arriva allo spazio');
  await s.delete('manca');
  assert.equal(await s.get('manca'), undefined);
  assert.equal(real.data.has('manca'), false);
  await s.put({ a: 1, b: 2 });
  assert.deepEqual(
    await s.get(['a', 'b', 'c']),
    new Map([
      ['a', 1],
      ['b', 2]
    ])
  );
  assert.equal(real.calls.get, 3, 'get di più chiavi: solo quella mai vista va allo spazio');
  assert.equal(await s.getAlarm(), 123, 'il resto passa allo spazio vero');
}

// famiglie (tavoli della Lobby…): lette intere una volta, poi list e get dalla memoria, in ordine di chiave
{
  const real = fakeStorage(),
    s = cachedStorage(real);
  real.data.set('game:b', { n: 2 });
  real.data.set('game:a', { n: 1 });
  real.data.set('altro', 1);
  assert.deepEqual([...(await s.list({ prefix: 'game:' })).keys()], ['game:a', 'game:b']);
  assert.deepEqual(await s.get('game:b'), { n: 2 });
  assert.equal(await s.get('game:zz'), undefined);
  assert.equal(real.calls.list, 1);
  assert.equal(real.calls.get, 0, 'chiavi della famiglia: niente letture una per una');
  await s.put('game:0', { n: 0 });
  await s.delete('game:a');
  assert.deepEqual([...(await s.list({ prefix: 'game:' })).keys()], ['game:0', 'game:b']);
  assert.deepEqual(
    [...(await s.list({ prefix: 'game:' })).keys()],
    [...(await real.list({ prefix: 'game:' })).keys()]
  );
  assert.equal(real.calls.list, 2, 'solo il confronto qui sopra legge lo spazio');
  // un prefisso più lungo dentro una famiglia (avvisi: «queue:<tavolo>:»)
  await s.put('queue:t1:x', 1);
  await s.put('queue:t2:y', 2);
  assert.deepEqual([...(await s.list({ prefix: 'queue:t1:' })).keys()], ['queue:t1:x']);
  // list con altre opzioni, o senza prefisso: allo spazio vero
  const before = real.calls.list;
  await s.list();
  await s.list({ prefix: 'game:', limit: 1 });
  assert.equal(real.calls.list, before + 2);
}

// letture in volo, transazioni, deleteAll, binari e testi lunghi
{
  const real = fakeStorage(),
    s = cachedStorage(real);
  real.data.set('k', 'vecchio');
  const reading = s.get('k');
  await s.put('k', 'nuovo');
  await reading;
  assert.equal(await s.get('k'), 'nuovo', 'una lettura partita prima della scrittura non resta in memoria');
  await s.transaction(async tx => tx.put('k', 'dalla transazione'));
  assert.equal(await s.get('k'), 'dalla transazione', 'dopo una transazione si rilegge');
  await s.deleteAll();
  assert.equal(await s.get('k'), undefined);
  const bytes = new Uint8Array([1, 2, 3]);
  await s.put('file', bytes);
  const gets = real.calls.get;
  await s.get('file');
  await s.get('file');
  assert.equal(real.calls.get, gets + 2, 'i dati binari non restano in memoria');
  await s.put('game:lungo', 'x'.repeat(30000));
  assert.equal((await s.list({ prefix: 'game:' })).get('game:lungo').length, 30000);
}

// withStorageCache: lo stesso ctx, con lo spazio passato dalla memoria
{
  const real = fakeStorage();
  const ctx = {
    storage: real,
    id: 'stanza',
    getWebSockets() {
      return this === ctx ? ['ok'] : [];
    }
  };
  const wrapped = withStorageCache(ctx);
  assert.equal(wrapped.id, 'stanza');
  assert.deepEqual(wrapped.getWebSockets(), ['ok'], 'i metodi del ctx girano sul ctx vero');
  await wrapped.storage.put('x', 1);
  assert.equal(real.data.get('x'), 1);
  assert.equal(withStorageCache({}).storage, undefined, 'ctx senza spazio (prove): uguale');
}

console.log('storage-cache: ok');
