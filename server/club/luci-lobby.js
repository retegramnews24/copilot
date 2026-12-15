// Valori base delle luci della Lobby 3D (pannello delle luci, public/lobby3d/pannello-luci.js; docs/finiture-lobby.md).
// L'amministratore li salva dal pannello col tasto «Salva sul server» (messaggio 'luci-base', messaggi.js): chiave
// luciBase = { valori, quando }, uguali per tutti, arrivano a ognuno con l'elenco della Lobby (lobby-hub.js). Se il
// server non ha niente valgono quelli di public/lobby3d/luci-base.js (scelta del proprietario, 15 dicembre 2026:
// niente più valori da copiare nel file e commit).
// Ogni voce: la chiave del pannello (tipo|sala|nome|colore, «calcolata|sala|gruppo», «generale|cielo») e un numero
// intero da 0 a 1000 (50 = com'è nel codice).
const CHIAVE = /^(luce|brilla|piatta|speciale|generale|calcolata)\|[^\n]{1,160}$/;
export const MAX_VOCI = 2000;

// solo le voci giuste; null se non è un elenco
export function luciPulite(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const out = {};
  let n = 0;
  for (const [k, x] of Object.entries(v)) {
    if (n >= MAX_VOCI) break;
    if (CHIAVE.test(k) && Number.isInteger(x) && x >= 0 && x <= 1000) {
      out[k] = x;
      n++;
    }
  }
  return out;
}
