// Regole delle tre slot moderne della sala giochi (docs/slot.md, «Slot moderne»), uguali per il server
// (club-wallet.js) e per la Lobby 3D (lobby3d/slot-moderne.js). Scelte del proprietario, 5 dicembre 2026:
// - genere delle slot «libro» da bar: 5 rulli e 3 righe, 10 linee;
// - il simbolo speciale è jolly (vale per tutti gli altri sulle linee) e, se ne escono 3 o più dove vuoi, paga e dà
//   10 giri gratis; nei giri gratis un simbolo scelto a caso si allarga su tutto il rullo e paga su tutte le linee;
// - puntata 1, 2, 5 o 10 gettoni a giro, vincite in gettoni moltiplicate per la puntata (nel vassoio della slot);
// - jackpot in BTN, uno per macchina: parte da 50 (dal 5 dicembre, prima 5) e sale di 1 ogni 25 gettoni giocati su quella macchina; lo vince
//   chi fa cinque del simbolo più alto su una linea (jolly compresi), circa 1 giro su 3.000;
// - restituisce circa il 103% (jackpot da 50 BTN e minigiochi compresi; era il 95% col jackpot da 5); niente raddoppio.
// Minigiochi (scelte del proprietario, 5 dicembre 2026): un simbolo bonus, solo sui rulli 1, 3 e 5; con tutti e tre
// in vista si apre il minigioco della macchina: Golden Pitstop il giro di pista a tappe, Mappa del Deserto i vasi della
// tomba, Forziere del Capitano la ruota del timone. Il risultato lo decide il server con un numero (seme): da quello
// il telefono rifà lo stesso minigioco (bonusPlay), anche per chi guarda.
// I simboli sono uguali per le tre macchine: cambia solo il disegno (tema). Indici: 0-4 le carte 10 J Q K A, 5-8 i
// simboli del tema dal più basso al più alto (8 = il più alto, quello del jackpot), 9 lo speciale, 10 il bonus.
export const MODERN_MACHINES = ['pitstop', 'deserto', 'forziere'];
export const MODERN_NAMES = {
  pitstop: 'Golden Pitstop',
  deserto: 'Mappa del Deserto',
  forziere: 'Forziere del Capitano'
};
export const MODERN_BETS = [1, 2, 5, 10];
export const REELS = 5;
export const ROWS = 3;
export const SPECIAL = 9;
export const TOP = 8;
export const BONUS = 10;
export const BONUS_REELS = [0, 2, 4]; // il bonus sta solo sui rulli 1, 3 e 5
export const SYMBOL_COUNT = 11;
export const FREE_SPINS = 10; // giri gratis per 3 o più speciali
export const FREE_MAX = 100; // al massimo, con i giri gratis che ne danno altri
export const MODERN_JACKPOT_START = 50;
export const MODERN_JACKPOT_STEP = 25;

// le 10 linee: per ogni rullo la riga (0 in alto, 1 in mezzo, 2 in basso)
export const LINES = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
  [1, 2, 2, 2, 1],
  [1, 0, 0, 0, 1],
  [2, 2, 1, 0, 0],
  [0, 0, 1, 2, 2],
  [2, 1, 1, 1, 0]
];

// vincite su una linea, volte la puntata, per 0-5 simboli uguali da sinistra (jolly compresi)
export const PAY = [
  [0, 0, 0, 1, 2, 8], // 10
  [0, 0, 0, 1, 2, 8], // J
  [0, 0, 0, 1, 2, 10], // Q
  [0, 0, 0, 1, 3, 12], // K
  [0, 0, 0, 1, 3, 15], // A
  [0, 0, 0, 1, 5, 20],
  [0, 0, 0, 1, 5, 25],
  [0, 0, 0, 1, 6, 30],
  [0, 0, 0, 2, 10, 100], // il più alto: cinque su una linea vincono il jackpot (100 solo quando si allarga)
  [0, 0, 0, 0, 0, 0], // speciale: paga dove vuoi (SCATTER)
  [0, 0, 0, 0, 0, 0] // bonus: apre il minigioco
];
// lo speciale paga dove vuoi (uno per rullo), volte la puntata
export const SCATTER = [0, 0, 0, 2, 10, 100];
// quanti ne servono per vincere (2 per il più alto, 3 per gli altri): anche per il simbolo che si allarga
export const MIN_COUNT = PAY.map(p => p.findIndex(x => x > 0));

// strisce dei rulli (una per rullo, lette dall'alto in basso); il giro sceglie dove si ferma ogni rullo e si vedono
// tre simboli di fila. Fatte con scripts/slot-moderne-strisce.mjs: lo speciale mai due volte in tre di fila.
// Con 5 milioni di giri (minigioco alla sua media): gettoni 73,5-74,2%, minigioco 1 su 170, jackpot 1 su 2.613,
// giri gratis 1 su 167, in tutto 94,5% (forziere), 94,7% (pitstop), 95,2% (deserto) col jackpot da 5 BTN; col jackpot da
// 50 BTN circa il 103%.
export const STRIPS = [
  [8, 6, 3, 1, 7, 4, 6, 3, 5, 3, 10, 4, 8, 5, 0, 2, 10, 7, 8, 1, 0, 2, 4, 7, 0, 2, 9, 8, 2, 1, 5, 6, 3, 4],
  [8, 7, 3, 4, 9, 8, 5, 1, 0, 4, 5, 3, 4, 5, 6, 1, 3, 7, 2, 6, 1, 2, 6, 8, 7, 3, 0, 2, 4, 8, 2, 0, 1, 0],
  [2, 1, 3, 1, 3, 6, 5, 7, 6, 0, 2, 10, 0, 7, 10, 3, 5, 8, 4, 5, 2, 9, 7, 3, 4, 8, 6, 1, 4, 0, 4, 2, 7, 8],
  [6, 9, 0, 2, 8, 3, 5, 4, 6, 4, 1, 0, 7, 8, 2, 0, 5, 3, 7, 4, 1, 0, 6, 3, 2, 1, 4, 7, 8, 1, 7, 2, 5, 3],
  [4, 5, 7, 9, 4, 7, 0, 3, 2, 4, 8, 2, 5, 1, 3, 1, 2, 6, 3, 4, 7, 6, 10, 0, 8, 1, 8, 3, 5, 0, 10, 7, 2, 6]
];

export const stripAt = (reel, stop, row) => {
  const s = STRIPS[reel];
  return s[(((stop + row) % s.length) + s.length) % s.length];
};
// quello che si vede: grid[rullo][riga]
export const windowOf = stops => stops.map((stop, reel) => [0, 1, 2].map(row => stripAt(reel, stop, row)));

// che cosa vince un giro (volte la puntata). expand: il simbolo che si allarga nei giri gratis (o -1)
// {total, lines: [{line, sym, n}], scatter, specials, free (giri gratis vinti), jackpot, expand: {sym, reels, pay}}
export function modernWin(stops, expand = -1) {
  const grid = windowOf(stops);
  const lines = [];
  let total = 0,
    jackpot = false;
  LINES.forEach((rows, line) => {
    const syms = rows.map((row, reel) => grid[reel][row]);
    const lead = syms.find(s => s !== SPECIAL);
    if (lead === undefined) {
      // cinque speciali sulla stessa linea: valgono come cinque del simbolo più alto
      jackpot = true;
      lines.push({ line, sym: TOP, n: 5 });
      return;
    }
    let n = 0;
    while (n < REELS && (syms[n] === lead || syms[n] === SPECIAL)) n++;
    if (lead === TOP && n === REELS) {
      jackpot = true;
      lines.push({ line, sym: TOP, n });
      return;
    }
    const pay = PAY[lead][n];
    if (pay) {
      total += pay;
      lines.push({ line, sym: lead, n, pay });
    }
  });
  const specials = grid.filter(col => col.includes(SPECIAL)).length;
  const scatter = SCATTER[specials];
  total += scatter;
  const free = specials >= 3 ? FREE_SPINS : 0;
  let ex = null;
  if (expand >= 0 && expand < SPECIAL) {
    const reels = grid.map((col, i) => (col.includes(expand) ? i : -1)).filter(i => i >= 0);
    if (reels.length >= MIN_COUNT[expand]) {
      // si allarga su tutto il rullo e paga su tutte le 10 linee, anche se i rulli non sono vicini
      const pay = PAY[expand][reels.length] * LINES.length;
      total += pay;
      ex = { sym: expand, reels, pay };
    }
  }
  // minigioco: il bonus in vista sui rulli 1, 3 e 5
  const bonus = BONUS_REELS.every(r => grid[r].includes(BONUS));
  return { total, lines, scatter, specials, free, jackpot, expand: ex, bonus };
}

// un giro a caso: dove si fermano i rulli (rnd: numero a caso tra 0 e 1)
export const randomStops = rnd => STRIPS.map(s => Math.floor(rnd() * s.length) % s.length);
// il simbolo che si allarga, scelto quando partono i giri gratis (tutti tranne lo speciale e il bonus)
export const randomExpand = rnd => Math.floor(rnd() * SPECIAL) % SPECIAL;

// ---------- minigiochi ----------
// Il seme del minigioco: un numero da 0 a 36³ - 1 (tre cifre in base 36 nella posa). Da lì tutto il minigioco.
export const BONUS_SEEDS = 36 ** 3;
// numeri a caso con seme (mulberry32): uguali sul server e sul telefono
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
export const BONUS_KIND = { pitstop: 'pista', deserto: 'vasi', forziere: 'ruota' };

// Golden Pitstop, giro di pista a tappe: l'auto parte dalla griglia e tira il semaforo (da 1 a 6) per 5 volte; su
// ogni casella dove si ferma vince quello che c'è (volte la puntata). «box»: un tiro in più; «turbo»: avanti di 3
// caselle (e vince quella dove arriva). Chi passa il traguardo vince il premio del traguardo e il giro finisce.
export const TRACK = [
  2, 1, 3, 'box', 2, 4, 1, 'turbo', 3, 2, 5, 1, 'box', 4, 2, 6, 'turbo', 3, 8, 2, 5, 'box', 4, 10
];
export const TRACK_ROLLS = 5;
export const TRACK_FINISH = 20;
// Mappa del Deserto, vasi della tomba: 12 vasi, in 9 ci sono gettoni (volte la puntata), in 3 lo scorpione. Si
// aprono uno alla volta; lo scorpione chiude il minigioco (il primo vaso non ha mai lo scorpione).
export const VASES = [3, 3, 4, 5, 6, 8, 10, 15, 25, 'scorpione', 'scorpione', 'scorpione'];
// Forziere del Capitano, ruota del timone: 12 spicchi, premi volte la puntata; «ancora» la fa girare di nuovo (al
// massimo 5 giri)
export const WHEEL = [12, 'ancora', 6, 20, 8, 30, 5, 15, 60, 4, 25, 40];
export const WHEEL_MAX = 5;

// il minigioco della macchina dal seme: {kind, steps, total (volte la puntata)}
// pista: steps = [{roll, at (casella, -1 la griglia, TRACK.length il traguardo), prize, extra}]
// vasi: steps = il contenuto dei vasi nell'ordine in cui si aprono (fino al primo scorpione compreso); rest = gli altri
// ruota: steps = [indice dello spicchio, …]
export function bonusPlay(machine, seed) {
  const rnd = seeded(seed * 2654435761 + 12345),
    kind = BONUS_KIND[machine];
  const steps = [];
  let total = 0;
  if (kind === 'pista') {
    let at = -1,
      rolls = TRACK_ROLLS;
    while (rolls > 0) {
      rolls--;
      const roll = 1 + Math.floor(rnd() * 6);
      at += roll;
      let cell = TRACK[at],
        extra = '';
      if (cell === 'turbo') {
        at += 3;
        cell = TRACK[at];
        extra = 'turbo';
      }
      if (at >= TRACK.length) {
        at = TRACK.length;
        total += TRACK_FINISH;
        steps.push({ roll, at, prize: TRACK_FINISH, extra: 'traguardo' });
        break;
      }
      if (cell === 'box') {
        rolls++;
        steps.push({ roll, at, prize: 0, extra: extra || 'box' });
        continue;
      }
      total += cell;
      steps.push({ roll, at, prize: cell, extra });
    }
    return { kind, steps, total };
  }
  if (kind === 'vasi') {
    const bag = [...VASES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    // il primo vaso non ha mai lo scorpione
    const first = bag.findIndex(x => x !== 'scorpione');
    [bag[0], bag[first]] = [bag[first], bag[0]];
    const end = bag.indexOf('scorpione');
    for (const x of bag.slice(0, end + 1)) {
      steps.push(x);
      if (x !== 'scorpione') total += x;
    }
    return { kind, steps, total, rest: bag.slice(end + 1) };
  }
  // ruota
  for (let i = 0; i < WHEEL_MAX; i++) {
    const k = Math.floor(rnd() * WHEEL.length);
    steps.push(k);
    if (WHEEL[k] !== 'ancora') {
      total += WHEEL[k];
      break;
    }
  }
  return { kind, steps, total };
}
// quanto vale in media il minigioco di una macchina (volte la puntata), su tutti i semi
export function bonusAverage(machine) {
  let sum = 0;
  for (let s = 0; s < BONUS_SEEDS; s++) sum += bonusPlay(machine, s).total;
  return sum / BONUS_SEEDS;
}

// quanto restituisce (prova a caso con n giri, rnd con seme): per le prove e per fare le strisce. Il minigioco vale
// la sua media (bonusAverage) per ogni volta che si apre.
export function modernOdds(n, rnd, bonusValue = 0) {
  let paid = 0,
    back = 0,
    jackpots = 0,
    frees = 0,
    bonuses = 0,
    free = 0,
    expand = -1;
  for (let i = 0; i < n || free > 0; i++) {
    const isFree = free > 0;
    if (isFree) free--;
    else {
      paid++;
      expand = -1;
    }
    const w = modernWin(randomStops(rnd), isFree ? expand : -1);
    back += w.total;
    if (w.bonus) {
      bonuses++;
      back += bonusValue;
    }
    if (w.jackpot) jackpots++;
    if (w.free) {
      if (!isFree) {
        frees++;
        expand = randomExpand(rnd);
      }
      free = Math.min(FREE_MAX, free + w.free);
    }
  }
  // il jackpot rende 1 BTN (5 gettoni) ogni 25 gettoni giocati, più i 5 BTN di partenza a ogni vincita
  const jackpot = 5 / MODERN_JACKPOT_STEP + (jackpots * MODERN_JACKPOT_START * 5) / paid;
  return {
    back: back / paid,
    jackpot: jackpots / paid,
    free: frees / paid,
    bonus: bonuses / paid,
    total: back / paid + jackpot
  };
}
