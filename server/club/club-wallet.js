// Portafoglio del circolo (docs/gettoni.md): Binottocoin (BTN) e gettoni, per persona, nello spazio della Lobby
// (chiave "wallet:<id>", id = numero Telegram). Chi non ce l'ha ancora parte con 100 BTN e 0 gettoni.
// - Cambio alla macchinetta dei gettoni: 1, 5 o 10 BTN, ogni BTN 5 gettoni.
// - Macchinette del cibo: 1 BTN a prodotto (popcorn e cola insieme 2).
// - Giochi: 1 gettone a partita (play). Ogni partita pagata lascia un «biglietto» per quel gioco: a fine partita il
//   telefono può dire il punteggio (record) e, se batte il record personale, vince il premio.
// - Chi vince una partita (tavoli, biliardo, F1, golf, balilla, flipper…) vince il premio (prize, dal server).
// - Premio (scelta del proprietario, 28 novembre 2026): sempre 5 gettoni, che cadono nel vassoio della macchinetta
//   del cambio, solo per chi vince (si prendono lì e si possono cambiare in BTN). In BTN paga solo il jackpot delle slot.
// - Lega Giochi Binottoland (sala tavoli): 1 BTN a settimana, pagato in anticipo, rinnovo automatico ogni 7 giorni.
//   Al rinnovo senza 1 BTN, una settimana di credito (saldo a -1, si paga col prossimo BTN che arriva); se il saldo è
//   già sotto zero l'iscrizione si sospende.
// I messaggi arrivano dalla Lobby con un numero (ref): il telefono li rimanda finché non riceve la conferma
// (public/lobby-link.js), quindi un numero già visto non si paga due volte. Il saldo va sotto zero solo per il
// credito della Lega (al massimo -1).
import { COIN_GAMES } from '../../public/coin-games.js';
import {
  PISTA_BASE,
  conSalite,
  giroMassimo,
  giroMinimo,
  nomePista,
  pistaEsiste
} from '../../public/binotto-gt/circuiti.js';
import { nomeVeicolo, veicoloEsiste } from '../../public/binotto-gt/veicoli.js';
import { nomeProva, provaEsiste, tempoMinimo } from '../../public/binotto-rally/prove.js';
import * as KART from '../../public/sbinno-kart/piste.js';
import { BUY } from '../../public/roulette-rules.js';
import {
  JACKPOT_START,
  JACKPOT_STEP,
  SLOT_BETS,
  SLOT_MACHINES,
  pickSymbol,
  slotWin
} from '../../public/slot-rules.js';
import {
  BONUS_SEEDS,
  FREE_MAX,
  MODERN_BETS,
  MODERN_JACKPOT_START,
  MODERN_JACKPOT_STEP,
  MODERN_MACHINES,
  SPECIAL,
  bonusPlay,
  modernWin,
  randomExpand,
  randomStops
} from '../../public/slot-moderne-rules.js';

// slot machine (docs/slot.md): un jackpot solo per le tre macchine, in BTN; resto = gettoni giocati verso il
// prossimo BTN
export const JACKPOT_KEY = 'slot:jackpot';
export async function readJackpot(ctx) {
  const j = await ctx.storage.get(JACKPOT_KEY);
  return {
    btn: Number.isInteger(j?.btn) && j.btn >= JACKPOT_START ? j.btn : JACKPOT_START,
    resto: Number.isInteger(j?.resto) && j.resto >= 0 ? j.resto : 0
  };
}
// slot moderne (docs/slot.md, «Slot moderne»): un jackpot per macchina, «slot:jackpot:<macchina>»
export const modernJackpotKey = m => 'slot:jackpot:' + m;
export async function readModernJackpot(ctx, m) {
  const j = await ctx.storage.get(modernJackpotKey(m));
  return {
    btn: Number.isInteger(j?.btn) && j.btn >= MODERN_JACKPOT_START ? j.btn : MODERN_JACKPOT_START,
    resto: Number.isInteger(j?.resto) && j.resto >= 0 ? j.resto : 0
  };
}
export async function readModernJackpots(ctx) {
  const out = {};
  for (const m of MODERN_MACHINES) out[m] = (await readModernJackpot(ctx, m)).btn;
  return out;
}
// numero a caso tra 0 e 1 per i rulli (crypto, non Math.random)
const cryptoRandom = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;

// 100 BTN a testa (5 dicembre 2026; dal 28 novembre erano 50): `dote` nel portafoglio dice quanti BTN iniziali ha già
// avuto; chi ha meno della dote di oggi riceve la differenza una volta sola, alla prima lettura (load).
export const WALLET_START = 100;
const OLD_START = 50; // portafogli nati prima della `dote`
export const COIN_RATE = 5;
export const CHANGE_STEPS = [1, 5, 10];
// cibo: macchinette della Lobby e chioschi del Lunapark (luna-*), 1 BTN
export const FOOD_PRICE = {
  vend: 1,
  dog: 1,
  pop: 1,
  'pop-tutti': 2,
  birre: 1, // distributore delle birre (docs/frigo-birre.md)
  'luna-zucchero': 1,
  'luna-gelato': 1,
  'luna-crepe': 1,
  'luna-waffle': 1,
  'luna-granita': 1,
  'luna-bibita': 1
};
export const LEAGUE_PRICE = 1;
export const PRIZE_GETTONI = 5; // premio di ogni vittoria o record battuto
export const PRIZE_TRAY = 'coin'; // nel vassoio della macchinetta del cambio
export const WEEK = 7 * 24 * 3600 * 1000;
// giochi che si pagano con un gettone: l'elenco è uno solo, in public/coin-games.js
export { COIN_GAMES };
const REFS = 12; // numeri recenti ricordati
const TICKETS = 5; // biglietti tenuti per gioco
export const walletKey = id => 'wallet:' + id;
// id del portafoglio da un giocatore dei tavoli ('tg:123' → 123); i bot non hanno portafoglio
export const walletId = player => {
  const s = String(player ?? '');
  return /^tg:\d+$/.test(s) ? s.slice(3) : /^\d+$/.test(s) ? s : null;
};

// Vittorie e record dichiarati dal telefono (analisi Fable, area 12, M1): solo per i giochi che li hanno davvero.
// Scelte del proprietario del 7 dicembre 2026 (docs/gettoni.md, «Pagare e vincere gioco per gioco»): nei giochi da
// soli 1 gettone all'apertura, poi si gioca finché non si esce.
// - vittoria (win): Pong contro il computer (solo la prima vinta dopo il gettone) e giochi a premio del Lunapark;
//   Ruggine 89 non più (niente premio per la singola gara, solo il finale);
// - punteggio (score): giochi da soli col record di tutti, con un tetto (Acquedotto!: livello raggiunto; Lunar
//   Lander: somma delle 5 missioni, al massimo 1000 l'una; Moto Trial da soli: tempo dei 10 circuiti in millesimi,
//   vince il più basso). Al massimo un premio per gettone, anche se il record si supera più volte;
// - finale (final): tutti i livelli finiti (Lunar Lander, Ruggine 89, Moto Trial da soli), 10 gettoni una volta sola
//   per gioco.
// Solo questi giochi lasciano il «biglietto» quando si pagano: le giostre e i giochi che il premio lo prendono dal server
// (tavoli, biliardo, F1, Golf, Pong online, balilla, flipper, Zona, Moto Trial in più, Binotto Simulator…) no.
export const WIN_GAMES = [
  'pong',
  'luna-tiro',
  'luna-pesca',
  'luna-anelli',
  'luna-pugno',
  'luna-calcinculo',
  'luna-autoscontri'
];
// Binotto GT da soli (docs/binotto-gt.md): giro migliore pulito in millesimi, vince il più basso, mai sotto i 45 secondi
export const SCORE_CAP = {
  acquedotto: 100,
  'lunar-lander-3d': 5000,
  'moto-trial': 4 * 3600000,
  'binotto-gt': 10 * 60000
};
export const LOWER_WINS = ['moto-trial', 'binotto-gt']; // record a tempo: vince il più basso
const SCORE_MIN = { 'binotto-gt': 45000 };
export const FINAL_GAMES = ['lunar-lander-3d', 'ruggine-89', 'moto-trial'];
export const FINAL_PRIZE = 10;
// Number Connect: il record lo controlla il server rifacendo la partita (lobby-hub.js), ma il premio vuole il biglietto
const TICKET_GAMES = [...WIN_GAMES, ...Object.keys(SCORE_CAP), ...FINAL_GAMES, 'number-connect'];
// (i record di Binotto GT pista per pista hanno la chiave «binotto-gt:<pista>», quelli di Binotto Rally prova per
// prova «binotto-rally:<prova>», quelli di Sbinno Kart «sbinno-kart:<pista>»: tempi, vince il più basso)
const better = (game, score, top) =>
  LOWER_WINS.includes(game) || /^(binotto-gt|binotto-rally|sbinno-kart):/.test(game)
    ? score < top
    : score > top;
const KART_MAX = 5 * 60000; // un giro di kart in più di 5 minuti non è un record
const RALLY_MAX = 15 * 60000; // una prova speciale in più di 15 minuti non è un record
const DAY = 24 * 3600000;
export const MIN_PLAY = 10000; // tra il gettone e la vittoria (o il record) passano almeno 10 secondi
// ...tranne i giochi del parco che si vincono in fretta: al pugno forte un colpo buono al primo tiro arriva 3-4 secondi
// dopo il gettone, e coi 10 secondi il premio vero veniva rifiutato (analisi Fable, area 13, R3)
// e i giochi lunghi contro il computer: una gara di Ruggine 89 e una partita a Pong durano di più (area 13, R5)
export const MIN_PLAY_BY = {
  'luna-pugno': 2000,
  'luna-pesca': 3000,
  'luna-anelli': 3000,
  'luna-tiro': 5000,
  'ruggine-89': 30000, // tre giri con gli avversari
  pong: 20000
};
const minPlay = game => MIN_PLAY_BY[game] ?? MIN_PLAY;
// un gettone dei giochi a punti vale per i punteggi mandati entro 6 ore (il server non sa quando si esce dal cabinato)
export const SCORE_TTL = 6 * 3600000;
// Giochi col premio dato dal server (analisi Fable, area 12, M4; scelta del proprietario: il gettone lo scala il
// server quando la partita comincia). Il gettone messo dal telefono (cabinato, flipper, balilla, gettoniera della
// Zona, pagina Giochi) lascia un «ingresso» per quel gioco; quando la partita comincia il server consuma l'ingresso
// (enterGame) oppure, se non c'è, scala lui il gettone; senza nessuno dei due la partita non parte (INSERT COIN).
// Zona Operativa: alla gettoniera si paga l'entrata, e un gettone vale un premio solo (scelta del proprietario): il
// premio della squadra che vince consuma l'ingresso, senza ingresso niente premio (gli amici che passano gratis con te
// giocano, ma non vincono gettoni).
export const SERVER_GAMES = [
  'flipper-gp',
  'flipper-gt',
  'balilla',
  'pong',
  'zona',
  'f1-on-paper',
  'golf-with-your-gay-friends',
  'biliardo'
];
const ENTRIES = 3; // ingressi tenuti per gioco
export const SLOT_GAP = 2000; // slot: al massimo un giro ogni 2 secondi a testa
export const ENTRY_TTL = 6 * 3600000; // un ingresso vale 6 ore
const intOr = (v, d, min = 0) => (Number.isInteger(v) && v >= min ? v : d);
// BTN: la dote solo a chi non ha ancora un portafoglio; un saldo rovinato diventa 0 (prima tornava alla dote: analisi Fable, M2)
function cleanBtn(w) {
  if (!w) return WALLET_START;
  if (Number.isInteger(w.btn) && w.btn >= -1) return w.btn;
  console.warn('portafoglio: saldo BTN non valido, rimesso a 0', w.btn);
  return 0;
}
const clean = w => ({
  btn: cleanBtn(w),
  dote: w ? intOr(w.dote, OLD_START) : WALLET_START,
  gettoni: intOr(w?.gettoni, 0),
  refs: Array.isArray(w?.refs) ? w.refs.filter(Number.isFinite).slice(-REFS) : [],
  lega:
    w?.lega && Number.isFinite(w.lega.until)
      ? { until: w.lega.until, ...(w.lega.off ? { off: true } : {}) }
      : null,
  best: w?.best && typeof w.best === 'object' ? { ...w.best } : {},
  tickets: w?.tickets && typeof w.tickets === 'object' ? { ...w.tickets } : {},
  ticketAt: w?.ticketAt && typeof w.ticketAt === 'object' ? { ...w.ticketAt } : {}, // quando è stato pagato l'ultimo
  finali: w?.finali && typeof w.finali === 'object' ? { ...w.finali } : {}, // premio del finale già preso, per gioco
  premi: Array.isArray(w?.premi) ? w.premi.slice(-PREMI) : [], // ultimi premi e regali (toTray), per /premi
  entry: cleanEntries(w?.entry), // ingressi pagati dei giochi premiati dal server
  slot: w?.slot && Array.isArray(w.slot.r) ? { ...w.slot } : null, // l'ultimo giro alla slot
  gratis: cleanFree(w?.gratis), // giri gratis ancora da fare alle slot moderne
  vassoio: cleanTrays(w?.vassoio),
  // regalo di ogni giorno (giftDaily): l'ultimo giorno avuto e quello col messaggio ancora da far vedere
  regalo: typeof w?.regalo === 'string' ? w.regalo : '',
  regaloDaLeggere: typeof w?.regaloDaLeggere === 'string' ? w.regaloDaLeggere : '',
  // Binotto GT: quando ha preso l'ultimo premio del record, pista per pista (un premio al giorno per pista)
  gtPremi: w?.gtPremi && typeof w.gtPremi === 'object' ? { ...w.gtPremi } : {},
  // Binotto Rally: lo stesso, prova per prova
  rallyPremi: w?.rallyPremi && typeof w.rallyPremi === 'object' ? { ...w.rallyPremi } : {},
  // Sbinno Kart: lo stesso, pista per pista
  kartPremi: w?.kartPremi && typeof w.kartPremi === 'object' ? { ...w.kartPremi } : {}
});
// Regalo di ogni giorno (scelta del proprietario, 7 dicembre 2026): dopo mezzanotte (ora italiana) chi entra nell'app
// almeno una volta riceve 10 BTN nel vassoio della macchinetta del cambio, la cassa della Lobby, e un messaggio di
// ringraziamento (la finestra la fa vedere l'app finché non si preme OK: wallet-regalo-visto). Vale da subito, anche
// per oggi.
export const GIFT_BTN = 10;
const ROME_DAY = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Rome',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});
export const romeDay = (now = Date.now()) => {
  const p = Object.fromEntries(ROME_DAY.formatToParts(new Date(now)).map(x => [x.type, x.value]));
  return p.year + '-' + p.month + '-' + p.day; // 2026-12-07
};
// all'entrata nella Lobby (lobby-hub.js, socketRoute): il regalo, se oggi non c'è ancora stato; null se c'era già
export async function giftDaily(ctx, id, now = Date.now()) {
  if (id == null) return null;
  const w = await load(ctx, id, now);
  const day = romeDay(now);
  if (w.regalo === day) return null;
  w.regalo = day;
  w.regaloDaLeggere = day;
  toTray(w, PRIZE_TRAY, 0, GIFT_BTN, 'regalo del giorno');
  await ctx.storage.put(walletKey(id), w);
  return w;
}
// la finestra del regalo è stata vista (OK): non si fa più vedere
export async function giftSeen(ctx, id, now = Date.now()) {
  if (id == null) return null;
  const w = await load(ctx, id, now);
  if (w.regaloDaLeggere) {
    w.regaloDaLeggere = '';
    await ctx.storage.put(walletKey(id), w);
  }
  return w;
}
// giri gratis delle slot moderne, per macchina: {n: quanti restano, sym: il simbolo che si allarga, bet: la puntata
// del giro che li ha dati}
function cleanFree(v) {
  const out = {};
  for (const m of MODERN_MACHINES) {
    const f = v?.[m];
    if (
      Number.isInteger(f?.n) &&
      f.n > 0 &&
      Number.isInteger(f.sym) &&
      f.sym >= 0 &&
      f.sym < SPECIAL &&
      MODERN_BETS.includes(f.bet)
    )
      out[m] = { n: Math.min(FREE_MAX, f.n), sym: f.sym, bet: f.bet };
  }
  return out;
}

// Vassoi (scelte del proprietario, 28 novembre 2026): quello che esce dalla macchinetta dei gettoni (gettoni, o BTN
// col cambio indietro) e le vincite delle slot (gettoni e jackpot in BTN) restano nel vassoio di quella macchina, solo
// per te, finché non li prendi (wallet-take); si accumulano e ci restano anche se esci dal circolo. Per giocare o
// cambiare si usa il saldo: quello che sta nel vassoio va preso prima.
export const TRAYS = [
  'coin',
  'slot-rossa',
  'slot-oro',
  'slot-nera',
  ...MODERN_MACHINES.map(m => 'slot-' + m),
  'roulette' // le vincite della roulette: le fiches nella fessura davanti al tuo posto
];
function cleanEntries(v) {
  const out = {};
  for (const g of SERVER_GAMES) {
    const e = v?.[g];
    if (Number.isInteger(e?.n) && e.n > 0 && Number.isFinite(e.at))
      out[g] = { n: Math.min(ENTRIES, e.n), at: e.at };
  }
  return out;
}
function cleanTrays(v) {
  const out = {};
  for (const m of TRAYS) {
    const t = v?.[m],
      gettoni = intOr(t?.gettoni, 0),
      btn = intOr(t?.btn, 0);
    if (gettoni || btn) out[m] = { gettoni, btn };
  }
  return out;
}
// why: perché (premio, regalo, amministratore): finisce negli ultimi PREMI movimenti del portafoglio, che la riga di
// comando fa vedere con /premi (riga-comando.js)
export const PREMI = 10;
function toTray(w, m, gettoni = 0, btn = 0, why = '') {
  if (!gettoni && !btn) return;
  const t = w.vassoio[m] || { gettoni: 0, btn: 0 };
  w.vassoio[m] = { gettoni: t.gettoni + gettoni, btn: t.btn + btn };
  if (why)
    w.premi = [...w.premi, { at: Date.now(), g: gettoni, b: btn, why: String(why).slice(0, 40) }].slice(
      -PREMI
    );
}

// rinnovo automatico della Lega: una settimana alla volta, finché si arriva a oggi
export function renewLeague(w, now = Date.now()) {
  let changed = false;
  for (let i = 0; i < 520 && w.lega && !w.lega.off && w.lega.until <= now; i++) {
    if (w.btn >= LEAGUE_PRICE) w.btn -= LEAGUE_PRICE;
    else if (w.btn === 0)
      w.btn = -1; // una settimana di credito
    else {
      w.lega = { until: w.lega.until, off: true }; // ancora sotto zero: sospesa
      changed = true;
      break;
    }
    w.lega = { until: w.lega.until + WEEK };
    changed = true;
  }
  return changed;
}
export const leagueActive = (w, now = Date.now()) => !!w?.lega && !w.lega.off && w.lega.until > now;

async function load(ctx, id, now) {
  const w = clean(await ctx.storage.get(walletKey(id)));
  let changed = false;
  if (w.dote < WALLET_START) {
    w.btn += WALLET_START - w.dote; // la differenza della dote, una volta sola
    w.dote = WALLET_START;
    changed = true;
  }
  if (renewLeague(w, now) || changed) await ctx.storage.put(walletKey(id), w);
  return w;
}

export async function readWallet(ctx, attachment, now = Date.now()) {
  const id = attachment?.user?.id;
  if (id == null) return null;
  return load(ctx, id, now);
}

// cosa fa un messaggio del telefono: {btn: BTN da togliere, gettoni: da aggiungere (o togliere), …}
export function walletCost(b) {
  if (b?.type === 'wallet-change') {
    if (!CHANGE_STEPS.includes(b.btn)) return null;
    // dalla stessa fessura entrano i BTN o i gettoni; quello che esce cade nel vassoio della macchinetta
    // indietro (back): i gettoni tornano BTN, allo stesso cambio
    if (b.back === true) return { btn: 0, gettoni: -b.btn * COIN_RATE, tray: { m: 'coin', btn: b.btn } };
    return { btn: b.btn, gettoni: 0, tray: { m: 'coin', gettoni: b.btn * COIN_RATE } };
  }
  if (b?.type === 'wallet-take') return TRAYS.includes(b.m) ? { take: b.m } : null;
  if (b?.type === 'wallet-slot') {
    if (MODERN_MACHINES.includes(b.m))
      return MODERN_BETS.includes(b.bet) ? { slot: true, modern: true, bet: b.bet, m: b.m } : null;
    return SLOT_BETS.includes(b.bet) && SLOT_MACHINES.includes(b.m)
      ? { slot: true, bet: b.bet, m: b.m }
      : null;
  }
  if (b?.type === 'wallet-pay') {
    const key = b.m === 'pop' && b.k === 'tutti' ? 'pop-tutti' : b.m;
    // solo i nomi propri dell'elenco: 'constructor', 'toString'… non sono prezzi (analisi Fable, M2)
    const price = typeof key === 'string' && Object.hasOwn(FOOD_PRICE, key) ? FOOD_PRICE[key] : 0;
    return Number.isInteger(price) && price > 0 ? { btn: price, gettoni: 0 } : null;
  }
  if (b?.type === 'wallet-play')
    return COIN_GAMES.includes(b.game) ? { btn: 0, gettoni: -1, game: b.game } : null;
  if (b?.type === 'wallet-league') return { btn: LEAGUE_PRICE, gettoni: 0, league: true };
  // vittoria (win), finale (final) o record (score), solo per i giochi che li hanno (WIN_GAMES, FINAL_GAMES, SCORE_CAP)
  if (b?.type === 'wallet-record') {
    if (b.win === true)
      return WIN_GAMES.includes(b.game) ? { btn: 0, gettoni: 0, game: b.game, record: -1, win: true } : null;
    if (b.final === true)
      return FINAL_GAMES.includes(b.game)
        ? { btn: 0, gettoni: 0, game: b.game, record: -1, final: true }
        : null;
    // Binotto GT: Singolo gratis e un record di tutti per pista (scelte del proprietario, 10 dicembre 2026); con la
    // guida nuova (25 dicembre 2026) per pista e veicolo. Senza veicolo è un gioco rimasto aperto con la guida di
    // prima: il suo tempo va al record vecchio e non tocca quelli nuovi
    if (b.game === 'binotto-gt') {
      const pista = pistaEsiste(b.pista) ? b.pista : PISTA_BASE;
      const min = giroMinimo(pista, b.auto);
      return Number.isInteger(b.score) &&
        b.score >= min &&
        b.score <= Math.max(SCORE_CAP['binotto-gt'], giroMassimo(pista))
        ? {
            btn: 0,
            gettoni: 0,
            game: 'binotto-gt',
            record: b.score,
            pista,
            ...(veicoloEsiste(b.auto) ? { auto: b.auto } : {}),
            // piste con le salite vere: record da zero (scelta del proprietario, 26 dicembre 2026). Chi ha ancora
            // aperto il gioco con la pista piana non manda «salite»: il suo tempo va al record vecchio
            ...(veicoloEsiste(b.auto) && b.salite === true && conSalite(pista) ? { salite: true } : {}),
            // la GT con la sua fisica (docs/binotto-gt.md, «Fisica da pista»): record da zero (scelta del proprietario, 27
            // dicembre 2026). Chi ha ancora aperto il gioco di prima non manda «fisica» e va al record vecchio
            ...(b.auto === 'gt' && b.fisica === true ? { fisica: true } : {})
          }
        : null;
    }
    // Binotto Rally: gratis come Binotto GT, un record di tutti per prova speciale (scelta del proprietario, 17
    // dicembre 2026); il tempo non può essere sotto il minimo della prova (150 km/h di media, prove.js)
    if (b.game === 'binotto-rally') {
      if (!provaEsiste(b.prova)) return null;
      return Number.isInteger(b.score) && b.score >= tempoMinimo(b.prova) && b.score <= RALLY_MAX
        ? { btn: 0, gettoni: 0, game: 'binotto-rally', record: b.score, prova: b.prova }
        : null;
    }
    // Sbinno Kart: gratis, un record di tutti per pista (scelta del proprietario, 24 dicembre 2026); il giro non può
    // stare sotto il minimo della pista (piste.js)
    if (b.game === 'sbinno-kart') {
      if (!KART.pistaEsiste(b.pista)) return null;
      return Number.isInteger(b.score) && b.score >= KART.giroMinimo(b.pista) && b.score <= KART_MAX
        ? { btn: 0, gettoni: 0, game: 'sbinno-kart', record: b.score, kart: b.pista }
        : null;
    }
    const cap = typeof b.game === 'string' && Object.hasOwn(SCORE_CAP, b.game) ? SCORE_CAP[b.game] : -1;
    // un tempo vale da 1 millesimo in su (0 sarebbe il record imbattibile)
    const min = Object.hasOwn(SCORE_MIN, b.game) ? SCORE_MIN[b.game] : LOWER_WINS.includes(b.game) ? 1 : 0;
    return Number.isInteger(b.score) && b.score >= min && b.score <= cap
      ? { btn: 0, gettoni: 0, game: b.game, record: b.score }
      : null;
  }
  return null;
}

// fa il cambio, il pagamento, la partita, l'iscrizione o il record; risponde con il saldo, se è andato (ok) e se ha
// dato un premio (prize)
export async function useWallet(ctx, attachment, b, now = Date.now(), rnd = cryptoRandom) {
  const id = attachment?.user?.id,
    cost = walletCost(b);
  if (id == null || !cost) return null;
  const w = await load(ctx, id, now),
    ref = Number.isFinite(b.ref) ? b.ref : null;
  if (ref != null && w.refs.includes(ref))
    // un giro già fatto: si rimanda lo stesso risultato (il telefono aspetta i rulli)
    return { ...w, ok: true, again: true, ...(cost.slot && w.slot?.ref === ref ? { slot: w.slot } : {}) };
  let prize = 0;
  if (cost.modern) {
    // slot moderne (docs/slot.md): 5 rulli, 10 linee, giri gratis col simbolo che si allarga, jackpot per macchina.
    // Stesso freno delle altre: un giro ogni 2 secondi a testa, anche nei giri gratis.
    if (Number.isFinite(w.slot?.at) && now - w.slot.at < SLOT_GAP && now >= w.slot.at)
      return { ...w, ok: false };
    const f = w.gratis[cost.m],
      free = !!f,
      bet = free ? f.bet : cost.bet; // nei giri gratis vale la puntata del giro che li ha dati
    if (!free && w.gettoni < bet) return { ...w, ok: false };
    const jp = await readModernJackpot(ctx, cost.m);
    if (!free) {
      w.gettoni -= bet;
      jp.resto += bet;
      jp.btn += Math.floor(jp.resto / MODERN_JACKPOT_STEP);
      jp.resto %= MODERN_JACKPOT_STEP;
    }
    const r = randomStops(rnd),
      win = modernWin(r, free ? f.sym : -1),
      // tre bonus sui rulli 1, 3 e 5: il minigioco della macchina, deciso qui dal seme (il telefono lo rifà uguale)
      bonus = win.bonus ? Math.floor(rnd() * BONUS_SEEDS) % BONUS_SEEDS : -1,
      bonusWin = bonus >= 0 ? bonusPlay(cost.m, bonus).total * bet : 0,
      gettoni = win.total * bet + bonusWin,
      btn = win.jackpot ? jp.btn : 0;
    toTray(w, 'slot-' + cost.m, gettoni, btn);
    if (win.jackpot) jp.btn = MODERN_JACKPOT_START;
    await ctx.storage.put(modernJackpotKey(cost.m), jp);
    // giri gratis: 3 o più speciali ne danno 10 (anche durante i giri gratis); il simbolo si sceglie all'inizio
    let left = free ? f.n - 1 : 0,
      sym = free ? f.sym : -1;
    if (win.free) {
      if (!free) sym = randomExpand(rnd);
      left = Math.min(FREE_MAX, left + win.free);
    }
    if (left > 0) w.gratis[cost.m] = { n: left, sym, bet };
    else delete w.gratis[cost.m];
    w.slot = {
      ref,
      m: cost.m,
      bet,
      r,
      free,
      giri: left,
      sym,
      bonus,
      bonusWin,
      gettoni,
      btn,
      combo: win.jackpot ? 'jackpot' : bonus >= 0 ? 'bonus' : win.free ? 'gratis' : '',
      jackpot: jp.btn,
      at: now
    };
  } else if (cost.slot) {
    if (w.gettoni < cost.bet) return { ...w, ok: false };
    // freno: un giro ogni 2 secondi a testa (un giro vero dura di più: i rulli si fermano dopo circa 2,5 s). Prima uno
    // script faceva migliaia di giri al minuto e incassava il 10% in più di tutto (analisi Fable, area 12, M14)
    if (Number.isFinite(w.slot?.at) && now - w.slot.at < SLOT_GAP && now >= w.slot.at)
      return { ...w, ok: false };
    const jp = await readJackpot(ctx);
    w.gettoni -= cost.bet;
    jp.resto += cost.bet;
    jp.btn += Math.floor(jp.resto / JACKPOT_STEP);
    jp.resto %= JACKPOT_STEP;
    const r = [0, 1, 2].map(() => pickSymbol(rnd())),
      win = slotWin(r),
      gettoni = win.gettoni * cost.bet,
      btn = win.jackpot ? jp.btn : 0;
    toTray(w, 'slot-' + cost.m, gettoni, btn); // le vincite cadono nel vassoio della slot
    if (win.jackpot) jp.btn = JACKPOT_START;
    await ctx.storage.put(JACKPOT_KEY, jp);
    w.slot = { ref, m: cost.m, bet: cost.bet, r, gettoni, btn, combo: win.combo, jackpot: jp.btn, at: now };
  } else if (cost.take) {
    // prendi tutto quello che c'è nel vassoio: va nel saldo
    const t = w.vassoio[cost.take];
    if (!t) return { ...w, ok: true, taken: { gettoni: 0, btn: 0 } };
    w.gettoni += t.gettoni;
    w.btn += t.btn;
    delete w.vassoio[cost.take];
    w.taken = { m: cost.take, ...t };
  } else if (cost.league) {
    if (leagueActive(w, now)) return { ...w, ok: true };
    if (w.btn < LEAGUE_PRICE) return { ...w, ok: false };
    w.btn -= LEAGUE_PRICE;
    w.lega = { until: now + WEEK };
  } else if (cost.pista) {
    // Binotto GT da soli, gratis: record di tutti della pista col veicolo (chiave «binotto-gt:<pista>:<veicolo>»; quelle
    // «binotto-gt:<pista>» sono della guida di prima e restano come sono); il primo tempo lo fissa e basta, chi lo supera vince 5
    // gettoni, al massimo un premio al giorno per pista (senza gettone non c'è il biglietto che lo limita: scelta di
    // Claude da confermare, docs/binotto-gt.md)
    // con le salite vere la chiave finisce con «:salite»: quelle senza sono della pista piana e restano come sono;
    // con la fisica nuova della GT finisce con «:pista», per lo stesso motivo
    const chiave =
      'binotto-gt:' +
      cost.pista +
      (cost.auto ? ':' + cost.auto : '') +
      (cost.salite ? ':salite' : '') +
      (cost.fisica ? ':pista' : '');
    w.gtPremi = w.gtPremi && typeof w.gtPremi === 'object' ? w.gtPremi : {};
    // il record dell'Autodromo di prima (chiave «binotto-gt») diventa quello della pista, la prima volta
    if (cost.pista === PISTA_BASE && !cost.auto) {
      const rec = (await ctx.storage.get(RECORDS_KEY)) ?? {};
      if (!rec[chiave] && rec['binotto-gt']) {
        rec[chiave] = rec['binotto-gt'];
        await ctx.storage.put(RECORDS_KEY, rec);
      }
    }
    if (
      (await beatRecord(ctx, chiave, cost.record, id, now)) &&
      !(now - (w.gtPremi[cost.pista] || 0) < DAY)
    ) {
      w.gtPremi[cost.pista] = now;
      prize = PRIZE_GETTONI;
    }
    if (!Number.isFinite(w.best[chiave]) || cost.record < w.best[chiave]) w.best[chiave] = cost.record;
    toTray(
      w,
      PRIZE_TRAY,
      prize,
      0,
      'Binotto GT · record ' + nomePista(cost.pista) + (cost.auto ? ' · ' + nomeVeicolo(cost.auto) : '')
    );
  } else if (cost.prova) {
    // Binotto Rally da soli, gratis: record di tutti della prova (chiave «binotto-rally:<prova>»); chi lo supera vince
    // 5 gettoni, al massimo un premio al giorno per prova (come Binotto GT)
    const chiave = 'binotto-rally:' + cost.prova;
    w.rallyPremi = w.rallyPremi && typeof w.rallyPremi === 'object' ? w.rallyPremi : {};
    if (
      (await beatRecord(ctx, chiave, cost.record, id, now)) &&
      !(now - (w.rallyPremi[cost.prova] || 0) < DAY)
    ) {
      w.rallyPremi[cost.prova] = now;
      prize = PRIZE_GETTONI;
    }
    if (!Number.isFinite(w.best[chiave]) || cost.record < w.best[chiave]) w.best[chiave] = cost.record;
    toTray(w, PRIZE_TRAY, prize, 0, 'Binotto Rally · record ' + nomeProva(cost.prova));
  } else if (cost.kart) {
    // Sbinno Kart da soli, gratis: record di tutti della pista (chiave «sbinno-kart:<pista>»); chi lo supera vince 5
    // gettoni, al massimo un premio al giorno per pista (come Binotto GT e Rally)
    const chiave = 'sbinno-kart:' + cost.kart;
    w.kartPremi = w.kartPremi && typeof w.kartPremi === 'object' ? w.kartPremi : {};
    if (
      (await beatRecord(ctx, chiave, cost.record, id, now)) &&
      !(now - (w.kartPremi[cost.kart] || 0) < DAY)
    ) {
      w.kartPremi[cost.kart] = now;
      prize = PRIZE_GETTONI;
    }
    if (!Number.isFinite(w.best[chiave]) || cost.record < w.best[chiave]) w.best[chiave] = cost.record;
    toTray(w, PRIZE_TRAY, prize, 0, 'Sbinno Kart · record ' + KART.nomePista(cost.kart));
  } else if (cost.record != null) {
    const g = cost.game;
    // una partita vera dura almeno 10 secondi dal gettone (meno per i giochi veloci del parco)
    if (Number.isFinite(w.ticketAt[g]) && now - w.ticketAt[g] < minPlay(g)) return { ...w, ok: false };
    if (cost.win) {
      // vittoria: un premio per gettone (Pong contro il computer: solo la prima vinta dopo il gettone, scelta del
      // proprietario, 7 dicembre 2026). Un'attesa per biglietto: prima si pagavano 5 biglietti, si aspettavano 10
      // secondi e si dichiaravano 5 vittorie di fila (analisi Fable, area 13, R5)
      if (!(w.tickets[g] > 0)) return { ...w, ok: false };
      w.tickets[g]--;
      w.ticketAt[g] = now;
      prize = PRIZE_GETTONI;
    } else {
      // punteggio e finale: il gettone vale finché si resta nel cabinato (scelta del proprietario, 7 dicembre 2026);
      // il server non sa quando si esce, quindi valgono entro SCORE_TTL dall'ultimo gettone
      if (!(now - w.ticketAt[g] <= SCORE_TTL)) return { ...w, ok: false };
      if (cost.final) {
        // tutti i livelli finiti: 10 gettoni, una volta sola per gioco
        if (!w.finali[g]) {
          w.finali[g] = now;
          prize = FINAL_PRIZE;
        }
      } else {
        // record di tutti: vince chi lo supera, anche di 1 punto (o di 1 millesimo nei tempi), al massimo un premio
        // per gettone (il biglietto si consuma col premio); il record sale lo stesso. Il record personale resta solo
        // per ricordo
        if ((await beatRecord(ctx, g, cost.record, id, now)) && w.tickets[g] > 0) {
          w.tickets[g]--;
          prize = PRIZE_GETTONI;
        }
        if (!Number.isFinite(w.best[g]) || better(g, cost.record, w.best[g])) w.best[g] = cost.record;
      }
    }
    toTray(w, PRIZE_TRAY, prize, 0, g + (cost.final ? ' · finale' : cost.win ? ' · vittoria' : ' · record'));
  } else {
    // i BTN contano solo se si spendono: col saldo sotto zero (credito della Lega) si possono ancora giocare i
    // gettoni e cambiarli in BTN, che è il modo di pagare il debito ora che i premi sono gettoni
    // ogni costo dev'essere un numero intero (un prezzo sbagliato non deve rovinare il saldo)
    if (!Number.isInteger(cost.btn) || !Number.isInteger(cost.gettoni)) return null;
    // gettoniera della Zona con già 3 ingressi pagati: il gettone resta a te e si entra lo stesso (scelta del
    // proprietario, 30 novembre 2026, analisi Fable area 13, R10; prima il quarto gettone si spendeva per niente)
    if (cost.game === 'zona' && liveEntry(w, 'zona', now)?.n >= ENTRIES) {
      if (ref != null) w.refs = [...w.refs, ref].slice(-REFS);
      await ctx.storage.put(walletKey(id), w);
      return { ...w, ok: true, full: true };
    }
    if ((cost.btn > 0 && w.btn < cost.btn) || w.gettoni + cost.gettoni < 0) return { ...w, ok: false };
    w.btn -= cost.btn;
    w.gettoni += cost.gettoni;
    if (cost.tray) toTray(w, cost.tray.m, cost.tray.gettoni, cost.tray.btn);
    // il biglietto solo per i giochi con una vittoria o un record dichiarati dal telefono
    if (cost.game && TICKET_GAMES.includes(cost.game)) {
      w.tickets[cost.game] = Math.min(TICKETS, (w.tickets[cost.game] || 0) + 1);
      w.ticketAt[cost.game] = now;
    }
    // e l'ingresso per i giochi premiati dal server (lo consuma il server quando la partita comincia)
    if (cost.game && SERVER_GAMES.includes(cost.game)) {
      const e = liveEntry(w, cost.game, now);
      w.entry[cost.game] = { n: Math.min(ENTRIES, (e?.n || 0) + 1), at: now };
    }
  }
  if (ref != null) w.refs = [...w.refs, ref].slice(-REFS);
  const { taken, ...keep } = w;
  await ctx.storage.put(walletKey(id), keep);
  return { ...w, ok: true, ...(prize ? { prize } : {}) };
}

// Roulette (docs/roulette.md, club-roulette.js): le fiches si comprano al tavolo con i BTN (1 BTN = 5 fiches, come il
// cambio in gettoni) o con tutti i gettoni del saldo (1 gettone = 1 fiche); quando ci si alza tornano BTN e il resto
// in gettoni (7 fiches = 1 BTN e 2 gettoni). Le fiches stanno nello stato della roulette, non qui.
// rouletteBuy: {btn} o {gettoni: true}; restituisce {w, fiches} o null se non bastano.
export async function rouletteBuy(ctx, id, { btn, gettoni } = {}, now = Date.now()) {
  if (id == null) return null;
  const w = await load(ctx, id, now);
  let fiches = 0;
  if (gettoni === true) {
    fiches = Math.max(0, w.gettoni | 0);
    w.gettoni -= fiches;
  } else if (BUY.includes(btn) && w.btn >= btn) {
    w.btn -= btn;
    fiches = btn * COIN_RATE;
  }
  if (!fiches) return null;
  await ctx.storage.put(walletKey(id), w);
  return { w, fiches };
}
export async function rouletteCash(ctx, id, fiches, now = Date.now()) {
  if (id == null || !Number.isInteger(fiches) || fiches <= 0) return null;
  const w = await load(ctx, id, now);
  w.btn += Math.floor(fiches / COIN_RATE);
  w.gettoni += fiches % COIN_RATE;
  await ctx.storage.put(walletKey(id), w);
  return w;
}
// dal server: il premio (5 gettoni) a una persona (id Telegram), nel vassoio della macchinetta del cambio
export async function prize(ctx, id, gettoni = PRIZE_GETTONI, now = Date.now(), why = 'vittoria') {
  if (id == null) return null;
  const w = await load(ctx, id, now);
  toTray(w, PRIZE_TRAY, gettoni, 0, why);
  await ctx.storage.put(walletKey(id), w);
  return w;
}
// dall'amministratore (riga di comando, /load e /gettoni: riga-comando.js): BTN o gettoni nel vassoio della macchinetta
// del cambio
export async function trayBtn(ctx, id, btn, now = Date.now()) {
  if (id == null || !Number.isSafeInteger(btn) || btn <= 0) return null;
  const w = await load(ctx, id, now);
  toTray(w, PRIZE_TRAY, 0, btn, 'amministratore');
  await ctx.storage.put(walletKey(id), w);
  return w;
}
export async function trayGettoni(ctx, id, gettoni, now = Date.now()) {
  if (id == null || !Number.isSafeInteger(gettoni) || gettoni <= 0) return null;
  const w = await load(ctx, id, now);
  toTray(w, PRIZE_TRAY, gettoni, 0, 'amministratore');
  await ctx.storage.put(walletKey(id), w);
  return w;
}
// dall'amministratore (/togli N btn @utente): toglie BTN dal saldo, per correggere un errore; mai sotto zero (se non
// bastano non toglie niente e risponde col saldo)
export async function takeBtn(ctx, id, btn, now = Date.now()) {
  if (id == null || !Number.isSafeInteger(btn) || btn <= 0) return null;
  const w = await load(ctx, id, now);
  if (w.btn < btn) return { ...w, ok: false };
  w.btn -= btn;
  await ctx.storage.put(walletKey(id), w);
  return { ...w, ok: true };
}
// i vincitori di un risultato (tavoli, biliardo, F1, golf): il premio a ognuno che non è un bot
// perGettone (Zona Operativa): il premio solo a chi ha ancora l'ingresso pagato, che si consuma (un premio per gettone)
export async function prizeWinners(ctx, winners, now = Date.now(), perGettone = null) {
  const paid = [];
  for (const p of Array.isArray(winners) ? winners : []) {
    const id = walletId(p?.id);
    if (id && !paid.includes(id)) {
      if (perGettone && !(await enterGame(ctx, id, perGettone, { only: true, now }))) continue;
      await prize(ctx, id, PRIZE_GETTONI, now);
      paid.push(id);
    }
  }
  return paid;
}
// un ingresso ancora valido (pagato nelle ultime 6 ore), o niente
function liveEntry(w, game, now) {
  const e = w.entry?.[game];
  return e && e.n > 0 && now - e.at < ENTRY_TTL ? e : null;
}
// dal server, quando una partita comincia (analisi Fable, area 12, M4): consuma l'ingresso pagato col gettone, oppure
// scala lui un gettone. only: solo l'ingresso, senza scalare (premio della Zona). false = niente ingresso né gettoni
export async function enterGame(ctx, id, game, { only = false, now = Date.now() } = {}) {
  if (id == null || !SERVER_GAMES.includes(game)) return false;
  const w = await load(ctx, id, now),
    e = liveEntry(w, game, now);
  if (e) {
    if (e.n > 1) w.entry[game] = { n: e.n - 1, at: e.at };
    else delete w.entry[game];
  } else if (!only && w.gettoni >= 1) w.gettoni--;
  else return false;
  await ctx.storage.put(walletKey(id), w);
  return true;
}
// il gettone torna indietro (la partita non è partita dopo averlo scalato: per esempio posti già pieni)
export async function refundGame(ctx, id, game, now = Date.now()) {
  if (id == null || !SERVER_GAMES.includes(game)) return false;
  const w = await load(ctx, id, now),
    e = liveEntry(w, game, now);
  w.entry[game] = { n: Math.min(ENTRIES, (e?.n || 0) + 1), at: now };
  await ctx.storage.put(walletKey(id), w);
  return true;
}
// Record di tutti dei giochi a punti (scelta del proprietario, 7 dicembre 2026): uno per gioco, il punteggio più alto
// di chiunque, nello spazio della Lobby (RECORDS_KEY: { gioco: { score, id, at } }). Chi lo supera, anche di 1 punto,
// vince il premio; il primo punteggio di un gioco senza record lo fissa e basta (come prima col record personale).
// Il flipper e Number Connect il record di tutti lo leggono dalle loro classifiche (club-pinball.js, lobby-hub.js).
export const RECORDS_KEY = 'recordTutti';
export async function beatRecord(ctx, game, score, id, now = Date.now()) {
  const records = (await ctx.storage.get(RECORDS_KEY)) ?? {},
    top = records[game]?.score;
  if (Number.isFinite(top) && !better(game, score, top)) return false;
  records[game] = { score, id: String(id), at: now };
  await ctx.storage.put(RECORDS_KEY, records);
  return Number.isFinite(top);
}
// premio di un record controllato altrove (Number Connect, lobby-hub.js): c'è un gettone messo entro SCORE_TTL e non
// ancora usato per un premio? Se sì lo usa e mette il premio nel vassoio (al massimo un premio per gettone)
export async function ticketPrize(ctx, id, game, gettoni = PRIZE_GETTONI, now = Date.now()) {
  if (id == null) return 0;
  const w = await load(ctx, id, now);
  if (!(w.tickets[game] > 0) || !(now - w.ticketAt[game] <= SCORE_TTL)) return 0;
  w.tickets[game]--;
  toTray(w, PRIZE_TRAY, gettoni, 0, game + ' · record');
  await ctx.storage.put(walletKey(id), w);
  return gettoni;
}
// i record di tutti la prima volta: il più alto dei record personali già salvati (resetRecordsOnce in club-pinball.js)
export function seedRecords(records, wallets) {
  const next = { ...records };
  for (const [key, w] of wallets)
    for (const game of Object.keys(SCORE_CAP)) {
      const best = w?.best?.[game];
      if (Number.isFinite(best) && (!next[game] || better(game, best, next[game].score)))
        next[game] = { score: best, id: key.slice(walletKey('').length), at: 0 };
    }
  return next;
}
// dal server: punteggio di fine partita già controllato (flipper); top è il record di tutti prima di questa partita
// (il primo della classifica del tavolo): il premio (gettoni) se lo supera, anche di 1 punto
export async function serverRecord(ctx, id, game, score, top, now = Date.now()) {
  if (id == null || !Number.isFinite(score)) return 0;
  const w = await load(ctx, id, now);
  const won = Number.isFinite(top) && score > top ? PRIZE_GETTONI : 0,
    personal = !(w.best[game] >= score); // record personale, solo per ricordo
  if (!won && !personal) return 0;
  if (personal) w.best[game] = score;
  toTray(w, PRIZE_TRAY, won, 0, game + ' · record');
  await ctx.storage.put(walletKey(id), w);
  return won;
}
export async function hasLeague(ctx, id, now = Date.now()) {
  return id != null && leagueActive(await load(ctx, id, now), now);
}

// messaggio per il telefono (senza i numeri ricordati e i biglietti)
export const walletMessage = (w, extra = {}, now = Date.now()) => ({
  type: 'wallet',
  btn: w.btn,
  gettoni: w.gettoni,
  lega: leagueActive(w, now) ? w.lega.until : 0,
  vassoio: w.vassoio || {}, // quello che ti aspetta nei vassoi delle macchine
  gratis: w.gratis || {}, // giri gratis ancora da fare alle slot moderne
  ...(w.lega?.off ? { legaSospesa: true } : {}),
  // il regalo di oggi col messaggio ancora da far vedere (giftDaily)
  ...(w.regaloDaLeggere ? { regalo: { btn: GIFT_BTN, giorno: w.regaloDaLeggere } } : {}),
  ...extra
});
