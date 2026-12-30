// Binotto GT: i valori veri del cruscotto della GT (docs/binotto-gt.md, «Cruscotto vivo»). Solo conti: quello che si legge
// viene dalla fisica (fisica-pista.js), dal cronometro (giro.js) e dagli aiuti scelti nel menu. Olio, acqua,
// benzina e batteria hanno già il loro posto ma il gioco non li calcola ancora: null, sul cruscotto un trattino (scelta
// del proprietario, 30 dicembre 2026: «poi li implementeremo in futuro»). Il disegno è in cruscotto.js.

export const LUCINE = 10;
const DA = 0.72, // da qui (parte del limitatore) si accende la prima lucina
  A = 0.97; // qui sono accese tutte: è ora di cambiare

// quante lucine del cambio di marcia sono accese
export const lucine = quota =>
  quota < DA ? 0 : Math.min(LUCINE, 1 + Math.floor(((quota - DA) / (A - DA)) * (LUCINE - 1) + 1e-9));

// adesso: secondi, lo stesso orologio di absAttacca (luci.js)
export function leggiStrumenti(auto, giro, aiuti, adesso) {
  const D = auto.def,
    fatti = giro.parziali.length,
    primato = giro.migliore?.parziali?.[fatti - 1],
    quota = Math.max(0, Math.min(1, auto.giri / D.limitatore));
  return {
    marcia: auto.marcia < 0 ? 'R' : String(auto.marcia || 'N'),
    kmh: Math.round(Math.hypot(auto.u, auto.v) * 3.6),
    giri: Math.round(auto.giri / 10) * 10,
    massimo: D.limitatore,
    quota,
    lucine: lucine(quota),
    limite: auto.limita > 0,
    gas: auto.gas,
    freno: auto.freno,
    giro: giro.iniziato ? giro.giri + 1 : null,
    tempo: giro.iniziato ? giro.tempo : 0,
    ultimo: giro.ultimo,
    migliore: giro.migliore?.tempo ?? null,
    // distacco dal giro migliore all'ultimo settore passato in questo giro
    settore: fatti || null,
    delta: fatti && Number.isFinite(primato) ? giro.parziali[fatti - 1] - primato : null,
    buono: giro.valido && giro.pulito,
    trazione: Number(aiuti.trazione) || 0,
    trazioneLavora: auto.taglio < 0.97,
    abs: !!aiuti.abs,
    absLavora: auto.absFino > adesso,
    freni: D.ripartizione * 100, // quanta frenata va davanti, in percento
    scia: auto.scia > 0.08,
    luci: auto.luci || 0,
    // da fare: basta che la fisica metta questi numeri sull'auto (gradi, gradi, litri, volt)
    olio: auto.olio ?? null,
    acqua: auto.acqua ?? null,
    benzina: auto.benzina ?? null,
    batteria: auto.batteria ?? null
  };
}
