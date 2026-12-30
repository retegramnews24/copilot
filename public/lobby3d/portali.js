// Porte come finestre (12 dicembre 2026 notte, misurato nell'anteprima con la Alta). three.js scarta solo quello che
// è fuori dall'inquadratura, non quello che sta dietro i muri: dall'atrio, guardando verso la sala giochi, disegnava
// 1.226 pezzi della sala giochi (1.458 disegni in tutto), anche se dalla porta se ne vede una striscia; dalla sala
// biliardo verso ovest 1.780 disegni. Qui ogni sala si vede solo attraverso la sua porta: un pezzo che sta tutto dentro
// una sala diversa da quella dove si trova la telecamera si disegna solo se cade nello spicchio che va dalla
// telecamera ai bordi della porta (e, da un'altra sala, anche della porta da cui si esce).
// Come stanza-chiusa.js non si tocca «visible» (il resto del codice lo usa per conto suo): i pezzi scartati passano
// al livello 3 di three.js, che la telecamera non guarda (livelli 1 = solo il livello 0; 8 = il livello 3). Si toccano
// solo i pezzi al livello 0 o già al 3: quelli che stanza-chiusa.js ha spostato al livello 1 restano suoi.
// Le zone sono un albero: le sale si aprono sull'atrio, la sala poker sulla sala giochi (porta segreta). Un pezzo si
// vede solo attraverso tutte le porte del percorso tra la telecamera e lui (12 dicembre 2026 notte: dalla sala poker,
// a porta segreta aperta, si disegnava tutta la sala giochi, 3.356 disegni a fotogramma e 35 fps su Telegram).
// Fuori dalle zone (corridoi della Zona e del Lunapark) o sulla soglia di una porta: tutto in vista.
import * as THREE from 'three';
import { DOOR, DOOR_H, H } from './costanti.js?v=92ebdb680b';
import { SEC } from './security-room.js?v=a498de6ad0';
import { ARCO } from './bowling-misure.js?v=7b46a3a3d0';
import { LUNA } from './lunapark-door.js?v=39fe36dbfb';
import { ZONE as ZONA_OP } from './corridor.js?v=d11fffe7f8';

export const LIVELLO_PORTALI = 8; // maschera dei pezzi scartati (livello 3)
const MARGINE = 0.25; // la porta un po' più grande: stipiti, spessore del muro, un fotogramma di ritardo
// zone: x0, x1, z0, z1; porta: sul piano x = piano (o z = piano), da a a b sull'altro asse, alta fino ad alto;
// padre: la zona su cui si apre la porta
const ATRIO = { nome: 'Lobby', x0: -7, x1: 7, z0: -6.15, z1: 6.15 };
const GIOCHI = {
  nome: 'Sala giochi',
  x0: -19.4,
  x1: -7,
  z0: -6.15,
  z1: 6.15,
  padre: ATRIO,
  porta: { asse: 'x', piano: -7, a: -DOOR, b: DOOR, alto: DOOR_H }
};
const BILIARDO = {
  nome: 'Sala biliardo',
  x0: 7,
  x1: 19.3,
  z0: -6.15,
  z1: 6.15,
  padre: ATRIO,
  porta: { asse: 'x', piano: 7, a: -DOOR, b: DOOR, alto: DOOR_H }
};
const ZONE = [
  ATRIO,
  GIOCHI,
  BILIARDO,
  {
    // sala bowling: si apre sul biliardo dalla porta ad arco. La zona è molto più larga della sala (lì intorno non
    // c'è altro): i pezzi di Blender sono uniti per materiale e grandi quanto la sala, e devono starci tutti dentro
    nome: 'Sala bowling',
    x0: 19.3,
    x1: 80,
    z0: -30,
    z1: 30,
    padre: BILIARDO,
    porta: { asse: 'x', piano: ARCO.x, a: ARCO.z - ARCO.mezza, b: ARCO.z + ARCO.mezza, alto: ARCO.alto }
  },
  {
    nome: 'Sala tavoli',
    x0: -7.4,
    x1: 7.4,
    z0: -18.6,
    z1: -6.15,
    padre: ATRIO,
    porta: { asse: 'z', piano: -6.15, a: -DOOR, b: DOOR, alto: DOOR_H }
  },
  {
    nome: 'Sala cinema',
    x0: -7.4,
    x1: 7.4,
    z0: 6.15,
    z1: 21,
    padre: ATRIO,
    porta: { asse: 'z', piano: 6.15, a: -1.65, b: 1.65, alto: DOOR_H }
  },
  // i due corridoi dietro la parete nord della sala giochi (19 dicembre 2026, giro 2 delle prestazioni): prima la
  // telecamera lì non stava in nessuna zona e si disegnava tutto (al ritorno dal Lunapark 2.168 disegni). Il vialetto
  // del Lunapark ha ai lati i cieli dipinti (fino a x -14,85 e -11,5), il corridoio della Zona muri di cemento: da lì la
  // Lobby si vede solo dalla porta. Le zone arrivano alla faccia della parete dalla parte della sala giochi
  {
    nome: 'Vialetto del Lunapark',
    x0: -14.85,
    x1: -11.5,
    // fino a 3,5 m oltre il fondo: tornando dal Lunapark la telecamera parte 4,6 m dietro il personaggio (fromLunapark)
    z0: LUNA.z1 - 3.5,
    z1: -6.15,
    padre: GIOCHI,
    porta: { asse: 'z', piano: -6.15, a: LUNA.x - LUNA.door, b: LUNA.x + LUNA.door, alto: LUNA.doorH }
  },
  {
    nome: 'Corridoio della Zona',
    x0: ZONA_OP.x - ZONA_OP.half - 0.4,
    x1: -14.85,
    z0: ZONA_OP.z1 - 3.5,
    z1: -6.15,
    padre: GIOCHI,
    porta: {
      asse: 'z',
      piano: -6.15,
      a: ZONA_OP.x - ZONA_OP.door,
      b: ZONA_OP.x + ZONA_OP.door,
      alto: ZONA_OP.doorH
    }
  },
  {
    // la porta segreta è alta quanto la parete (security-room.js)
    nome: 'Sala poker',
    x0: SEC.x0 - 0.3,
    x1: SEC.x1 + 0.3,
    z0: SEC.wall,
    z1: SEC.z1 + 0.4,
    padre: GIOCHI,
    porta: { asse: 'z', piano: SEC.wall, a: SEC.x - SEC.door, b: SEC.x + SEC.door, alto: H }
  }
];
const Y0 = -0.9; // il cinema scende di 60 cm
// le zone con la porta da attraversare per vedere dalla zona qui la zona z: si risale l'albero da tutte e due le parti
// fino alla zona comune (dall'atrio al biliardo: la sua porta; dalla sala poker all'atrio: porta segreta e porta della
// sala giochi)
function percorso(qui, z) {
  const catena = x => {
    const c = [];
    for (; x; x = x.padre) c.push(x);
    return c;
  };
  const a = catena(qui),
    b = catena(z);
  while (a.length && b.length && a.at(-1) === b.at(-1)) {
    a.pop();
    b.pop();
  }
  return [...a, ...b];
}

// la zona dove sta tutta una sfera (centro c, raggio r), o null
function zonaDi(c, r) {
  for (const z of ZONE)
    if (c.x - r >= z.x0 && c.x + r <= z.x1 && c.z - r >= z.z0 && c.z + r <= z.z1) return z;
  return null;
}
// la zona di un punto (la telecamera), o null; null anche sulla soglia di una porta
function zonaDelPunto(p) {
  for (const z of ZONE) {
    const d = z.porta;
    if (!d) continue;
    const lungo = d.asse === 'x' ? p.z : p.x,
      fuori = d.asse === 'x' ? p.x - d.piano : p.z - d.piano;
    // solo proprio sul piano della porta lo spicchio non si può fare (prima 0,45 m: nell'app la telecamera parte a
    // 38 cm dalla porta del cinema e lì non si scartava niente; più vicino lo spicchio è solo molto largo). Più in
    // alto della porta, a meno di 30 cm, la telecamera entra nel muro sopra la porta e vede di là: tutto in vista
    const soglia = p.y > d.alto ? 0.3 : 0.12;
    if (Math.abs(fuori) < soglia && lungo > d.a - 0.6 && lungo < d.b + 0.6) return null;
  }
  for (const z of ZONE) if (p.x >= z.x0 && p.x <= z.x1 && p.z >= z.z0 && p.z <= z.z1) return z;
  return null;
}

export function creaPortali(scene) {
  const pezzi = []; // { o, r: raggio nel mondo (con la scala), c: centro nella forma }
  let prossimo = 0,
    attivi = false;
  const centro = new THREE.Vector3();
  // i quattro piani dello spicchio telecamera → porta, per ogni zona con la porta (rifatti a ogni fotogramma)
  const spicchi = new Map(
    ZONE.filter(z => z.porta).map(z => [z, Array.from({ length: 4 }, () => new THREE.Plane())])
  );
  const A = new THREE.Vector3(),
    B = new THREE.Vector3(),
    M = new THREE.Vector3(),
    n = new THREE.Vector3(),
    u = new THREE.Vector3(),
    w = new THREE.Vector3();
  function angoli(d) {
    const a = d.a - MARGINE,
      b = d.b + MARGINE,
      Y1 = d.alto + MARGINE;
    return d.asse === 'x'
      ? [
          [d.piano, Y0, a],
          [d.piano, Y0, b],
          [d.piano, Y1, b],
          [d.piano, Y1, a]
        ]
      : [
          [a, Y0, d.piano],
          [b, Y0, d.piano],
          [b, Y1, d.piano],
          [a, Y1, d.piano]
        ];
  }
  function spicchio(z, cam) {
    const piani = spicchi.get(z),
      k = angoli(z.porta);
    M.set(0, 0, 0);
    for (const p of k) ((M.x += p[0] / 4), (M.y += p[1] / 4), (M.z += p[2] / 4));
    for (let i = 0; i < 4; i++) {
      A.fromArray(k[i]);
      B.fromArray(k[(i + 1) % 4]);
      n.crossVectors(u.subVectors(A, cam), w.subVectors(B, cam)).normalize();
      const piano = piani[i].setFromNormalAndCoplanarPoint(n, cam);
      if (piano.distanceToPoint(M) < 0) piano.negate();
    }
    return piani;
  }
  // dalla zona qui, per ogni altra zona: i piani di tutte le porte da attraversare per vederla
  const strade = new Map();
  function stradeDa(qui) {
    if (!strade.has(qui))
      strade.set(qui, new Map(ZONE.map(z => [z, percorso(qui, z).flatMap(zz => spicchi.get(zz))])));
    return strade.get(qui);
  }
  // l'elenco dei pezzi si rifà ogni 2 secondi (arrivano modelli, persone)
  // (i pezzi nascosti no, compresi quelli uniti in uno solo da unisci-sale.js: non si disegnano comunque. Se uno compare
  // dopo, fino al prossimo elenco resta in vista: mostraTutto lo ha appena rimesso al livello normale)
  function elenco() {
    pezzi.length = 0;
    scene.traverse(o => {
      if (!(o.isMesh || o.isLine || o.isPoints || o.isSprite) || o.frustumCulled === false || !o.visible)
        return;
      let s = null;
      if (o.isInstancedMesh) {
        if (!o.boundingSphere) o.computeBoundingSphere();
        s = o.boundingSphere;
      } else if (o.isSprite) s = { center: new THREE.Vector3(), radius: 0.75 };
      else if (o.geometry) {
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        s = o.geometry.boundingSphere;
      }
      if (!s || !Number.isFinite(s.radius)) return;
      // x, y, z: l'ultimo centro nel mondo, con la sua zona (si rifà solo se il pezzo si è spostato)
      const r = s.radius * o.matrixWorld.getMaxScaleOnAxis();
      pezzi.push({ o, c: s.center, r, x: NaN, y: NaN, z: NaN, zona: null });
    });
  }
  function mostraTutto() {
    if (!attivi) return;
    attivi = false;
    for (const { o } of pezzi) if (o.layers.mask === LIVELLO_PORTALI) o.layers.mask = 1;
  }
  // camera: la telecamera che sta per disegnare; spento: niente scarti (sala poker, prove)
  function passo(camera, spento = false, ora = performance.now()) {
    const cam = camera.getWorldPosition(A).clone();
    const qui = spento ? null : zonaDelPunto(cam);
    if (!qui) return mostraTutto();
    if (ora >= prossimo) {
      prossimo = ora + 2000;
      mostraTutto();
      elenco();
    }
    attivi = true;
    for (const z of spicchi.keys()) spicchio(z, cam);
    // (conti scritti per esteso, senza oggetti di mezzo: sono migliaia di pezzi a ogni fotogramma ed era il lavoro più
    // lungo della Lobby fuori dal disegno, 30 dicembre 2026; stessi risultati di prima)
    const strade = stradeDa(qui);
    for (let k = 0; k < pezzi.length; k++) {
      const p = pezzi[k],
        o = p.o,
        m = o.layers.mask;
      if (m !== 1 && m !== LIVELLO_PORTALI) continue;
      const e = o.matrixWorld.elements,
        c = p.c,
        x = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12],
        y = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13],
        z = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14];
      const dx = x - p.x,
        dy = y - p.y,
        dz = z - p.z;
      if (!(dx * dx + dy * dy + dz * dz <= 1e-4)) {
        p.x = x;
        p.y = y;
        p.z = z;
        centro.set(x, y, z);
        p.zona = zonaDi(centro, p.r);
      }
      // un'altra zona: attraverso tutte le porte del percorso (la sua, la mia, quelle in mezzo)
      const piani = p.zona && p.zona !== qui ? strade.get(p.zona) : null;
      let voluta = 1;
      if (piani)
        for (let i = 0; i < piani.length; i++) {
          const { normal: v, constant } = piani[i];
          if (v.x * x + v.y * y + v.z * z + constant < -p.r) {
            voluta = LIVELLO_PORTALI;
            break;
          }
        }
      if (m !== voluta) o.layers.mask = voluta;
    }
  }
  return {
    passo,
    mostraTutto,
    get scartati() {
      return pezzi.filter(p => p.o.layers.mask === LIVELLO_PORTALI).length;
    }
  };
}
