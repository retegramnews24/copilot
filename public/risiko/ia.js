// Il computer di Risiko (docs/risiko.md): una mossa per volta, con le regole di regole.js. Lo usano il telefono (da
// soli) e il server (posti del computer, chi è assente o ha abbandonato).
// Guarda solo quello che vede un giocatore: le carte degli altri contate, mai i loro obiettivi.
import { mappaDi, trisPossibili, zoneDi, obiettivoVero, quanteCarte } from './regole.js?v=8d3c8e8fe0';

// probabilità di conquistare con a armate che attaccano (senza quella che resta) contro d, dadi fino in fondo
const tavole = new Map();
const PERDITE = new Map(); // «att,dif» → [[persi att, persi dif, probabilità]…]
function perdite(a, d) {
  const k = a + ',' + d;
  if (PERDITE.has(k)) return PERDITE.get(k);
  const conto = new Map(),
    dadi = Array(a + d).fill(1);
  for (let i = 0; i < 6 ** (a + d); i++) {
    for (let j = 0, x = i; j < a + d; j++, x = Math.floor(x / 6)) dadi[j] = 1 + (x % 6);
    const A = dadi.slice(0, a).sort((x, y) => y - x),
      D = dadi.slice(a).sort((x, y) => y - x);
    let pa = 0;
    const m = Math.min(a, d);
    for (let j = 0; j < m; j++) if (A[j] <= D[j]) pa++;
    conto.set(pa, (conto.get(pa) || 0) + 1);
  }
  const l = [...conto].map(([pa, n]) => [pa, Math.min(a, d) - pa, n / 6 ** (a + d)]);
  PERDITE.set(k, l);
  return l;
}
const TETTO = 45;
export function probabilita(a, d, difesa = 3) {
  if (a <= 0) return 0;
  if (d <= 0) return 1;
  const s = Math.max(a, d) / TETTO;
  if (s > 1) {
    a = Math.max(1, Math.round(a / s));
    d = Math.max(1, Math.round(d / s));
  }
  let t = tavole.get(difesa);
  if (!t) {
    t = Array.from({ length: TETTO + 1 }, () => new Float64Array(TETTO + 1));
    for (let i = 1; i <= TETTO; i++) t[i][0] = 1;
    for (let i = 1; i <= TETTO; i++)
      for (let j = 1; j <= TETTO; j++)
        for (const [pa, pd, p] of perdite(Math.min(3, i), Math.min(difesa, j))) t[i][j] += p * t[i - pa][j - pd];
    tavole.set(difesa, t);
  }
  return t[a][d];
}

export function mossaIA(g, chi, livello = 'medio', rnd = Math.random) {
  const M = mappaDi(g),
    V = M.vicini,
    miei = [],
    facile = livello === 'facile',
    duro = livello === 'difficile';
  g.di.forEach((d, t) => d === chi && miei.push(t));
  const nemici = t => V[t].filter(v => g.di[v] !== chi),
    minaccia = t => nemici(t).reduce((s, v) => Math.max(s, g.ar[v]), 0),
    fronte = miei.filter(t => nemici(t).length),
    caso = l => l[Math.floor(rnd() * l.length)];

  if (g.fase === 'occupa') {
    const { da, a, min, max } = g.occupa;
    if (facile) return { tipo: 'occupa', n: rnd() < 0.5 ? max : min };
    if (!nemici(da).length) return { tipo: 'occupa', n: max };
    if (!nemici(a).length) return { tipo: 'occupa', n: min };
    if (g.modo === 'capitali' && g.gioc[chi].cap === da) return { tipo: 'occupa', n: Math.max(min, Math.floor(max / 2)) };
    const x = minaccia(da),
      y = minaccia(a) + 1;
    return { tipo: 'occupa', n: Math.max(min, Math.min(max, Math.round((max * y * 1.6) / (y * 1.6 + x)))) };
  }

  // quanto vale prendere un territorio
  const ob = g.modo === 'obiettivi' ? obiettivoVero(g, chi) : null,
    totale = M.zone.map(() => 0),
    mie = M.zone.map(() => 0),
    padrone = M.zone.map(() => undefined),
    terre = g.gioc.map(() => 0);
  g.di.forEach((d, t) => {
    const z = M.zona[t];
    totale[z]++;
    terre[d]++;
    if (d === chi) mie[z]++;
    padrone[z] = padrone[z] === undefined || padrone[z] === d ? d : -1;
  });
  const totaleTerre = g.di.length;
  const vale = t => {
    const z = M.zona[t],
      d = g.di[t],
      quota = (mie[z] + 1) / totale[z];
    let v = 1 + M.bonus[z] * quota * quota;
    if (mie[z] + 1 === totale[z]) v += M.bonus[z] * 2.5;
    if (padrone[z] === d) v += M.bonus[z] * (duro ? 1.6 : 0.8);
    if (terre[d] <= 3) v += (4 - terre[d]) * (1 + quanteCarte(g.gioc[d]));
    // chi è vicino a prendersi tutto va fermato
    if (duro && terre[d] > totaleTerre * 0.4) v += 2;
    if (ob?.tipo === 'zone' && ob.zone.includes(z)) v += 3 + 3 * quota;
    if (ob?.tipo === 'elimina' && ob.chi === d) v += 4;
    if (g.modo === 'capitali') {
      if (g.gioc.some((p, i) => i !== chi && p.cap === t)) v += 8;
      if (g.gioc[chi].cap === t) v += 14;
    }
    if (duro) v -= V[t].filter(x => g.di[x] !== chi).length * 0.15;
    return v;
  };
  const difesa = g.opz.difesa;
  const attacchi = extra => {
    const l = [];
    for (const da of fronte)
      for (const a of nemici(da)) {
        const p = probabilita(g.ar[da] - 1 + extra, g.ar[a], difesa);
        l.push({ da, a, p, v: vale(a) * p * p, r: g.ar[da] - 1 + extra - g.ar[a] });
      }
    return l.sort((x, y) => y.v - x.v);
  };

  if (g.fase === 'schiera') {
    const k = Math.min(3, g.riserve[chi]);
    if (facile || !fronte.length) return { tipo: 'schiera', dove: Array.from({ length: k }, () => caso(miei)) };
    const m = attacchi(4)[0].da;
    return { tipo: 'schiera', dove: Array.from({ length: k }, (_, i) => (i < 2 ? m : caso(fronte))) };
  }
  if (g.fase === 'rinforzi') {
    const tris = trisPossibili(g, chi)[0],
      carte = g.gioc[chi].carte.length;
    // con le carte fisse conviene aspettare un tris ricco, se non si è obbligati
    if (tris && (carte >= 5 || (facile ? rnd() < 0.5 : tris.valore + tris.extra >= 8 || carte === 4)))
      return { tipo: 'carte', carte: tris.carte };
    if (!fronte.length) return { tipo: 'rinforza', t: caso(miei), n: g.daMettere };
    if (facile) return { tipo: 'rinforza', t: caso(fronte), n: Math.min(g.daMettere, 1 + Math.floor(rnd() * 3)) };
    // capitale poco difesa: prima quella
    if (g.modo === 'capitali') {
      const c = g.gioc[chi].cap;
      if (g.di[c] === chi && nemici(c).length && g.ar[c] < minaccia(c) + 2)
        return { tipo: 'rinforza', t: c, n: Math.min(g.daMettere, minaccia(c) + 2 - g.ar[c]) };
    }
    if (ob?.tipo === 'territori' && ob.min > 1 && terre[chi] >= ob.quanti) {
      const vuoto = miei.find(t => g.ar[t] < ob.min);
      if (vuoto !== undefined) return { tipo: 'rinforza', t: vuoto, n: 1 };
    }
    const m = attacchi(g.daMettere)[0];
    let n = g.daMettere;
    // il livello più alto difende prima le zone intere, se l'attacco migliore ha già abbastanza armate; il resto va tutto all'attacco
    if (duro) {
      for (n = 1; n < g.daMettere && probabilita(g.ar[m.da] - 1 + n, g.ar[m.a], difesa) < 0.93; n++);
      const mieZone = zoneDi(g, chi),
        porta = fronte
          .filter(t => mieZone.includes(M.zona[t]) && t !== m.da && g.ar[t] < minaccia(t))
          .sort((a, b) => minaccia(b) - g.ar[b] - minaccia(a) + g.ar[a])[0];
      if (n < g.daMettere && porta !== undefined && probabilita(g.ar[m.da] - 1, g.ar[m.a], difesa) >= 0.8)
        return { tipo: 'rinforza', t: porta, n: Math.min(g.daMettere, minaccia(porta) - g.ar[porta] + 1) };
      n = g.daMettere;
    }
    return { tipo: 'rinforza', t: m.da, n };
  }
  if (g.fase === 'attacco') {
    const l = attacchi(0);
    if (facile) {
      const buoni = l.filter(x => x.p > 0.55);
      if (!buoni.length || rnd() > 0.72) return { tipo: 'basta' };
      const { da, a } = caso(buoni);
      return { tipo: 'attacca', da, a, fino: true };
    }
    const cauto = g.preso || g.opz.carte === 'no';
    const soglia = duro ? (cauto ? 0.85 : 0.5) : cauto ? 0.58 : 0.5;
    const buono = l.find(x => {
      if (x.p < soglia) return false;
      // la capitale non si svuota
      if (g.modo === 'capitali' && x.da === g.gioc[chi].cap && nemici(x.da).length > 1 && x.r < 4) return false;
      return !cauto || x.r >= (duro ? 7 : 0) || vale(x.a) > 5;
    });
    return buono ? { tipo: 'attacca', da: buono.da, a: buono.a, fino: true } : { tipo: 'basta' };
  }
  // sposta: le armate chiuse all'interno vanno verso il fronte
  const dist = new Map(fronte.map(t => [t, 0])),
    coda = [...fronte];
  for (const t of coda)
    for (const v of V[t])
      if (g.di[v] === chi && !dist.has(v)) {
        dist.set(v, dist.get(t) + 1);
        coda.push(v);
      }
  const dietro = miei.filter(t => g.ar[t] > 1 && dist.get(t) > 0).sort((a, b) => g.ar[b] - g.ar[a])[0];
  if (dietro !== undefined && !(facile && rnd() < 0.5)) {
    const verso = V[dietro]
      .filter(v => g.di[v] === chi && dist.get(v) < dist.get(dietro))
      .sort((a, b) => minaccia(b) - g.ar[b] - minaccia(a) + g.ar[a])[0];
    if (verso !== undefined) return { tipo: 'sposta', da: dietro, a: verso, n: g.ar[dietro] - 1 };
  }
  return { tipo: 'passa' };
}
