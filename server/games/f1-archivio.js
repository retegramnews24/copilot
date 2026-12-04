// La gara di F1 on paper! nell'archivio del server, a blocchi (analisi di Fable 11.8, il resto della 10.4).
// Prima a ogni scelta di un pilota si riscriveva tutta la gara: in una gara lunga a 8 fino a 875 kB ogni volta, vicino
// al tetto di 2 MB di un valore. La gara cresce con elenchi che si allungano soltanto: le mosse (m.moves) e il
// percorso di ogni auto (m.race.cars[i].path). Questi stanno in blocchi da BLOCK righe ("f1-moves:0",
// "f1-path:3:2"…); "f1" tiene il resto e quante righe ha ogni elenco (stored). A ogni salvataggio si riscrivono solo
// i blocchi che cambiano (di solito l'ultimo di ogni elenco). Una gara salvata nel modo vecchio (tutto in "f1") si
// legge lo stesso e al primo salvataggio passa ai blocchi.
// Prova: tests/f1-archivio.test.mjs.
export const KEY = 'f1',
  BLOCK = 100;
const MAX_KEYS = 128; // chiavi al massimo in una lettura o scrittura dell'archivio

// gli elenchi della gara che crescono: [nome, righe]
function lists(m) {
  const out = [['f1-moves', m.moves || []]];
  m.race?.cars?.forEach((car, i) => out.push(['f1-path:' + i, car.path || []]));
  return out;
}
const blocks = n => Math.ceil(n / BLOCK);

// known: quante righe di ogni elenco sono già nell'archivio (dall'ultima lettura o scrittura).
// Restituisce il nuovo known.
export async function storeRace(storage, m, known = {}) {
  const entries = {},
    stored = {};
  for (const [name, list] of lists(m)) {
    stored[name] = list.length;
    const have = Math.min(known[name] ?? 0, list.length);
    for (let k = Math.floor(have / BLOCK); k < blocks(list.length); k++)
      entries[name + ':' + k] = list.slice(k * BLOCK, (k + 1) * BLOCK);
  }
  // prima i blocchi, poi la gara: "f1" non indica mai un blocco che non c'è
  const keys = Object.keys(entries);
  for (let i = 0; i < keys.length; i += MAX_KEYS)
    await storage.put(Object.fromEntries(keys.slice(i, i + MAX_KEYS).map(k => [k, entries[k]])));
  const race = m.race && { ...m.race, cars: m.race.cars.map(car => ({ ...car, path: [] })) };
  await storage.put(KEY, { ...m, moves: [], race, stored });
  return stored;
}

// { m, known }: la gara intera (m null se non c'è) e quante righe di ogni elenco sono nell'archivio
export async function loadRace(storage) {
  const m = await storage.get(KEY);
  if (!m?.stored) return { m: m ?? null, known: {} };
  const { stored } = m;
  delete m.stored;
  const keys = Object.entries(stored).flatMap(([name, n]) =>
    Array.from({ length: blocks(n) }, (_, k) => name + ':' + k)
  );
  const got = new Map();
  for (let i = 0; i < keys.length; i += MAX_KEYS)
    for (const [k, v] of await storage.get(keys.slice(i, i + MAX_KEYS))) got.set(k, v);
  const join = name =>
    Array.from({ length: blocks(stored[name] ?? 0) }, (_, k) => got.get(name + ':' + k) ?? []).flat();
  m.moves = join('f1-moves');
  m.race?.cars?.forEach((car, i) => (car.path = join('f1-path:' + i)));
  return { m, known: stored };
}
