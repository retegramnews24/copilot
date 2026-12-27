// Binotto GT, vie di fuga in ghiaia (docs/binotto-gt.md, «Fisica da pista»): per ora solo nella pagina di prova. Sono
// all'esterno delle curve strette, da poco prima a poco dopo, dove si finisce sbagliando la staccata. Solo conti: il
// disegno sta nella pagina.
const DA = 3; // metri dal bordo dell'asfalto: prima c'è una striscia d'erba
const memo = new WeakMap();

// per ogni punto della pista e per lato (0 sinistra, 1 destra): fin dove arriva la ghiaia dal bordo, 0 = non c'è
export function ghiaiaDi(pista) {
  if (memo.has(pista)) return memo.get(pista);
  const P = pista.punti,
    n = P.length,
    prima = Math.round(30 / pista.passo),
    dopo = Math.round(35 / pista.passo),
    lati = [new Float32Array(n), new Float32Array(n)];
  // le piste vere hanno già la loro (fughe.js): questa serve solo all'Autodromo, che è inventato
  for (let i = 0; i < n && !pista.salite; i++) {
    if (Math.abs(P[i].curva) < 1 / 120) continue;
    const lato = P[i].curva > 0 ? 1 : 0; // si esce dalla parte opposta alla curva
    for (let k = -prima; k <= dopo; k++) {
      const j = (i + k + n) % n,
        spazio = (lato ? P[j].erbaDx : P[j].erbaSx) - 1;
      // ai due capi si stringe a punta
      const punta = Math.min(1, k < 0 ? (k + prima) / 8 : (dopo - k) / 8);
      if (spazio > DA + 4) lati[lato][j] = Math.max(lati[lato][j], DA + (spazio - DA) * punta);
    }
  }
  const tutto = { da: DA, lati };
  memo.set(pista, tutto);
  return tutto;
}

// f = quello che dice fondo() di pista.js; fuori = metri oltre il bordo dell'asfalto, lato 0 sinistra, 1 destra
export function conGhiaia(pista, f, fuori, lato) {
  if (f.tipo !== 'erba') return f;
  const g = ghiaiaDi(pista);
  return fuori > g.da && fuori < g.lati[lato][f.i] ? { ...f, tipo: 'ghiaia' } : f;
}
