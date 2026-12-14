// Memoria davanti allo spazio di ogni stanza (Durable Object, class Room in worker.js).
// Sul piano gratuito di Cloudflare ogni get/list dello spazio costa «righe lette» (5 milioni al giorno per tutto
// l'account, main e staging insieme): il 14 dicembre 2026 sono finite e l'app si è fermata (docs/stato.md).
// Qui le chiavi lette restano in memoria finché la stanza è sveglia: la seconda lettura della stessa chiave non costa
// niente. Le scritture passano sempre allo spazio vero e aggiornano la memoria nello stesso momento.
// Le famiglie di chiavi in CACHED_PREFIXES (tavoli della Lobby, risultati, avvisi…) si leggono intere una volta sola,
// poi list({prefix}) e get rispondono dalla memoria.
// Non si tengono: dati binari e testi lunghi (file del cinema, pezzi dei backup). Una transazione o deleteAll
// svuotano la memoria (scrivono senza passare di qui).

export const CACHED_PREFIXES = [
  'game:',
  'result:',
  'migrated:',
  'number-connect:',
  'utente:',
  'queue:',
  'done:'
];
const LONG_TEXT = 20000;

const keepable = v =>
  !(v instanceof ArrayBuffer || ArrayBuffer.isView(v) || (typeof v === 'string' && v.length > LONG_TEXT));
const copy = v => (v === undefined || v === null || typeof v !== 'object' ? v : structuredClone(v));
const familyOf = key => CACHED_PREFIXES.find(p => key.startsWith(p));

export function cachedStorage(storage) {
  const values = new Map(); // chiave -> valore (undefined = la chiave non c'è)
  const families = new Map(); // prefisso -> Promise di Map(chiave -> valore), letto intero una volta
  let writes = 0; // scritture fatte: una lettura partita prima di una scrittura non si ricorda
  const clear = () => {
    writes++;
    values.clear();
    families.clear();
  };
  // una famiglia in memoria: se la lettura fallisce si dimentica e la volta dopo si riprova
  const setFamily = (prefix, promise) => {
    families.set(prefix, promise);
    promise.catch(() => {
      if (families.get(prefix) === promise) families.delete(prefix);
    });
  };
  const loadFamily = prefix => {
    if (!families.has(prefix))
      setFamily(
        prefix,
        Promise.resolve(storage.list({ prefix })).then(
          found => new Map([...found].map(([k, v]) => [k, keepable(v) ? v : undefined]))
        )
      );
    return families.get(prefix);
  };
  // ricorda (o dimentica, se undefined) una chiave appena scritta
  const remember = (key, value) => {
    writes++;
    const kept = value !== undefined && keepable(value);
    if (kept || value === undefined)
      values.set(key, copy(value)); // cancellata: si sa che non c'è
    else values.delete(key);
    const prefix = familyOf(key);
    if (prefix && families.has(prefix)) {
      // valore che non si tiene (binario o lungo): la famiglia si rilegge la volta dopo
      if (value !== undefined && !kept) families.delete(prefix);
      else
        setFamily(
          prefix,
          families.get(prefix).then(m => {
            if (value === undefined) m.delete(key);
            else m.set(key, copy(value));
            return m;
          })
        );
    }
  };
  const forget = keys => {
    writes++;
    for (const k of keys) {
      values.delete(k);
      const prefix = familyOf(k);
      if (prefix) families.delete(prefix);
    }
  };
  async function getOne(key) {
    const prefix = typeof storage.list === 'function' && familyOf(key);
    if (prefix) {
      const family = await loadFamily(prefix);
      if (!family.has(key) || family.get(key) !== undefined) return copy(family.get(key));
      return storage.get(key); // c'è ma non si tiene (binario o lungo)
    }
    if (values.has(key)) return copy(values.get(key));
    const before = writes,
      v = await storage.get(key);
    if (keepable(v) && before === writes) values.set(key, copy(v));
    return v;
  }
  const own = {
    async get(key, options) {
      if (Array.isArray(key)) {
        const out = new Map();
        for (const k of key) {
          const v = await getOne(k);
          if (v !== undefined) out.set(k, v);
        }
        return out;
      }
      if (typeof key !== 'string' || options) return storage.get(key, options);
      return getOne(key);
    },
    async list(options) {
      const keys = options ? Object.keys(options) : [];
      const prefix = typeof options?.prefix === 'string' ? familyOf(options.prefix) : null;
      if (!prefix || keys.some(k => k !== 'prefix')) return storage.list(options);
      const family = await loadFamily(prefix);
      if ([...family.values()].some(v => v === undefined)) return storage.list(options);
      return new Map(
        [...family.keys()]
          .filter(k => k.startsWith(options.prefix))
          .sort()
          .map(k => [k, family.get(k)])
      );
    },
    put(key, value, options) {
      const entries = typeof key === 'string' ? [[key, value]] : Object.entries(key || {});
      for (const [k, v] of entries) remember(k, v);
      const writing = storage.put(key, value, options);
      return Promise.resolve(writing).catch(error => {
        forget(entries.map(([k]) => k));
        throw error;
      });
    },
    delete(key, options) {
      const keys = Array.isArray(key) ? key : [key];
      for (const k of keys) remember(k, undefined);
      return Promise.resolve(storage.delete(key, options)).catch(error => {
        forget(keys);
        throw error;
      });
    },
    async deleteAll(options) {
      clear();
      try {
        return await storage.deleteAll(options);
      } finally {
        clear();
      }
    },
    async transaction(closure) {
      clear();
      try {
        return await storage.transaction(closure);
      } finally {
        clear();
      }
    },
    transactionSync(closure) {
      clear();
      try {
        return storage.transactionSync(closure);
      } finally {
        clear();
      }
    }
  };
  return new Proxy(storage, {
    get(target, prop) {
      if (Object.hasOwn(own, prop) && typeof target[prop] === 'function') return own[prop];
      const v = Reflect.get(target, prop);
      return typeof v === 'function' ? v.bind(target) : v;
    }
  });
}

// lo stesso ctx della stanza, con lo spazio passato dalla memoria
export function withStorageCache(ctx) {
  if (!ctx?.storage) return ctx;
  const storage = cachedStorage(ctx.storage);
  return new Proxy(ctx, {
    get(target, prop) {
      if (prop === 'storage') return storage;
      const v = Reflect.get(target, prop);
      return typeof v === 'function' ? v.bind(target) : v;
    }
  });
}
