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

// Il radar posteriore (sulla Toyota): le auto dietro, dalla più vicina. lato: metri, positivi a destra; metri: tra i paraurti;
// secondi: quanto ci mette ad arrivare dove sono io, null se va piano
const VEDE = 60,
  DI_LATO = 9;
export function radar(auto, altre) {
  const s = Math.sin(auto.h),
    c = Math.cos(auto.h);
  return altre
    .map(a => {
      const x = a.x - auto.x,
        z = a.z - auto.z,
        centri = -(x * s + z * c);
      return { lato: z * s - x * c, centri, metri: Math.max(0, centri - 4.8) };
    })
    .filter(a => a.centri > 1 && a.metri < VEDE && Math.abs(a.lato) < DI_LATO)
    .sort((a, b) => a.centri - b.centri)
    .map(a => ({ lato: a.lato, metri: a.metri, secondi: auto.u > 8 ? a.metri / auto.u : null }));
}

// adesso: secondi, lo stesso orologio di absAttacca (luci.js)
// vivo: distacco in questo punto della pista (creaConfronto), se c'è
// altre: le auto in pista, per il radar di chi arriva da dietro
export function leggiStrumenti(auto, giro, aiuti, adesso, vivo = null, altre = []) {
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
    vivo,
    buono: giro.valido && giro.pulito,
    trazione: Number(aiuti.trazione) || 0,
    trazioneLavora: auto.taglio < 0.97,
    abs: !!aiuti.abs,
    absLavora: auto.absFino > adesso,
    freni: D.ripartizione * 100, // quanta frenata va davanti, in percento
    scia: auto.scia > 0.08,
    luci: auto.luci || 0,
    // motore elettrico davanti: 1 spinge, -1 ricarica, 0 fermo, null se non c'è
    elettrico: !D.ibrido ? null : auto.freno > 0.05 && auto.u > 8 ? -1 : auto.gas > 0.1 && auto.u > D.ibrido.da ? 1 : 0,
    dietro: radar(auto, altre),
    // da fare: basta che la fisica metta questi numeri sull'auto (gradi, gradi, litri, volt)
    olio: auto.olio ?? null,
    acqua: auto.acqua ?? null,
    benzina: auto.benzina ?? null,
    batteria: auto.batteria ?? null
  };
}

// Il Racelogic (schermino a destra sulla plancia) dice a ogni metro quanto si è avanti o indietro rispetto al giro
// migliore. Il record salvato ha solo i tre settori, quindi il confronto si prende dal giro migliore fatto da quando si è
// aperto il gioco: segna() a ogni disegno, distacco() in secondi (meno = più veloce) o null.
const TRATTO = 25; // metri
export function creaConfronto() {
  let di = null, // il cronometro seguito: cambiando pista o auto ne nasce uno nuovo
    giri = 0,
    questo = [],
    migliore = null;
  return {
    segna(g) {
      if (g !== di) [di, giri, questo, migliore] = [g, g.giri, [], null];
      if (!g.iniziato || g.s === null) return;
      const ultimo = questo.at(-1);
      if (g.giri !== giri || (ultimo && g.tempo < ultimo.t)) {
        // traguardo: il giro appena finito è il nuovo confronto se è il migliore
        if (g.giri !== giri && g.migliore?.tempo === g.ultimo)
          migliore = [...questo.filter(Boolean), { s: g.L, t: g.ultimo }];
        giri = g.giri;
        questo = [];
      }
      questo[Math.floor(g.s / TRATTO)] ??= { s: g.s, t: g.tempo };
    },
    distacco(g) {
      if (g !== di || !migliore || !g.iniziato || !g.valido) return null;
      const k = migliore.findIndex(p => p.s > g.s);
      if (k < 1) return null;
      const a = migliore[k - 1],
        b = migliore[k];
      return g.tempo - (a.t + ((g.s - a.s) * (b.t - a.t)) / (b.s - a.s));
    }
  };
}
