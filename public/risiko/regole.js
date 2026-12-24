// Regole di Risiko (docs/risiko.md), uguali sul telefono e sul server: solo conti, niente pagina.
// La partita (g) è un oggetto semplice che si salva com'è:
//   di[t] padrone, ar[t] armate del territorio t; gioc: i giocatori; turno: di chi è; fase:
//   schiera (all'inizio, un'armata a testa per volta, a giro) → rinforzi → attacco (→ occupa) → sposta → fine.
// Le carte sono i numeri dei territori (simbolo = numero % 3: fante, cavaliere, cannone) più due jolly (-1 e -2).
import { MAPPE } from './mappe.js?v=d80fc49ae6';

export const MODI = ['obiettivi', 'dominio', 'capitali'];
export const LIVELLI = ['facile', 'medio', 'difficile'];
export const SIMBOLI = ['fante', 'cavaliere', 'cannone', 'jolly'];
export const COLORI = ['rosso', 'blu', 'verde', 'giallo', 'viola', 'nero', 'arancio', 'azzurro'];
export const MAX = 8;
export const NOMI_PC = ['Annibale', 'Cleopatra', 'Garibaldi', 'Boudicca', 'Saladino', 'Caterina', 'Attila']; // i computer
const ARMATE = { 2: 40, 3: 35, 4: 30, 5: 25, 6: 20, 7: 18, 8: 16 }; // su una mappa da 42 territori, come nella scatola
const CRESCENTI = [4, 6, 8, 10, 12, 15];
const err = m => {
  throw Error(m);
};
const intero = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

export const mappaDi = g => MAPPE[g.mappa];
export const simbolo = c => (c < 0 ? 3 : c % 3);
// quanti possono giocare su una mappa: almeno 5 territori a testa
export const maxGiocatori = id => Math.min(MAX, Math.floor(MAPPE[id].territori.length / 5));
export const territoriDi = (g, i) => g.di.reduce((l, d, t) => (d === i && l.push(t), l), []);
export const vivi = g => g.gioc.reduce((l, p, i) => (p.vivo && l.push(i), l), []);
export function zoneDi(g, i) {
  const M = mappaDi(g),
    mie = M.zone.map(() => true);
  g.di.forEach((d, t) => d !== i && (mie[M.zona[t]] = false));
  return mie.reduce((l, m, z) => (m && l.push(z), l), []);
}
export function rinforziDi(g, i) {
  const M = mappaDi(g),
    terre = territoriDi(g, i).length,
    zone = zoneDi(g, i);
  return {
    terre: Math.max(3, Math.floor(terre / 3)),
    zone,
    bonus: zone.reduce((s, z) => s + M.bonus[z], 0),
    totale: Math.max(3, Math.floor(terre / 3)) + zone.reduce((s, z) => s + M.bonus[z], 0)
  };
}

function mescola(l, rnd) {
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

// --- obiettivi segreti, fatti sulla mappa: due zone (o tre, se piccole), tanti territori, un colore da eliminare
export function obiettiviPer(mappa, n) {
  const M = MAPPE[mappa],
    T = M.territori.length,
    quanti = M.zone.map((_, z) => M.zona.filter(x => x === z).length),
    lista = [];
  for (let a = 0; a < quanti.length; a++)
    for (let b = a + 1; b < quanti.length; b++) {
      const s = (quanti[a] + quanti[b]) / T;
      if (s >= 0.3 && s <= 0.48) lista.push({ tipo: 'zone', zone: [a, b] });
      else if (s < 0.3 && quanti.length > 4) {
        const terza = Math.max(...quanti.filter((_, z) => z !== a && z !== b));
        // «e una terza a scelta»: solo se il conto resta giusto
        if (s + Math.min(...quanti) / T >= 0.24 && s + terza / T <= 0.55)
          lista.push({ tipo: 'zone', zone: [a, b], terza: true });
      }
    }
  const conta = [
    { tipo: 'territori', quanti: Math.round(T * 0.57), min: 1 },
    { tipo: 'territori', quanti: Math.round(T * 0.43), min: 2 }
  ];
  const elimina = n > 2 ? Array.from({ length: n }, (_, i) => ({ tipo: 'elimina', chi: i })) : [];
  return { zone: lista, conta, elimina };
}
function daiObiettivi(g, rnd) {
  const o = obiettiviPer(g.mappa, g.gioc.length),
    zone = mescola(o.zone, rnd).slice(0, 8),
    urna = mescola([...zone, ...o.conta, ...o.elimina], rnd);
  g.gioc.forEach((p, i) => {
    const k = urna.findIndex(x => !(x.tipo === 'elimina' && x.chi === i));
    p.ob = k < 0 ? { ...o.conta[0] } : urna.splice(k, 1)[0];
  });
}
// il colore da eliminare l'ha eliminato un altro: si passa ai territori, come nella regola della scatola
export function obiettivoVero(g, i) {
  const o = g.gioc[i].ob;
  if (o?.tipo !== 'elimina') return o;
  const b = g.gioc[o.chi];
  return b.vivo || b.da === i ? o : { tipo: 'territori', quanti: Math.round(g.di.length * 0.57), min: 1 };
}
export function testoObiettivo(g, i) {
  const o = obiettivoVero(g, i),
    M = mappaDi(g);
  if (!o) return '';
  if (o.tipo === 'zone')
    return (
      'Conquista ' + o.zone.map(z => M.zone[z]).join(' e ') + (o.terza ? ', più una terza zona a tua scelta' : '')
    );
  if (o.tipo === 'elimina')
    return 'Elimina le armate di ' + g.gioc[o.chi].nome + ' (' + g.gioc[o.chi].colore + '). Se lo fa un altro, conquista ' + Math.round(g.di.length * 0.57) + ' territori';
  return 'Conquista ' + o.quanti + ' territori' + (o.min > 1 ? ' con almeno ' + o.min + ' armate ciascuno' : '');
}
// a che punto è: [fatto, da fare]
export function avanzamento(g, i) {
  const T = g.di.length;
  if (g.modo === 'dominio') return [territoriDi(g, i).length, Math.ceil((T * g.opz.perc) / 100)];
  if (g.modo === 'capitali')
    return [g.gioc.filter((p, j) => j !== i && g.di[p.cap] === i).length, capitaliServono(g)];
  const o = obiettivoVero(g, i),
    M = mappaDi(g);
  if (!o) return [0, 1];
  if (o.tipo === 'elimina') return [g.gioc[o.chi].vivo ? 0 : 1, 1];
  if (o.tipo === 'territori') return [territoriDi(g, i).filter(t => g.ar[t] >= o.min).length, o.quanti];
  const mie = zoneDi(g, i),
    servono = M.zona.reduce((l, z, t) => (o.zone.includes(z) && l.push(t), l), []);
  const extra = o.terza ? 1 : 0;
  return [
    servono.filter(t => g.di[t] === i).length + (extra && mie.some(z => !o.zone.includes(z)) ? 1 : 0),
    servono.length + extra
  ];
}
export const capitaliServono = g => Math.ceil(g.gioc.length / 2);

// --- una partita nuova. conf: { mappa, modo, carte: fisse|crescenti|no, difesa: 3|2, perc,
//   gioc: [{ nome, id?, ia? }] }
export function nuovaPartita(conf, rnd = Math.random) {
  const M = Object.hasOwn(MAPPE, String(conf.mappa)) ? MAPPE[conf.mappa] : err('Mappa sconosciuta.');
  const n = conf.gioc.length,
    T = M.territori.length;
  if (n < 2 || n > maxGiocatori(M.id)) err('Su questa mappa si gioca da 2 a ' + maxGiocatori(M.id) + '.');
  const g = {
    mappa: M.id,
    ...opzioni(conf),
    gioc: conf.gioc.map((p, i) => ({
      nome: String(p.nome || 'Giocatore ' + (i + 1)).slice(0, 24),
      id: p.id ?? null,
      ia: LIVELLI.includes(p.ia) ? p.ia : null,
      colore: COLORI.includes(p.colore) ? p.colore : COLORI[i],
      vivo: true,
      carte: []
    })),
    di: Array(T).fill(0),
    ar: Array(T).fill(1),
    turno: 0,
    primo: 0,
    giro: 1,
    tris: 0,
    scarti: [],
    n: 0,
    log: []
  };
  if (n === 2 && g.opz.perc === 60) g.opz.perc = 80; // in due il 60% si prende in due giri
  const ordine = mescola([...Array(T).keys()], rnd);
  g.primo = g.turno = Math.floor(rnd() * n);
  ordine.forEach((t, k) => (g.di[t] = (g.primo + k) % n));
  g.mazzo = mescola([...Array(T).keys(), -1, -2], rnd);
  if (g.modo === 'obiettivi') daiObiettivi(g, rnd);
  if (g.modo === 'capitali')
    g.gioc.forEach((p, i) => {
      const mie = territoriDi(g, i);
      p.cap = mie[Math.floor(rnd() * mie.length)];
    });
  const quante = Math.max(Math.round((ARMATE[n] * T) / 42), Math.ceil(T / n) + 4);
  g.riserve = g.gioc.map((_, i) => quante - territoriDi(g, i).length);
  g.fase = 'schiera'; // un carro armato alla volta, a giro, finché sono tutti sulla mappa
  return g;
}
export function opzioni(c) {
  return {
    modo: MODI.includes(c.modo) ? c.modo : 'obiettivi',
    opz: {
      carte: ['fisse', 'crescenti', 'no'].includes(c.carte) ? c.carte : 'fisse',
      difesa: c.difesa === 2 ? 2 : 3,
      perc: [60, 80, 100].includes(c.perc) ? c.perc : 60
    }
  };
}

// tutte le armate che restano a uno, sparse lungo i suoi confini (prima un po' sulla capitale)
function posaResto(g, i, rnd) {
  const M = mappaDi(g),
    mie = territoriDi(g, i),
    fronte = mie.filter(t => M.vicini[t].some(v => g.di[v] !== i)),
    posti = fronte.length ? fronte : mie,
    cap = g.gioc[i].cap,
    dove = [];
  for (let k = 0; g.riserve[i] > 0; k++, g.riserve[i]--) {
    const t = cap !== undefined && k < 6 ? cap : posti[Math.floor(rnd() * posti.length)];
    g.ar[t]++;
    dove.push(t);
  }
  return dove;
}

// --- i turni
function iniziaTurno(g) {
  const r = rinforziDi(g, g.turno);
  g.fase = 'rinforzi';
  g.daMettere = r.totale;
  g.preso = false;
  g.occupa = null;
}
function segna(g, tipo, dati) {
  g.n++;
  g.ultimo = { n: g.n, tipo, chi: g.turno, ...dati };
  if (['turno', 'conquista', 'carte', 'fuori', 'vince'].includes(tipo)) {
    g.log.push(g.ultimo);
    if (g.log.length > 40) g.log.splice(0, g.log.length - 40);
  }
}
function pesca(g) {
  if (!g.preso || g.opz.carte === 'no') return;
  if (!g.mazzo.length) {
    // gli scarti si rimescolano con un ordine preso dallo stato, così la regola resta senza caso nascosto
    g.mazzo = g.scarti.splice(0);
    let s = g.n * 7919 + 13;
    mescola(g.mazzo, () => (s = (s * 48271) % 2147483647) / 2147483647);
  }
  if (g.mazzo.length) g.gioc[g.turno].carte.push(g.mazzo.pop());
}
function avanti(g) {
  pesca(g);
  let i = g.turno;
  do {
    i = (i + 1) % g.gioc.length;
    if (i === g.primo) g.giro++;
  } while (!g.gioc[i].vivo);
  g.turno = i;
  iniziaTurno(g);
  segna(g, 'turno', { armate: g.daMettere });
}
function haVinto(g, i) {
  if (vivi(g).length === 1) return true;
  const [a, b] = avanzamento(g, i);
  if (g.modo === 'capitali') return g.di[g.gioc[i].cap] === i && a >= b;
  return a >= b;
}
function controlla(g) {
  if (!haVinto(g, g.turno)) return false;
  g.fase = 'fine';
  g.vince = g.turno;
  g.occupa = null;
  segna(g, 'vince', {});
  return true;
}

// --- le carte
export function valoreTris(g, carte) {
  if (carte.length !== 3) return 0;
  const s = carte.map(simbolo),
    jolly = s.filter(x => x === 3).length,
    altri = s.filter(x => x !== 3),
    diversi = new Set(altri).size;
  // fisse, come nella scatola italiana: 3 cannoni 4, 3 fanti 6, 3 cavalieri 8, tutti diversi 10, jolly e coppia 12
  const fisso = jolly === 0 ? (diversi === 3 ? 10 : diversi === 1 ? [6, 8, 4][altri[0]] : 0) : jolly === 1 && diversi === 1 ? 12 : 0;
  if (!fisso) return 0;
  if (g.opz.carte === 'crescenti') return CRESCENTI[g.tris] ?? 15 + (g.tris - 5) * 5;
  return fisso;
}
// tutti i tris possibili, il più ricco per primo (territori tuoi compresi: 2 armate l'uno)
export function trisPossibili(g, i) {
  const c = g.gioc[i].carte,
    l = [];
  for (let a = 0; a < c.length; a++)
    for (let b = a + 1; b < c.length; b++)
      for (let d = b + 1; d < c.length; d++) {
        const carte = [c[a], c[b], c[d]],
          v = valoreTris(g, carte);
        if (v) l.push({ carte, valore: v, extra: 2 * carte.filter(x => x >= 0 && g.di[x] === i).length });
      }
  return l.sort((x, y) => y.valore + y.extra - x.valore - x.extra);
}
export const devePosare = g => g.fase === 'rinforzi' && g.gioc[g.turno].carte.length >= 5 && trisPossibili(g, g.turno).length > 0;

// --- i dadi
export const dadiMax = (g, da) => Math.min(3, g.ar[da] - 1);
export function lancia(att, dif, rnd) {
  const tira = n => Array.from({ length: n }, () => 1 + Math.floor(rnd() * 6)).sort((a, b) => b - a);
  const A = tira(att),
    D = tira(dif);
  let pa = 0,
    pd = 0;
  for (let i = 0; i < Math.min(att, dif); i++) A[i] > D[i] ? pd++ : pa++;
  return { A, D, pa, pd };
}

// --- una mossa. Cambia g e la restituisce; se non si può, un Error col motivo (e g resta com'era).
export function gioca(vecchia, chi, a, rnd = Math.random) {
  const g = structuredClone(vecchia),
    M = mappaDi(g),
    T = g.di.length,
    io = g.gioc[chi];
  if (g.fase === 'fine') err('La partita è finita.');
  if (chi !== g.turno) err('Non tocca a te.');
  const mio = t => (intero(t, 0, T - 1) && g.di[t] === chi) || err('Scegli un tuo territorio.');
  switch (a?.tipo) {
    case 'schiera': {
      if (g.fase !== 'schiera') err('Lo schieramento è finito.');
      if (a.resto === true) {
        const dove = posaResto(g, chi, rnd);
        segna(g, 'schiera', { dove, resto: true });
      } else {
        mio(a.t);
        g.ar[a.t]++;
        g.riserve[chi]--;
        segna(g, 'schiera', { dove: [a.t] });
      }
      if (g.riserve.every(r => r <= 0)) {
        g.turno = g.primo;
        iniziaTurno(g);
        segna(g, 'turno', { armate: g.daMettere, via: true });
      } else
        do g.turno = (g.turno + 1) % g.gioc.length;
        while (g.riserve[g.turno] <= 0);
      return g;
    }
    case 'carte': {
      if (g.fase !== 'rinforzi') err('Le carte si giocano durante i rinforzi.');
      const carte = Array.isArray(a.carte) ? a.carte : [];
      if (new Set(carte).size !== 3 || carte.some(c => !io.carte.includes(c))) err('Scegli tre delle tue carte.');
      const v = valoreTris(g, carte) || err('Queste tre carte non fanno un tris.');
      const miei = carte.filter(c => c >= 0 && g.di[c] === chi);
      miei.forEach(t => (g.ar[t] += 2));
      io.carte = io.carte.filter(c => !carte.includes(c));
      g.scarti.push(...carte);
      g.tris++;
      g.daMettere += v;
      segna(g, 'carte', { carte, valore: v, territori: miei });
      return g;
    }
    case 'rinforza': {
      if (g.fase !== 'rinforzi') err('I rinforzi sono finiti.');
      if (devePosare(g)) err('Hai 5 carte: prima gioca un tris.');
      // un territorio (t, n) o più insieme (dove: [[t, n], …])
      const dove = Array.isArray(a.dove) ? a.dove.slice(0, T) : [[a.t, a.n]];
      if (!dove.length) err('Scegli dove mettere le armate.');
      for (const [t, n] of dove) {
        mio(t);
        if (!intero(n, 1, g.daMettere)) err('Numero di armate sbagliato.');
        g.ar[t] += n;
        g.daMettere -= n;
      }
      if (!g.daMettere) g.fase = 'attacco';
      segna(g, 'rinforza', { dove, armate: dove.reduce((s, x) => s + x[1], 0) });
      controlla(g);
      return g;
    }
    case 'attacca': {
      if (g.fase !== 'attacco') err(g.fase === 'rinforzi' ? 'Prima metti le tue armate.' : 'Ora non si attacca.');
      mio(a.da);
      if (!intero(a.a, 0, T - 1) || g.di[a.a] === chi) err('Scegli un territorio nemico.');
      if (!M.vicini[a.da].includes(a.a)) err('Non confinano.');
      if (g.ar[a.da] < 2) err('Servono almeno 2 armate per attaccare.');
      const tiri = [],
        dif = g.di[a.a],
        prima = [g.ar[a.da], g.ar[a.a]];
      let dadi;
      do {
        dadi = Math.min(dadiMax(g, a.da), intero(a.dadi, 1, 3) ? a.dadi : 3);
        const r = lancia(dadi, Math.min(g.opz.difesa, g.ar[a.a]), rnd);
        g.ar[a.da] -= r.pa;
        g.ar[a.a] -= r.pd;
        tiri.push([r.A, r.D, r.pa, r.pd]);
      } while (a.fino === true && g.ar[a.a] > 0 && g.ar[a.da] > 1);
      const preso = g.ar[a.a] === 0;
      const dati = { da: a.da, a: a.a, dif, prima, dopo: [g.ar[a.da], g.ar[a.a]], tiri: tiri.slice(-12), quanti: tiri.length, preso };
      if (!preso) {
        segna(g, 'attacca', dati);
        return g;
      }
      g.di[a.a] = chi;
      g.preso = true;
      // entrano almeno le armate che hanno tirato i dadi
      const min = Math.min(dadi, g.ar[a.da] - 1);
      g.ar[a.a] = min;
      g.ar[a.da] -= min;
      segna(g, 'conquista', dati);
      const perso = g.gioc[dif];
      if (!g.di.includes(dif)) {
        perso.vivo = false;
        perso.da = chi;
        perso.giro = g.giro;
        io.carte.push(...perso.carte.splice(0));
        segna(g, 'fuori', { ...dati, fuori: dif });
      }
      if (controlla(g)) {
        Object.assign(g.ultimo, { ...dati });
        return g;
      }
      if (g.ar[a.da] > 1) {
        g.fase = 'occupa';
        g.occupa = { da: a.da, a: a.a, min, max: min + g.ar[a.da] - 1 };
      }
      return g;
    }
    case 'occupa': {
      const o = g.occupa;
      if (g.fase !== 'occupa' || !o) err('Non c’è niente da occupare.');
      if (!intero(a.n, o.min, o.max)) err('Sposta da ' + o.min + ' a ' + o.max + ' armate.');
      g.ar[o.a] += a.n - o.min;
      g.ar[o.da] -= a.n - o.min;
      g.occupa = null;
      g.fase = 'attacco';
      segna(g, 'occupa', { da: o.da, a: o.a, armate: a.n });
      controlla(g);
      return g;
    }
    case 'basta':
      if (g.fase !== 'attacco') err('Non sei in attacco.');
      g.fase = 'sposta';
      segna(g, 'basta', {});
      return g;
    case 'sposta': {
      if (g.fase !== 'sposta' && g.fase !== 'attacco') err('Ora non si sposta.');
      mio(a.da);
      mio(a.a);
      if (!M.vicini[a.da].includes(a.a)) err('Si sposta solo tra territori confinanti.');
      if (!intero(a.n, 1, g.ar[a.da] - 1)) err('Deve restare almeno un’armata.');
      g.ar[a.da] -= a.n;
      g.ar[a.a] += a.n;
      segna(g, 'sposta', { da: a.da, a: a.a, armate: a.n });
      if (!controlla(g)) {
        const mossa = g.ultimo;
        avanti(g);
        g.ultimo.mossa = mossa;
      }
      return g;
    }
    case 'passa':
      if (g.fase !== 'sposta' && g.fase !== 'attacco') err(g.fase === 'rinforzi' ? 'Prima metti le tue armate.' : 'Ora non si passa.');
      avanti(g);
      return g;
    default:
      err('Mossa sconosciuta.');
  }
}

// quello che può vedere un giocatore (-1: chi guarda): le carte degli altri solo contate, gli obiettivi alla fine
export function vista(g, chi) {
  return {
    ...g,
    mazzo: g.mazzo.length,
    scarti: g.scarti.length,
    gioc: g.gioc.map((p, i) => ({
      ...p,
      carte: i === chi ? p.carte : p.carte.length,
      ob: i === chi || g.fase === 'fine' ? p.ob : undefined
    }))
  };
}
export const quanteCarte = p => (typeof p.carte === 'number' ? p.carte : p.carte.length);
