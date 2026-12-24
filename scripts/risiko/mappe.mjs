// Costruisce le mappe di Risiko (docs/risiko.md) dai confini veri:
//   node scripts/risiko/mappe.mjs <attrezzi> <confini-istat> <natural-earth.shp> [id …]
// - attrezzi: una cartella fuori dal repo con «npm i mapshaper d3-geo d3-geo-projection polylabel topojson-client
//   shapefile» (servono solo qui, non al gioco);
// - confini-istat: la cartella geojson/ del pacchetto npm confini-istat (comuni e province ISTAT, CC-BY 3.0);
// - natural-earth.shp: ne_10m_admin_1_states_provinces.shp (Natural Earth, pubblico dominio,
//   https://naturalearth.s3.amazonaws.com/10m_cultural/ne_10m_admin_1_states_provinces.zip).
// Scrive public/risiko/mappe.js (territori, zone, bonus, vicini: gioco e server) e public/risiko/forme/<id>.json (i
// disegni, scaricati solo quando si apre quella mappa). Cosa c'è in ogni mappa: regioni.mjs e mondo.mjs.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { REGIONI, ITALIA, PROVINCE } from './regioni.mjs';
import { MONDO } from './mondo.mjs';

const [attrezzi, istat, terra, ...solo] = process.argv.slice(2);
if (!terra)
  throw Error('Uso: node scripts/risiko/mappe.mjs <attrezzi> <confini-istat> <natural-earth.shp> [id …]');
const require = createRequire(join(resolve(attrezzi), 'x.js'));
const porta = async nome => {
  const m = await import(pathToFileURL(require.resolve(nome)));
  return m.default && !Object.keys(m).some(k => k !== 'default' && k !== 'module.exports') ? m.default : m;
};
const mapshaper = require('mapshaper');
const d3 = await porta('d3-geo'),
  d3p = await porta('d3-geo-projection'),
  topo = await porta('topojson-client'),
  shapefile = await porta('shapefile');
const pl = await porta('polylabel'),
  polylabel = pl.default || pl;

const RADICE = new URL('../../', import.meta.url).pathname,
  FORME = join(RADICE, 'public/risiko/forme');
mkdirSync(FORME, { recursive: true });
const leggi = f => JSON.parse(readFileSync(f, 'utf8'));
const pulito = s =>
  String(s || '')
    .replace(/\0/g, '')
    .trim();
const piano = s =>
  s
    .split('/')[0]
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’'`-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

// --- i confini
const comuni = [],
  province = [];
for (let r = 1; r <= 20; r++)
  for (const p of leggi(join(istat, r + '/provinces.json')).features) {
    const { id, sigla, name } = p.properties;
    province.push({ reg: r, id, sigla, nome: name.split('/')[0], g: p.geometry });
    for (const c of leggi(join(istat, r + '/' + id + '/municipalities.json')).features)
      comuni.push({ reg: r, prov: id, nome: c.properties.name, g: c.geometry });
  }
const mondo = [];
{
  const s = await shapefile.open(terra, terra.replace(/shp$/, 'dbf'), { encoding: 'utf-8' });
  for (let r; !(r = await s.read()).done;) {
    const p = r.value.properties;
    mondo.push({ a3: pulito(p.adm0_a3), iso: pulito(p.iso_3166_2), n: pulito(p.name), g: r.value.geometry });
  }
}
const poligoni = g => (!g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
const area = r => {
  let a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1];
  return a / 2;
};
// centro del pezzo più grande (gradi)
function centro(polys) {
  const r = polys.map(p => p[0]).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0];
  let x = 0,
    y = 0,
    a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const f = r[j][0] * r[i][1] - r[i][0] * r[j][1];
    x += (r[j][0] + r[i][0]) * f;
    y += (r[j][1] + r[i][1]) * f;
    a += f;
  }
  return Math.abs(a) < 1e-9 ? r[0] : [x / (3 * a), y / (3 * a)];
}
const dentro = ([x, y], b) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3];

// --- mapshaper su oggetti {campi, polys} in punti della mappa
const geo = lista => ({
  type: 'FeatureCollection',
  features: lista.map(({ polys, ...properties }) => ({
    type: 'Feature',
    properties,
    geometry: { type: 'MultiPolygon', coordinates: polys }
  }))
});
async function forma(lista, comandi, formato = 'topojson no-quantization') {
  const out = await mapshaper.applyCommands('-i a.json ' + comandi + ' -o b.json format=' + formato, {
    'a.json': JSON.stringify(geo(lista))
  });
  return JSON.parse(Object.values(out)[0]);
}
// archi usati da ogni figura, e per ogni arco le figure
function archi(oggetto) {
  const usi = new Map();
  oggetto.geometries.forEach((g, i) => {
    const giro = a =>
      Array.isArray(a)
        ? a.forEach(giro)
        : (usi.get(a < 0 ? ~a : a) || usi.set(a < 0 ? ~a : a, new Set()).get(a < 0 ? ~a : a)).add(i);
    if (g.arcs) giro(g.arcs);
  });
  return usi;
}
const lungo = a => a.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - a[i][0], p[1] - a[i][1]), 0);

// --- i territori di ogni mappa: { t, z, polys (gradi) }
function daRegione(R) {
  const miei = comuni.filter(c => c.reg === R.cod).map(c => ({ ...c, polys: poligoni(c.g) }));
  const semi = [],
    zone = {};
  for (const [z, testo] of Object.entries(R.zone))
    zone[z] = testo.split(',').map(s => {
      const [t, c = t] = s.trim().split('='),
        trovato = miei.find(m => piano(m.nome) === piano(c));
      if (!trovato) {
        const simili = miei.filter(m => piano(m.nome).includes(piano(c).slice(0, 6))).map(m => m.nome);
        throw Error(R.id + ': manca il comune «' + c + '» · simili: ' + simili.join(', '));
      }
      semi.push({ t, prov: trovato.prov, c: centro(trovato.polys), comune: trovato });
      return t;
    });
  for (const m of miei) {
    const c = centro(m.polys),
      k = Math.cos((c[1] * Math.PI) / 180);
    const seme = semi.find(s => s.comune === m);
    if (seme) m.seme = true;
    m.t =
      seme?.t ??
      semi
        .filter(s => s.prov === m.prov)
        .sort(
          (a, b) =>
            Math.hypot((a.c[0] - c[0]) * k, a.c[1] - c[1]) - Math.hypot((b.c[0] - c[0]) * k, b.c[1] - c[1])
        )[0]?.t;
    if (!m.t) throw Error(R.id + ': nessuna città per la provincia ' + m.prov);
    const sp = R.sposta?.[m.nome.split('/')[0]];
    if (sp) m.polys = m.polys.map(p => p.map(r => r.map(([x, y]) => [x + sp[0], y + sp[1]])));
  }
  return { zone, pezzi: miei, fondo: province.filter(p => p.reg !== R.cod) };
}
function daItalia(I) {
  const zone = {},
    di = new Map();
  for (const [z, t] of Object.entries(I.zone)) {
    if (Array.isArray(t)) {
      const l = province.filter(p => t.includes(p.reg));
      zone[z] = l.map(p => p.nome);
      l.forEach(p => di.set(p.sigla, p.nome));
    } else {
      zone[z] = Object.keys(t);
      for (const [n, s] of Object.entries(t)) s.split(' ').forEach(x => di.set(x, n));
    }
  }
  const persa = province.find(p => !di.has(p.sigla));
  if (persa) throw Error(I.id + ': provincia senza territorio ' + persa.sigla);
  return { zone, pezzi: province.map(p => ({ t: di.get(p.sigla), polys: poligoni(p.g) })), fondo: [] };
}
function daMondo(M) {
  const pezzi = [],
    fuori = [];
  for (const p of mondo) {
    const polys = poligoni(p.g);
    if (!polys.length) continue;
    // le isole lontane di uno stato valgono per conto loro (la Corsica, le Hawaii, la Guyana…)
    const c = centro(polys),
      t = p.a3 === 'ATA' ? null : M.di({ ...p, x: c[0], y: c[1] });
    const nel = polys.filter(q => !M.via?.(p.a3, q) && q[0].some(v => dentro(v, M.riquadro)));
    if (nel.length) (t ? pezzi : fuori).push({ t, polys: nel, a3: p.a3 });
  }
  return { zone: M.zone, pezzi, fondo: [], fuori };
}

function proiezione(M, polys) {
  let f;
  if (M.proiezione === 'miller') {
    const p = d3p
      .geoMiller()
      .rotate([M.ruota || 0, 0])
      .scale(1)
      .translate([0, 0]);
    f = v => p(v);
  } else if (M.proiezione === 'conica') {
    const p = d3
      .geoConicConformal()
      .parallels([M.centro[1] - 8, M.centro[1] + 8])
      .rotate([-M.centro[0], 0])
      .center([0, M.centro[1]])
      .scale(1)
      .translate([0, 0]);
    f = v => p(v);
  } else if (M.proiezione === 'usa') {
    const p = d3.geoAlbers().scale(1).translate([0, 0]);
    f = v => p(v);
  } else {
    const p = d3.geoMercator().scale(1).translate([0, 0]);
    f = v => p(v);
  }
  let b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const q of polys)
    for (const v of q[0]) {
      if (M.riquadro && !dentro(v, M.riquadro)) continue;
      const [x, y] = f(v);
      b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)];
    }
  const LATO = M.lato || 1600,
    bordo = 46;
  const k = (LATO - 2 * bordo) / Math.max(b[2] - b[0], b[3] - b[1]);
  const w = Math.round((b[2] - b[0]) * k + 2 * bordo),
    h = Math.round((b[3] - b[1]) * k + 2 * bordo);
  const px = v => {
    const [x, y] = f(v);
    return [+((x - b[0]) * k + bordo).toFixed(2), +((y - b[1]) * k + bordo).toFixed(2)];
  };
  return { w, h, px: polys => polys.map(p => p.map(r => r.map(px))) };
}

// linee di numeri interi, scritte coi passi relativi (più corte)
function traccia(linee, chiudi) {
  let s = '';
  for (const l of linee) {
    const p = l
      .map(v => v.map(Math.round))
      .filter((v, i, a) => !i || v[0] !== a[i - 1][0] || v[1] !== a[i - 1][1]);
    if (chiudi && p.length > 1 && p[0][0] === p.at(-1)[0] && p[0][1] === p.at(-1)[1]) p.pop();
    if (p.length < (chiudi ? 3 : 2)) continue;
    s +=
      'M' +
      p[0][0] +
      ' ' +
      p[0][1] +
      'l' +
      p
        .slice(1)
        .map((v, i) => {
          const dx = v[0] - p[i][0],
            dy = v[1] - p[i][1];
          return dx + (dy < 0 ? '' : ' ') + dy;
        })
        .join(' ') +
      (chiudi ? 'z' : '');
  }
  return s;
}

async function costruisci(M, tipo) {
  const {
    zone,
    pezzi,
    fondo,
    fuori = []
  } = tipo === 'regione' ? daRegione(M) : tipo === 'italia' ? daItalia(M) : daMondo(M);
  const nomi = Object.values(zone).flat(),
    nomiZone = Object.keys(zone);
  const zonaDi = nomi.map(t => nomiZone.findIndex(z => zone[z].includes(t)));
  if (new Set(nomi).size !== nomi.length) throw Error(M.id + ': due territori con lo stesso nome');
  const { w, h, px } = proiezione(
    M,
    pezzi.flatMap(p => p.polys)
  );
  let lista = pezzi.map((p, i) => ({ i, t: p.t, seme: !!p.seme, polys: px(p.polys) }));

  // regioni: un pezzo staccato dal suo territorio ma attaccato a un altro passa a quello (niente macchie)
  if (tipo === 'regione') {
    for (let giro = 0; giro < 4; giro++) {
      const T = await forma(lista, 'snap'),
        o = Object.values(T.objects)[0],
        vic = o.geometries.map(() => new Map());
      for (const [a, s] of archi(o))
        if (s.size === 2) {
          const [x, y] = s,
            l = lungo(T.arcs[a]);
          vic[x].set(y, (vic[x].get(y) || 0) + l);
          vic[y].set(x, (vic[y].get(x) || 0) + l);
        }
      const P = o.geometries.map(g => g.properties),
        visto = new Set();
      let cambi = 0;
      const nucleo = i => {
        const q = [i],
          c = new Set(q);
        while (q.length)
          for (const j of vic[q.pop()].keys())
            if (P[j].t === P[i].t && !c.has(j)) {
              c.add(j);
              q.push(j);
            }
        return c;
      };
      P.forEach((p, i) => {
        if (p.seme) nucleo(i).forEach(j => visto.add(j));
      });
      P.forEach((p, i) => {
        if (visto.has(i)) return;
        const c = nucleo(i),
          conto = {};
        c.forEach(j => {
          visto.add(j);
          for (const [k, l] of vic[j]) if (!c.has(k)) conto[P[k].t] = (conto[P[k].t] || 0) + l;
        });
        const meglio = Object.entries(conto).sort((a, b) => b[1] - a[1])[0];
        if (meglio)
          c.forEach(j => {
            lista[P[j].i].t = meglio[0];
            cambi++;
          });
      });
      if (!cambi) break;
    }
  }

  const minima = M.isole ?? 10;
  const T = await forma(
    lista.map(({ t, polys }) => ({ t, polys })),
    'snap -clean -dissolve2 t ' +
      (tipo === 'mondo' ? '-clip bbox=' + [-20, -20, w + 20, h + 20].join(',') + ' ' : '') +
      '-simplify weighted interval=' +
      (M.dettaglio || 1.7) +
      ' planar keep-shapes -clean -filter-islands min-area=' +
      minima +
      ' keep-shapes'
  );
  const ogg = Object.values(T.objects)[0];
  ogg.geometries.sort((a, b) => nomi.indexOf(a.properties.t) - nomi.indexOf(b.properties.t));
  const avuti = ogg.geometries.map(g => g.properties.t);
  const mancano = nomi.filter(t => !avuti.includes(t));
  if (mancano.length) throw Error(M.id + ': senza terra ' + mancano.join(', '));
  if (avuti.length !== nomi.length)
    throw Error(M.id + ': territori in più ' + avuti.filter(t => !nomi.includes(t)));

  // vicini di terra: un pezzo di confine in comune
  const n = nomi.length,
    vicini = nomi.map(() => new Set()),
    comune = new Map();
  for (const [a, s] of archi(ogg))
    if (s.size === 2) {
      const k = [...s].sort((x, y) => x - y).join();
      comune.set(k, (comune.get(k) || 0) + lungo(T.arcs[a]));
    }
  for (const [k, l] of comune)
    if (l >= 7) {
      const [a, b] = k.split(',').map(Number);
      vicini[a].add(b);
      vicini[b].add(a);
    }

  const figure = topo
    .feature(T, ogg)
    .features.map(f => poligoni(f.geometry).sort((a, b) => Math.abs(area(b[0])) - Math.abs(area(a[0]))));
  const centri = figure.map(p => {
    const c = polylabel(p[0], 1);
    return [Math.round(c[0]), Math.round(c[1]), Math.round(c.distance)];
  });

  // rotte di mare: scritte a mano, oppure ogni gruppo isolato ai due territori più vicini di un altro gruppo
  const mare = [],
    rotta = (a, b) => {
      if (!vicini[a].has(b)) {
        vicini[a].add(b);
        vicini[b].add(a);
        mare.push([a, b]);
      }
    };
  for (const [a, b] of M.mare || []) {
    const i = nomi.indexOf(a),
      j = nomi.indexOf(b);
    if (i < 0 || j < 0) throw Error(M.id + ': rotta sbagliata ' + a + ' - ' + b);
    rotta(i, j);
  }
  const coste = figure.map(p => p.flatMap(q => q[0]).filter((_, i, a) => a.length < 200 || !(i % 2)));
  const dist = (i, j) => {
    let d = Infinity;
    for (const a of coste[i])
      for (const b of coste[j]) d = Math.min(d, (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2);
    return Math.sqrt(d);
  };
  const gruppo = i => {
    const q = [i],
      c = new Set(q);
    while (q.length)
      for (const j of vicini[q.pop()])
        if (!c.has(j)) {
          c.add(j);
          q.push(j);
        }
    return c;
  };
  for (;;) {
    const grande = nomi.map((_, i) => gruppo(i)).sort((a, b) => b.size - a.size)[0];
    if (grande.size === n) break;
    let coppie = [];
    for (let i = 0; i < n; i++) if (!grande.has(i)) for (const j of grande) coppie.push([dist(i, j), i, j]);
    coppie.sort((a, b) => a[0] - b[0]);
    const [d, i, j] = coppie[0];
    rotta(i, j);
    const altra = coppie.find(c => gruppo(i).has(c[1]) && c[2] !== j && c[0] < d + 260);
    if (altra) rotta(altra[1], altra[2]);
  }
  nomi.forEach((t, i) => {
    if (vicini[i].size < 2) console.log('  ', M.id, '· un vicino solo:', t);
  });

  const bonus = nomiZone.map((z, k) => {
    const dentroZ = nomi.map((_, i) => i).filter(i => zonaDi[i] === k),
      porte = dentroZ.filter(i => [...vicini[i]].some(j => zonaDi[j] !== k)).length;
    return M.bonus?.[z] ?? Math.max(1, Math.round(dentroZ.length * 0.42 + porte * 0.3));
  });

  // disegno: figure, confini tra zone, terra di sfondo
  const mesh = topo.mesh(
    T,
    ogg,
    (a, b) =>
      a !== b &&
      zone[nomiZone[zonaDi[nomi.indexOf(a.properties.t)]]] !==
        zone[nomiZone[zonaDi[nomi.indexOf(b.properties.t)]]]
  );
  let sfondo = '';
  const largo = [-420, -420, w + 420, h + 420]; // anche attorno alla mappa, per quando lo schermo è più largo
  const intorno = [
    ...fondo.map(p => ({ polys: px(poligoni(p.g)) })),
    ...(tipo === 'mondo'
      ? fuori
      : mondo
          .filter(
            p =>
              p.a3 !== 'ITA' &&
              [
                'FRA',
                'CHE',
                'AUT',
                'SVN',
                'HRV',
                'BIH',
                'MNE',
                'ALB',
                'SMR',
                'VAT',
                'MCO',
                'LIE',
                'DEU',
                'TUN',
                'MLT',
                'HUN',
                'GRC'
              ].includes(p.a3)
          )
          .map(p => ({ polys: poligoni(p.g) }))
          .map(p => ({ polys: px(p.polys) })))
  ]
    .map(p => (tipo === 'mondo' ? { polys: px(p.polys) } : p))
    .map(p => ({ polys: p.polys.filter(q => q[0].some(v => dentro(v, largo))) }))
    .filter(p => p.polys.length);
  if (intorno.length) {
    const S = await forma(
      intorno,
      'snap -each "k=1" -dissolve2 k -clip bbox=' +
        largo.join(',') +
        ' -simplify weighted interval=2.6 planar -filter-islands min-area=30',
      'geojson'
    );
    sfondo = traccia(
      (S.features || S.geometries.map(g => ({ geometry: g }))).flatMap(f => poligoni(f.geometry).flat()),
      true
    );
  }
  // misura del segnalino: quanto sono vicini i centri; poi quelli ancora troppo vicini si allontanano un po'
  const nn = centri
    .map((a, i) =>
      Math.min(...centri.map((b, j) => (i === j ? Infinity : Math.hypot(a[0] - b[0], a[1] - b[1]))))
    )
    .sort((a, b) => a - b);
  const r = Math.max(14, Math.min(28, Math.round(nn[Math.floor(n * 0.1)] * 0.44)));
  for (let giro = 0; giro < 60; giro++)
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const a = centri[i],
          b = centri[j],
          d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
          m = 2 * r + 5 - d;
        if (m <= 0) continue;
        const ux = ((b[0] - a[0]) / d) * m * 0.3,
          uy = ((b[1] - a[1]) / d) * m * 0.3;
        a[0] -= ux;
        a[1] -= uy;
        b[0] += ux;
        b[1] += uy;
      }
  centri.forEach(c => {
    c[0] = Math.round(Math.max(r + 4, Math.min(w - r - 4, c[0])));
    c[1] = Math.round(Math.max(r + 4, Math.min(h - r - 4, c[1])));
  });
  // rotte di mare da costa a costa (corte: allungate per vederle); quella che gira il mondo esce dai due bordi
  const rotte = mare
    .flatMap(([a, b]) => {
      if (M.giro?.some(g => g.includes(nomi[a]) && g.includes(nomi[b]))) {
        const [s, d] = centri[a][0] < centri[b][0] ? [a, b] : [b, a];
        return [
          [centri[s][0] - r, centri[s][1], 0, centri[s][1]],
          [centri[d][0] + r, centri[d][1], w, centri[s][1]]
        ];
      }
      let m = [Infinity];
      // isole più piccole del segnalino: la rotta parte dal segnalino
      const punti = [a, b].map(i =>
          Math.abs(area(figure[i][0][0])) < 9 * r * r ? [centri[i].slice(0, 2)] : coste[i]
        ),
        isola = punti.map(p => p.length === 1);
      for (const p of punti[0])
        for (const q of punti[1]) {
          const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
          if (d < m[0]) m = [d, ...p, ...q];
        }
      let [d, x1, y1, x2, y2] = m;
      const manca = Math.max(8, (46 - d) / 2),
        sa = isola[0] ? -r : manca,
        sb = isola[1] ? -r : manca,
        ux = (x2 - x1) / (d || 1),
        uy = (y2 - y1) / (d || 1);
      return [[x1 - ux * sa, y1 - uy * sa, x2 + ux * sb, y2 + uy * sb]];
    })
    .map(l => l.map(Math.round));
  const forme = {
    w,
    h,
    r,
    d: figure.map(p => traccia(p.flat(), true)),
    c: centri.map(c => c.slice(0, 2)),
    m: rotte,
    z: traccia(mesh.coordinates, false),
    s: sfondo
  };
  writeFileSync(join(FORME, M.id + '.json'), JSON.stringify(forme));
  console.log(
    M.id.padEnd(14),
    n + ' territori',
    nomiZone.length + ' zone',
    'bonus ' + bonus.join(' '),
    'mare ' + mare.length,
    w + 'x' + h,
    'r' + r,
    Math.round(JSON.stringify(forme).length / 1024) + ' KB',
    'vicini medi ' + (vicini.reduce((s, v) => s + v.size, 0) / n).toFixed(1)
  );
  return {
    id: M.id,
    nome: M.nome,
    gruppo: M.gruppo || (tipo === 'regione' ? 'Regioni' : 'Italia'),
    territori: nomi,
    zone: nomiZone,
    zona: zonaDi,
    bonus,
    vicini: vicini.map(v => [...v].sort((a, b) => a - b)),
    mare
  };
}

const tutte = [
  ...MONDO.map(m => [m, 'mondo']),
  [ITALIA, 'italia'],
  [PROVINCE, 'italia'],
  ...REGIONI.map(r => [r, 'regione'])
];
const dove = join(RADICE, 'public/risiko/mappe.js');
const vecchie = solo.length && existsSync(dove) ? (await import(pathToFileURL(dove))).MAPPE : {};
const esito = {};
for (const [M, tipo] of tutte) {
  if (solo.length && !solo.includes(M.id)) {
    if (vecchie[M.id]) esito[M.id] = vecchie[M.id];
    continue;
  }
  esito[M.id] = await costruisci(M, tipo);
}
writeFileSync(
  dove,
  '// Mappe di Risiko: fatto da scripts/risiko/mappe.mjs, non si modifica a mano (docs/risiko.md).\n' +
    '// zona[i]: la zona del territorio i; vicini[i]: dove può attaccare; mare: coppie unite da una rotta.\n' +
    '// Confini: ISTAT (CC-BY 3.0) e Natural Earth (pubblico dominio).\nexport const MAPPE = {\n' +
    Object.values(esito)
      .map(m => '  ' + JSON.stringify(m.id) + ': ' + JSON.stringify(m))
      .join(',\n') +
    '\n};\n'
);
