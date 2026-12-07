// Classifiche dei flipper della Lobby 3D ("Binottoland Grand Prix" e "Binotto GT"): per ogni tavolo i 10 punteggi
// migliori con il nome del giocatore, uno per persona (il suo migliore). Il punteggio arriva dalla Lobby a fine
// partita; al massimo uno ogni 20 secondi per tavolo.
// Contro i punteggi inventati: la partita va annunciata all'inizio (messaggio "pinball-start") e il punteggio di fine
// partita non può superare quello che si fa in quel tempo (PINBALL_RATE punti al secondo, molto più di una partita
// vera). Un punteggio falso già in classifica si toglie con il comando di amministrazione (removePinball).
// L'inizio si salva per persona nello spazio della Lobby (chiave "pinballStart:<id>"), non nel collegamento: il
// telefono apre un collegamento nuovo ogni volta che torna in primo piano o che la rete cade un attimo, e con
// l'inizio scritto nel collegamento vecchio il punteggio di fine partita veniva scartato.
import { RECORDS_KEY, seedRecords, walletKey } from './club-wallet.js';

export const PINBALL_TOP = 10;
export const PINBALL_MAX = 50_000_000;
export const PINBALL_RATE = 20000; // punti al secondo al massimo, più PINBALL_GRACE
export const PINBALL_GRACE = 5000;
export const PINBALL_GAME_MAX = 3 * 3600000; // un inizio più vecchio di 3 ore non vale più
export const PINBALL_START_GAP = 2000; // al massimo un annuncio ogni 2 secondi per tavolo (ogni annuncio è una scrittura)
// tavolo → chiave nello storage (il Grand Prix tiene la chiave di prima)
export const PINBALL_KEYS = { gp: 'pinballTop', gt: 'pinballTopGT' };
export const pinballStartKey = id => 'pinballStart:' + id;

// inizio partita (dal telefono): si segna l'ora, per persona e per tavolo. Il telefono rimanda l'inizio dopo una
// riapertura finché non riceve la conferma (public/lobby-link.js), con lo stesso numero (ref): un inizio rimandato
// non sposta l'ora, altrimenti il punteggio di fine partita sembrerebbe fatto in meno tempo.
// pay(): il gettone della partita (lo scala il server, analisi Fable, area 12, M4); se manca la partita non si segna
// e il punteggio di fine partita non varrà. Un inizio rimandato (stesso ref) non si paga due volte
export async function startPinball(ctx, attachment, table = 'gp', ref = null, pay = null) {
  const id = attachment?.user?.id;
  if (!PINBALL_KEYS[table] || id == null) return false;
  const now = Date.now(),
    starts = (await ctx.storage.get(pinballStartKey(id))) ?? {};
  if (ref != null && starts.refs?.[table] === ref && now - starts[table] < PINBALL_GAME_MAX) return false;
  if (now - (starts[table] || 0) < PINBALL_START_GAP) return false;
  if (pay && !(await pay())) return false;
  const refs = { ...starts.refs };
  if (ref != null) refs[table] = ref;
  else delete refs[table];
  await ctx.storage.put(pinballStartKey(id), { ...starts, [table]: now, refs });
  return true;
}

// valid(score, top): chiamata quando il punteggio è buono (partita annunciata e punteggio possibile), anche se non
// entra in classifica, con il record di tutti di prima (top): serve al premio del record (club-wallet.js)
export async function recordPinball(ctx, attachment, score, table = 'gp', valid = null) {
  const user = attachment?.user,
    key = PINBALL_KEYS[table];
  if (!key || !user?.id || !Number.isInteger(score) || score <= 0 || score > PINBALL_MAX) return false;
  const now = Date.now(),
    stamp = table === 'gp' ? 'pinballAt' : 'pinballAt_' + table;
  // partita annunciata (da questo collegamento o da uno precedente della stessa persona) e punteggio possibile
  // per la sua durata
  const { [table]: started, refs = {}, ...others } = (await ctx.storage.get(pinballStartKey(user.id))) ?? {};
  if (!Number.isFinite(started) || started > now || now - started > PINBALL_GAME_MAX) return false;
  if (score > PINBALL_GRACE + (PINBALL_RATE * (now - started)) / 1000) return false;
  if (now - (attachment[stamp] || 0) < 20000) return false;
  attachment[stamp] = now;
  // un punteggio per partita annunciata
  if (Object.keys(others).length) await ctx.storage.put(pinballStartKey(user.id), { ...others, refs });
  else await ctx.storage.delete(pinballStartKey(user.id));
  const list = (await ctx.storage.get(key)) ?? [];
  // il primo della classifica è il record di tutti di quel tavolo: chi lo supera vince il premio
  await valid?.(score, list[0]?.score);
  const id = String(user.id),
    name = String(user.name || 'Giocatore').slice(0, 24);
  const best = list.find(entry => entry.id === id);
  if (best && best.score >= score) return false;
  const next = [...list.filter(entry => entry.id !== id), { id, name, score, at: now }]
    .sort((a, b) => b.score - a.score || a.at - b.at)
    .slice(0, PINBALL_TOP);
  await ctx.storage.put(key, next);
  return true;
}

// Record sistemati una volta sola (scelte del proprietario, 7 dicembre 2026):
// - flipper azzerati: da quando il salva pallina vale una volta per pallina (public/flipper/physics.js) si gioca con
//   meno palline e i record di prima non si batterebbero più. Si tolgono le due classifiche e i record personali
//   «flipper-gp» e «flipper-gt» nei portafogli;
// - record di tutti dei giochi a punti (RECORDS_KEY in club-wallet.js): la prima volta il più alto dei record
//   personali già salvati (Acquedotto!, Lunar Lander 3D).
// Il segno RECORDS_RESET_KEY salvato nello spazio della Lobby evita di rifarlo. Staging e main hanno spazi diversi:
// succede una volta in ognuno, al primo giro della Lobby dopo il rilascio (lobbyPayload e punteggio di fine partita).
// Per un altro azzeramento in futuro basta alzare RECORDS_RESET.
export const RECORDS_RESET_KEY = 'recordReset';
export const RECORDS_RESET = 1;
const resetChecked = new WeakSet(); // spazi già controllati da quando il Durable Object è sveglio
export async function resetRecordsOnce(ctx) {
  if (!ctx?.storage || resetChecked.has(ctx)) return false;
  if ((await ctx.storage.get(RECORDS_RESET_KEY)) >= RECORDS_RESET) {
    resetChecked.add(ctx);
    return false;
  }
  await ctx.storage.delete(Object.values(PINBALL_KEYS));
  const all = await ctx.storage.list({ prefix: walletKey('') });
  let wallets = 0;
  for (const [key, w] of all) {
    if (!w?.best || !('flipper-gp' in w.best || 'flipper-gt' in w.best)) continue;
    const best = { ...w.best };
    delete best['flipper-gp'];
    delete best['flipper-gt'];
    await ctx.storage.put(key, { ...w, best });
    wallets++;
  }
  await ctx.storage.put(RECORDS_KEY, seedRecords((await ctx.storage.get(RECORDS_KEY)) ?? {}, all));
  await ctx.storage.put(RECORDS_RESET_KEY, RECORDS_RESET);
  resetChecked.add(ctx);
  console.log('record: flipper azzerati (' + wallets + ' portafogli), record di tutti pronti');
  return true;
}

// amministrazione: toglie dalla classifica di un tavolo il punteggio di una persona
export async function removePinball(ctx, table, id) {
  const key = PINBALL_KEYS[table];
  if (!key || id == null) return false;
  const list = (await ctx.storage.get(key)) ?? [];
  const next = list.filter(entry => entry.id !== String(id));
  if (next.length === list.length) return false;
  await ctx.storage.put(key, next);
  return true;
}
