// Fa girare da solo il pilota delle altre auto (anteprima/_prova-gt-pilota.js) finché trova il limite in ogni curva, e
// scrive anteprima/_prova-gt-giri.js. Da rifare se cambiano la fisica della GT, la traiettoria o una pista.
//   node scripts/impara-piste-gt.mjs [pista ...]   (senza nomi: tutte; GIRI=60 per cambiare quanti giri fa)
import { registerHooks } from 'node:module';
import { writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';

const RADICE = new URL('../', import.meta.url).href;
registerHooks({
  resolve(s, c, n) {
    if (s.startsWith('/_prova-')) s = RADICE + 'anteprima' + s;
    else if (s.startsWith('/binotto-gt/')) s = RADICE + 'public' + s;
    return n(s, c);
  }
});
const { PISTE, pistaDa } = await import('/binotto-gt/circuiti.js'),
  { fondo } = await import('/binotto-gt/pista.js'),
  { VEICOLI } = await import('/binotto-gt/veicoli.js'),
  F = await import('/_prova-gt-fisica.js'),
  { creaPilota, traiettoria, velocita, TRATTO } = await import('/_prova-gt-pilota.js'),
  { urtaMuri } = await import('/_prova-gt-urti.js');

// un giro lanciato: il tempo e i punti dove è andato oltre (metri dal traguardo)
export function giro(id, imparato, bravura = 1) {
  const pista = pistaDa(id),
    P = pista.punti,
    n = P.length,
    { e, verso } = traiettoria(pista),
    guida = creaPilota(pista, () => bravura, imparato),
    i0 = n - Math.round(300 / pista.passo),
    p = P[i0],
    a = F.nuovaAuto(p.x + p.sx * e[i0], p.z + p.sz * e[i0], verso[i0], VEICOLI.gt);
  const u0 = Math.min(40, 0.9 * velocita(pista, a, bravura, imparato)[i0]);
  Object.assign(a, { indice: i0, u: u0, marcia: u0 > 32 ? 4 : u0 > 22 ? 3 : 2 });
  Object.assign(a.guida, { contro: 1, stabile: 0.8, limite: 1, coda: 1 });
  for (const w of a.ruote) w.giro = u0 / a.def.raggio;
  const oltre = [],
    sotto = (x, z, i) => fondo(pista, x, z, i);
  let via = 0,
    prima = P[i0].s,
    ultimo = -99;
  for (let k = 0; k < 240 * 900; k++) {
    F.passo(a, { ...guida(a), aiuti: { abs: true, trazione: 2 } }, sotto);
    const muro = urtaMuri(pista, a),
      q = P[a.indice],
      lato = (a.x - q.x) * q.sx + (a.z - q.z) * q.sz;
    if (q.s < prima - 1000) {
      if (via) return { tempo: (k - via) / 240, oltre };
      via = k;
      oltre.length = 0;
      oltre.gravi = false; // il pezzo per lanciarsi non conta
    }
    prima = q.s;
    const esce =
      muro ||
      a.traverso > 0.2 ||
      Math.abs(lato - e[a.indice]) > 1.3 ||
      a.ruote.some(w => w.fondo === 'erba' || w.fondo === 'ghiaia');
    if (muro || a.traverso > 0.3) oltre.gravi = true;
    if (esce && Math.abs(q.s - ultimo) > 12) (oltre.push(q.s), (ultimo = q.s));
    if (k > 960 && a.u < 3) return { tempo: 999, oltre: [...oltre, q.s] };
  }
  return { tempo: 999, oltre };
}

function impara(id) {
  const quanti = Math.ceil(pistaDa(id).lunghezza / TRATTO),
    m = new Array(quanti).fill(100),
    sale = new Array(quanti).fill(3);
  let meglio = null,
    osa = true,
    fila = 0;
  const giri = Number(process.env.GIRI) || 260;
  for (let g = 0; g < giri; g++) {
    const { tempo, oltre } = giro(id, m);
    // sulle piste da più di 20 km si perdona qualche ruota oltre il bordo (vale come un secondo), mai un muro o una girata
    const costo = tempo + (quanti > 600 && !oltre.gravi ? oltre.length : oltre.length * 1e4);
    if (costo < 1e4 && (!meglio || costo < meglio.costo))
      meglio = { costo, tempo, sporchi: oltre.length, m: m.map(x => Math.round(x * 10) / 10) };
    // a turno: qualche giro osando di più, poi si ripulisce finché il giro è pulito
    fila++;
    if (osa ? fila >= 6 : !oltre.length || fila > (quanti > 600 ? 40 : 25)) ((osa = !osa), (fila = 0));
    // chi esce ha sbagliato un po' prima: si va più piano lì, e da allora si osa meno
    const tocca = new Set();
    for (const s of oltre)
      for (let d = fila > 12 ? -175 : -100; d <= 25; d += TRATTO)
        tocca.add((Math.floor((s + d) / TRATTO) + quanti) % quanti);
    for (let k = 0; k < quanti; k++)
      if (tocca.has(k)) ((m[k] = Math.max(60, m[k] - 1.5)), (sale[k] = Math.max(0.15, sale[k] * 0.85)));
      else if (osa) m[k] = Math.min(140, m[k] + sale[k]);
  }
  return meglio;
}

if (process.argv[2] === '--una') {
  console.log(JSON.stringify(impara(process.argv[3])));
} else if (import.meta.main ?? process.argv[1].endsWith('impara-piste-gt.mjs')) {
  const file = new URL('../anteprima/_prova-gt-giri.js', import.meta.url),
    { IMPARATO } = await import('/_prova-gt-giri.js'),
    tutte = { ...IMPARATO },
    coda = process.argv.length > 2 ? process.argv.slice(2) : PISTE.map(p => p.id);
  const lavora = async () => {
    for (let id; (id = coda.shift());) {
      const base = giro(id, null),
        testo = await new Promise(si => {
          const f = spawn(process.execPath, [process.argv[1], '--una', id], {
            stdio: ['ignore', 'pipe', 'inherit']
          });
          let t = '';
          f.stdout.on('data', d => (t += d));
          f.on('close', () => si(t));
        }),
        fatto = JSON.parse(testo || 'null');
      if (fatto) tutte[id] = fatto.m;
      console.log(
        id,
        'di base',
        base.tempo.toFixed(1),
        'fuori',
        base.oltre.length,
        '| imparato',
        fatto?.tempo.toFixed(1) ?? 'NON RIUSCITO'
      );
    }
  };
  await Promise.all([lavora(), lavora(), lavora(), lavora()]);
  const righe = Object.keys(tutte)
    .sort()
    .map(id => `  '${id}': [${tutte[id].join(', ')}]`);
  writeFileSync(
    file,
    '// Scritto da scripts/impara-piste-gt.mjs: per ogni pista, quanto osa il pilota ogni 25 metri (100 = i conti).\n' +
      `export const IMPARATO = {\n${righe.join(',\n')}\n};\n`
  );
}
