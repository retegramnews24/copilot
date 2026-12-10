// Binotto GT: cronometro del giro (docs/binotto-gt.md, «Tempo»). Il cronometro parte al primo passaggio sul
// traguardo; un giro vale solo se si passa dai settori 1 e 2 nell'ordine e non si torna indietro sul traguardo.
// Limiti della pista (scelta del proprietario, 10 dicembre 2026): con tutte e quattro le ruote oltre il cordolo, o con
// l'auto rimessa in pista, il giro conta (in gara si continua) ma non vale per il record («non pulito»).
// Solo conti: lo stesso controllo lo fa anche il server della corsa (server/games/binotto-gt-server.js).

const VICINO = 60; // metri attorno al traguardo dove un salto di s vuol dire «passato sulla linea»

export function nuovoGiro(pista, migliore = null) {
  const L = pista.lunghezza;
  return {
    L,
    confini: pista.settori.slice(1).map(i => i * pista.passo),
    iniziato: false,
    tempo: 0,
    prossimo: 1, // settore che aspetta (1, 2; 3 = pronto per chiudere il giro)
    parziali: [],
    valido: true,
    pulito: true,
    giri: 0,
    ultimo: null,
    migliore, // { tempo, parziali } del giro migliore
    s: null
  };
}

// Il giro di adesso non vale più (giro al contrario).
export function invalida(g) {
  if (g.iniziato) g.valido = false;
}

// Il giro di adesso conta ma non vale per il record (4 ruote fuori, auto rimessa in pista).
export function sporca(g) {
  if (g.iniziato) g.pulito = false;
}

// Da chiamare a ogni passo con la posizione lungo la pista (s, metri dal traguardo). Torna gli avvenimenti.
export function aggiornaGiro(g, s, dt) {
  const eventi = [];
  if (g.iniziato) g.tempo += dt;
  const prima = g.s;
  g.s = s;
  if (prima === null) return eventi;
  const L = g.L;
  if (prima > L - VICINO && s < VICINO) {
    // traguardo passato in avanti: la parte del passo dopo la linea va già al giro nuovo (conta col server, che ha
    // un passo ogni decimo di secondo)
    const oltre = (dt * s) / (L - prima + s || 1);
    if (!g.iniziato) {
      g.iniziato = true;
      eventi.push({ tipo: 'via' });
    } else if (g.valido && g.prossimo === 3) {
      const tempo = g.tempo - oltre;
      const parziali = [...g.parziali, tempo];
      const pulito = g.pulito;
      const record = pulito && (!g.migliore || tempo < g.migliore.tempo);
      const delta = g.migliore ? tempo - g.migliore.tempo : null;
      g.giri++;
      g.ultimo = tempo;
      if (record) g.migliore = { tempo, parziali };
      eventi.push({ tipo: 'giro', tempo, record, delta, pulito });
    } else eventi.push({ tipo: 'nonValido' });
    g.tempo = oltre;
    g.prossimo = 1;
    g.parziali = [];
    g.valido = true;
    g.pulito = true;
    return eventi;
  }
  if (prima < VICINO && s > L - VICINO) {
    // tornato indietro sopra il traguardo: il giro non vale
    invalida(g);
    return eventi;
  }
  if (!g.iniziato || Math.abs(s - prima) > VICINO) return eventi;
  const k = g.prossimo;
  if (k < 3 && prima < g.confini[k - 1] && s >= g.confini[k - 1]) {
    const tempo = g.tempo - (dt * (s - g.confini[k - 1])) / (s - prima || 1);
    g.parziali.push(tempo);
    g.prossimo = k + 1;
    const delta = g.migliore ? tempo - g.migliore.parziali[k - 1] : null;
    eventi.push({ tipo: 'settore', settore: k, tempo, delta });
  }
  return eventi;
}

// 83.456 → «1:23.456»
export function scriviTempo(t) {
  if (t === null || t === undefined || !isFinite(t)) return '–:––.–––';
  const m = Math.floor(t / 60),
    s = t - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(3);
}

export function scriviDelta(d) {
  return (d < 0 ? '−' : '+') + Math.abs(d).toFixed(3);
}
