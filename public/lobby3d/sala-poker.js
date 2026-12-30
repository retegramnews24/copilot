// Sala poker della Lobby 3D (docs/poker.md): la stanza segreta arredata. Modelli di Blender: models/sala-poker.glb
// (blender/sala_poker_build.py, sala_poker_bar.py, sala_poker_arredi.py) e models/poker.glb (il tavolo,
// blender/poker_build.py); fuori dalle vetrate la città di notte, una foto a 360° fatta in Blender
// (models/poker-citta.jpg, blender/poker_citta_foto.py) che le vetrate mostrano secondo la direzione dello sguardo.
// Stato comune sul server (luci in due gruppi, caminetto, musica: messaggio 'sala-poker', server/club/sala-poker.js):
// lo cambia dal tablet chi è dentro la sala e lo vedono tutti uguale. Il volume della musica è di ognuno.
// La radio del bancone dentro la sala tace: suona solo Radio Swiss Jazz.
import { allaFine } from '../vita.js?v=d8b7afe642';
import { nuovoCaricatore } from '../caricatore-3d.js?v=09e03110dd';
import * as THREE from 'three';
import { SEC } from './security-room.js?v=a498de6ad0';
import { soundAllowed } from '../sound-pref.js?v=b00ce87801';
import { creaTv } from './tv-sala.js?v=a3010d30f4';
import { createFuoco, FUOCO } from './fuoco.js?v=ec5c1b1d36';
import { personaggi } from '../personaggio/personaggio.js?v=f4c2496ba4';
import { cittaFrammento, disegnaPubblicita } from './citta-viva.js?v=c1c989346c';
import { creaVetri } from './sala-poker-vetri.js?v=9a79e096fe';
import { etichette } from './sala-poker-etichette.js?v=7190e1defb';
import { creaRiflessi, fotoLato } from './sala-poker-riflessi.js?v=28dfe8e197';
import { creaLuciCalcolate } from './sala-poker-luci.js?v=15f3b22e81';
import { creaBarman, barModello } from './barman.js?v=d2e910efc8';
import { formeSmoking, vestiSmoking } from './smoking.js?v=b64222efda';
import { creaPannelloBase } from './sala-poker-base.js?v=0f1d6556d0';
import { creaSuoniBar } from './suoni-bar.js?v=3ba41e3785';
import { creaStanzaChiusa } from './stanza-chiusa.js?v=8ca82f810c';
import { creaPoker } from './poker.js?v=e3fc6abb95';

export const SP = { x: -14.725, z: 9.65 }; // centro della stanza (origine del modello della sala)
// dal modello (coordinate della stanza, Blender): tavolo, caminetto, mobiletto col tablet
const TAVOLO = { x: -1.075, z: 0.25 };
// al centro del muro della porta tra l'angolo ovest e il bancone, col televisore sopra
const CAMINO = { x: -0.91, z: -3.05 };
const TABLET = { x: 1.0, z: -3.09 }; // sul mobiletto accanto al camino, verso il bar
export const COLORI = [
  ['Bianco caldo', '#ffd9a0'],
  ['Ambra', '#ffb347'],
  ['Rosso', '#ff3b30'],
  ['Viola', '#b25cff'],
  ['Blu', '#3d7bff'],
  ['Verde', '#3ddc84'],
  ['Rosa', '#ff6fb5'],
  ['Bianco freddo', '#e6f0ff']
];
const RADIO = 'https://stream.srg-ssr.ch/m/rsj/mp3_128'; // Radio Swiss Jazz, dalla lista delle radio (Radio Browser)
const VOLUME_KEY = 'sala-poker-volume';
const w = (x, z) => ({ x: SP.x + x, z: SP.z + z }); // dalla stanza alla Lobby
// canali per il televisore: i preferiti del cinema con un indirizzo https (non YouTube, che ha un lettore suo)
const canaliDa = items =>
  (items || [])
    .filter(c => typeof c?.url === 'string' && /^https:/.test(c.url) && !/youtu\.?be/.test(c.url))
    .map(c => ({ nome: String(c.name || c.url).slice(0, 60), url: c.url }));
const dentroSala = (x, z) => z > SEC.wall && x > SEC.x0 && x < SEC.x1;

// quanto sono dentro la sala per i suoni (0 fuori, 1 dentro): dentro è 1 dappertutto, anche contro i muri e negli
// angoli (la radio del bancone qui non si sente mai); fuori sfuma solo davanti alla porta aperta, nell'ultimo metro e
// 20 prima della soglia (aperta: 0 chiusa, 1 aperta). Lungo i muri da fuori resta 0: la musica della sala non passa.
export function suoniDentro(x, z, aperta) {
  if (dentroSala(x, z)) return 1;
  const d = Math.hypot(Math.max(0, Math.abs(x - SEC.x) - SEC.door), Math.max(0, SEC.wall - z));
  const t = Math.max(0, 1 - d / 1.2) * Math.max(0, Math.min(1, aperta));
  return t * t * (3 - 2 * t);
}

// volume della musica: il cursore va da 0 a 100, il volume vero sale piano all'inizio (preciso ai volumi bassi)
export const volumeDaCursore = v => Math.pow(Math.max(0, Math.min(100, v)) / 100, 2.6);

export function buildSalaPoker({ scene, spots, solid, app, secRoom }) {
  const root = new THREE.Group();
  root.position.set(SP.x, 0, SP.z);
  root.visible = false;
  scene.add(root);
  const stanzaChiusa = creaStanzaChiusa(
    scene,
    new THREE.Box3(
      new THREE.Vector3(SEC.x0 - 0.4, -1, SEC.z0 - 0.4),
      new THREE.Vector3(SEC.x1 + 0.4, 6, SEC.z1 + 0.4)
    ),
    // la sala giochi, che si vede dalla porta aperta (x < -7, tra i muri a z ±6,15)
    new THREE.Box3(new THREE.Vector3(-40, -1, -6.4), new THREE.Vector3(-7, 6, 6.4)),
    root
  );
  // stato: quello del server, e intanto quello che ho appena scelto io
  let stato = {
    lampadario: { c: 0, i: 80 },
    applique: { c: 0, i: 60 },
    fuoco: true,
    musica: true,
    tende: true,
    volumeFuoco: 70,
    stazione: null,
    tv: null
  };
  let statoN = null;
  // buio: quanta luce generale della Lobby resta dentro la sala (0 = nero); tende: tenda_0…5 del modello
  let buio = 1,
    luceGenerale = 1,
    emisfero = null,
    baseEmisfero = 0,
    baseAmbiente = 1,
    baseCielo = null,
    baseTerra = null,
    tinta = 0;
  const coloreSala = new THREE.Color();
  const tende = [];
  const TENDA_CHIUSA = 2.96; // quanto si allarga una tenda per arrivare al centro della vetrata

  // ---------- luci (le accende e spegne luci.js per stanza: queste sono della «Sala poker») ----------
  const luce = (x, y, z, d) => {
    const l = new THREE.PointLight('#ffd9a0', 0, d, 1.6);
    l.position.set(x, y, z);
    root.add(l);
    return l;
  };
  const lampadario = luce(TAVOLO.x, 2.35, TAVOLO.z, 9);
  // muro ovest (le due applique), muro della porta (quella verso il bar, lontana dalla TV) e bar
  const applique = [luce(-3.6, 1.8, 0, 6.5), luce(1.75, 1.8, -2.75, 6.5), luce(3.55, 2.0, -0.4, 6)];
  const fuocoLuce = luce(CAMINO.x, 0.5, CAMINO.z + 0.45, 6);
  // il bagliore del televisore acceso sulla stanza (spenta: 0); la mettono a posto lo schermo e aggiornaTv
  const tvLuce = luce(CAMINO.x, 1.9, CAMINO.z + 0.35, 0);
  tvLuce.userData.pannelloNo = true; // si muove da sola a ogni fotogramma (+=): il pannello delle luci non la tocca
  tvLuce.decay = 2;
  const tvMeta = new THREE.Color('#9fc4ff');
  let tvCambio = 0,
    tvForza = 0;
  const vetri = creaVetri(); // bottiglie e bicchieri di vetro vero (sala-poker-vetri.js)
  fuocoLuce.color.set('#ff8a3a');
  const luciCalcolate = creaLuciCalcolate(); // grafica Media e Alta (sala-poker-luci.js)
  const riflessiVeri = creaRiflessi({ soloSala: fai => soloSala(fai, true) }); // anche questi (sala-poker-riflessi.js)

  // ---------- urti: mobili e tavolo (coordinate della stanza) ----------
  const blocco = (x0, x1, z0, z1) => solid(SP.x + x0, SP.x + x1, SP.z + z0, SP.z + z1);
  blocco(-4.125, -3.66, -1.22, 1.22); // credenza
  blocco(0.74, 1.26, -3.35, -2.94); // mobiletto col tablet
  blocco(CAMINO.x - 0.8, CAMINO.x + 0.8, -3.35, -2.9); // caminetto
  blocco(2.16, 4.125, -3.35, 3.35); // bar: dietro il bancone va solo il barman
  blocco(1.77, 2.13, 2.32, 2.68); // secchiello dello champagne
  blocco(TAVOLO.x - 0.82, TAVOLO.x + 0.82, TAVOLO.z - 0.82, TAVOLO.z + 0.82); // tavolo da poker
  for (let k = 0; k < 6; k++) {
    const a = -Math.PI / 2 + (Math.PI / 3) * k;
    const cx = TAVOLO.x + 1.1 * Math.cos(a),
      cz = TAVOLO.z - 1.1 * Math.sin(a);
    blocco(cx - 0.27, cx + 0.27, cz - 0.27, cz + 0.27); // poltroncine
  }
  for (let k = 0; k < 6; k++) blocco(1.68, 2.04, 1.52 - 0.85 * k, 1.88 - 0.85 * k); // sgabelli del bar

  // ---------- posti a sedere: le 6 poltroncine del tavolo (verso il tavolo) e i 6 sgabelli del bar (verso il bancone)
  for (let k = 0; k < 6; k++) {
    const a = -Math.PI / 2 + (Math.PI / 3) * k;
    const p = w(TAVOLO.x + 1.1 * Math.cos(a), TAVOLO.z - 1.1 * Math.sin(a));
    const yaw = Math.atan2(-(SP.x + TAVOLO.x - p.x), -(SP.z + TAVOLO.z - p.z));
    spots.push({
      x: p.x,
      z: p.z,
      hx: 0.22,
      hz: 0.22,
      pad: 0.55,
      label: 'Siediti',
      seat: true,
      px: p.x,
      pz: p.z,
      yaw,
      pitch: 0.6 // al tavolo da poker lo sguardo va sul panno (le proprie carte e quelle comuni)
    });
  }
  for (let k = 0; k < 6; k++) {
    const p = w(1.86, 1.7 - 0.85 * k);
    spots.push({
      x: p.x,
      z: p.z,
      hx: 0.18,
      hz: 0.18,
      pad: 0.5,
      label: 'Siediti',
      seat: true,
      px: p.x,
      pz: p.z,
      yaw: -Math.PI / 2
    });
  }
  // sedendosi qui il mouse si libera subito (scelta del proprietario: per ordinare al barman senza premere Esc).
  // Seduto vuol dire: fermo proprio sul punto di un posto (la Lobby ci mette lì il personaggio)
  const posti = spots.filter(s => s.seat && s.label === 'Siediti' && dentroSala(s.px, s.pz));
  let eraSeduto = false;

  // ---------- tablet: il pannello di luci, caminetto, musica, televisore e porta ----------
  const canaliTv = () => canaliDa(app.cinemaPreferiti?.());
  const t = w(TABLET.x, TABLET.z + 0.5);
  spots.push({
    x: t.x,
    z: t.z,
    hx: 0.3,
    hz: 0.05,
    pad: 0.6,
    label: 'Tablet della sala',
    board: true,
    act: () => apri()
  });

  // ---------- modelli ----------
  const mats = new Map(); // materiali per nome
  const pezzi = new Map(); // pezzi per nome
  let fiamme = null,
    braci = null,
    notte = null,
    cubo = null,
    cuboRender = null, // secondi che mancano alla prossima foto dei riflessi, o null
    cuboFaccia = null, // la foto in corso: la prossima faccia (0-5), o null
    fotoChiave = null, // com'era la sala nell'ultima foto (chiaveFoto)
    fotoVoluta = null, // com'è la sala nella foto che si sta aspettando
    disegnatore = null,
    camera = null,
    tv = null,
    barman = null,
    fuocoFx = null,
    tavolo = null,
    poker = null,
    pronto = false;
  const tempo = { value: 0 };
  const tempoCitta = { value: 0 }; // secondi, per la città viva
  const forzaCitta = { value: Number(localStorage.getItem('sala-poker-citta') ?? 100) / 100 || 1 };
  const loader = nuovoCaricatore(); // modello compresso (meshopt e KTX2, docs/prestazioni.md)
  loader.load(new URL('models/sala-poker.glb', import.meta.url).href, gltf => {
    const sala = gltf.scene;
    sala.traverse(o => {
      pezzi.set(o.name, o);
      if (o.isMesh) {
        o.receiveShadow = true;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) mats.set(m.name, m);
      }
    });
    root.add(sala);
    // la boiserie della porta va sulla lastra che si apre: chiusa combacia col muro
    const portaB = pezzi.get('porta_boiserie');
    if (portaB && secRoom.slab) {
      secRoom.slab.add(portaB);
      portaB.position.set(0, 0, 0.15);
    }
    // il barman e i suoi vestiti arrivano col bar (per ora nascosti); il modello copre pavimento e soffitto di riserva
    for (const n of ['barman_gilet', 'barman_papillon']) if (pezzi.get(n)) pezzi.get(n).visible = false;
    for (const r of secRoom.riserva || []) r.visible = false;
    // il disegnatore della Lobby lo prendo dal pavimento al primo disegno (serve per la foto dei riflessi)
    const pav = pezzi.get('pavimento');
    if (pav)
      pav.onBeforeRender = (r, _s, cam) => {
        disegnatore = r;
        // solo la telecamera di chi guarda: il pavimento si disegna anche nella foto a 360° (cubo) e negli specchi, e
        // con quelle il televisore finiva in una striscia stretta di lato (12 dicembre 2026)
        if (
          !cam.parent?.isCubeCamera &&
          !cam.userData.specchio &&
          !r.getRenderTarget()?.isWebGLCubeRenderTarget
        )
          camera = cam;
      };
    tv = pezzi.get('schermo_tv') ? creaTv({ schermo: pezzi.get('schermo_tv'), volumeDaCursore }) : null;
    for (let k = 0; pezzi.get('tenda_' + k); k++) tende.push(pezzi.get('tenda_' + k));
    vetrate();
    fuoco();
    const schermo = pezzi.get('schermo_tv');
    if (schermo) tvLuce.position.set(schermo.position.x, schermo.position.y, schermo.position.z + 0.35);
    vetri.prepara(sala);
    etichette(sala); // i nomi sulle bottiglie (sala-poker-etichette.js), prima che il barman ne faccia le copie
    luciCalcolate.prepara(sala);
    riflessi(sala);
    // la boiserie della porta sta sulla lastra, fuori dal modello: senza la foto della sala rifletteva il cielo chiaro
    // della Lobby e veniva più chiara e grigia del muro accanto (16 dicembre 2026)
    if (portaB) riflessi(portaB);
    root.updateMatrixWorld(true);
    let vetroSpecchio = null; // il vetro dello specchio dietro il barman (il pezzo col materiale sp_specchio)
    sala.traverse(o => {
      if (o.isMesh && [].concat(o.material).some(m => m.name === 'sp_specchio')) vetroSpecchio = o;
    });
    if (pav && pezzi.get('soffitto'))
      riflessiVeri.stanza(pav, pezzi.get('soffitto'), cubo.camera, vetroSpecchio);
    if (tavolo) riflessi(tavolo);
    // il barman e il suo menu (barman.js): bicchieri, bottiglie e guarnizioni sono pezzi di questo modello
    formeSmoking(pezzi); // lo smoking di chi entra (prima che il barman si prenda il papillon)
    barModello(pezzi);
    barman = creaBarman({ root, app, pezzi, suono: suonoBar });
    pronto = true;
    applica();
  });
  loader.load(new URL('models/poker.glb', import.meta.url).href, gltf => {
    gltf.scene.position.set(TAVOLO.x, 0, TAVOLO.z);
    gltf.scene.traverse(o => {
      if (o.isMesh) o.receiveShadow = true;
    });
    root.add(gltf.scene);
    tavolo = gltf.scene;
    poker = creaPoker({ tavolo, app }); // il torneo di poker (poker.js)
    if (cubo) riflessi(tavolo); // la foto dei riflessi si rifà col tavolo (se la sala è già arrivata)
  });

  // le vetrate mostrano la foto a 360° della città: il punto dipende dalla direzione dello sguardo, così camminando
  // la città si sposta come una città lontana vera (u = 0,5 + atan2(-x, z) / 2π, v = 0,5 + asin(y) / π)
  function vetrate() {
    const m = pezzi.get('notte');
    if (!m) return;
    const tex = new THREE.TextureLoader().load(new URL('models/poker-citta.jpg', import.meta.url).href);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    // la città viva (citta-viva.js): finestre che si accendono e spengono, luci dei tetti, cartelloni con le
    // pubblicità (la mappa dice dove si vede lo schermo di ogni cartellone)
    const mappa = new THREE.TextureLoader().load(
      new URL('models/poker-citta-cartelloni.png', import.meta.url).href
    );
    mappa.colorSpace = THREE.NoColorSpace;
    mappa.wrapS = THREE.RepeatWrapping;
    mappa.generateMipmaps = false;
    mappa.minFilter = THREE.LinearFilter;
    m.material = new THREE.ShaderMaterial({
      uniforms: {
        citta: { value: tex },
        mappa: { value: mappa },
        pubblicita: { value: disegnaPubblicita() },
        forza: forzaCitta,
        tempo: tempoCitta
      },
      vertexShader: `varying vec3 vMondo;
        void main(){vec4 p=modelMatrix*vec4(position,1.);vMondo=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: cittaFrammento
    });
    notte = m;
  }

  // fuoco: lingue di fuoco, braci, scintille e luce che tremola (fuoco.js, coi valori scelti nella pagina di prova)
  function fuoco() {
    const src = mats.get('sp_fiamme');
    fiamme = pezzi.get('caminetto_fiamme') || null;
    braci = mats.get('sp_braci') || null;
    fuocoFx = createFuoco({
      fiamme,
      braci,
      luce: fuocoLuce,
      mappa: src?.emissiveMap || src?.map, // la copia PNG (con la trasparenza) è quella dell'emissione
      scena: root
    });
  }

  // riflessi: una foto a 360° della sala (rifatta quando cambiano le luci e le tende) su tutto quello che c'è nella sala:
  // forte su specchio, vetri, lacca, marmo, ottone; leggera sul resto. Così niente riflette il cielo chiaro della Lobby
  // (il parquet sembrava bianco) e a luci spente non resta niente di chiaro.
  function riflessi(cosa) {
    if (!cubo) {
      cubo = new THREE.WebGLCubeRenderTarget(fotoLato(), { type: THREE.HalfFloatType }); // 128 Bassa, 256 le altre
      cubo.camera = new THREE.CubeCamera(0.05, 30, cubo);
      cubo.camera.position.set(0.5, 1.5, 0);
      root.add(cubo.camera);
    }
    const lucidi = {
      sp_specchio: 1,
      sp_vetro_scuro: 0.8,
      pk_nero_lucido: 0.6,
      sp_marmo_nero: 0.5,
      sp_piano_bar: 0.4,
      pk_ottone: 0.7,
      sp_vetro_ambra: 0.5,
      sp_vetro_chiaro: 0.5
    };
    cosa.traverse(o => {
      if (!o.isMesh) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material])
        if (m.isMeshStandardMaterial && !m.envMap) {
          m.envMap = cubo.texture;
          m.envMapIntensity = lucidi[m.name] ?? 0.35;
          m.needsUpdate = true;
          riflessiVeri.prepara(m, o.name); // Media e Alta (sala-poker-riflessi.js)
        }
    });
  }
  // La foto si rifà solo quando la sala è cambiata (scelta del proprietario, 10 dicembre 2026, dall'analisi di Fable):
  // luci, tende, caminetto, tavolo arrivato. Mai per il solo ingresso: prima si rifaceva a ogni ingresso e sul telefono
  // la Lobby si fermava. Si fa da dentro la sala (luci e cielo come li vedi tu), una faccia per fotogramma, guardando
  // solo la sala poker (prima disegnava anche le altre sale attraverso i muri), e la sfocatura dei riflessi (PMREM) si
  // rifà una volta sola, dopo la sesta faccia.
  const chiaveFoto = () => {
    const L = stato.lampadario,
      A = stato.applique;
    return [L.c, L.i, A.c, A.i, stato.fuoco, stato.tende, !!tavolo].join();
  };
  // durante la foto si vede solo la sala poker: il resto della Lobby (tranne le luci) si nasconde per un attimo
  // con persone: restano anche le cose che stanno dentro la sala (i personaggi, per lo specchio del pavimento)
  // (negli specchi anche la propria testa, che con la vista dagli occhi è nascosta)
  function soloSala(fai, persone = false) {
    const altri = [],
      teste = [];
    for (const o of scene.children)
      if (o !== root && !o.isLight && o.visible && !(persone && dentroSala(o.position.x, o.position.z))) {
        o.visible = false;
        altri.push(o);
      }
    if (persone)
      for (const c of personaggi)
        if (
          c.head &&
          !c.head.visible &&
          c.root.parent === scene &&
          dentroSala(c.root.position.x, c.root.position.z)
        ) {
          c.head.visible = true;
          teste.push(c.head);
        }
    try {
      fai();
    } finally {
      for (const o of altri) o.visible = true;
      for (const h of teste) h.visible = false;
    }
  }
  // una faccia della foto (come CubeCamera.update di three.js, che le fa tutte e sei insieme)
  function fotoFaccia(r, i) {
    const cam = cubo.camera;
    if (cam.coordinateSystem !== r.coordinateSystem) {
      cam.coordinateSystem = r.coordinateSystem;
      cam.updateCoordinateSystem();
    }
    cam.updateMatrixWorld(true);
    const prima = r.getRenderTarget(),
      faccia = r.getActiveCubeFace(),
      livello = r.getActiveMipmapLevel();
    r.setRenderTarget(cubo, i, 0);
    soloSala(() => r.render(scene, cam.children[i]));
    r.setRenderTarget(prima, faccia, livello);
  }
  // sotto la schermata di caricamento (luci.js, prepareLights, con le luci della sala poker e i pezzi nascosti in
  // vista): si preparano i programmi grafici per disegnare dentro la foto, che sono diversi da quelli dello schermo e
  // che la preparazione normale non fa. Senza, la prima foto li compilava tutti insieme entrando (0,5 s su un
  // computer, secondi sul telefono).
  root.userData.prepara = {
    room: 'Sala poker',
    // una prima foto intera sotto la schermata di caricamento, prima di preparare le sale: finché la foto non c'è i
    // materiali della sala non hanno riflessi e i loro programmi, arrivata la foto, andavano rifatti tutti entrando;
    // e intanto i pezzi della sala salgono sulla scheda video (il primo disegno dentro costava 0,1 s su un computer).
    // Fatta da fuori, con la luce della Lobby: entrando la prima volta si rifà giusta (costa poco).
    foto(r) {
      if (!pronto || !cubo) return;
      for (let i = 0; i < 6; i++) fotoFaccia(r, i);
      cubo.texture.needsPMREMUpdate = true;
    },
    // compileAsync(root, …, scene) conta due volte le luci della sala (prima da scene, poi da root: 12 invece di 6) e
    // preparava programmi che il disegno vero non usa mai (12 dicembre 2026 notte, un centinaio): per quell'attimo la
    // sala si stacca dalla scena, così le sue luci si contano solo da root e le altre (cielo) da scene
    compila(r) {
      if (!pronto || !cubo) return null;
      const prima = r.getRenderTarget(),
        faccia = r.getActiveCubeFace(),
        livello = r.getActiveMipmapLevel(),
        posto = scene.children.indexOf(root);
      r.setRenderTarget(cubo, 0, 0);
      if (posto >= 0) scene.children.splice(posto, 1);
      try {
        return r.compileAsync(root, cubo.camera.children[0], scene);
      } finally {
        if (posto >= 0) scene.children.splice(posto, 0, root);
        r.setRenderTarget(prima, faccia, livello);
      }
    }
  };

  // la luce del televisore acceso: a ogni «cambio di scena» (tra 0,4 e 2,6 s) un colore e una forza nuovi, quasi
  // sempre freddi (azzurro, bianco), ogni tanto caldi; spento si spegne piano
  function aggiornaTv(dt, acceso) {
    if (acceso && (tvCambio -= dt) <= 0) {
      tvCambio = 0.4 + Math.random() * 2.2;
      const caldo = Math.random() < 0.2;
      tvMeta.setHSL(caldo ? 0.08 : 0.55 + Math.random() * 0.1, caldo ? 0.5 : 0.35, 0.6 + Math.random() * 0.2);
      tvForza = 1.5 + Math.random() * 2.5;
    }
    const k = Math.min(1, dt * 8);
    tvLuce.color.lerp(tvMeta, k);
    tvLuce.intensity += ((acceso ? tvForza * (0.94 + 0.06 * Math.random()) : 0) - tvLuce.intensity) * k;
    if (tvLuce.intensity < 0.001) tvLuce.intensity = 0;
  }

  // ---------- applicare lo stato: colori e intensità delle luci, fuoco ----------
  const colore = c => new THREE.Color(COLORI[c]?.[1] || COLORI[0][1]);
  function applica() {
    const L = stato.lampadario,
      A = stato.applique;
    lampadario.color.copy(colore(L.c));
    lampadario.intensity = 24 * (L.i / 100);
    for (const l of applique) {
      l.color.copy(colore(A.c));
      l.intensity = 5 * (A.i / 100);
    }
    // lampadine, paralumi e strisce del bar: a intensità 0 spente del tutto (niente bagliore rimasto)
    const emette = (nome, c, i, forza) => {
      const m = mats.get(nome);
      if (!m) return;
      m.emissive.copy(colore(c));
      m.emissiveIntensity = i > 0 ? forza * (0.15 + 0.85 * (i / 100)) : 0;
      m.color.copy(colore(c)).multiplyScalar(i > 0 ? 0.3 + 0.7 * (i / 100) : 0.08);
    };
    emette('sp_luce_lampadario', L.c, L.i, 4);
    emette('sp_luce_applique', A.c, A.i, 3);
    emette('sp_luce_mensole', A.c, A.i, 3);
    // la luce del camino resta sempre una delle 6 luci della sala (fuoco.js la porta a forza 0 quando è spento): chi la
    // accende e spegne è luci.js per stanza. Prima qui si faceva «visible = stato.fuoco» a ogni stato ricevuto, e la luce
    // restava accesa anche da fuori: a porta aperta, con la sala in vista dalla sala giochi, le luci diventavano 23 (o
    // 17 su main) invece del tetto e ogni materiale in vista rifaceva il programma grafico, 10-14 s a cache fredda
    // (13 dicembre 2026, misurato coi DevTools: docs/prove-con-devtools.md)
    fuocoFx?.acceso(stato.fuoco);
    // la luce generale della Lobby (cielo e riflessi d'ambiente) dentro la sala segue le sue luci: tutto spento e
    // tende chiuse = buio totale (scelta del proprietario)
    buio = 0.55 * (L.i / 100) + 0.35 * (A.i / 100) + (stato.fuoco ? 0.12 : 0) + (stato.tende ? 0.08 : 0);
    pannello?.aggiorna();
  }
  function cambia(diff) {
    stato = { ...stato, ...diff };
    applica();
    manda(diff);
  }
  let coda = {},
    codaT = null;
  function manda(diff) {
    // i cursori mandano mentre si trascinano: al più un messaggio ogni 150 ms
    Object.assign(coda, diff);
    if (codaT) return;
    codaT = setTimeout(() => {
      codaT = null;
      app.salaPokerSend?.(coda);
      coda = {};
    }, 150);
  }

  // ---------- musica (Radio Swiss Jazz) e suono del caminetto ----------
  let radio = null,
    idStazione = null,
    nomeStazione = 'Radio Swiss Jazz',
    urlStazione = RADIO,
    crepitio = null,
    spegniFuoco = null,
    volume = Number(localStorage.getItem(VOLUME_KEY) ?? 35);
  if (!Number.isFinite(volume)) volume = 35;
  function suona(el, on, vol) {
    if (!on) {
      if (el && !el.paused) el.pause();
      return;
    }
    el.volume = Math.max(0, Math.min(1, vol));
    if (el.paused) el.play().catch(() => {});
  }
  // il crepitio gira con Web Audio e non con un <audio> in loop: quello a ogni giro si ferma un attimo e il taglio si
  // sente (segnalato dal proprietario). Il silenzio che l'mp3 ha in testa e in coda si salta (loopStart, loopEnd).
  function bordi(buf) {
    const d = buf.getChannelData(0);
    let a = 0,
      b = d.length - 1;
    while (a < b && Math.abs(d[a]) < 1e-3) a++;
    while (b > a && Math.abs(d[b]) < 1e-3) b--;
    return [a / buf.sampleRate, (b + 1) / buf.sampleRate];
  }
  function suonaFuoco(on, vol) {
    if (!on) {
      if (crepitio?.src) {
        crepitio.src.stop();
        crepitio.src.disconnect();
        crepitio.src = null;
      }
      return;
    }
    if (!crepitio) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(ctx.destination);
      const c = (crepitio = { ctx, gain, buffer: null, src: null, inizio: 0, fine: 0 });
      fetch(new URL('sounds/caminetto.mp3', import.meta.url).href)
        .then(r => r.arrayBuffer())
        .then(b => ctx.decodeAudioData(b))
        .then(buf => {
          c.buffer = buf;
          [c.inizio, c.fine] = bordi(buf);
        })
        .catch(() => {});
      // se la Lobby 3D smette di disegnare (chiusa, Lobby classica) nessuno chiama più update: il fuoco tace da solo
      spegniFuoco = setInterval(() => {
        if (c.src && performance.now() - c.ultimo > 1500) suonaFuoco(false); // 1,5 s: coi passi radi ripartiva da capo
      }, 500);
    }
    const c = crepitio;
    c.ultimo = performance.now();
    if (c.ctx.state === 'suspended') c.ctx.resume().catch(() => {});
    c.gain.gain.setTargetAtTime(Math.max(0, Math.min(1, vol)), c.ctx.currentTime, 0.08);
    if (c.buffer && !c.src) {
      const s = c.ctx.createBufferSource();
      s.buffer = c.buffer;
      s.loop = true;
      s.loopStart = c.inizio;
      s.loopEnd = c.fine;
      s.connect(c.gain);
      s.start(0, c.inizio);
      c.src = s;
    }
  }

  // ---------- suoni del bar (suoni-bar.js): più forti vicino a dove succedono ----------
  const suoniBar = creaSuoniBar();
  const ascolto = { x: 0, z: 0, ok: false };
  function suonoBar(nome, dove, giro) {
    const d = dove ? Math.hypot(dove.x - ascolto.x, dove.z - ascolto.z) : 0;
    const vol = ascolto.ok ? 0.9 * Math.pow(Math.max(0, 1 - d / 9), 1.3) : 0;
    if (giro === undefined) suoniBar.suona(nome, vol);
    else suoniBar.giro(nome, giro ? vol : 0);
  }

  // ---------- valori personali: volume della musica e del televisore, luci della città ----------
  // Restano sul telefono e anche sul server (messaggio sala-poker-pref, server/club/messaggi.js), così si ritrovano
  // dopo un riavvio o su un altro telefono (scelta del proprietario). All'inizio si chiedono al server.
  let prefOk = false,
    prefChiesto = 0,
    prefT = null;
  const personali = {
    leggi: () => ({
      musica: Math.round(volume),
      tv: Math.round(tv?.volume() ?? Number(localStorage.getItem('sala-poker-tv-volume') ?? 40)),
      citta: Math.round(forzaCitta.value * 100)
    }),
    metti(p, alServer = true) {
      if (Number.isFinite(p.musica)) {
        volume = p.musica;
        localStorage.setItem(VOLUME_KEY, String(volume));
      }
      if (Number.isFinite(p.tv)) {
        if (tv) tv.setVolume(p.tv);
        else localStorage.setItem('sala-poker-tv-volume', String(p.tv));
      }
      if (Number.isFinite(p.citta)) {
        forzaCitta.value = p.citta / 100;
        localStorage.setItem('sala-poker-citta', String(p.citta));
      }
      pannello?.aggiorna();
      if (!alServer) return;
      clearTimeout(prefT);
      prefT = setTimeout(() => app.salaPokerPref?.(personali.leggi()), 500);
    }
  };
  addEventListener('binottoland-sala-pref', e => {
    prefOk = true;
    personali.metti(e.detail || {}, false);
  });
  // valori base (scelti dall'amministratore col pannello dei valori base, sala-poker-base.js; salvati sul server)
  let baseSala = null,
    fxVisto = '',
    cittaVista = null;
  function impostazioniBase() {
    const b = baseSala;
    if (b) {
      stato = { ...stato, lampadario: b.lampadario, applique: b.applique, fuoco: b.fuoco };
      stato = { ...stato, musica: b.musica, tende: b.tende, volumeFuoco: b.volumeFuoco };
      applica();
      if (b.personali) personali.metti(b.personali);
      if (b.fx && Object.keys(b.fx).length) fuocoFx?.set(b.fx);
    }
    manda({ reset: true });
  }
  const pannelloBase = creaPannelloBase({
    stato: () => stato,
    cambia,
    personali,
    fuoco: () => fuocoFx,
    colori: COLORI,
    salva: base => app.salaPokerSend?.({ base })
  });

  // ---------- il pannello del tablet ----------
  let pannello = null;
  function apri() {
    if (document.pointerLockElement) document.exitPointerLock?.();
    // si rifà se cambia chi è amministratore (i dati dell'utente possono arrivare dopo)
    if (pannello && pannello.admin !== (app.me?.()?.security === true))
      pannello = (pannello.d.remove(), null);
    if (!pannello) pannello = creaPannello();
    pannello.aggiorna();
    pannello.d.showModal();
  }
  function creaPannello() {
    const d = document.createElement('dialog');
    d.className = 'sala-poker-tablet';
    d.style.cssText =
      'background:#111014;color:#eee3cc;border:1px solid #8a6d32;border-radius:14px;padding:16px 18px;width:min(92vw,420px);font:15px system-ui,sans-serif';
    const titolo = document.createElement('h3');
    titolo.textContent = 'Sala poker';
    titolo.style.cssText = 'margin:0 0 10px;color:#d9b45a;font-weight:600';
    d.append(titolo);
    // caminetto, tende, valori base: solo l'amministratore (scelta del proprietario); gli altri accendono o spengono la
    // musica, scelgono stazione e canale dai preferiti e regolano i propri volumi. Le luci (lampadario, applique, città)
    // stanno nel pannello delle luci (pannello-luci.js; 13 dicembre 2026, il proprietario: «toglilo dal tablet»)
    const admin = app.me?.()?.security === true;
    const righe = {};
    for (const [chiave, nome] of []) {
      const box = document.createElement('div');
      box.style.margin = '6px 0 12px';
      const lab = document.createElement('div');
      lab.textContent = nome;
      lab.style.marginBottom = '6px';
      const col = document.createElement('div');
      col.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap';
      const tasti = COLORI.map(([n, hex], c) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.title = n;
        b.setAttribute('aria-label', nome + ': ' + n);
        b.style.cssText = `width:34px;height:34px;border-radius:50%;background:${hex};border:2px solid #333;cursor:pointer`;
        b.onclick = () => cambia({ [chiave]: { c, i: stato[chiave].i } });
        col.append(b);
        return b;
      });
      const r = document.createElement('input');
      r.type = 'range';
      r.min = '0';
      r.max = '100';
      r.setAttribute('aria-label', nome + ': intensità');
      r.style.cssText = 'width:100%;margin-top:8px;accent-color:#d9b45a';
      r.oninput = () => cambia({ [chiave]: { c: stato[chiave].c, i: Number(r.value) } });
      box.append(lab, col, r);
      d.append(box);
      righe[chiave] = { tasti, r };
    }
    const fila = document.createElement('div');
    fila.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 10px';
    const tasto = (testo, fai) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = testo;
      b.style.cssText =
        'flex:1;min-width:120px;padding:10px;border-radius:10px;border:1px solid #8a6d32;background:#1d1a17;color:#eee3cc;cursor:pointer';
      b.onclick = fai;
      fila.append(b);
      return b;
    };
    const fuocoB = admin && tasto('', () => cambia({ fuoco: !stato.fuoco }));
    const tendeB = admin && tasto('', () => cambia({ tende: !stato.tende }));
    const musicaB = tasto('', () => cambia({ musica: !stato.musica }));
    // la stazione si sceglie dalla stessa lista della radio del bancone (radio.js), aperta sui preferiti della radio
    // (scelta del proprietario), ma resta quella della sala
    const stazioneB = tasto('', () => {
      d.close();
      window.binottolandClubRadio?.choose(
        id => {
          cambia(id ? { stazione: id, musica: true } : { musica: false });
          return true;
        },
        'Musica della sala poker',
        { preferiti: true }
      );
    });
    const portaB = tasto('', () => {
      const open = !secRoom.isOpen();
      secRoom.setOpen(open);
      app.secretDoorSend?.(open);
    });
    if (admin) {
      tasto('⟲ Impostazioni base', impostazioniBase);
      // il pannello dei valori base (sala-poker-base.js): l'amministratore li cambia quando vuole
      tasto('🛠 Valori base', () => {
        d.close();
        pannelloBase.apri();
      });
    }
    d.append(fila);
    // televisore: un canale tra i preferiti del cinema (uguale per tutti nella sala), o spento (mostra il quadro)
    const tl = document.createElement('div');
    tl.textContent = '📺 Televisore (canali preferiti del cinema)';
    const ts = document.createElement('select');
    ts.setAttribute('aria-label', 'Canale del televisore');
    ts.style.cssText =
      'width:100%;padding:8px;border-radius:8px;border:1px solid #8a6d32;background:#1d1a17;color:#eee3cc;margin:4px 0 6px';
    ts.onchange = () => {
      if (ts.value === '-2') return; // il canale di adesso, che non è più tra i preferiti
      const c = canaliTv()[Number(ts.value)];
      cambia({ tv: c ? { nome: c.nome, url: c.url } : null });
    };
    const tvl = document.createElement('div');
    tvl.textContent = 'Volume del televisore (solo per te)';
    const tvr = document.createElement('input');
    tvr.type = 'range';
    tvr.min = '0';
    tvr.max = '100';
    tvr.setAttribute('aria-label', 'Volume del televisore');
    tvr.style.cssText = 'width:100%;accent-color:#d9b45a;margin-bottom:8px';
    tvr.oninput = () => personali.metti({ tv: Number(tvr.value) });
    d.append(tl, ts, tvl, tvr);
    const vl = document.createElement('div');
    // intensità delle luci della città dietro le vetrate: la sceglie solo l'amministratore (gli altri vedono quella
    // dei valori base)
    const cl = document.createElement('div');
    cl.textContent = 'Luci della città (solo per te)';
    const cr = document.createElement('input');
    cr.type = 'range';
    cr.min = '0';
    cr.max = '300';
    cr.value = String(Math.round(forzaCitta.value * 100));
    cr.setAttribute('aria-label', 'Luci della città');
    cr.style.cssText = 'width:100%;accent-color:#7fa8ff;margin-bottom:8px';
    cr.oninput = () => personali.metti({ citta: Number(cr.value) });
    // (la città ora è nel pannello delle luci)
    // volume dello scoppiettio del caminetto: uguale per tutti, come la radio
    const fl = document.createElement('div');
    fl.textContent = 'Volume del caminetto (per tutti)';
    const fr = document.createElement('input');
    fr.type = 'range';
    fr.min = '0';
    fr.max = '100';
    fr.setAttribute('aria-label', 'Volume del caminetto');
    fr.style.cssText = 'width:100%;accent-color:#d9b45a;margin-bottom:8px';
    fr.oninput = () => cambia({ volumeFuoco: Number(fr.value) });
    if (admin) d.append(fl, fr);
    vl.textContent = 'Volume della musica (solo per te)';
    const vr = document.createElement('input');
    vr.type = 'range';
    vr.min = '0';
    vr.max = '100';
    vr.value = String(volume);
    vr.setAttribute('aria-label', 'Volume della musica');
    vr.style.cssText = 'width:100%;accent-color:#d9b45a';
    vr.oninput = () => personali.metti({ musica: Number(vr.value) });
    const chiudi = document.createElement('button');
    chiudi.type = 'button';
    chiudi.textContent = 'Chiudi';
    chiudi.style.cssText =
      'margin-top:12px;width:100%;padding:10px;border-radius:10px;border:0;background:#d9b45a;color:#111;font-weight:600;cursor:pointer';
    chiudi.onclick = () => d.close();
    d.append(vl, vr, chiudi);
    document.body.append(d);
    return {
      d,
      admin,
      aggiorna() {
        for (const k of Object.keys(righe)) {
          righe[k].r.value = String(stato[k].i);
          righe[k].tasti.forEach((b, c) => (b.style.borderColor = c === stato[k].c ? '#fff' : '#333'));
        }
        if (fuocoB) fuocoB.textContent = stato.fuoco ? '🔥 Spegni il caminetto' : '🔥 Accendi il caminetto';
        if (tendeB) tendeB.textContent = stato.tende ? '🪟 Chiudi le tende' : '🪟 Apri le tende';
        fr.value = String(stato.volumeFuoco);
        musicaB.textContent = stato.musica ? '🎷 Spegni la musica' : '🎷 Accendi la musica';
        stazioneB.textContent = '📻 ' + (nomeStazione || 'Scegli la stazione');
        const canali = canaliTv();
        ts.replaceChildren(
          new Option('Spento (si vede il quadro)', '-1'),
          ...canali.map((c, i) => new Option(c.nome, String(i)))
        );
        const i = stato.tv ? canali.findIndex(c => c.url === stato.tv.url) : -1;
        if (stato.tv && i < 0) ts.append(new Option(stato.tv.nome, '-2'));
        ts.value = stato.tv ? String(i < 0 ? -2 : i) : '-1';
        tvr.value = String(tv?.volume() ?? 40);
        vr.value = String(volume);
        cr.value = String(Math.round(forzaCitta.value * 100));
        portaB.textContent = secRoom.isOpen() ? '🚪 Chiudi la porta' : '🚪 Apri la porta';
      }
    };
  }

  // ---------- ogni passo ----------
  const dentro = p => p.z > SEC.wall && p.x > SEC.x0 && p.x < SEC.x1;
  function update(dt, pos, now) {
    const s = app.salaPoker?.();
    if (s && s.n !== statoN) {
      statoN = s.n;
      stato = {
        lampadario: s.lampadario,
        applique: s.applique,
        fuoco: s.fuoco,
        musica: s.musica,
        tende: s.tende !== false,
        volumeFuoco: Number.isInteger(s.volumeFuoco) ? s.volumeFuoco : 70,
        stazione: s.stazione || null,
        tv: s.tv || null
      };
      baseSala = s.base || null;
      applica();
    }
    // l'aspetto del fuoco: quello dei valori base (solo quando cambiano, così le prove del pannellino non si perdono)
    const fx = JSON.stringify(baseSala?.fx || {});
    if (fuocoFx && fx !== fxVisto) {
      fxVisto = fx;
      if (baseSala?.fx && Object.keys(baseSala.fx).length) fuocoFx.set(baseSala.fx);
    }
    // le luci della città le sceglie l'amministratore: gli altri seguono quelle base
    const citta = baseSala?.personali?.citta;
    if (Number.isFinite(citta) && citta !== cittaVista && app.me?.()?.security !== true) {
      cittaVista = citta;
      personali.metti({ citta }, false);
    }
    // i valori personali salvati sul server: si chiedono finché non arrivano (il collegamento può aprirsi dopo)
    if (!prefOk && performance.now() > prefChiesto) {
      prefChiesto = performance.now() + 4000;
      app.salaPokerPref?.({ get: true });
    }
    const qui = dentro(pos);
    // dentro: il resto della Lobby non si disegna; a porta aperta resta la sala giochi (stanza-chiusa.js)
    stanzaChiusa.passo(qui, (secRoom.aperta?.() || 0) > 0.02, performance.now());
    vestiSmoking(dentroSala); // dentro la sala tutti in smoking, fuori coi propri colori
    const seduto = qui && posti.some(p => Math.abs(pos.x - p.px) < 0.02 && Math.abs(pos.z - p.pz) < 0.02);
    if (seduto && !eraSeduto && document.pointerLockElement) document.exitPointerLock?.();
    eraSeduto = seduto;
    // il poker: a quale poltroncina del tavolo sono seduto (i primi 6 posti), o -1
    const poltroncina = qui
      ? posti.findIndex((p, k) => k < 6 && Math.abs(pos.x - p.px) < 0.02 && Math.abs(pos.z - p.pz) < 0.02)
      : -1;
    poker?.update(dt, poltroncina, qui);
    // luce generale della Lobby: dentro la sala segue le luci della sala (buio), fuori torna com'era
    if (!emisfero) {
      emisfero = scene.children.find(o => o.isHemisphereLight) || null;
      baseEmisfero = emisfero?.intensity || 0;
      baseCielo = emisfero?.color.clone();
      baseTerra = emisfero?.groundColor.clone();
      baseAmbiente = scene.environmentIntensity ?? 1;
    }
    // dentro: più bassa (il colore delle lampade si vede davvero) e tinta del colore di lampadario e applique
    const vuole = qui ? Math.min(1, buio) * 0.45 : 1;
    luceGenerale += (vuole - luceGenerale) * Math.min(1, dt * 3);
    if (Math.abs(vuole - luceGenerale) < 0.002) luceGenerale = vuole;
    tinta += ((qui ? 1 : 0) - tinta) * Math.min(1, dt * 3);
    scene.environmentIntensity = baseAmbiente * luceGenerale;
    if (emisfero) {
      emisfero.intensity = baseEmisfero * luceGenerale;
      const L = stato.lampadario,
        A = stato.applique,
        pesi = L.i + A.i || 1;
      coloreSala
        .copy(colore(L.c))
        .multiplyScalar(L.i / pesi)
        .add(colore(A.c).multiplyScalar(A.i / pesi));
      emisfero.color.copy(baseCielo).lerp(coloreSala, 0.85 * tinta);
      emisfero.groundColor.copy(baseTerra).lerp(coloreSala.multiplyScalar(0.35), 0.85 * tinta);
    }
    // tende: si chiudono allargandosi fino al centro della vetrata (in un paio di secondi)
    const chiuse = stato.tende ? 1 : TENDA_CHIUSA;
    for (const t of tende) {
      const d = chiuse - t.scale.x; // a velocità costante: si chiudono del tutto (senza la fessura in fondo)
      t.scale.x += Math.sign(d) * Math.min(Math.abs(d), dt * 1.1);
    }
    // la sala si disegna solo da dentro, o da fuori a porta aperta e vicino (risparmia il telefono)
    const vicino = Math.hypot(pos.x - SEC.x, pos.z - SEC.wall) < 9;
    root.visible = pronto && (qui || (vicino && (secRoom.aperta?.() || 0) > 0.02));
    tempo.value = now || 0;
    // il barman lavora anche quando la sala non si vede (il mio bicchiere arriva lo stesso); il suo tasto solo dentro
    // suoni del bar: dove sono io (coordinate della stanza), solo dentro la sala e coi suoni accesi (niente brusio di
    // gente: tolto dal proprietario)
    ascolto.x = pos.x - SP.x;
    ascolto.z = pos.z - SP.z;
    ascolto.ok = qui && soundAllowed() && !document.hidden;
    if (barman) {
      barman.mostraTasto(qui);
      barman.update(dt, now || 0, { pos: { x: ascolto.x, z: ascolto.z }, seduto, dentro: qui });
    }
    if (root.visible) fuocoFx?.update(now || 0, dt);
    riflessiVeri.aggiorna(dt, qui);
    tempoCitta.value = performance.now() / 1000;
    if (root.visible)
      luciCalcolate.aggiorna(
        { lampadario, applique: applique[0], fuoco: fuocoLuce, fuocoBase: FUOCO.luce, tv: tvLuce },
        dt
      );
    vetri.aggiorna(dt);
    // riflessi: la foto si rifà solo se la sala è cambiata dall'ultima, da dentro, quando tende e luci si sono fermate
    // (2,2 s dopo l'ultimo cambio, e dopo l'ingresso: il cielo della Lobby dentro si abbassa piano)
    if (cubo && pronto) {
      const k = chiaveFoto();
      if (k !== fotoChiave && k !== fotoVoluta) {
        fotoVoluta = k;
        cuboRender = 2.2;
      }
    }
    if (qui && cuboRender !== null) {
      cuboRender -= dt;
      if (cuboRender <= 0 && disegnatore) {
        cuboRender = null;
        cuboFaccia = 0;
        fotoChiave = fotoVoluta = chiaveFoto();
      }
    }
    if (qui && cuboFaccia !== null && disegnatore) {
      fotoFaccia(disegnatore, cuboFaccia);
      if (cuboFaccia < 5) cuboFaccia++;
      else {
        cuboFaccia = null;
        cubo.texture.needsPMREMUpdate = true; // la sfocatura una volta sola, a foto finita
      }
    }
    // la radio del bancone tace entrando e qui suona la musica della sala (se è accesa), come alla tenda del cinema
    const dentroQuanto = suoniDentro(pos.x, pos.z, secRoom.aperta?.() || 0);
    window.binottolandClubRadio?.setRoomGain?.(
      dentroQuanto >= 1 ? 0 : Math.cos((dentroQuanto * Math.PI) / 2)
    );
    // la stazione dello stato comune: si cerca il suo indirizzo (radio.js) e il lettore cambia stazione
    if (stato.stazione !== idStazione) {
      idStazione = stato.stazione;
      const id = idStazione;
      window.binottolandClubRadio
        ?.stazione?.(id)
        .then(s => {
          if (id !== idStazione || !s) return;
          nomeStazione = s.name;
          urlStazione = (s.urls || []).find(u => !/\.m3u8(\?|$)/i.test(u)) || s.urls?.[0] || RADIO;
          if (radio) radio.src = urlStazione;
          pannello?.aggiorna();
        })
        .catch(() => {});
    }
    const musicaOn = stato.musica && dentroQuanto > 0 && !document.hidden;
    if (musicaOn && !radio) {
      radio = new Audio();
      radio.preload = 'none';
      radio.src = urlStazione;
    }
    // televisore: il canale dello stato comune, solo dentro la sala
    tv?.update(stato.tv, qui, dentroQuanto, camera, disegnatore?.domElement.parentElement);
    aggiornaTv(dt, qui && tv?.acceso?.());
    if (radio) suona(radio, musicaOn, volumeDaCursore(volume) * Math.sin((dentroQuanto * Math.PI) / 2));
    if (radio && !musicaOn && radio.paused && dentroQuanto === 0) {
      radio.removeAttribute('src'); // fuori dalla sala lo streaming si chiude (niente dati sprecati)
      radio.load();
      radio = null;
    }
    // caminetto: scoppiettio vero, più forte vicino (solo dentro la sala e con i suoni accesi)
    const fc = w(CAMINO.x, CAMINO.z);
    const dist = Math.hypot(pos.x - fc.x, pos.z - fc.z);
    const fuocoOn = stato.fuoco && qui && soundAllowed() && !document.hidden;
    suonaFuoco(fuocoOn, (stato.volumeFuoco / 100) * Math.pow(Math.max(0, 1 - dist / 8), 1.6));
  }

  // nelle pagine di prova dell'anteprima (/_prova-…) la sala si guarda dalla console
  if (location.pathname.includes('/_prova'))
    window.salaPokerProva = { root, pezzi, mats, stato: () => stato };
  // per il pannello delle luci (pannello-luci.js): lampadario e applique (uguali per tutti, li cambia l'amministratore)
  // e le luci della città (le sue, che sono anche quelle base degli altri)
  const perPannelloLuci = {
    stato: () => stato,
    cambia,
    colori: COLORI,
    citta: () => Math.round(forzaCitta.value * 100),
    mettiCitta: v => personali.metti({ citta: v })
  };
  // la Lobby smette di disegnare (chiusa, un gioco aperto, app ridotta a icona): nessuno chiama più update, quindi musica,
  // televisore e caminetto si fermano da qui; al primo passo dopo il risveglio ripartono
  function taci() {
    if (radio) suona(radio, false);
    tv?.ferma();
    suonaFuoco(false);
  }
  allaFine(() => {
    taci();
    clearInterval(spegniFuoco);
    crepitio?.ctx.close();
    pannello?.d.remove();
  });
  return { update, taci, stato: () => stato, root, pannello: perPannelloLuci };
}
