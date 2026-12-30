// Luci calcolate delle sale fatte nel codice (docs/finiture-lobby.md, «Luci calcolate nelle altre sale»), solo con la
// grafica Media e Alta: la Bassa resta la Lobby di prima. Come in sala poker (sala-poker-luci.js), Blender ha
// calcolato con Cycles quanta luce arriva su ogni punto dei pezzi fermi della sala, con ombre morbide e luce che
// rimbalza, e l'ha salvata in un'immagine sola: R lampade dei tavoli (faretti), G luci della sala, B strisce LED e
// lumini (radice quadrata della luce, il bianco vale «massimi» del json), A ombra d'ambiente.
// Le sale della Lobby sono costruite nel codice, non in Blender: lo script `node scripts/sale-luci.mjs biliardo`
// prende i pezzi dalla Lobby dell'anteprima e li porta in Blender (blender/sale_luci.py), che dà a ogni pezzo una
// seconda mappa UV. Quella mappa non si può mettere sui punti del pezzo così come sono (un punto può finire in due
// isole della mappa): nel file .gz (luci-file.js) c'è, pezzo per pezzo, la lista dei punti nuovi (da quale punto vecchio vengono),
// i triangoli rifatti su quei punti (stesso ordine di prima, quindi i gruppi dei materiali restano giusti) e la mappa.
// I pezzi si riconoscono dalla chiave: nome, numero di punti e scatola nel mondo al centimetro. Se il codice di una
// sala cambia, un pezzo che non torna resta com'era (luci del gioco) finché non si rifà il calcolo.
import * as THREE from 'three';
import { livelloGrafica } from './grafica.js?v=fb7efd13bc';
import { BOWL } from './bowling-misure.js?v=7b46a3a3d0';
import { leggi } from './luci-file.js?v=90b4152598';
import { creaUnione } from './unisci-sale.js?v=9b27a3469d';

// zona: x0, x1, z0, z1 della sala; il calcolo vale solo per i punti dentro (un pezzo può continuare in un'altra sala,
// come le modanature unite di più stanze: fuori dalla zona resta con le luci del gioco)
// scatola: pavimento, muri e soffitto (min x, y, z, max x, y, z) per i riflessi al loro posto; foto: il punto della foto
// a 360° della sala
export const SALE_CALCOLATE = {
  // sala bowling (19 dicembre 2026, giro 4 delle prestazioni: «da fare: luci calcolate e riflessi veri anche per la
  // sala bowling»). Dal mezzo muro dell'arco (x 19,16, l'altra metà è del biliardo) al muro di fondo; birilli e palle
  // sono a istanze e li muove il gioco (fuori da sé). Fanno luce anche i neon lungo le piste (emettitori: 'tutti').
  // Forze: quelle del biliardo accendevano tutta la sala di magenta (le tre luci della sala sono forti e colorate);
  // provate nell'anteprima con la Alta, luci della sala al 30% e LED al 50%: la sala resta scura come nella foto del
  // proprietario, con la luce che rimbalza morbida su soffitto, pavimento e divani
  bowling: {
    file: 'sala-bowling-luci',
    zona: [19.16, BOWL.xfondo + 0.3, -BOWL.lato - 0.3, BOWL.lato + 0.3],
    scatola: [19.3, 0, -BOWL.lato, BOWL.xfondo, 3.4, BOWL.lato],
    foto: [BOWL.xa + 2, 1.5, 0],
    forza: [2.94, 0.76, 1.26],
    emettitori: 'tutti',
    materiali: []
  },
  biliardo: {
    file: 'sala-biliardo-luci',
    // fino a metà del muro di fondo (x 19,15: il mezzo muro verso il biliardo; l'altra metà è della sala bowling)
    zona: [7.0, 19.16, -6.15, 6.15],
    scatola: [7.0, 0, -6.05, 19.0, 3.4, 6.05],
    foto: [13, 1.5, 0],
    // forza di faretti, luci della sala e LED (scelta del proprietario dal vivo, 13 dicembre 2026: «più scura»,
    // penombra con la luce piena solo sui tavoli)
    forza: [2.94, 2.52, 2.52],
    // materiali veri (models/dettaglio-*.jpg, blender/sale_materiali.py): quale materiale, che dettaglio, quanti metri
    // per immagine, forza di colore, ruvidità e rilievo; senzaMappa: al posto del disegno di prima (piastrelle e legno
    // dei tavoli disegnati dal codice) il suo colore medio, e il dettaglio vero sopra
    materiali: [
      // (13 dicembre 2026, scelti dal proprietario dal vivo: due volte «più marcati»)
      // muri: intonaco dipinto (13 dicembre 2026: «le pareti con la moquette dove le hai mai viste?», il proprietario)
      { dettaglio: 'intonaco', scala: 2.0, forza: [0.5, 0.6, 0.4], prende: m => colore(m, '6e2a26') },
      {
        dettaglio: 'legno',
        scala: 1.4,
        forza: [2.55, 1.56, 1.92],
        prende: m => colore(m, '3e2519', '22140d')
      },
      {
        dettaglio: 'legno',
        scala: 1.0,
        forza: [2.55, 1.56, 1.6],
        senzaMappa: true,
        prende: m => m.isMeshPhysicalMaterial && m.map && m.clearcoat > 0.5 && colore(m, 'ffffff', 'b58a6a')
      },
      {
        dettaglio: 'feltro',
        scala: 0.35,
        forza: [2.4, 1.44, 1.92],
        prende: m => colore(m, '0c5e38', '0b5a36', '174c86', '164981')
      },
      {
        dettaglio: 'piastrelle',
        scala: 1.2,
        forza: [1.5, 1.2, 1.6],
        senzaMappa: true,
        prende: (m, o) => pavimento(o)
      }
    ]
  },
  // sala tavoli (13 dicembre 2026): tavoli e sedie sono a istanze, restano con le luci del gioco ma fanno ombra nel
  // calcolo (come il tavolo della sala poker); i pezzi dei giochi sui tavoli si muovono (userData.mobile)
  tavoli: {
    file: 'sala-tavoli-luci',
    zona: [-7.4, 7.4, -18.6, -6.15],
    scatola: [-7.0, 0, -18.13, 7.0, 3.4, -6.3],
    foto: [0, 1.5, -12.2],
    // come il biliardo: «va bene così» (il proprietario dal vivo). LED 2,52 × 0,4266: il calcolo finale del 19 dicembre
    // 2026 ha i LED 2,34 volte più forti di quello del 13 (le strisce brillano di più da allora): stessa luce di prima
    forza: [2.94, 2.52, 1.075],
    // materiali due volte «più marcati» dal vivo (il proprietario, 13 dicembre 2026)
    materiali: [
      // muri: carta da parati crema coi simboli dei giochi marroncini, satinati (13 dicembre 2026, il proprietario: «togli
      // quella moquette dai muri, metti una carta da parati con dei simboli dei giochi»)
      { dettaglio: 'carta-giochi', scala: 1.4, forza: [-1.9, 1.0, 0.6], prende: m => colore(m, 'e3d7bc') },
      {
        dettaglio: 'legno',
        scala: 1.4,
        forza: [5.7, 2.25, 4.9],
        prende: m => colore(m, '583828', '5a3a28', '2e1d14')
      },
      {
        dettaglio: 'feltro',
        scala: 0.35,
        forza: [5.4, 2.07, 4.9],
        prende: m => m.map && m.roughness === 0.86
      },
      {
        dettaglio: 'moquette',
        scala: 0.6,
        forza: [1.6, 1.2, 1.5],
        senzaMappa: true,
        prende: (m, o) => pavimento(o)
      }
    ]
  },
  // atrio (13 dicembre 2026): le quattro porte aperte sulle altre sale; le cose che brillano (insegne, lampadine dei
  // lampadari) fanno luce nel calcolo
  atrio: {
    file: 'sala-atrio-luci',
    zona: [-7.0, 7.0, -6.15, 6.15],
    scatola: [-6.84, 0, -6.0, 6.84, 3.4, 6.0],
    foto: [0, 1.5, 0],
    forza: [2.94, 2.52, 2.52],
    emettitori: 'tutti',
    // i quadri di William, Nike e Milky coi lumini: li illuminano i lumini veri del gioco (che tremolano), nel calcolo
    // erano bui (la foto sta 3 cm dentro la cornice e i lumini sono deboli; 13 dicembre 2026, il proprietario).
    // I pezzi che si muovono nelle macchinette (prodotti, spirali, tasti, rulli, braccio, flaconi, pentola…): restano con
    // le luci del gioco, se no si porterebbero dietro la luce e l'ombra del posto dove erano nel calcolo
    escludi:
      /^(prodotto_|spirale|tasto|rullo|wurstel|flacone|braccio|dito_|botola|sportello|punzone|rotolo|pentola|mucchio|lampadine|pila_cartocci|panini_scorta|macchinetta_erogatore|Quadro_|Mensola_|Lumino|radio_bancone)/,
    // la radio: legno vero e riflessi, ma la luce del gioco (piccola e curva, nella mappa della luce veniva a chiazze)
    soloVero: /^radio_bancone$/,
    // le vetrine delle tre macchinette: vetro vero con la Alta (si vede attraverso, con la rifrazione), più riflessi con
    // la Media, come prima con la Bassa
    vetri: /^vetro_(macchinetta|hotdog|popcorn)$/,
    // materiali veri (13 dicembre 2026, scelte del proprietario): muri a righe, parquet e boiserie di legno, divani di
    // velluto (bacheca.js)
    materiali: [
      // muri: carta da parati crema a righe verticali tono su tono (al posto del disegno di prima)
      {
        dettaglio: 'carta-righe',
        scala: 0.96,
        forza: [1.0, 1.0, 0.5],
        senzaMappa: true,
        prende: m => m.map && m.roughness === 0.84
      },
      { dettaglio: 'carta-righe', scala: 0.96, forza: [1.0, 1.0, 0.5], prende: m => colore(m, 'e6d7bc') },
      // parquet: la foto vera di un pavimento di rovere a doghe al posto del disegno del codice
      {
        dettaglio: 'parquet',
        scala: 1.2,
        forza: [1.0, 1.0, 1.2],
        senzaMappa: true,
        prende: (m, o) => pavimento(o)
      },
      {
        dettaglio: 'legno',
        scala: 1.4,
        forza: [2.55, 1.56, 1.92],
        prende: m => colore(m, '5a3a28', '2e1d14', '3b2416') || /^cr_(noce|doghe)$/.test(m.name)
      },
      // radio: legno vero più fine e più leggero (è piccola: la venatura della boiserie era troppo grossa e scura)
      {
        dettaglio: 'legno',
        scala: 0.45,
        forza: [1.1, 1.2, 0.8],
        prende: m => /^rd_(wood|dark|knob)$/.test(m.name)
      },
      { dettaglio: 'stoffa', scala: 0.9, forza: [2.7, 1.2, 1.6], prende: m => m.userData.tipo === 'velluto' }
    ]
  },
  // sala giochi (13 dicembre 2026 sera): neon, cabinati, flipper, calcio balilla; le cose che brillano (neon, luci
  // dei cabinati) fanno luce nel calcolo; i pezzi che si muovono restano con le luci del gioco
  giochi: {
    file: 'sala-giochi-luci',
    zona: [-19.4, -7.0, -6.15, 6.15],
    scatola: [-19.0, 0, -6.0, -7.16, 3.4, 6.0],
    foto: [-13, 1.5, 0],
    forza: [2.94, 2.52, 2.52],
    emettitori: 'tutti',
    // racchette e palline del ping pong, flipper, omini del calcio balilla, rulli, leve e ruota della roulette e delle
    // slot, dischi dell'air hockey, poltrone girevoli, ante delle porte, tasti
    escludi:
      /^(racchetta|flipper_mobile|flipper_(alto|dx|sx)|uniti_giocatore|uniti_bal_|Sfera|rullo_|leva|pallina|disco|piattello|pulsante|porta_anta|rotore|tasto|poltrona_)/,
    // vetro vero con la Alta (14 dicembre 2026, scelte del proprietario): schermi dei cabinati e slot (materiale «vetro»
    // dei modelli) e le ante della porta del Lunapark (lunapark-door.js)
    vetri: /^(vetro|vetro_porta)$/,
    // materiali veri (14 dicembre 2026, scelte del proprietario; immagini da blender/sale_materiali.py)
    materiali: [
      // muri blu notte: pannelli fonoassorbenti di stoffa a riquadri, tre nei 3,4 m del muro (il murale resta)
      { dettaglio: 'pannelli', scala: 3.4 / 3, forza: [2.0, 1.0, 6.0], prende: m => colore(m, '141634') },
      // pavimento: la griglia neon resta, sotto piastrelle nere opache da 1 m con le fughe sotto le righe viola
      { dettaglio: 'ardesia', scala: 1.0, forza: [1.0, 1.0, 2.5], prende: (m, o) => pavimento(o) },
      // cabinati: lacca lucida con pochi segni d'uso, cromo spazzolato fine, carbonio con la trama vera
      { dettaglio: 'lacca', scala: 0.5, forza: [1.0, 1.5, 0.3], prende: m => m.name === 'laccato_nero' },
      {
        dettaglio: 'spazzolato',
        scala: 0.3,
        forza: [0.5, 1.2, 0.05],
        ruvido: 2.5,
        prende: m => m.name === 'cromo'
      },
      { dettaglio: 'carbonio', scala: 0.06, forza: [1.5, 1.0, 0.1], prende: m => m.name === 'carbonio' }
    ]
  }, // cinema (13 dicembre 2026): pavimento più basso di 60 cm e tetto a 5,5 m; le luci di sala si abbassano col film
  // e i materiali si scuriscono (sala-cinema.js): le luci calcolate seguono tutte e due
  cinema: {
    file: 'sala-cinema-luci',
    zona: [-7.4, 7.4, 6.15, 21],
    scatola: [-7.0, -0.6, 6.4, 7.0, 5.5, 20.55],
    foto: [0, 1.5, 13],
    // scelte dal proprietario coi cursori dal vivo (13 dicembre 2026): luci di sala ×62, applique e lucine ×14,
    // schermo ×56 (i materiali del cinema sono scuriti apposta, CINEMA_DIM: servono forze grandi)
    // LED 35,3 × 0,307 dal calcolo finale del 19 dicembre 2026: lì i LED sono 3,26 volte più forti di quello del 13
    // (su cui il proprietario aveva scelto 35,3): stessa luce di prima
    forza: [2.94, 156.2, 10.84],
    // fanno luce nel calcolo anche le cose che brillano in basso (strisce della corsia, lucine dello zoccolo) e le
    // applique (a istanze)
    emettitori: 'tutti',
    // la luce dello schermo: colore e forza dell'immagine proiettata (proiezione.js), davanti allo schermo
    schermo: { pos: [0, 2.6, 19.9], dir: [0, 0, -1], forza: 336 },
    // con la Alta e il film acceso la foto dei riflessi si rifà di continuo: pelle, metalli e corsia riflettono il film
    fotoViva: true,
    // i materiali del cinema cambiano colore col film: si riconoscono dall'etichetta (sala-cinema.js, dark)
    materiali: [
      // radio: legno vero più fine e più leggero (è piccola: la venatura della boiserie era troppo grossa e scura)
      {
        dettaglio: 'legno',
        scala: 0.45,
        forza: [1.1, 1.2, 0.8],
        prende: m => /^rd_(wood|dark|knob)$/.test(m.name)
      },
      { dettaglio: 'stoffa', scala: 0.9, forza: [2.7, 1.2, 1.6], prende: m => m.userData.tipo === 'velluto' },
      { dettaglio: 'stoffa', scala: 1.2, forza: [2.0, 1.2, 1.4], prende: m => m.userData.tipo === 'stoffa' },
      {
        dettaglio: 'moquette',
        scala: 0.6,
        forza: [2.0, 1.3, 1.8],
        prende: m => m.userData.tipo === 'moquette'
      },
      { dettaglio: 'pelle', scala: 0.5, forza: [1.5, 1.4, 1.8], prende: m => m.userData.tipo === 'pelle' }
    ]
  }
};
function colore(m, ...hex) {
  return hex.includes(m.color?.getHexString());
}
// il pavimento: un pezzo piatto e grande a terra
function pavimento(o) {
  const g = o.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  scatola.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
  return scatola.max.y < 0.05 && scatola.max.x - scatola.min.x > 8 && scatola.max.z - scatola.min.z > 8;
}
// le sale calcolate già costruite, per il pannello delle luci (pannello-luci.js): sala -> { regola, molt, gruppi }
export const regoleSale = {};
// una foto dei riflessi in corso (di qualunque sala): dentro non ne parte un'altra
let dentroFoto = false;
// le immagini di dettaglio, una volta sola (grigio neutro finché non arrivano)
const immagini = new Map();
function dettagli(nome) {
  if (!immagini.has(nome)) {
    const grigio = new THREE.DataTexture(new Uint8Array([128, 128, 0, 255]), 1, 1);
    grigio.needsUpdate = true;
    const uni = { value: grigio };
    immagini.set(nome, uni);
    new THREE.ImageBitmapLoader()
      .setOptions({ imageOrientation: 'none', colorSpaceConversion: 'none' })
      .loadAsync(new URL(`models/dettaglio-${nome}.jpg`, import.meta.url).href)
      .then(img => {
        const t = new THREE.Texture(img);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.colorSpace = THREE.NoColorSpace;
        t.anisotropy = 8; // muri visti di sbieco: la carta da parati resta netta
        t.needsUpdate = true;
        uni.value = t;
      })
      .catch(() => {});
  }
  return immagini.get(nome);
}
// il colore medio (lineare) di un'immagine disegnata dal codice
function mediaMappa(t) {
  const c = new THREE.Color(1, 1, 1);
  try {
    const im = t?.image;
    if (!im || !(im.width > 0)) return c;
    const tela = document.createElement('canvas');
    tela.width = tela.height = 8;
    const g = tela.getContext('2d');
    g.drawImage(im, 0, 0, 8, 8);
    const d = g.getImageData(0, 0, 8, 8).data,
      s = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += d[i + k] / 255 / 64;
    c.setRGB(s[0], s[1], s[2], THREE.SRGBColorSpace);
  } catch {
    /* resta bianco */
  }
  return c;
}
// quanta luce generale della Lobby (cielo e riflessi d'ambiente) resta sui pezzi calcolati
const AMBIENTE = 0.5;

const scatola = new THREE.Box3();
const scaricati = new Map(); // file delle luci calcolate già chiesti in questa pagina: file → promessa dei dati
// vetro vero (rifrazione) con la Alta: spento dal 19 dicembre 2026 (scelta del proprietario nel giro 3 delle
// prestazioni, anteprima/_prova-giro3.html). Col vetro vero in vista three.js ridisegnava tutti i pezzi non trasparenti
// in un'immagine in più (disegni quasi dimezzati senza); il vetro finto (livelloVetri) a vederlo è quasi uguale. I vetri
// della sala poker restano veri (sala-poker-vetri.js). giroVetri: cambia a ogni scelta, così ogni sala rifà i suoi vetri
let vetroVeroAlta = false,
  giroVetri = 0;
export function vetroVero(acceso) {
  vetroVeroAlta = acceso;
  giroVetri++;
}
const cm = v => Math.round(v * 100);
// la chiave di un pezzo: uguale nell'esportazione (scripts/sale-luci.mjs) e nel gioco
export function chiave(o) {
  const g = o.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  scatola.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
  return [
    o.name,
    g.attributes.position.count,
    ...scatola.min.toArray().map(cm),
    ...scatola.max.toArray().map(cm)
  ].join('|');
}

// in vista: lui e tutti i genitori
function inVista(o) {
  for (let p = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}
// fermo: non sotto un gruppo che si muove (bilie, birilli: userData.luciNo) e non uno sgabello o una tenda. I pezzi
// uniti (unisci-sale.js) no: le luci calcolate si legano ai pezzi di prima, che li formano
function fermo(o) {
  if (o.userData.unione) return false;
  for (let p = o; p; p = p.parent)
    if (p.userData.luciNo || p.userData.mobile || /^(sgabello|tenda)/.test(p.name)) return false;
  return true;
}
// un pezzo sta in una sala sola: quella dove cade il centro della sua scatola (da x0 compreso a x1 escluso, 1 mm di
// margine per i pezzi proprio sul confine, come gli stipiti delle porte). Prima bastava toccare la sala: i pezzi tra
// due sale (muri, stipiti) finivano in tutte e due (13 dicembre 2026, con l'atrio)
const centro = new THREE.Vector3();
function tocca(o, [x0, x1, z0, z1]) {
  const g = o.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  scatola.copy(g.boundingBox).applyMatrix4(o.matrixWorld).getCenter(centro);
  return centro.x >= x0 - 1e-3 && centro.x < x1 - 1e-3 && centro.z >= z0 - 1e-3 && centro.z < z1 - 1e-3;
}
const illuminato = m =>
  (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) && !m.transparent && !m.transmission;

// i pezzi che ricevono le luci calcolate (e che fanno ombra nel calcolo)
export function pezziDaCuocere(scene, zona, escludi = null) {
  const out = [];
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry?.attributes.normal) return;
    if (![].concat(o.material).every(illuminato) || !fermo(o) || !tocca(o, zona)) return;
    if (escludi) for (let p = o; p; p = p.parent) if (escludi.test(p.name)) return;
    out.push(o);
  });
  return out;
}

// opzioni.schermo: () => { acceso, colore } (cinema: proiezione.js, luceSchermo)
export function creaLuciCalcolate(scene, sala, opzioni = {}) {
  const { file, zona } = SALE_CALCOLATE[sala];
  const nero = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  nero.channel = 1; // la seconda mappa UV (uv1), come la mappa vera
  nero.needsUpdate = true;
  const u = {
    luciMappa: { value: nero },
    luciAccese: { value: 0 }, // 0 = sala di prima (Bassa), 1 = luci calcolate
    luciZona: { value: new THREE.Vector4(...zona) },
    luciR: { value: new THREE.Color(0, 0, 0) },
    luciG: { value: new THREE.Color(0, 0, 0) },
    luciB: { value: new THREE.Color(0, 0, 0) },
    // luce viva (lo schermo del cinema): posizione, verso dove guarda, colore per forza (0 = spenta)
    luciVivaPos: { value: new THREE.Vector3(...(SALE_CALCOLATE[sala].schermo?.pos || [0, -99, 0])) },
    luciVivaDir: { value: new THREE.Vector3(...(SALE_CALCOLATE[sala].schermo?.dir || [0, -1, 0])) },
    luciVivaCol: { value: new THREE.Color(0, 0, 0) }
  };
  const chiaveProgramma = 'luci-' + sala; // diversa da quella della sala poker: il programma grafico è diverso
  function cambia(sh, vero) {
    Object.assign(sh.uniforms, u, vero || {});
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMondoL, vNormV;')
      .replace(
        '#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nvNormV = normalize(mat3(modelMatrix) * objectNormal);'
      )
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvMondoL = (modelMatrix * vec4(transformed, 1.0)).xyz;'
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <lightmap_pars_fragment>',
        `#include <lightmap_pars_fragment>
        uniform sampler2D luciMappa; uniform float luciAccese; uniform vec4 luciZona; uniform vec3 luciR, luciG, luciB;
        uniform vec3 luciVivaPos, luciVivaDir, luciVivaCol;
        varying vec3 vMondoL, vNormV;
        #ifdef VERO
        uniform sampler2D veroMappa; uniform float veroScala, veroRuvido; uniform vec3 veroForza, veroMedia;
        #endif`
      )
      // dentro la sala, con Media e Alta: 1; altrimenti 0 (la sala di prima)
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        float luciQui = luciAccese * step(luciZona.x, vMondoL.x) * step(vMondoL.x, luciZona.y)
          * step(luciZona.z, vMondoL.z) * step(vMondoL.z, luciZona.w);`
      )
      // materiali veri: il dettaglio steso secondo la posizione nel mondo, sul piano del lato verso cui guarda il pezzo
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        #ifdef VERO
        vec3 nA = abs(vNormV), veroT, veroB;
        vec2 veroUv;
        if (nA.x > nA.y && nA.x > nA.z) { veroUv = vMondoL.zy; veroT = vec3(0, 0, 1); veroB = vec3(0, 1, 0); }
        else if (nA.y > nA.z) { veroUv = vMondoL.xz; veroT = vec3(1, 0, 0); veroB = vec3(0, 0, 1); }
        else { veroUv = vMondoL.xy; veroT = vec3(1, 0, 0); veroB = vec3(0, 1, 0); }
        veroUv /= veroScala;
        // le tre proiezioni sfumate secondo l'inclinazione della faccia: sulle superfici curve (radio, divani, cornici)
        // una sola proiezione stirava la venatura a strisce dove cambiava direzione (13 dicembre 2026, il proprietario)
        vec3 veroW = pow(nA, vec3(4.0));
        veroW /= veroW.x + veroW.y + veroW.z;
        vec3 veroDom = texture2D(veroMappa, veroUv).rgb; // la proiezione principale: serve anche al rilievo
        vec3 veroDet = texture2D(veroMappa, vMondoL.zy / veroScala).rgb * veroW.x
          + texture2D(veroMappa, vMondoL.xz / veroScala).rgb * veroW.y
          + texture2D(veroMappa, vMondoL.xy / veroScala).rgb * veroW.z;
        float veroPeso = max(veroW.x, max(veroW.y, veroW.z)); // dove si sfuma il rilievo cala
        #ifdef VERO_SENZA_MAPPA
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * veroMedia, luciQui);
        #endif
        diffuseColor.rgb *= max(mix(1.0, 2.0 * veroDet.r, veroForza.x * luciQui), 0.0);
        #endif`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        #ifdef VERO
        roughnessFactor = clamp(roughnessFactor * mix(1.0, veroRuvido, luciQui)
          * max(mix(1.0, 2.0 * veroDet.g, veroForza.y * luciQui), 0.0), 0.04, 1.0);
        #endif`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        #ifdef VERO
        {
          vec2 veroPx = 1.0 / vec2(textureSize(veroMappa, 0)); // un punto dell'immagine (1024 o 2048)
          float hx = (texture2D(veroMappa, veroUv + vec2(veroPx.x, 0.0)).b - veroDom.b) / (veroPx.x * 1024.0);
          float hy = (texture2D(veroMappa, veroUv + vec2(0.0, veroPx.y)).b - veroDom.b) / (veroPx.y * 1024.0);
          vec3 nW = inverseTransformDirection(normal, viewMatrix);
          // il rilievo segue la proiezione principale e cala dove le proiezioni si sfumano
          float veroR = veroForza.z * luciQui * smoothstep(0.5, 0.9, veroPeso);
          nW = normalize(nW - veroR * (hx * veroT + hy * veroB));
          normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
        }
        #endif`
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        #ifndef SOLO_VERO
        {
          float acceso = luciQui;
          vec4 luciT = texture2D(luciMappa, vLightMapUv);
          vec3 cotta = luciR * luciT.r * luciT.r + luciG * luciT.g * luciT.g + luciB * luciT.b * luciT.b;
          // luce viva: come una luce di three (cala col quadrato della distanza), solo davanti allo schermo, con
          // l'ombra d'ambiente
          vec3 vL = luciVivaPos - vMondoL;
          float vD2 = max(dot(vL, vL), 0.25);
          vec3 vDir = vL * inversesqrt(vD2);
          vec3 nMondo = inverseTransformDirection(geometryNormal, viewMatrix);
          cotta += luciVivaCol * max(dot(nMondo, vDir), 0.0) * max(dot(-vDir, luciVivaDir), 0.0) / vD2 * luciT.a;
          reflectedLight.indirectDiffuse *= mix(1.0, ${AMBIENTE.toFixed(2)} * luciT.a, acceso);
          reflectedLight.indirectSpecular *= mix(1.0, luciT.a, acceso);
          reflectedLight.directDiffuse *= 1.0 - acceso;
          reflectedLight.indirectDiffuse += acceso * cotta * material.diffuseColor;
        }
        #endif`
      );
  }
  const clonati = new Map(), // materiali dei pezzi calcolati
    lucidi = new Map(); // materiali degli altri pezzi della sala (bilie, birilli): solo i riflessi al loro posto
  // soloVero: il materiale vero (dettaglio e riflessi) ma la luce del gioco, senza quella calcolata: per i pezzi piccoli
  // e curvi (la radio), che nella mappa della luce finivano spezzati in pezzetti e si vedevano a chiazze
  const veri = new Map();
  function copia(m, o, soloVero = false) {
    const dove = soloVero ? veri : clonati;
    if (!dove.has(m)) {
      const c = m.clone();
      // lo stesso colore dell'originale, non una copia: nel cinema i materiali si scuriscono col film (cinemaShade)
      c.color = m.color;
      if (!soloVero) {
        c.lightMap = nero; // solo per avere la seconda mappa UV nel programma: la luce la mette cambia()
        c.lightMapIntensity = 0;
      }
      const regola = SALE_CALCOLATE[sala].materiali.find(r => r.prende(m, o));
      let vero = null;
      if (regola) {
        const scala = regola.scala;
        vero = {
          veroMappa: dettagli(regola.dettaglio),
          veroScala: { value: scala },
          // il rilievo in proporzione alla misura del dettaglio (l'altezza della mappa vale circa 2 mm)
          veroForza: {
            value: new THREE.Vector3(regola.forza[0], regola.forza[1], (regola.forza[2] * 2) / scala)
          },
          veroMedia: { value: mediaMappa(m.map) },
          // ruvido: quanto più ruvido del materiale di prima (il cromo spazzolato della sala giochi), solo con Media e Alta
          veroRuvido: { value: regola.ruvido ?? 1 }
        };
        c.userData.vero = vero; // per le prove dalla console
        c.defines = { ...c.defines, VERO: '' };
        if (regola.senzaMappa) c.defines.VERO_SENZA_MAPPA = '';
      }
      if (soloVero) c.defines = { ...c.defines, SOLO_VERO: '' };
      c.onBeforeCompile = sh => {
        cambia(sh, vero);
        conScatola(sh);
      };
      c.customProgramCacheKey = () => chiaveProgramma + (soloVero ? '-vero' : '');
      dove.set(m, c);
    }
    return dove.get(m);
  }
  function copiaLucida(m) {
    if (!lucidi.has(m)) {
      const c = m.clone();
      c.color = m.color;
      c.onBeforeCompile = conScatola;
      c.customProgramCacheKey = () => 'scatola-' + sala;
      lucidi.set(m, c);
    }
    return lucidi.get(m);
  }

  // --- Vetri (SALE_CALCOLATE[sala].vetri), come in sala poker (sala-poker-vetri.js): al posto del vetro trasparente
  // semplice uno fisico con gli stessi valori. Con la Alta vetro vero («transmission»: si vede attraverso con la
  // rifrazione), con la Media più riflessi della sala, con la Bassa come prima
  const vetri = new Map(); // materiale di prima -> { f, opacita, ruvido, colore, lato }
  function vetro(m) {
    if (!vetri.has(m)) {
      const f = new THREE.MeshPhysicalMaterial();
      THREE.MeshStandardMaterial.prototype.copy.call(f, m);
      f.defines = { STANDARD: '', PHYSICAL: '' }; // senza, il vetro vero non si compila (sala-poker-vetri.js)
      f.name = m.name;
      f.ior = 1.5;
      f.specularIntensity = 1;
      f.thickness = 0.005;
      f.attenuationColor.copy(m.color);
      f.attenuationDistance = 0.8;
      f.onBeforeCompile = conScatola;
      f.customProgramCacheKey = () => 'vetro-' + sala;
      vetri.set(m, { f, opacita: m.opacity, ruvido: m.roughness, colore: m.color.clone(), lato: m.side });
      lucidi.set(m, f); // i riflessi della sala (riflessi())
    }
    return vetri.get(m).f;
  }
  let livelloVetro = '';
  function livelloVetri(l) {
    if (l + giroVetri === livelloVetro) return;
    livelloVetro = l + giroVetri;
    for (const v of vetri.values()) {
      // finto (Alta senza vetro vero): niente colore né velo, solo i riflessi sommati a quello che sta dietro. Visto
      // davanti ai cabinati quasi uguale al vetro vero; la prima prova «come la Media» copriva gli schermi di un velo
      const { f } = v,
        vero = l === 'alta' && vetroVeroAlta,
        finto = l === 'alta' && !vetroVeroAlta;
      f.transmission = vero ? 1 : 0;
      f.transparent = !vero;
      f.depthWrite = vero;
      f.blending = finto ? THREE.AdditiveBlending : THREE.NormalBlending;
      f.opacity = vero || finto ? 1 : l === 'media' ? Math.min(1, v.opacita * 2.5) : v.opacita;
      f.roughness = vero || finto ? 0.04 : v.ruvido;
      if (finto) f.color.setRGB(0, 0, 0);
      else f.color.copy(v.colore);
      // a una faccia sola con la Alta: a due facce three.js rifaceva i vetri a ogni fotogramma (sala-poker-vetri.js)
      f.side = vero || finto ? THREE.FrontSide : v.lato;
      f.needsUpdate = true;
    }
  }

  // --- Riflessi al loro posto (Media e Alta), come in sala poker (sala-poker-riflessi.js): una foto a 360° della
  // sala (256 punti per lato) sui pezzi della sala al posto del cielo della Lobby, e la direzione del riflesso che
  // arriva fino ai muri della stanza (la scatola) prima di guardare nella foto: le cose riflesse stanno al loro posto.
  const { scatola: sc, foto } = SALE_CALCOLATE[sala];
  Object.assign(u, {
    scatolaAccesa: { value: 0 },
    scatolaMin: { value: new THREE.Vector3(sc[0], sc[1], sc[2]) },
    scatolaMax: { value: new THREE.Vector3(sc[3], sc[4], sc[5]) },
    scatolaCentro: { value: new THREE.Vector3(...foto) }
  });
  function conScatola(sh) {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMondoR;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvMondoR = (modelMatrix * vec4(transformed, 1.0)).xyz;'
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vMondoR; uniform float scatolaAccesa; uniform vec3 scatolaMin, scatolaMax, scatolaCentro;`
      )
      .replace(
        '#include <envmap_physical_pars_fragment>',
        THREE.ShaderChunk.envmap_physical_pars_fragment.replace(
          'reflectVec = inverseTransformDirection( reflectVec, viewMatrix );',
          `reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
          if (scatolaAccesa > 0.5) {
            vec3 d = normalize(reflectVec);
            vec3 a = (scatolaMax - vMondoR) / d, b = (scatolaMin - vMondoR) / d;
            vec3 f = max(a, b);
            reflectVec = vMondoR + d * min(min(f.x, f.y), f.z) - scatolaCentro;
          }`
        )
      );
  }
  // quanto riflette: i metalli (ottone) quasi tutto, le cose lucide (bilie, legno verniciato) di più del resto
  const lucentezza = m => (m.metalness > 0.5 ? 0.9 : m.roughness < 0.3 ? 0.6 : 0.35);
  let cubo = null,
    faccia = -1, // la prossima faccia della foto da fare (-1: nessuna foto in corso)
    fotoDopo = 0, // quando rifare la foto (0: non serve)
    riflessiSu = false;
  function riflessi(su) {
    riflessiSu = su;
    u.scatolaAccesa.value = su ? 1 : 0;
    for (const m of [...clonati.values(), ...veri.values(), ...lucidi.values()]) {
      const voluto = su ? cubo.texture : null;
      if (m.envMap === voluto) continue;
      m.envMap = voluto;
      m.envMapIntensity = su ? lucentezza(m) : 1;
      m.needsUpdate = true;
    }
  }
  // una faccia per fotogramma, mentre un pezzo della sala si disegna (come la foto della sala poker)
  function fotoFaccia(r) {
    if (!cubo) {
      cubo = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
      cubo.camera = new THREE.CubeCamera(0.05, 30, cubo);
      cubo.camera.position.set(...foto);
      // anche i pezzi che le porte come finestre e la stanza chiusa tolgono alla vista (livelli 3 e 1)
      for (const c of cubo.camera.children) (c.layers.enable(1), c.layers.enable(3));
    }
    const cam = cubo.camera;
    if (cam.coordinateSystem !== r.coordinateSystem) {
      cam.coordinateSystem = r.coordinateSystem;
      cam.updateCoordinateSystem();
    }
    cam.updateMatrixWorld(true);
    const prima = r.getRenderTarget(),
      f = r.getActiveCubeFace(),
      liv = r.getActiveMipmapLevel();
    dentroFoto = true;
    try {
      r.setRenderTarget(cubo, faccia, 0);
      r.render(scene, cam.children[faccia]);
    } finally {
      r.setRenderTarget(prima, f, liv);
      dentroFoto = false;
    }
    if (++faccia === 6) {
      faccia = -1;
      cubo.texture.needsPMREMUpdate = true;
      if (!riflessiSu && livelloGrafica() !== 'bassa') riflessi(true);
    }
  }

  let dati = null, // { pezzi: Map chiave -> {remap, indici, uv} }
    base = null, // colori dei tre gruppi con la forza del calcolo
    forze = null, // quanta luce c'era nel calcolo per gruppo (json)
    fotogramma = -1;
  const lampade = []; // [luce, gruppo]
  let carica = null,
    cadute = 0, // volte che i file delle luci non sono arrivati
    controllo = 0,
    livelloOra = '',
    ultimaFaccia = 0,
    prove = 0;
  const fatti = new WeakSet();

  // pezzi fermi della sala uniti per materiale (unisci-sale.js, 19 dicembre 2026): quando la sala ha finito di arrivare
  // (lo stesso numero di pezzi per due controlli di fila) e, con Media e Alta, dopo le luci calcolate. Poi ogni 10 s
  const unione = creaUnione(scene, sala);
  let prossimaUnione = 0,
    quantiPrima = -1;
  function passoUnione(ora, livello) {
    unione.controlla();
    if (ora < prossimaUnione || (livello !== 'bassa' && !dati)) return;
    const pezzi = pezziDaCuocere(scene, zona, SALE_CALCOLATE[sala].escludi).filter(
      o => !dati || fatti.has(o) || !dati.pezzi.has(chiave(o)) // le luci calcolate prima, se il pezzo le ha
    );
    const fermi = pezzi.length === quantiPrima;
    quantiPrima = pezzi.length;
    prossimaUnione = ora + (fermi ? 10000 : 2000);
    if (fermi && unione.unisci(pezzi)) quantiPrima = -1;
  }

  // la geometria del pezzo con i punti nuovi e la seconda mappa UV
  function rifai(g, { remap, indici, uv }) {
    const n = new THREE.BufferGeometry();
    for (const [nome, a] of Object.entries(g.attributes)) {
      const k = a.itemSize,
        arr = new a.array.constructor(remap.length * k);
      for (let i = 0; i < remap.length; i++)
        for (let c = 0; c < k; c++) arr[i * k + c] = a.getComponent(remap[i], c);
      n.setAttribute(nome, new THREE.BufferAttribute(arr, k, a.normalized));
    }
    n.setAttribute('uv1', new THREE.BufferAttribute(uv, 2, true));
    n.setIndex(new THREE.BufferAttribute(indici, 1));
    for (const gr of g.groups) n.addGroup(gr.start, gr.count, gr.materialIndex);
    n.boundingBox = g.boundingBox?.clone() || null;
    n.computeBoundingSphere();
    return n;
  }

  // mette le luci calcolate sui pezzi arrivati (i modelli di Blender arrivano dopo i pezzi fatti nel codice)
  function applica() {
    if (!dati) return 0;
    let mancano = 0;
    for (const o of pezziDaCuocere(scene, zona, SALE_CALCOLATE[sala].escludi)) {
      if (fatti.has(o)) continue;
      const k = chiave(o),
        d = dati.pezzi.get(k);
      if (!d) continue;
      dati.usate.add(k);
      const vecchia = o.geometry;
      o.geometry = rifai(vecchia, d);
      o.material = Array.isArray(o.material) ? o.material.map(m => copia(m, o)) : copia(o.material, o);
      fatti.add(o);
      fotoDopo = performance.now() + 1000; // la foto dei riflessi con le luci nuove
    }
    // bilie e birilli (i gruppi segnati luciNo): solo i riflessi. Non le persone che passano nella sala
    scene.traverse(o => {
      if (!o.isMesh || fatti.has(o) || o.isInstancedMesh || !tocca(o, zona)) return;
      let segnato = false;
      for (let p = o; p; p = p.parent) segnato ||= !!p.userData.luciNo;
      if (!segnato || ![].concat(o.material).every(illuminato)) return;
      o.material = Array.isArray(o.material) ? o.material.map(copiaLucida) : copiaLucida(o.material);
      fatti.add(o);
      if (riflessiSu) riflessi(true);
    });
    // i pezzi col materiale vero ma la luce del gioco (soloVero)
    const { soloVero } = SALE_CALCOLATE[sala];
    if (soloVero)
      scene.traverse(o => {
        if (!o.isMesh || fatti.has(o) || o.isInstancedMesh || !tocca(o, zona)) return;
        let segnato = false;
        for (let p = o; p; p = p.parent) segnato ||= soloVero.test(p.name);
        if (!segnato || ![].concat(o.material).every(illuminato)) return;
        o.material = Array.isArray(o.material)
          ? o.material.map(m => copia(m, o, true))
          : copia(o.material, o, true);
        fatti.add(o);
        if (riflessiSu) riflessi(true);
      });
    // i vetri della sala
    const { vetri: nomiVetri } = SALE_CALCOLATE[sala];
    if (nomiVetri)
      scene.traverse(o => {
        if (!o.isMesh || fatti.has(o) || !tocca(o, zona)) return;
        const tutti = [].concat(o.material);
        if (!tutti.some(m => nomiVetri.test(m.name))) return;
        const via = tutti.map(m => (nomiVetri.test(m.name) ? vetro(m) : m));
        o.material = Array.isArray(o.material) ? via : via[0];
        fatti.add(o);
        livelloVetro = '';
        livelloVetri(livelloGrafica());
        if (riflessiSu) riflessi(true);
      });
    for (const k of dati.pezzi.keys()) if (!dati.usate.has(k)) mancano++;
    return mancano;
  }

  function caricaDati() {
    const qui = n => new URL('models/' + file + n, import.meta.url).href;
    // i file si scaricano una volta per pagina: quando la Lobby si ricrea (ritorno dal Lunapark o dalla Zona) le luci
    // calcolate sono pronte subito, prima del primo disegno (13 dicembre 2026, il proprietario: «al respawn effetti
    // di luce strani, come se si ricalcolassero»: la sala si vedeva un attimo con le luci di prima e poi cambiava)
    if (!scaricati.has(file)) {
      const forma = fetch(qui('.gz')); // parte insieme al json, che serve a leggerlo
      forma.catch(() => {}); // l'errore lo dà chi la aspetta, qui sotto
      scaricati.set(
        file,
        Promise.all([
          fetch(qui('.json')).then(async r => {
            const j = await r.json(),
              forme = await leggi(j.pezzi, await (await forma).arrayBuffer());
            return { ...j, forme };
          }),
          // come ImageBitmap: niente moltiplicazione per la trasparenza (A è l'ombra d'ambiente) né conversione dei colori
          new THREE.ImageBitmapLoader()
            .setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
            .loadAsync(qui('.webp'))
        ])
      );
    }
    carica = scaricati
      .get(file)
      .then(([j, img]) => {
        const tex = new THREE.Texture(img);
        tex.flipY = false;
        tex.colorSpace = THREE.NoColorSpace;
        tex.channel = 1;
        tex.needsUpdate = true;
        const pezzi = new Map(j.pezzi.map((p, n) => [p.k, j.forme[n]]));
        const { forza } = SALE_CALCOLATE[sala];
        const col = i => new THREE.Color(...j.colori[i]).multiplyScalar(j.massimi[i] * forza[i]);
        base = [col(0), col(1), col(2)];
        u.luciR.value.copy(base[0]);
        u.luciG.value.copy(base[1]);
        u.luciB.value.copy(base[2]);
        // le luci vere della sala, per seguire la loro forza (cinema: col film si abbassano)
        if (j.forze) {
          forze = j.forze;
          const at = new THREE.Vector3();
          scene.traverse(l => {
            // (fuoriCalcolo: non era nel calcolo, sale-luci.mjs)
            if (!l.isLight || l.isHemisphereLight || l.userData.segnaposto || l.userData.fuoriCalcolo) return;
            l.getWorldPosition(at);
            if (at.x < zona[0] || at.x > zona[1] || at.z < zona[2] || at.z > zona[3]) return;
            lampade.push([l, l.isSpotLight ? 0 : l.distance && l.distance < 3 ? 2 : 1]);
          });
        }
        u.luciMappa.value = tex;
        for (const c of clonati.values()) c.lightMap = tex;
        dati = { pezzi, usate: new Set() };
        // i pezzi uniti tornano al loro posto per prendere le luci (si riuniscono dopo, passoUnione)
        unione.sciogliTutto();
        quantiPrima = -1;
        // i pezzi che arrivano dopo (modelli di Blender): si riprova ogni secondo per un minuto
        const giro = () => {
          if (applica() && ++prove < 60) setTimeout(giro, 1000);
        };
        giro();
        window.dispatchEvent(new Event('luci-calcolate'));
      })
      .catch(() => {
        // senza i file la sala resta quella di prima. Se è stata la rete si richiedono, sempre più tardi, al massimo 5 volte
        scaricati.delete(file);
        if (!dati && ++cadute <= 5) setTimeout(() => (carica = null), cadute * 10000);
      });
  }

  // quando un pezzo della sala si disegna: ogni mezzo secondo la grafica (si cambia dalle Impostazioni); la foto dei
  // riflessi una faccia per fotogramma, non dentro un'altra foto o uno specchio
  // una volta per fotogramma: la luce calcolata segue la forza delle lampade vere (accese o no non conta: dall'atrio
  // le luci di una sala si spengono per three.js, ma la sala si vede illuminata)
  function segui(r) {
    const f = r.info.render.frame;
    if (f === fotogramma) return;
    fotogramma = f;
    // la luce dello schermo: col film acceso, colore e forza dell'immagine
    const sc = SALE_CALCOLATE[sala].schermo,
      viva = sc && opzioni.schermo?.();
    if (sc) {
      if (viva?.acceso) u.luciVivaCol.value.copy(viva.colore).multiplyScalar(sc.forza * molt[3]);
      else u.luciVivaCol.value.setRGB(0, 0, 0);
    }
    if (!forze || !lampade.length) return;
    const ora = [0, 0, 0];
    for (const [l, g] of lampade)
      ora[g] += l.intensity * (0.2126 * l.color.r + 0.7152 * l.color.g + 0.0722 * l.color.b);
    // un gruppo senza lampade vere (solo cose che brillano, come le lucine del cinema) resta com'è nel calcolo
    [u.luciR, u.luciG, u.luciB].forEach((x, g) =>
      x.value.copy(base[g]).multiplyScalar((forze[g] > 0 ? ora[g] / forze[g] : 1) * molt[g])
    );
  }
  // per le prove dalla console: forza in più per gruppo (faretti, luci della sala, LED, schermo)
  let molt = [1, 1, 1, 1];
  function regola(r = 1, g = 1, b = 1, s = 1) {
    molt = [r, g, b, s];
    fotogramma = -1;
    if (base && !forze)
      [u.luciR, u.luciG, u.luciB].forEach((x, i) => x.value.copy(base[i]).multiplyScalar(molt[i]));
    return molt;
  }
  function controlla(r, s, camera) {
    if (r && dati) segui(r);
    const ora = performance.now();
    // dentro un altro disegno (la foto di una sala, uno specchio, il pannello a tessere che si disegna da sé): niente
    // foto, se no la foto ridisegna la sala, che rifà la foto… (giro infinito, 13 dicembre 2026 con l'atrio)
    const altro =
      dentroFoto ||
      r?.getRenderTarget()?.isWebGLCubeRenderTarget ||
      camera?.userData.specchio ||
      camera?.parent?.isCubeCamera;
    // foto viva (cinema, solo Alta, film acceso, da dentro la sala): si rifà di continuo, una faccia ogni due
    // fotogrammi circa, così le cose lucide riflettono il film che scorre
    const viva =
      SALE_CALCOLATE[sala].fotoViva &&
      livelloOra === 'alta' &&
      riflessiSu &&
      camera &&
      opzioni.schermo?.()?.acceso &&
      camera.position.x > zona[0] &&
      camera.position.x < zona[1] &&
      camera.position.z > zona[2] &&
      camera.position.z < zona[3];
    if (r && !altro && ora - ultimaFaccia > (viva ? 25 : 12)) {
      if (faccia < 0 && ((fotoDopo && ora > fotoDopo && livelloGrafica() !== 'bassa') || viva)) {
        fotoDopo = 0;
        faccia = 0;
      }
      if (faccia >= 0) {
        ultimaFaccia = ora;
        fotoFaccia(r);
      }
    }
    if (ora < controllo) return;
    controllo = ora + 500;
    const livello = (livelloOra = livelloGrafica());
    livelloVetri(livello);
    if (livello !== 'bassa' && !carica) caricaDati();
    u.luciAccese.value = livello !== 'bassa' && dati ? 1 : 0;
    // riflessi: spenti con la Bassa (la sala di prima), riaccesi con Media e Alta se la foto c'è già
    if (livello === 'bassa' && riflessiSu) riflessi(false);
    else if (livello !== 'bassa' && !riflessiSu && cubo && faccia < 0 && !fotoDopo) riflessi(true);
    // finito il disegno in corso: unire o sciogliere cambia la scena, non va fatto a metà di un disegno
    queueMicrotask(() => passoUnione(ora, livello));
  }
  // il controllo a ogni fotogramma (grafica, foto dei riflessi, luci che seguono le lampade) lo fa un segnaposto
  // invisibile, uno per sala: prima stava su ogni pezzo della sala, e unisci.js non univa più i pezzi fermi che lo
  // avevano (sala giochi, 13 dicembre 2026: 56 pezzi in più da disegnare)
  const sentinella = new THREE.Mesh(
    new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute(new Float32Array(9), 3)
    ),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })
  );
  sentinella.name = 'controllo_luci_' + sala;
  sentinella.frustumCulled = false;
  sentinella.position.set((zona[0] + zona[1]) / 2, 1, (zona[2] + zona[3]) / 2);
  sentinella.userData.mobile = true; // fuori dal calcolo e dal pannello delle luci
  sentinella.onBeforeRender = controlla;
  scene.add(sentinella);
  controlla();
  if (location.pathname.includes('/_prova') || window.Telegram?.WebApp)
    (window.luciSale ||= {})[sala] = {
      regola,
      unione,
      vetroVero,
      // per la prova delle mappe delle luci più leggere (anteprima/_prova-giro3.html): l'immagine in uso e lo scambio
      mappa: () => u.luciMappa.value,
      cambiaMappa: t => {
        u.luciMappa.value = t;
        for (const c of clonati.values()) c.lightMap = t;
      }
    };
  // per il pannello delle luci (pannello-luci.js): i gruppi che ci sono in questa sala e la forza in più di ognuno
  regoleSale[sala] = {
    regola,
    // la foto dei riflessi da rifare (cambiate le luci: le cose lucide riflettevano ancora la sala accesa)
    rifaiFoto: () => {
      fotoDopo = performance.now() + 200;
    },
    molt: () => [...molt],
    gruppi: () => [
      ...[0, 1, 2].filter(g => base && base[g].r + base[g].g + base[g].b > 0),
      ...(SALE_CALCOLATE[sala].schermo ? [3] : [])
    ]
  };
  return { uniformi: u, applica, regola };
}
