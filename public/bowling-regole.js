// Regole del bowling (docs/bowling.md, «Il gioco»): 10 frame veri, due tiri a frame, strike e spare che contano coi
// tiri dopo, al decimo i tiri in più. Lo usano il telefono (tabellone) e il server (server/club/bowling-hub.js).
// Una partita è l'elenco dei tiri: i birilli abbattuti (da 0 a 10), −1 per un tiro con fallo (vale 0).
// A squadre la partita è una sola, a frame alterni (formato «Baker», scelta del proprietario del 18 dicembre 2026): il
// frame 1 lo tira il primo della squadra, il 2 il secondo e così via.

export const FRAME = 10;
const val = v => (v > 0 ? v : 0);

// i tiri divisi nei loro frame: [[tiri del frame 1], …] (l'ultimo può essere a metà)
export function frames(tiri) {
  const out = [];
  let i = 0;
  while (i < tiri.length && out.length < FRAME) {
    if (out.length === FRAME - 1) {
      // il decimo: tre tiri se c'è uno strike o uno spare nei primi due
      const f = tiri.slice(i, i + 3);
      const tre = f.length > 1 && (val(f[0]) === 10 || val(f[0]) + val(f[1]) === 10);
      out.push(f.slice(0, tre ? 3 : 2));
      break;
    }
    if (val(tiri[i]) === 10) {
      out.push([tiri[i]]);
      i++;
    } else {
      out.push(tiri.slice(i, i + 2));
      i += 2;
    }
  }
  return out;
}

// la partita è finita?
export function finita(tiri) {
  const f = frames(tiri);
  if (f.length < FRAME) return false;
  const d = f[FRAME - 1];
  const tre = d.length > 1 && (val(d[0]) === 10 || val(d[0]) + val(d[1]) === 10);
  return d.length === (tre ? 3 : 2);
}

// A che punto è: frame (1-10; 11 a partita finita), tiro nel frame (1-3) e se i birilli sono tutti nuovi
export function aChePunto(tiri) {
  if (finita(tiri)) return { frame: FRAME + 1, tiro: 1, nuovi: true, finita: true };
  const f = frames(tiri);
  const ultimo = f[f.length - 1];
  // il frame in corso è l'ultimo se non è chiuso (il decimo si chiude solo a partita finita, sopra)
  const chiuso = !ultimo || (f.length < FRAME && (val(ultimo[0]) === 10 || ultimo.length === 2));
  if (chiuso) return { frame: f.length + 1, tiro: 1, nuovi: true, finita: false };
  const n = ultimo.length; // tiri già fatti nel frame
  let nuovi = false;
  if (f.length === FRAME) {
    // al decimo i birilli si rimettono dopo uno strike, o dopo lo spare del secondo tiro
    const [a, b] = ultimo.map(val);
    if (n === 1) nuovi = a === 10;
    else if (n === 2) nuovi = (a === 10 && b === 10) || (a < 10 && a + b === 10);
  }
  return { frame: f.length, tiro: n + 1, nuovi, finita: false };
}

// i segni del tabellone di un frame: «X» strike, «/» spare, «-» zero, «F» fallo, altrimenti il numero
export function segni(f, decimo = false) {
  const s = [];
  let resto = 10, // birilli in piedi prima del tiro
    nuovi = true; // tutti e dieci rimessi (inizio del frame, o al decimo dopo uno strike o uno spare)
  for (let k = 0; k < f.length; k++) {
    const v = f[k],
      n = val(v);
    let segno = v < 0 ? 'F' : n === 0 ? '-' : String(n);
    if (nuovi && n === 10) segno = 'X';
    else if (n === resto && n > 0) segno = '/';
    s.push(segno);
    resto -= n;
    nuovi = false;
    if (resto === 0) {
      if (!decimo) break;
      resto = 10;
      nuovi = true;
    }
  }
  return s;
}

// Il punteggio: per ogni frame i segni e il totale fin lì (null finché mancano i tiri del bonus); totale: i punti
// sicuri fin qui
export function punteggio(tiri) {
  const f = frames(tiri);
  const piatti = tiri.map(val);
  const out = [];
  let i = 0,
    somma = 0,
    totale = 0,
    fermo = false;
  for (let k = 0; k < f.length; k++) {
    const fr = f[k],
      decimo = k === FRAME - 1;
    let p = null;
    if (decimo) {
      if (finita(tiri)) p = fr.reduce((a, v) => a + val(v), 0);
    } else if (piatti[i] === 10) {
      if (piatti.length > i + 2) p = 10 + piatti[i + 1] + piatti[i + 2];
    } else if (fr.length === 2) {
      if (piatti[i] + piatti[i + 1] === 10) {
        if (piatti.length > i + 2) p = 10 + piatti[i + 2];
      } else p = piatti[i] + piatti[i + 1];
    }
    if (p == null) fermo = true;
    if (!fermo) {
      somma += p;
      totale = somma;
    }
    out.push({ segni: segni(fr, decimo), tot: fermo ? null : somma });
    i += fr.length;
  }
  return { frames: out, totale, finita: finita(tiri) };
}

// a squadre: chi tira il frame «frame» (1-10) fra «quanti» compagni (formato Baker)
export const chiTira = (frame, quanti) => (quanti > 0 ? (frame - 1) % quanti : 0);

// chi vince: gli indici dei lati coi punti più alti (pari merito: tutti), fra quelli ancora in gioco
export function vincitori(lati) {
  let max = -1;
  for (const l of lati) if (!l.fuori) max = Math.max(max, punteggio(l.tiri).totale);
  if (max < 0) return [];
  return lati.flatMap((l, i) => (!l.fuori && punteggio(l.tiri).totale === max ? [i] : []));
}
