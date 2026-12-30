// Binotto GT, le quote vere delle piste (docs/binotto-gt.md, «Salite e discese»):
//   node scripts/quote-piste.mjs spa            riscrive la pista in public/binotto-gt/quote.js
//   node scripts/quote-piste.mjs spa --prova    dice soltanto cosa trova (--numeri: scrive anche le quote sullo schermo)
// Da dove vengono: la posizione delle auto di Formula 1 in pista (x, y e quota, al decimo di metro), raccolta giro per
// giro da TracingInsights (https://github.com/TracingInsights, licenza MIT). Tanti giri di piloti diversi si mettono
// sopra la forma della pista del gioco; una curva morbida passa in mezzo a tutte le quote.
import { readFile, writeFile } from 'node:fs/promises';
import { definizione } from '../public/binotto-gt/circuiti.js';
import { costruisciPista } from '../public/binotto-gt/pista.js';

// pista → anno e gara da cui prendere i giri (qualifiche: asciutte o bagnate, la quota è la stessa). Il terzo numero
// porta la quota sul livello del mare: certi rilievi partono da quello del GPS, 36-52 m più in basso (misurato col modello
// del terreno Copernicus, che per il resto dà lo stesso profilo)
const GARE = {
  spa: ['2024', 'Belgian Grand Prix'],
  monza: ['2024', 'Italian Grand Prix'],
  imola: ['2024', 'Emilia Romagna Grand Prix', -40],
  suzuka: ['2024', 'Japanese Grand Prix', -36],
  canada: ['2024', 'Canadian Grand Prix'],
  melbourne: ['2024', 'Australian Grand Prix'],
  barcellona: ['2024', 'Spanish Grand Prix', -51],
  silverstone: ['2024', 'British Grand Prix', -52],
  hockenheim: ['2019', 'German Grand Prix', -48],
  nurburgring: ['2020', 'Eifel Grand Prix', -52],
  interlagos: ['2024', 'São Paulo Grand Prix'],
  redbullring: ['2024', 'Austrian Grand Prix', -44],
  monaco: ['2024', 'Monaco Grand Prix', -43],
  lusail: ['2024', 'Qatar Grand Prix', -2],
  // Austin ha le quote del rilievo laser (austin.py): qui solo con --prova, come seconda fonte
  austin: ['2024', 'United States Grand Prix'],
  // Bahrain sta in bahrain.js: la quota la prende scripts/bahrain.py con --numeri
  bahrain: ['2024', 'Bahrain Grand Prix', 23.6],
  // Paul Ricard ha le quote del rilievo laser (paulricard.py): qui solo con --prova, come seconda fonte
  paulricard: ['2018', 'French Grand Prix']
};
const OGNI = 10; // metri tra una quota e l'altra
const LISCIO = 60; // quanto si tolgono i dentini: di più = dossi più dolci (scelto su Spa)
const FUORI = 15; // più lontano di così dal mezzo della pista: box o fuori pista, non conta
const GIRI = 40;

const [id, prova] = process.argv.slice(2);
if (!GARE[id]) throw new Error('piste: ' + Object.keys(GARE).join(', '));
const [anno, gara, mare = 0] = GARE[id];
const base = `https://raw.githubusercontent.com/TracingInsights/${anno}/main/${encodeURIComponent(gara)}/Qualifying/`;
const prendi = async dove => {
  const r = await fetch(base + dove);
  return r.ok ? JSON.parse((await r.text()).replaceAll('NaN', 'null')) : null;
};

// i giri: da ogni pilota qualcuno, finché bastano
const { drivers } = await prendi('drivers.json');
const giri = [];
for (let n = 2; n < 20 && giri.length < GIRI; n++)
  for (const t of await Promise.all(drivers.map(d => prendi(`${d.driver}/${n}_tel.json`)))) {
    if (!t?.tel?.z || giri.length >= GIRI) continue;
    const { x, y, z } = t.tel;
    // solo le posizioni misurate davvero (numeri interi, in decimi di metro): le altre sono riempitivi in linea retta
    const punti = x
      .map((v, i) => [v, y[i], z[i]])
      .filter(p => p.every(v => v !== null && Math.abs(v - Math.round(v)) < 1e-6) && (p[0] || p[1]))
      .map(p => p.map(v => v / 10))
      // auto ferma o segnale bloccato: lo stesso punto ripetuto non conta
      .filter((p, i, t) => !i || Math.hypot(p[0] - t[i - 1][0], p[1] - t[i - 1][1]) > 2);
    if (punti.length > 150) giri.push(punti);
  }
console.log(`${gara} ${anno}: ${giri.length} giri, ${giri.flat().length} posizioni`);

// --- la telemetria sopra la forma del gioco: gira, sposta e allarga (minimi quadrati), poi si affina col più vicino
const pista = costruisciPista(definizione(id)),
  P = pista.punti,
  n = P.length;
function sovrapponi(coppie) {
  const m = [0, 0, 0, 0];
  for (const [a, b] of coppie) ((m[0] += a[0]), (m[1] += a[1]), (m[2] += b[0]), (m[3] += b[1]));
  const [ax, ay, bx, by] = m.map(v => v / coppie.length);
  let c = 0,
    s = 0,
    q = 0;
  for (const [a, b] of coppie) {
    const x = a[0] - ax,
      y = a[1] - ay,
      u = b[0] - bx,
      v = b[1] - by;
    c += x * u + y * v;
    s += x * v - y * u;
    q += x * x + y * y;
  }
  ((c /= q), (s /= q));
  // tutte e due le mappe sono in metri: la scala può cambiare solo di poco, se no la pista si schiaccia su un pezzo solo
  const scala = Math.hypot(c, s) || 1,
    giusta = Math.max(0.97, Math.min(1.03, scala)) / scala;
  c *= giusta;
  s *= giusta;
  return ([x, y]) => [c * (x - ax) - s * (y - ay) + bx, s * (x - ax) + c * (y - ay) + by];
}
// punto della pista più vicino; con la direzione di marcia (dx, dz) solo tra i pezzi che vanno da quella parte: a Suzuka
// la pista passa sopra sé stessa, e nei tornanti i due rami sono accanto
const vicino = ([x, z], dx = 0, dz = 0) => {
  let k = 0,
    d = Infinity;
  const l = 0.6 * Math.hypot(dx, dz);
  for (let i = 0; i < n; i++) {
    const e = (P[i].x - x) ** 2 + (P[i].z - z) ** 2;
    if (e < d && (!l || P[i].tx * dx + P[i].tz * dz > l)) ((d = e), (k = i));
  }
  return { k, d: Math.sqrt(d) };
};
// il giro più vicino alla lunghezza vera (senza box) dà la prima sovrapposizione. Il traguardo delle due mappe può non
// essere lo stesso, e nemmeno il verso: si provano tutti e vince chi combacia meglio. La mappa della telemetria ha y
// verso l'alto, quella del gioco z verso il basso
const lungo = g => g.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - g[i - 1][0], p[1] - g[i - 1][1]) : 0), 0);
const piu = giri.reduce((a, b) =>
  Math.abs(lungo(b) - pista.lunghezza) < Math.abs(lungo(a) - pista.lunghezza) ? b : a
);
const totale = lungo(piu);
let fatto = 0;
const parti = piu.map((p, i) => {
  if (i) fatto += Math.hypot(p[0] - piu[i - 1][0], p[1] - piu[i - 1][1]);
  return [[p[0], -p[1]], fatto / totale];
});
function affina(porta, punti, quante, limite) {
  let scarto = 0;
  for (let k = 0; k < quante; k++) {
    const coppie = [];
    scarto = 0;
    for (const a of punti) {
      const v = vicino(porta(a));
      scarto += Math.min(v.d, 200) / punti.length;
      if (v.d < limite(k)) coppie.push([a, [P[v.k].x, P[v.k].z]]);
    }
    if (coppie.length > punti.length / 3) porta = sovrapponi(coppie);
  }
  return { porta, scarto };
}
const radi = parti.filter((_, i) => i % 3 === 0);
let scelta = { scarto: Infinity };
for (const verso of [1, -1])
  for (let via = 0; via < 1; via += 1 / 24) {
    const prima = sovrapponi(
      radi.map(([a, f]) => {
        const q = P[Math.floor(((((verso * f + via) % 1) + 1) % 1) * n) % n];
        return [a, [q.x, q.z]];
      })
    );
    const e = affina(
      prima,
      radi.map(r => r[0]),
      6,
      () => 150
    );
    if (e.scarto < scelta.scarto) scelta = e;
  }
const pochi = giri
  .flat()
  .filter((_, i) => i % 6 === 0)
  .map(p => [p[0], -p[1]]);
const { porta } = affina(scelta.porta, pochi, 15, k => (k < 5 ? 80 : FUORI));
// il verso di marcia: da che parte vanno le auto rispetto ai punti della nostra pista
const versi = parti.slice(1).reduce((t, [a], i) => {
  const da = porta(parti[i][0]),
    fin = porta(a),
    p = P[vicino(fin).k];
  return t + p.tx * (fin[0] - da[0]) + p.tz * (fin[1] - da[1]);
}, 0);
const verso = Math.sign(versi);

// --- quota in ogni punto: s lungo la pista e quota di ogni posizione, poi la media pesata di quelle attorno
const quote = [];
let lontani = 0,
  scarti = 0,
  inizio = [];
for (const g of giri) {
  const m = g.map(p => porta([p[0], -p[1]]));
  m.forEach((a, i) => {
    const b = m[Math.max(0, i - 1)],
      c = m[Math.min(m.length - 1, i + 1)];
    const v = vicino(a, verso * (c[0] - b[0]), verso * (c[1] - b[1]));
    if (v.d > FUORI) return lontani++;
    if (!i) inizio.push(P[v.k].s);
    quote.push([P[v.k].s, g[i][2]]);
    scarti += v.d;
  });
}
const L = pista.lunghezza,
  quanti = Math.round(L / OGNI);
inizio = inizio.sort((a, b) => a - b)[inizio.length >> 1];
console.log(
  `scarto medio dal mezzo della pista ${(scarti / quote.length).toFixed(1)} m, lasciate fuori ${lontani} posizioni, ` +
    `verso ${verso > 0 ? 'giusto' : 'ROVESCIO'}, traguardo vero a ${(((inizio + L / 2) % L) - L / 2).toFixed(0)} m dal nostro`
);
// la curva morbida del gioco (B-spline cubica, quotaA in pista.js) che passa più vicino a tutte le posizioni senza
// piegarsi troppo; quelle che stonano (uscite dai box, segnale perso) a ogni passata contano meno
let q = null;
const centro = quote.map(p => p[1]).sort((a, b) => a - b)[quote.length >> 1];
for (let volta = 0; volta < 8; volta++) {
  const A = Array.from({ length: quanti }, () => new Float64Array(quanti + 1));
  for (const [s, z] of quote) {
    const x = (s / L) * quanti,
      i = Math.floor(x),
      f = x - i,
      g = 1 - f;
    const b = [g ** 3, 3 * f ** 3 - 6 * f * f + 4, 3 * g ** 3 - 6 * g * g + 4, f ** 3].map(v => v / 6),
      k = [-1, 0, 1, 2].map(d => (i + d + quanti) % quanti);
    const e = q ? z - b.reduce((t, v, j) => t + v * q[k[j]], 0) : ((z - centro) * 0.4) / 60;
    const peso = 1 / (1 + (e / 0.4) ** 2) ** 2;
    for (let j = 0; j < 4; j++) {
      for (let h = 0; h < 4; h++) A[k[j]][k[h]] += peso * b[j] * b[h];
      A[k[j]][quanti] += peso * b[j] * z;
    }
  }
  for (let i = 0; i < quanti; i++)
    for (const [d, v] of [-1, 3, -3, 1].entries())
      for (const [e, w] of [-1, 3, -3, 1].entries()) A[(i + d) % quanti][(i + e) % quanti] += LISCIO * v * w;
  // Gauss (matrice simmetrica e positiva: niente scambi di righe)
  for (let i = 0; i < quanti; i++)
    for (let j = i + 1; j < quanti; j++) {
      const m = A[j][i] / A[i][i];
      if (m) for (let k = i; k <= quanti; k++) A[j][k] -= m * A[i][k];
    }
  q = new Array(quanti).fill(0);
  for (let i = quanti - 1; i >= 0; i--) {
    let t = A[i][quanti];
    for (let k = i + 1; k < quanti; k++) t -= A[i][k] * q[k];
    q[i] = t / A[i][i];
  }
}
const min = Math.min(...q),
  max = Math.max(...q),
  sale = q.reduce((s, v, i) => s + Math.max(0, q[(i + 1) % quanti] - v), 0);
const pend = q.map((v, i) => ((q[(i + 1) % quanti] - v) / (L / quanti)) * 100);
console.log(
  `quota ${min.toFixed(1)}-${max.toFixed(1)} m, dislivello ${(max - min).toFixed(1)} m, salita in un giro ${sale.toFixed(0)} m, ` +
    `pendenza da ${Math.min(...pend).toFixed(1)}% (a ${pend.indexOf(Math.min(...pend)) * OGNI} m) a +${Math.max(...pend).toFixed(1)}% (a ${pend.indexOf(Math.max(...pend)) * OGNI} m)`
);
if (prova === '--numeri') console.log('NUMERI ' + JSON.stringify(q.map(v => Math.round((v + mare) * 100))));
else if (prova !== '--prova') {
  // centimetri interi: coi decimetri i dossi a tutta velocità avrebbero scalini (la curva morbida la fa pista.js)
  const file = new URL('../public/binotto-gt/quote.js', import.meta.url);
  let prima = {};
  try {
    prima = (await import(file)).QUOTE;
  } catch {
    /* prima volta */
  }
  const tutte = { ...prima, [id]: q.map(v => Math.round((v + mare) * 100)) };
  await writeFile(
    file,
    '// Binotto GT, quota vera delle piste sul livello del mare, in centimetri, a passo uguale lungo il giro dal traguardo.\n' +
      '// Le scrive scripts/quote-piste.mjs dalla posizione delle auto di Formula 1 (TracingInsights, licenza MIT): non\n' +
      '// correggerle a mano. Le piste che non ci sono restano piane.\n// prettier-ignore\nexport const QUOTE = {\n' +
      Object.entries(tutte)
        .map(([k, v]) => `  ${k}: [${v.join(',').replace(/(.{100,112}?,)/g, '$1\n    ')}]`)
        .join(',\n') +
      '\n};\n'
  );
  console.log('scritto public/binotto-gt/quote.js');
}
