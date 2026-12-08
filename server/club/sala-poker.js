// Sala poker (la stanza segreta, docs/poker.md): lo stato comune di luci, caminetto e musica.
// Lo usano messaggi.js (cambi dal tablet) e lobby-hub.js (elenco della Lobby, salaPoker).

export const SWISS_JAZZ = '62448837-cbcd-11e8-a54a-52543be04c81'; // Radio Swiss Jazz, MP3 https
export const STAZIONE_ID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
// un canale del televisore: nome e indirizzo https (come i canali del cinema), o null
export function canale(c) {
  if (!c || typeof c.url !== 'string' || typeof c.nome !== 'string') return null;
  try {
    const u = new URL(c.url);
    if (u.protocol !== 'https:' || u.username || u.password || c.url.length > 1400) return null;
  } catch {
    return null;
  }
  return { nome: c.nome.slice(0, 60), url: c.url };
}

// quello salvato, completato coi valori di partenza: bianco caldo, lampadario all'80%, applique al 60%, caminetto e
// musica accesi, tende aperte, scoppiettio del caminetto al 70% (volume uguale per tutti, come la radio)
export function salaPokerState(s) {
  const luce = (v, i) => ({
    c: Number.isInteger(v?.c) && v.c >= 0 && v.c < 8 ? v.c : 0,
    i: Number.isInteger(v?.i) && v.i >= 0 && v.i <= 100 ? v.i : i
  });
  return {
    lampadario: luce(s?.lampadario, 80),
    applique: luce(s?.applique, 60),
    fuoco: s?.fuoco !== false,
    musica: s?.musica !== false,
    tende: s?.tende !== false,
    // musica: la stazione scelta dalla lista della radio (id di Radio Browser); di base Radio Swiss Jazz
    stazione: STAZIONE_ID.test(s?.stazione ?? '') ? s.stazione : SWISS_JAZZ,
    // televisore sopra il camino: il canale scelto tra i preferiti del cinema (null = spento, mostra il quadro)
    tv: canale(s?.tv),
    volumeFuoco:
      Number.isInteger(s?.volumeFuoco) && s.volumeFuoco >= 0 && s.volumeFuoco <= 100 ? s.volumeFuoco : 70
  };
}

// ---------- chi cambia cosa (scelta del proprietario, 8 dicembre 2026) ----------
// Tutti: musica accesa o spenta, stazione e canale del televisore (dai preferiti), i propri volumi di musica e TV.
// Il resto (luci, caminetto, tende, volume del caminetto, luci della città, valori base) solo l'amministratore.
export const PER_TUTTI = ['musica', 'stazione', 'tv'];

// ---------- valori base (scelta del proprietario, 8 dicembre 2026) ----------
// Tutto resta salvato sul server: lo stato comune (salaPoker) e i valori personali di ognuno (salaPokerPref:<id>).
// L'amministratore sceglie i valori base col pannello dei cursori numerati (public/lobby3d/sala-poker-base.js) e li
// salva (salaPokerBase), ogni volta che vuole; il tasto «Impostazioni base» del suo tablet li rimette. Chi non ha
// ancora scelto i suoi volumi parte da quelli base; le luci della città sono quelle base per tutti.
// fx: l'aspetto del fuoco del caminetto (i numeri di FUOCO in public/lobby3d/fuoco.js), uguale per tutti.
const numero = (v, min, max, base) => (Number.isFinite(v) && v >= min && v <= max ? v : base);
const intero = (v, min, max, base) => (Number.isInteger(v) && v >= min && v <= max ? v : base);
const COLORE = /^#[0-9a-f]{6}$/i;
export const FX = {
  modo: [0, 1],
  altezza: [0.2, 3],
  larghezza: [0.1, 2],
  velocita: [0, 6],
  turbolenza: [0, 2],
  luminosita: [0, 6],
  braci: [0, 4],
  pulsoBraci: [0, 1],
  luce: [0, 20],
  tremolio: [0, 1],
  scintille: [0, 200],
  velScintille: [0, 3]
};
// d: i valori di partenza (di solito quelli base)
export function personali(p, d = { musica: 35, tv: 40, citta: 100 }) {
  return {
    musica: intero(p?.musica, 0, 100, d.musica),
    tv: intero(p?.tv, 0, 100, d.tv),
    citta: intero(p?.citta, 0, 300, d.citta)
  };
}
export function basePoker(b) {
  const s = salaPokerState(b);
  const fx = {};
  for (const [k, [min, max]] of Object.entries(FX)) {
    const v = numero(b?.fx?.[k], min, max, null);
    if (v !== null) fx[k] = Math.round(v * 1000) / 1000;
  }
  for (const k of ['base', 'mezzo', 'punta']) if (COLORE.test(b?.fx?.[k] ?? '')) fx[k] = b.fx[k];
  return {
    lampadario: s.lampadario,
    applique: s.applique,
    fuoco: s.fuoco,
    musica: s.musica,
    tende: s.tende,
    volumeFuoco: s.volumeFuoco,
    personali: personali(b?.personali),
    fx
  };
}
// le preferenze personali mandate dal telefono: solo i numeri giusti (gli altri restano come sono). Si parte dai
// valori base (base: quelli salvati, salaPokerBase); le luci della città le sceglie solo l'amministratore, per gli
// altri sono sempre quelle base.
export function cambiaPersonali(vecchie, m, { base, admin = false } = {}) {
  const d = basePoker(base).personali;
  const p = personali(vecchie, d);
  for (const [k, max] of [
    ['musica', 100],
    ['tv', 100],
    ['citta', 300]
  ])
    if (Number.isInteger(m?.[k]) && m[k] >= 0 && m[k] <= max) p[k] = m[k];
  if (!admin) p.citta = d.citta;
  return p;
}

// dentro la sala (ultima posa del giocatore): come per la porta segreta
export const inSalaPoker = p =>
  !!p && Number.isFinite(p.x) && Number.isFinite(p.z) && p.z > 6.15 && p.x > -19.05 && p.x < -10.4;
