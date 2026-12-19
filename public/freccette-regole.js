// Regole delle freccette (docs/freccette.md, «Il gioco: scelte del proprietario»): punti del bersaglio, 501 e 301 con
// la chiusura sulla doppia e lo «sballato», partita a turni di tre freccette (da soli, contro il computer, online da 2
// a 8 anche a squadre) e la mira del computer. Le usano il telefono (Lobby 3D, pagina di prova) e il server
// (public/freccette-partita.js, server/club/freccette-hub.js).
//
// Un punto del bersaglio è in decimi di millimetro interi dal centro (x a destra, y in su, guardando il bersaglio):
// i conti dei punti usano solo numeri interi e costanti scritte qui (niente seno e coseno calcolati), così telefono e
// server danno sempre lo stesso risultato anche sul filo.

export const GIOCHI = [501, 301];
export const FRECCETTE = 3; // a turno
// in senso orario dal 20 in alto
export const NUMERI = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
// raggi dei fili (decimi di mm, misure ufficiali): bull 12,7 mm, 25 31,8 mm, tripla 99-107, doppia 162-170
export const RAGGI = { bull: 63.5, venticinque: 159, tripla: 990, triplaFuori: 1070, doppia: 1620, doppiaFuori: 1700 };
export const R_BERSAGLIO = 2255; // tutto il bersaglio (451 mm)

// I fili dei raggi: a 9° + 18° k dal 20 in alto, in senso orario. Seno e coseno scritti a mano (9°, 27°, 45°, 63°,
// 81°) e girati per simmetria: valori uguali su tutti i telefoni e sul server.
const S = [0.15643446504023087, 0.45399049973954675, 0.7071067811865476, 0.8910065241883679, 0.9876883405951378];
const C = [0.9876883405951378, 0.8910065241883679, 0.7071067811865476, 0.45399049973954675, 0.15643446504023087];
// direzione (x, y) di ogni filo: angolo d dal 20 in senso orario → (sin d, cos d)
const FILI = [];
for (let k = 0; k < 20; k++) {
  const q = Math.floor(k / 5),
    i = k % 5; // quarto di giro e filo nel quarto (d = 90° q + 9° + 18° i)
  const s = S[i],
    c = C[i];
  FILI.push(q === 0 ? [s, c] : q === 1 ? [c, -s] : q === 2 ? [-s, -c] : [-c, s]);
}

// Il settore (0-19, indice in NUMERI) del punto: è fra il filo k-1 e il filo k (il settore 0, il 20, sta fra il filo
// 19 e il filo 0). Un punto è «dopo» un filo (in senso orario) quando il prodotto vettoriale è negativo o zero.
function settore(x, y) {
  const dopo = k => FILI[k][0] * y - FILI[k][1] * x <= 0;
  for (let k = 0; k < 20; k++) {
    const prima = (k + 19) % 20;
    if (dopo(prima) && !dopo(k)) return k;
  }
  return 0; // il centro esatto (non succede: lì c'è il bull)
}

// I punti di una freccia piantata nel punto (x, y), decimi di mm interi: {punti, molt, numero}
// molt: 1 singolo, 2 doppia (anche il bull, che chiude), 3 tripla, 0 fuori; numero: 1-20, 25 per 25 e bull
export function punti(x, y) {
  const r2 = x * x + y * y,
    R = RAGGI;
  if (r2 > R.doppiaFuori * R.doppiaFuori) return { punti: 0, molt: 0, numero: 0 };
  if (r2 <= R.bull * R.bull) return { punti: 50, molt: 2, numero: 25 };
  if (r2 <= R.venticinque * R.venticinque) return { punti: 25, molt: 1, numero: 25 };
  const numero = NUMERI[settore(x, y)];
  const molt =
    r2 > R.doppia * R.doppia ? 2 : r2 > R.tripla * R.tripla && r2 <= R.triplaFuori * R.triplaFuori ? 3 : 1;
  return { punti: numero * molt, molt, numero };
}
// una freccia fuori dal bersaglio, rimbalzata o caduta
export const ZERO = Object.freeze({ punti: 0, molt: 0, numero: 0 });

// come si scrive sul tabellone: T20, D16, BULL, 25, 7, — (zero)
export function sigla(f) {
  if (!f || !f.punti) return '—';
  if (f.numero === 25) return f.molt === 2 ? 'BULL' : '25';
  return (f.molt === 3 ? 'T' : f.molt === 2 ? 'D' : '') + f.numero;
}
// e per esteso, per la scritta grande dopo il tiro
export function nome(f) {
  if (!f || !f.punti) return 'Fuori';
  if (f.numero === 25) return f.molt === 2 ? 'Bull' : '25';
  return (f.molt === 3 ? 'Tripla ' : f.molt === 2 ? 'Doppia ' : '') + f.numero;
}

// Una freccia nel turno: resto prima del tiro, resto a inizio turno, freccia, quante ne sono già state tirate nel
// turno. Ritorna {resto, esito}: 'avanti' (si tira ancora), 'fine' (terza freccia), 'sballato' (si torna al resto di
// inizio turno e il turno finisce), 'chiuso' (a zero con una doppia o col bull: partita vinta).
export function freccia(resto, inizio, f, giaTirate) {
  const nuovo = resto - f.punti;
  if (nuovo < 0 || nuovo === 1 || (nuovo === 0 && f.molt !== 2)) return { resto: inizio, esito: 'sballato' };
  if (nuovo === 0) return { resto: 0, esito: 'chiuso' };
  return { resto: nuovo, esito: giaTirate + 1 >= FRECCETTE ? 'fine' : 'avanti' };
}

// ---------------- la partita a turni
// gruppi: un elenco per lato (un giocatore, o i compagni di squadra nell'ordine in cui tirano), con gli id.
// Lato: {membri, usciti, resto, turni: [[freccia, …], …] (i turni finiti), fuori}. Turno in corso: {lato, freccette,
// inizio}. I lati tirano uno dopo l'altro (il bersaglio è uno solo); a squadre i compagni si danno il cambio a ogni
// turno della squadra.
export function nuovaPartita(gioco, gruppi) {
  const g = GIOCHI.includes(gioco) ? gioco : 501;
  return {
    gioco: g,
    lati: gruppi.map(m => ({ membri: [...m], usciti: [], resto: g, turni: [], fuori: false })),
    turno: { lato: 0, freccette: [], inizio: g },
    vincitori: [],
    finita: false
  };
}
export const attivi = l => l.membri.filter(m => !l.usciti.includes(m));
// chi tira adesso: {lato, id} (null a partita finita o senza nessuno)
export function chiTocca(p) {
  if (p.finita) return null;
  const l = p.lati[p.turno.lato],
    a = attivi(l);
  if (!a.length || l.fuori) return null;
  return { lato: p.turno.lato, id: a[l.turni.length % a.length] };
}
// il lato dopo che è ancora in gioco
function prossimo(p, da) {
  for (let i = 1; i <= p.lati.length; i++) {
    const k = (da + i) % p.lati.length;
    if (!p.lati[k].fuori) return k;
  }
  return -1;
}
function chiudiTurno(p) {
  const l = p.lati[p.turno.lato];
  l.turni.push(p.turno.freccette);
  const k = prossimo(p, p.turno.lato);
  p.turno = { lato: k < 0 ? p.turno.lato : k, freccette: [], inizio: k < 0 ? l.resto : p.lati[k].resto };
}
// segna la freccia di chi tocca; ritorna l'esito ('avanti' | 'fine' | 'sballato' | 'chiuso')
export function segna(p, f) {
  const t = p.turno,
    l = p.lati[t.lato];
  const r = freccia(l.resto, t.inizio, f, t.freccette.length);
  t.freccette.push({ punti: f.punti, molt: f.molt, numero: f.numero });
  l.resto = r.resto;
  if (r.esito === 'chiuso') {
    l.turni.push(t.freccette);
    p.finita = true;
    p.vincitori = [t.lato];
  } else if (r.esito !== 'avanti') chiudiTurno(p);
  return r.esito;
}
// chi esce: la squadra continua coi compagni; un lato senza nessuno è fuori (e se toccava a lui, si passa avanti)
export function esce(p, id) {
  if (p.finita) return;
  p.lati.forEach((l, k) => {
    if (!l.membri.includes(id) || l.usciti.includes(id)) return;
    l.usciti.push(id);
    if (attivi(l).length) return;
    l.fuori = true;
    if (p.turno.lato === k) {
      l.resto = p.turno.inizio; // il turno a metà non conta
      const n = prossimo(p, k);
      if (n >= 0) p.turno = { lato: n, freccette: [], inizio: p.lati[n].resto };
    }
  });
  // in gioco ne resta uno solo (o nessuno): finita senza vincitori
  if (p.lati.filter(l => !l.fuori).length < 2) {
    p.finita = true;
    p.vincitori = [];
  }
}
// la media dei punti per turno (3 freccette) di un lato, come nelle gare
export function media(l) {
  const f = l.turni.flat();
  if (!f.length) return 0;
  return (f.reduce((s, x) => s + x.punti, 0) / f.length) * 3;
}

// ---------------- il computer (da soli, scelta del proprietario: tre bravure)
// Quanto sbaglia la mano del computer: millimetri (deviazione della campana, per asse). Misurato con 30.000 tiri
// simulati: il campione fa in media circa 102 punti a turno e prende la tripla 20 quasi 4 volte su 10 (come i più
// forti delle gare), chiude il 501 in circa 17 freccette; da pub circa 48 a turno, 501 in circa 37; il principiante
// circa 33, spesso fuori dalla zona e a volte dal bersaglio, 501 in circa 77.
export const BRAVURE = { principiante: 50, pub: 22, campione: 8 };

// dove mira il computer con «resto» da fare e «rimaste» freccette nel turno: {numero, molt}
export function miraDelComputer(resto, rimaste = FRECCETTE) {
  if (resto === 50) return { numero: 25, molt: 2 };
  if (resto <= 40 && resto % 2 === 0) return { numero: resto / 2, molt: 2 };
  // un singolo che lascia una doppia comoda (32, 40, 16, 20, 24, 36…)
  const lascia = [32, 40, 16, 24, 36, 20, 8, 12, 28, 4, 2];
  if (resto <= 60)
    for (const d of lascia) if (resto - d >= 1 && resto - d <= 20) return { numero: resto - d, molt: 1 };
  // con più freccette: una tripla che lascia una doppia sotto i 40
  if (rimaste >= 2 && resto <= 100)
    for (let t = 20; t >= 10; t--) {
      const r = resto - 3 * t;
      if (r >= 2 && r <= 40 && r % 2 === 0) return { numero: t, molt: 3 };
    }
  // altrimenti punti: tripla 20, o 19 se la 20 lascerebbe 1 o meno
  if (resto - 60 >= 2) return { numero: 20, molt: 3 };
  return { numero: 19, molt: resto - 57 >= 2 ? 3 : 1 };
}

// il punto in mezzo a una zona del bersaglio, in metri dal centro (per la mira): numero 1-20 o 25, molt 1-3
export function puntoDiMira(numero, molt) {
  if (numero === 25) return molt === 2 ? { x: 0, y: 0 } : { x: 0, y: 0.011 };
  const k = NUMERI.indexOf(numero);
  // il centro del settore è sulla bisettrice fra il filo k-1 e il filo k
  const a = FILI[(k + 19) % 20],
    b = FILI[k];
  const lx = a[0] + b[0],
    ly = a[1] + b[1],
    n = Math.sqrt(lx * lx + ly * ly);
  const r = molt === 3 ? 0.103 : molt === 2 ? 0.166 : 0.134;
  return { x: (lx / n) * r, y: (ly / n) * r };
}
// metri → decimi di millimetro interi (come si manda al server)
export const decimi = m => Math.round(m * 10000);
