// Binotto GT: la pista (docs/binotto-gt.md). Solo conti, niente three.js: la usano anche le prove in node e, più
// avanti, il server. La pista è una linea di mezzo chiusa (punti di controllo in metri, curva morbida che passa da
// tutti) campionata ogni PASSO metri; ogni campione sa dove si trova, che direzione ha e quanto spazio c'è di lato
// prima delle barriere.

import { mettiCordoli, rialzo } from './cordoli.js?v=6d94cc707a';

export const LARGHEZZA = 12; // asfalto, da bordo a bordo
const PASSO = 2;
const ALTO_PONTE = 4.5; // due pezzi di pista incrociati con almeno questo dislivello: uno passa sopra l'altro
const ERBA = 24; // erba tra il bordo e le barriere, dove c'è posto
const FUGA = 42; // al massimo, dove la via di fuga vera è più profonda

// Autodromo Binotto, in senso orario visto dall'alto (x verso destra, z verso il basso della mappa). Si parte sul
// rettilineo dei box (z = 0) verso +x. Settori a un terzo e due terzi del giro.
export const AUTODROMO = {
  nome: 'Autodromo Binotto',
  punti: [
    [0, 0],
    [130, 0],
    [210, 0],
    [260, 0],
    [340, 22],
    [378, 92],
    [366, 168],
    [312, 214],
    [220, 226],
    [160, 250],
    [112, 236],
    [56, 252],
    [-4, 300],
    [-36, 380],
    [-20, 462],
    [-50, 530],
    [-118, 548],
    [-172, 508],
    [-186, 432],
    [-236, 372],
    [-312, 336],
    [-376, 268],
    [-398, 170],
    [-384, 74],
    [-334, 14],
    [-260, 0],
    [-210, 0],
    [-130, 0]
  ],
  // lato delle tribune e lato dei box sul rettilineo (spazio più stretto: recinzione e muretto dei box)
  rettilineo: { da: -250, a: 250, tribune: 9, box: 14 }
};

// Curva di Catmull-Rom centripeta chiusa che passa dai punti di controllo.
function catmull(p0, p1, p2, p3, t) {
  const d = (a, b) => Math.max(1e-6, Math.hypot(b[0] - a[0], b[1] - a[1]) ** 0.5);
  const t0 = 0,
    t1 = t0 + d(p0, p1),
    t2 = t1 + d(p1, p2),
    t3 = t2 + d(p2, p3);
  const u = t1 + (t2 - t1) * t;
  const mix = (a, b, ta, tb) => [
    ((tb - u) * a[0] + (u - ta) * b[0]) / (tb - ta),
    ((tb - u) * a[1] + (u - ta) * b[1]) / (tb - ta)
  ];
  const a1 = mix(p0, p1, t0, t1),
    a2 = mix(p1, p2, t1, t2),
    a3 = mix(p2, p3, t2, t3);
  const b1 = mix(a1, a2, t0, t2),
    b2 = mix(a2, a3, t1, t3);
  return mix(b1, b2, t1, t2);
}

// Quote (centimetri sul livello del mare, a passo uguale lungo il giro) → curva morbida che non ha scalini nemmeno
// nella pendenza e nei dossi (B-spline cubica): torna quota, pendenza (metri in su per metro avanti) e curvatura in
// verticale (positiva = avvallamento, negativa = dosso) a una parte t del giro (0-1).
function quotaA(q, t, lunghezza) {
  const n = q.length,
    x = t * n,
    i = Math.floor(x),
    f = x - i,
    g = 1 - f,
    [a, b, c, d] = [-1, 0, 1, 2].map(k => q[(i + k + n) % n] / 100),
    passo = lunghezza / n;
  return {
    y: (g ** 3 * a + (3 * f ** 3 - 6 * f * f + 4) * b + (3 * g ** 3 - 6 * g * g + 4) * c + f ** 3 * d) / 6,
    pend: (-g * g * a + (3 * f * f - 4 * f) * b + (1 + 2 * f - 3 * f * f) * c + f * f * d) / 2 / passo,
    dosso: (g * (a - 2 * b + c) + f * (b - 2 * c + d)) / passo ** 2
  };
}

// un valore a passo uguale lungo il giro (chiuso), alla parte t (0-1): in linea retta tra i due vicini
function lungoIlGiro(v, t) {
  const x = t * v.length,
    i = Math.floor(x),
    f = x - i;
  return v[i % v.length] * (1 - f) + v[(i + 1) % v.length] * f;
}

// soloLinea: solo i punti della linea di mezzo (per disegnare la pianta, per esempio sugli schermi dei cabinati),
// senza lo spazio ai lati che costa di più
export function costruisciPista(def = AUTODROMO, { soloLinea = false } = {}) {
  const P = def.punti,
    n = P.length;
  // linea fitta, poi ricampionata a passo fisso
  const fitta = [];
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 40; k++)
      fitta.push(catmull(P[(i - 1 + n) % n], P[i], P[(i + 1) % n], P[(i + 2) % n], k / 40));
  const lung = [0];
  for (let i = 1; i <= fitta.length; i++) {
    const a = fitta[i - 1],
      b = fitta[i % fitta.length];
    lung.push(lung[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const totale = lung[fitta.length];
  const quanti = Math.round(totale / PASSO);
  const passo = totale / quanti;
  const punti = [];
  let j = 0;
  for (let i = 0; i < quanti; i++) {
    const s = i * passo;
    while (lung[j + 1] < s) j++;
    const f = (s - lung[j]) / (lung[j + 1] - lung[j] || 1);
    const a = fitta[j],
      b = fitta[(j + 1) % fitta.length];
    punti.push({ x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, s });
  }
  if (soloLinea) return { nome: def.nome, punti, passo, lunghezza: totale };
  // direzione, sinistra (y in su: sinistra = (tz, -tx)) e curvatura (positiva = curva a sinistra)
  for (let i = 0; i < quanti; i++) {
    const a = punti[(i - 1 + quanti) % quanti],
      b = punti[(i + 1) % quanti],
      p = punti[i];
    const tx = b.x - a.x,
      tz = b.z - a.z,
      l = Math.hypot(tx, tz) || 1;
    p.tx = tx / l;
    p.tz = tz / l;
    p.sx = p.tz;
    p.sz = -p.tx;
  }
  for (let i = 0; i < quanti; i++) {
    const a = punti[(i - 3 + quanti) % quanti],
      b = punti[(i + 3) % quanti];
    let d = Math.atan2(b.tx, b.tz) - Math.atan2(a.tx, a.tz);
    d = Math.atan2(Math.sin(d), Math.cos(d));
    punti[i].curva = d / (6 * passo);
  }
  // salite e discese: quota di ogni punto rispetto al traguardo (che resta a 0). Senza quote la pista è piana
  const base = def.quote ? quotaA(def.quote, 0, totale).y : 0;
  for (const p of punti) {
    const q = def.quote ? quotaA(def.quote, p.s / totale, totale) : { y: 0, pend: 0, dosso: 0 };
    p.y = q.y - base;
    p.pend = q.pend;
    p.dosso = q.dosso;
  }
  // mezza strada: 6 m, o quanto è larga davvero (def.larga: metri a passo uguale lungo il giro)
  for (const p of punti) p.mezza = def.larga ? lungoIlGiro(def.larga, p.s / totale) / 2 : LARGHEZZA / 2;
  // curve inclinate: da e a (parti del giro) sono le lastre di cemento; `entra` ed `esce` i metri in cui l'asfalto si
  // inclina (da, a; negativi prima delle lastre), `scende` e `sale` quelli in cui il cemento diventa ripido e torna su
  for (const b of def.banche || []) {
    const morbida = (v, da, a) => {
      const t = Math.min(1, Math.max(0, (v - da) / (a - da)));
      return t * t * (3 - 2 * t);
    };
    const lungo = (b.a - b.da) * totale;
    for (const p of punti) {
      const v = p.s - b.da * totale,
        w = v - lungo;
      if (v < b.entra[0] || w > b.esce[1]) continue;
      const asfalto = b.asfalto * morbida(v, ...b.entra) * (1 - morbida(w, ...b.esce)),
        forte = morbida(v, 0, b.scende) * (1 - morbida(w, -b.sale, 0));
      p.banca = {
        lato: b.lato,
        liscia: b.liscia, // niente cordoli: sul Karussell all'interno c'è solo la cunetta
        asfalto,
        cemento: asfalto + Math.max(0, b.cemento - asfalto) * forte,
        lastre: v >= 0 && w <= 0,
        metri: v, // dall'inizio delle lastre
        da: p.mezza - b.cunetta - b.largo,
        a: p.mezza - b.cunetta
      };
    }
  }
  // i punti in caselle da 150 m: chi cerca un altro pezzo di pista guarda solo lì attorno (la Nordschleife ha 12.000
  // punti). In ordine, come a scorrerli tutti
  const caselle = new Map(),
    CASELLA = 150;
  punti.forEach((p, i) => {
    const c = Math.floor(p.x / CASELLA) + ':' + Math.floor(p.z / CASELLA);
    if (!caselle.has(c)) caselle.set(c, []);
    caselle.get(c).push(i);
  });
  const attorno = p => {
    const r = [],
      cx = Math.floor(p.x / CASELLA),
      cz = Math.floor(p.z / CASELLA);
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) r.push(...(caselle.get(cx + a + ':' + (cz + b)) || []));
    return r.sort((a, b) => a - b);
  };
  // dove la pista passa sopra sé stessa (il ponte di Suzuka): { sotto, sopra } sono i due punti all'incrocio
  const ponti = [];
  if (def.quote)
    for (let i = 0; i < quanti; i++)
      for (const k of attorno(punti[i])) {
        if (k < i + Math.round(200 / passo)) continue;
        const a = punti[i],
          b = punti[k];
        if (Math.abs(a.x - b.x) > 2 * passo) continue;
        const dist = Math.hypot(a.x - b.x, a.z - b.z);
        if (dist > 2 * passo || Math.abs(a.y - b.y) < ALTO_PONTE) continue;
        const gia = ponti.find(q => Math.abs(q.i - i) < 20 && Math.abs(q.k - k) < 20);
        if (!gia) ponti.push({ i, k, dist });
        else if (dist < gia.dist) Object.assign(gia, { i, k, dist });
      }
  const incrocio = (i, k) =>
    ponti.some(q => {
      const vicini = (a, b) => Math.abs(a - b) * passo < 60;
      return (vicini(i, q.i) && vicini(k, q.k)) || (vicini(i, q.k) && vicini(k, q.i));
    });
  // vie di fuga vere (fughe.js): di ogni punto, per lato, le fasce [tipo, da, a, numero] in metri dal bordo della strada
  for (const p of punti) p.fasce = { 1: [], [-1]: [] };
  (def.fughe || []).forEach(([lato, tipo, primo, ...q], numero) => {
    for (let k = 0; k <= (q.length / 2 - 1) * 4; k++) {
      const a = 2 * Math.floor(k / 4),
        f = (k % 4) / 4,
        tra = j => (f ? q[j] + (q[j + 2] - q[j]) * f : q[j]);
      if (primo + k < quanti) punti[primo + k].fasce[lato].push([tipo, tra(a), tra(a + 1), numero]);
    }
  });
  // le misure finiscono qualche metro prima del traguardo: le fasce che ricominciano subito dopo si allungano fin lì
  for (const lato of [1, -1])
    for (const [tipo, da, a, numero] of [...punti[0].fasce[lato]]) {
      let i = quanti - 1;
      while (i > quanti - 12 && !punti[i].fasce[lato].some(f => f[0] === tipo)) i--;
      const f = punti[i].fasce[lato].find(f => f[0] === tipo);
      if (f)
        for (let k = i; k < quanti; k++) {
          const t = (k - i) / (quanti - i);
          punti[k].fasce[lato].push([tipo, f[1] + (da - f[1]) * t, f[2] + (a - f[2]) * t, numero]);
        }
    }
  if (def.muri?.asfalto)
    for (const p of punti) for (const lato of [1, -1]) p.fasce[lato].push([1, 0, 60, lato]);
  // la corsia dei box: larga 8 m, 5 m di lato alla strada; all'entrata e all'uscita ci si sposta in 70 m. Dove c'è lei
  // comanda sulle altre fasce (la cercano per prima gomme e disegno)
  const corsia = (stretta, i, lato) => {
    const [da, a, l, vero] = def.box,
      s = i * passo,
      m = [s, s - totale].find(v => v >= da && v <= a);
    if (m === undefined || (l === 'sx') !== lato > 0) return null;
    if (vero && m >= vero[0][0]) {
      const j = Math.max(
          1,
          vero.findIndex(q => q[0] >= m)
        ),
        [m0, a0, b0] = vero[j - 1],
        [m1, a1, b1] = vero[j],
        t = (m - m0) / (m1 - m0);
      return [6, a0 + (a1 - a0) * t, Math.min(b0 + (b1 - b0) * t, stretta - 0.2), 'box'];
    }
    const k = Math.min(1, (m - da) / 70, vero ? 1 : (a - m) / 70),
      dentro = 5 * k * k * (3 - 2 * k),
      spazio = Math.max(0, stretta - 8.5);
    return [6, Math.min(dentro, spazio), Math.min(dentro + Math.min(8, 1 + 16 * k), stretta - 0.5), 'box'];
  };
  // quanto è profonda lì la via di fuga: la ghiaia sempre, l'asfalto solo all'esterno di una curva e poco dopo (dalle
  // altre parti è il piazzale dei box)
  const profonda = (i, lato) => {
    let m = 0;
    for (const [tipo, , a] of punti[i].fasce[lato]) {
      if (def.muri) break;
      let curva = tipo === 2;
      for (let k = -60; k <= 20 && !curva; k += 4) {
        const c = punti[(i + k + quanti) % quanti].curva;
        curva = Math.abs(c) > 1 / 250 && Math.sign(c) !== lato;
      }
      if (curva) m = Math.max(m, a + 2);
    }
    return Math.min(FUGA, Math.max(ERBA, m));
  };
  // spazio di lato: metà della distanza dal pezzo di pista più vicino che non sia lì accanto, al massimo ERBA
  const lontano = 120 / passo;
  for (let i = 0; i < quanti; i++) {
    const p = punti[i];
    let sx = profonda(i, 1),
      dx = profonda(i, -1);
    const vicini = attorno(p);
    for (const k of vicini) {
      let gap = Math.abs(k - i);
      gap = Math.min(gap, quanti - gap);
      if (gap < lontano) continue;
      const q = punti[k],
        ex = q.x - p.x,
        ez = q.z - p.z,
        dist = Math.hypot(ex, ez);
      if (dist > 2 * (FUGA + LARGHEZZA)) continue;
      if (incrocio(i, k)) continue;
      const lim = dist / 2 - p.mezza - 1;
      if (ex * p.sx + ez * p.sz > 0) sx = Math.min(sx, lim);
      else dx = Math.min(dx, lim);
    }
    // con le salite il prato si ferma prima del punto in cui è più vicino un altro pezzo di pista, anche della stessa
    // curva: dentro un tornante due prati a quote diverse finirebbero uno sull'altro. liberoSx e liberoDx: lo spazio
    // che c'è davvero (per il prato sotto tribune e box, rilievo.js)
    if (def.quote) {
      // (coi guardrail veri della Nordschleife, a due passi dalla strada, si scende fino a un metro e mezzo)
      const MINIMO = def.barriere ? 1.5 : 3;
      let vSx = 60,
        vDx = 60,
        minimo = MINIMO;
      for (const k of vicini) {
        if (k % 2) continue;
        const q = punti[k],
          ex = q.x - p.x,
          ez = q.z - p.z,
          dist2 = ex * ex + ez * ez;
        if (dist2 > 22000) continue; // oltre 148 m non stringe
        const lat = ex * p.sx + ez * p.sz;
        if (Math.abs(k - i) * passo < 8 || Math.abs(lat) < 0.05 || incrocio(i, k)) continue;
        const lim = (0.45 * dist2) / Math.abs(lat) - p.mezza;
        // nel tornante di Monaco i due rami stanno a 15 m, uno molto più in alto: tra loro c'è posto per mezzo metro
        // (non la stessa strada che scende ripida, come a Paddock Hill)
        if (dist2 < 400 && Math.abs(q.y - p.y) > 3 && Math.abs(k - i) * passo > 22) minimo = 0.6;
        if (lat > 0) vSx = Math.min(vSx, lim);
        else vDx = Math.min(vDx, lim);
      }
      sx = Math.min(sx, vSx);
      dx = Math.min(dx, vDx);
      // e sulla punta, più stretta della strada, il muro interno ne mangia un pezzo: oltre comincia l'altro ramo
      if (Math.min(vSx, vDx) < 0) minimo = 1.5 - p.mezza;
      p.stretto = minimo < MINIMO;
      p.liberoSx = Math.max(minimo, vSx);
      p.liberoDx = Math.max(minimo, vDx);
      // sul ponte e lì sotto barriere vicine: la campata resta corta
      if (ponti.some(q => Math.min(Math.abs(i - q.i), Math.abs(i - q.k)) * passo < 16)) sx = dx = 3;
      sx = Math.max(minimo, sx);
      dx = Math.max(minimo, dx);
    }
    // circuito cittadino (Monaco): muri vicini su tutto il giro, più larghi solo nelle vie di fuga
    if (def.muri) {
      const largo = lato =>
        Math.max(
          def.muri.metri,
          ...def.muri.fughe.filter(f => f[2] === lato && p.s >= f[0] && p.s <= f[1]).map(f => f[3])
        );
      sx = Math.min(sx, largo('sx'));
      dx = Math.min(dx, largo('dx'));
    }
    // guardrail e muri veri, misurati sulla mappa (nordschleife.js)
    if (def.barriere) {
      sx = Math.min(sx, lungoIlGiro(def.barriere.sx, p.s / totale));
      dx = Math.min(dx, lungoIlGiro(def.barriere.dx, p.s / totale));
    }
    // in galleria (il tunnel di Monaco) i muri stanno a due passi dalla strada
    p.galleria = (def.gallerie || []).some(([da, a]) => p.s >= da && p.s <= a);
    if (p.galleria) sx = dx = 3;
    p.erbaSx = def.quote ? sx : Math.max(3, sx);
    p.erbaDx = def.quote ? dx : Math.max(3, dx);
  }
  // rettilineo: tribune a sinistra (verso -z), box a destra. Sulle piste vere (circuiti.js, rettilineo «auto») è il
  // pezzo dritto attorno al traguardo, misurato qui: avanti e indietro dal traguardo finché la pista resta sulla riga
  // z = 0 (al massimo 300 m per parte)
  let r = def.rettilineo;
  if (r === 'auto') {
    const dritto = p => Math.abs(p.z) < 1.5 && Math.abs(p.tz) < 0.06;
    let a = 0,
      da = 0;
    for (let i = 0; i < quanti && dritto(punti[i]) && punti[i].x < 300; i++) a = punti[i].x;
    for (let i = quanti - 1; i > 0 && dritto(punti[i]) && punti[i].x > -300; i--) da = punti[i].x;
    r = { da: da + 10, a: a - 10, tribune: 9, box: 14 };
  }
  // (troppo corto per tribune e box, come a Imola e Monaco: le barriere restano dove sono)
  if (r && r.a - r.da >= 100)
    for (let i = 0; i < quanti; i++) {
      const p = punti[i];
      // (solo il pezzo attaccato al traguardo: un altro pezzo di pista che passa per z = 0 non è il rettilineo)
      const vicinoAlVia = p.s < r.a + 20 || p.s > totale + r.da - 20;
      if (vicinoAlVia && Math.abs(p.z) < 2 && p.x > r.da && p.x < r.a) {
        p.erbaSx = Math.min(p.erbaSx, r.tribune);
        p.erbaDx = Math.min(p.erbaDx, r.box);
        p.rettilineo = true;
      }
    }
  if (def.fuori)
    for (const p of punti) {
      const { sx, dx } = def.fuori,
        muro = z => z.muro[Math.min(z.muro.length - 1, Math.round((p.s - z.da) / 2))];
      if (p.s >= sx.da && p.s <= sx.a) p.erbaSx = Math.min(p.erbaSx, muro(sx));
      if (p.s >= dx.da && p.s <= dx.a) p.erbaDx = Math.min(p.erbaDx, muro(dx));
    }
  // e le barriere si avvicinano piano, senza gradini (nemmeno dove cominciano tribune e box)
  if (def.quote)
    for (const lato of ['erbaSx', 'erbaDx'])
      for (const verso of [1, -1])
        for (let k = 0; k < 2 * quanti; k++) {
          const i = (((verso * k) % quanti) + quanti) % quanti,
            prima = punti[(i - verso + quanti) % quanti];
          punti[i][lato] = Math.min(punti[i][lato], prima[lato] + 0.4 * passo);
        }
  // i lati copiati dalla foto (fuori-pista.js): muri dove stanno davvero, asfalto ed erba come nel disegno per terra
  for (const [lato, dove, z] of def.fuori
    ? [
        [1, 'erbaSx', def.fuori.sx],
        [-1, 'erbaDx', def.fuori.dx]
      ]
    : [])
    for (const p of punti) {
      if (p.s < z.da || p.s > z.a) continue;
      const v = (p.s - z.da) / 2,
        i = Math.min(z.muro.length - 2, Math.floor(v)),
        k4 = Math.min(z.liscio.length - 1, Math.round(v / 2));
      p[dove] = z.muro[i] + (z.muro[i + 1] - z.muro[i]) * (v - i);
      p.fasce[lato] = [];
      for (const [tipo, q] of [
        [1, z.liscio[k4]],
        [2, z.ghiaia?.[k4] || []]
      ])
        for (let k = 0; k < q.length; k += 2) p.fasce[lato].push([tipo, q[k], q[k + 1], 'foto']);
    }
  // quanto si è dentro una galleria, per il rimbombo dei suoni: 1 dentro, cresce nei primi 20 m; davanti alla bocca si
  // sente già un poco
  for (let i = 0; i < quanti; i++) {
    punti[i].chiuso = 0;
    if (!def.gallerie) continue;
    let dentro = Infinity,
      fuori = Infinity;
    for (let k = -20; k <= 20; k++) {
      const m = Math.abs(k) * passo;
      if (punti[(i + k + quanti) % quanti].galleria) fuori = Math.min(fuori, m);
      else dentro = Math.min(dentro, m);
    }
    punti[i].chiuso = fuori ? 0.2 * Math.max(0, 1 - fuori / 30) : Math.min(1, 0.2 + (0.8 * dentro) / 20);
  }
  if (def.box)
    for (let i = 0; i < quanti; i++)
      for (const lato of [1, -1]) {
        const c = corsia(lato > 0 ? punti[i].erbaSx : punti[i].erbaDx, i, lato);
        if (c) punti[i].fasce[lato].unshift(c);
      }
  // il muretto tra pista e corsia dei box: { lato, da, a (metri dal bordo della strada), largo }; `largo` è quanto spazio
  // chiede un'auto lì accanto (mezza auto; in testa e in coda cresce piano, così non si viene spostati di colpo)
  if (def.muretto) {
    const { lato, profilo: T } = def.muretto,
      inizio = T[0][0],
      fine = T.at(-1)[0];
    for (const p of punti) {
      // (comincia anche prima del traguardo, coi metri negativi)
      const m = p.s > fine ? p.s - totale : p.s;
      if (m < inizio || m > fine) continue;
      const j = Math.max(
          1,
          T.findIndex(q => q[0] >= m)
        ),
        [m0, d0, g0] = T[j - 1],
        [m1, d1, g1] = T[j],
        t = (m - m0) / (m1 - m0),
        da = d0 + (d1 - d0) * t;
      p.muretto = {
        lato,
        m,
        da,
        a: da + g0 + (g1 - g0) * t,
        largo: Math.min(1, (m - inizio) / 10, (fine - m) / 10)
      };
    }
  }
  // le frenate vere: dove una GT, lanciata, deve togliere almeno 45 km/h. Prima la velocità possibile in ogni punto (curva,
  // poi freno all'indietro e motore in avanti, due giri), poi per ogni frenata il punto in cui comincia la curva
  const frenate = [];
  if (def.quote) {
    const v = punti.map(p => Math.min(75, Math.sqrt(13 / Math.max(1e-4, Math.abs(p.curva)))));
    for (let k = 2 * quanti; k--;) {
      const i = k % quanti;
      v[i] = Math.min(v[i], Math.sqrt(v[(i + 1) % quanti] ** 2 + 2 * 11 * passo));
    }
    for (let k = 1; k < 2 * quanti; k++) {
      const i = k % quanti,
        prima = v[(i - 1 + quanti) % quanti];
      v[i] = Math.min(v[i], Math.sqrt(prima ** 2 + 2 * Math.max(0.3, 7.5 - prima / 9.5) * passo));
    }
    for (let i = 0; i < quanti; i++) {
      const dopo = v[(i + 1) % quanti];
      if (!(v[i] > dopo + 0.02) || v[(i - 1 + quanti) % quanti] > v[i]) continue; // comincia una frenata
      let j = i;
      while (v[(j + 1) % quanti] < v[j % quanti] && j - i < 200) j++;
      if ((v[i] - v[j % quanti]) * 3.6 < 45) continue;
      // la curva comincia dove la strada piega già a un terzo di quanto piega nel punto più lento
      const k0 = punti[j % quanti].curva;
      let c = j;
      while (c > i && punti[c % quanti].curva * Math.sign(k0) > Math.abs(k0) / 3) c--;
      const ultima = frenate.at(-1);
      if (ultima && (c - ultima.i) * passo < 210) continue; // i cartelli di due frenate vicine si mescolerebbero
      frenate.push({
        i: c % quanti,
        lato: -Math.sign(k0),
        da: Math.round(v[i] * 3.6),
        a: Math.round(v[j % quanti] * 3.6)
      });
    }
  }
  // cordoli: interno, entrata e uscita di ogni curva, con forma e misure loro (cordoli.js)
  const conCordoli = { punti, passo, lunghezza: totale };
  mettiCordoli(conCordoli, def.id || 'autodromo');
  // riquadro della pista (per il prato e gli alberi della scena)
  let x0 = Infinity,
    x1 = -Infinity,
    z0 = Infinity,
    z1 = -Infinity;
  for (const p of punti) {
    x0 = Math.min(x0, p.x);
    x1 = Math.max(x1, p.x);
    z0 = Math.min(z0, p.z);
    z1 = Math.max(z1, p.z);
  }
  return {
    nome: def.nome,
    punti,
    attorno, // i punti della pista entro 150 m da { x, z }
    passo,
    lunghezza: totale,
    frenate,
    cordoli: conCordoli.cordoli,
    coloreCordoli: conCordoli.coloreCordoli,
    tinteCordoli: conCordoli.tinteCordoli,
    rossoCordoli: conCordoli.rossoCordoli,
    fuori: def.fuori || null,
    muretto: def.muretto || null,
    salite: !!def.quote,
    ponti: ponti.map(({ i, k }) =>
      punti[i].y < punti[k].y ? { sotto: i, sopra: k } : { sotto: k, sopra: i }
    ),
    altitudine: base, // del traguardo, sul livello del mare
    settori: [0, Math.round(quanti / 3), Math.round((2 * quanti) / 3)],
    rettilineo: r ? { da: r.da, a: r.a } : null,
    riquadro: { x0, x1, z0, z1 }
  };
}

// Dove si trova un punto rispetto alla pista: campione più vicino (cercato attorno a `vicino` se c'è), distanza dal
// mezzo verso sinistra (`lat`) e metri percorsi dal traguardo (`s`).
export function localizza(pista, x, z, vicino) {
  const P = pista.punti,
    n = P.length;
  let best = -1,
    bestD = Infinity;
  if (vicino === undefined || vicino < 0) {
    for (let i = 0; i < n; i++) {
      const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2;
      if (d < bestD) ((bestD = d), (best = i));
    }
  } else {
    for (let k = -12; k <= 12; k++) {
      const i = (vicino + k + n) % n;
      const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2;
      if (d < bestD) ((bestD = d), (best = i));
    }
  }
  const p = P[best];
  const ex = x - p.x,
    ez = z - p.z;
  const avanti = ex * p.tx + ez * p.tz;
  let s = p.s + avanti;
  if (s < 0) s += pista.lunghezza;
  if (s >= pista.lunghezza) s -= pista.lunghezza;
  return { i: best, lat: ex * p.sx + ez * p.sz, s, p, avanti };
}

// Curve inclinate (il Karussell, def.banche): quanto la strada sta più in alto o più in basso del suo mezzo a `lat` metri
// di lato, e quanto sale per ogni metro verso sinistra. Dall'esterno: asfalto poco inclinato, lastre di cemento ripide,
// cunetta in piano; prato e barriere restano alla quota del loro bordo. Più il cordolo, se lì c'è (`avanti`: metri oltre p)
export function alzata(p, lat, avanti) {
  return banca(p, lat) + rialzo(p, lat, avanti).h;
}
function banca(p, lat) {
  const b = p.banca;
  if (!b) return 0;
  const u = limita(lat * b.lato, p.mezza),
    c = Math.max(0, u - b.da);
  return -b.asfalto * (u - c) - b.cemento * Math.min(c, b.a - b.da);
}
function traverso(p, lat) {
  const b = p.banca;
  if (!b || Math.abs(lat) > p.mezza) return 0;
  const u = lat * b.lato;
  return -b.lato * (u < b.da ? b.asfalto : u < b.a ? b.cemento : 0);
}
const sulCemento = (p, lat) =>
  !!p.banca?.lastre && lat * p.banca.lato > p.banca.da && lat * p.banca.lato < p.banca.a;

// Il terreno sotto un punto: quota (rispetto al traguardo) e da che parte sale (metri in su per metro verso x e z).
// Di traverso la pista è in piano, tranne nelle curve inclinate (alzata); prato e barriere stanno alla quota della pista lì accanto.
export function terreno(pista, x, z, vicino) {
  const { p, i, lat } = localizza(pista, x, z, vicino);
  const avanti = limita((x - p.x) * p.tx + (z - p.z) * p.tz, 4);
  const t = traverso(p, lat) + Math.sign(lat) * rialzo(p, lat, avanti).fuori;
  return {
    y: p.y + avanti * p.pend + alzata(p, lat, avanti),
    gx: p.pend * p.tx + t * p.sx,
    gz: p.pend * p.tz + t * p.sz,
    i
  };
}
const limita = (v, m) => Math.max(-m, Math.min(m, v));

const quattro = d =>
  [0, 1, 2, 3].map(i => ({ dx: i < 2 ? d.a : -d.b, dy: ((i % 2 ? -1 : 1) * d.carreggiata) / 2 }));
// Come sta un'auto coi cordoli sotto le ruote: quota del mezzo e pendenza (gx, gz) prese dalle quattro ruote, non da un
// punto solo. Con due ruote su un cordolo alto l'auto si inclina di quanto è alto. ruote: [{ dx, dy }], come in guida.js
export function appoggio(pista, auto, ruote = auto.ruote || quattro(auto.def)) {
  const l = localizza(pista, auto.x, auto.z, auto.indice),
    T = terreno(pista, auto.x, auto.z, auto.indice);
  if (!l.p.cordoli?.[1] && !l.p.cordoli?.[-1]) return { ...T, alto: 0, corre: 0, piega: 0 };
  const sh = Math.sin(auto.h),
    ch = Math.cos(auto.h),
    alte = ruote.map(w => {
      const q = localizza(pista, auto.x + sh * w.dx + ch * w.dy, auto.z + ch * w.dx - sh * w.dy, auto.indice);
      return rialzo(q.p, q.lat, q.avanti).h;
    }),
    [as, ad, ps, pd] = alte,
    alto = (as + ad + ps + pd) / 4;
  return {
    ...T,
    y: T.y - rialzo(l.p, l.lat, l.avanti).h + alto,
    alto,
    corre: (as + ad - ps - pd) / 2 / (ruote[0].dx - ruote[2].dx), // sale verso il muso
    piega: (as + ps - ad - pd) / 2 / (ruote[0].dy - ruote[1].dy) // sale verso sinistra
  };
}

// Che fondo c'è in un punto: asfalto, cordolo, via di fuga (asfalto fuori pista), ghiaia o erba (con la presa delle gomme e il rotolamento);
// p è il punto della pista lì accanto, con la sua pendenza.
export function fondo(pista, x, z, vicino) {
  const l = localizza(pista, x, z, vicino);
  const a = Math.abs(l.lat),
    m = l.p.mezza ?? LARGHEZZA / 2;
  // `lato`: quanto sale verso sinistra (curve inclinate)
  if (a <= m)
    return {
      tipo: sulCemento(l.p, l.lat) ? 'cemento' : 'asfalto',
      presa: 1,
      rotola: 0.012,
      i: l.i,
      p: l.p,
      lato: traverso(l.p, l.lat)
    };
  const su = rialzo(l.p, l.lat, l.avanti);
  if (su.sopra) return { tipo: 'cordolo', presa: 0.92, rotola: 0.02, i: l.i, p: l.p, alto: su.h };
  for (const [tipo, da, fino] of l.p.fasce[l.lat > 0 ? 1 : -1])
    if (a - m >= da && a - m <= fino)
      return tipo === 2
        ? { tipo: 'ghiaia', presa: 0.5, rotola: 0.17, i: l.i, p: l.p, alto: su.h }
        : { tipo: 'fuga', presa: 0.97, rotola: 0.014, i: l.i, p: l.p, alto: su.h };
  return { tipo: 'erba', presa: 0.55, rotola: 0.09, i: l.i, p: l.p, alto: su.h };
}

// Barriere: se il mezzo dell'auto va oltre la barriera (meno mezza auto), la rimette dentro e le fa perdere velocità
// verso il muro (rimbalzo piccolo) e un po' di quella lungo il muro. Torna la forza dell'urto (m/s), 0 se niente.
export function urtaBarriere(pista, auto) {
  const l = localizza(pista, auto.x, auto.z, auto.indice);
  auto.indice = l.i;
  const p = l.p,
    mezza = 1.0, // mezza auto
    strada = p.mezza ?? LARGHEZZA / 2; // (le prove di Binotto Rally fanno i loro punti da sé, senza `mezza`)
  const limSx = strada + p.erbaSx - mezza,
    limDx = strada + p.erbaDx - mezza;
  let fuori = 0,
    nx = 0,
    nz = 0;
  if (l.lat > limSx) ((fuori = l.lat - limSx), (nx = -p.sx), (nz = -p.sz));
  else if (l.lat < -limDx) ((fuori = -limDx - l.lat), (nx = p.sx), (nz = p.sz));
  const m = p.muretto;
  if (m && !fuori) {
    // il muretto dei box si tocca dalle due parti: si torna da quella in cui si era
    const d = l.lat * m.lato - strada,
      dallaPista = d < (m.da + m.a) / 2;
    fuori = Math.max(0, dallaPista ? d - (m.da - m.largo) : m.a + m.largo - d);
    const verso = dallaPista ? -m.lato : m.lato;
    ((nx = p.sx * verso), (nz = p.sz * verso));
  }
  if (!fuori) return 0;
  auto.x += nx * fuori;
  auto.z += nz * fuori;
  // velocità nel mondo
  const fx = Math.sin(auto.h),
    fz = Math.cos(auto.h);
  let vx = fx * auto.u + fz * auto.v,
    vz = fz * auto.u - fx * auto.v;
  const vn = vx * nx + vz * nz; // negativa se va contro il muro
  if (vn >= 0) return 0;
  vx -= 1.3 * vn * nx;
  vz -= 1.3 * vn * nz;
  vx *= 0.9;
  vz *= 0.9;
  auto.u = fx * vx + fz * vz;
  auto.v = fz * vx - fx * vz;
  auto.r *= 0.5;
  return -vn;
}

// Punto di partenza: `metri` prima del traguardo, nel mezzo, guardando avanti.
export function partenza(pista, metri = 60) {
  const P = pista.punti,
    n = P.length;
  const i = (n - Math.round(metri / pista.passo)) % n;
  const p = P[i];
  return { x: p.x, z: p.z, h: Math.atan2(p.tx, p.tz), indice: i };
}

// Posto k in griglia (corsa in più giocatori): dietro il traguardo, a coppie sfalsate a destra e a sinistra.
export function postoGriglia(pista, k) {
  const P = pista.punti,
    n = P.length;
  const i = (((n - Math.round((10 + 8 * k) / pista.passo)) % n) + n) % n;
  const p = P[i];
  const lat = (k % 2 ? -1 : 1) * (p.mezza / 2);
  return { x: p.x + p.sx * lat, z: p.z + p.sz * lat, h: Math.atan2(p.tx, p.tz), indice: i };
}
