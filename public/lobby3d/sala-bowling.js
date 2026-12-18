// Sala bowling (docs/bowling.md): dietro il muro di fondo della sala biliardo, dalla porta ad arco a destra della
// rastrelliera. Otto piste di misura vera, divani e caricatori come nella foto del proprietario.
// Muri, pavimento, soffitto, urti e luci si fanno qui nel codice come nelle altre sale (la boiserie in lobby3d.js,
// trimWall); piste, divisori coi neon, caricatori, divani, schermi e faretti arrivano da Blender
// (blender/bowling_build.py, esporta() → models/bowling.glb: pezzi uniti per materiale, già al loro posto). Birilli e
// palle sono un pezzo solo ripetuto (a istanze): li muoverà il gioco. Schermi e muro LED sono disegnati qui.
import * as THREE from 'three';
import { nuovoCaricatore } from '../caricatore-3d.js?v=a3ec3054ef';
import { canvasTex, neonText, parquet } from './textures.js?v=0545bdbd8d';
import { H } from './costanti.js?v=ad27530f7e';
import { ARCO, BOWL, MURO_BOWLING, postiBirilli, postiPalle } from './bowling-misure.js?v=7b46a3a3d0';

// numeri a caso sempre uguali (il muro LED è lo stesso per tutti)
function caso(seme) {
  let a = seme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Muro LED come nella foto: trattini accesi di lunghezze diverse su fondo bordeaux scuro, a zone di colore (arancio,
// verde, azzurro, blu, rosa, rosso, giallo, verde, blu); sotto, il numero di ogni pista. Sarà lo schermo delle proiezioni.
function disegnoLed() {
  const COLONNE = 46,
    RIGHE = 20,
    PX = 40,
    PY = 20,
    larga = COLONNE * PX,
    alta = RIGHE * PY + 12;
  return canvasTex(larga, alta, g => {
    const r = caso(1812);
    g.fillStyle = '#1e0707';
    g.fillRect(0, 0, larga, alta);
    // la tinta cambia piano lungo lo schermo, a macchie
    const macchia = Array.from(
      { length: COLONNE },
      (_, c) => Math.sin(c * 0.31) * 0.05 + Math.sin(c * 0.11 + 1) * 0.07
    );
    for (let riga = 0; riga < RIGHE - 1; riga++)
      for (let c = 0; c < COLONNE; c++) {
        const acceso = r() > 0.56,
          lungo = 0.45 + r() * 0.65,
          chiaro = 0.25 + 0.75 * r() ** 1.6,
          tinta = (0.05 + (1.45 * c) / COLONNE + macchia[c] + (r() - 0.5) * 0.07) % 1;
        if (!acceso) continue;
        g.fillStyle = `hsl(${Math.round(((tinta + 1) % 1) * 360)},100%,${Math.round(34 + 34 * chiaro)}%)`;
        g.beginPath();
        g.roundRect(c * PX + 3, riga * PY + 5, Math.min(1, lungo) * PX - (lungo < 1 ? 6 : 0), PY * 0.5, 4);
        g.fill();
      }
    // i numeri delle piste, in basso
    g.fillStyle = '#ffffff';
    g.font = 'bold 22px Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    BOWL.piste.forEach((z, i) =>
      g.fillText(String(i + 1), ((z + BOWL.led.mezza) / (2 * BOWL.led.mezza)) * larga, alta - 16)
    );
  });
}

// schermo dei punti a riposo: a sinistra il riquadro col numero della pista, a destra il campo chiaro, sotto la barra
function disegnoPunti(n) {
  return canvasTex(512, 296, (g, w, h) => {
    g.fillStyle = '#e9eef6';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f6f9ff';
    g.fillRect(0, 0, 164, h - 30);
    g.fillStyle = '#9aa6bb';
    g.fillRect(164, 0, 2, h - 30);
    g.fillStyle = '#10307a';
    g.fillRect(0, h - 30, w, 30);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#4a5878';
    g.font = 'bold 22px Arial, sans-serif';
    g.fillText('PISTA', 82, 30);
    g.font = 'bold 150px Arial, sans-serif';
    g.fillText(String(n), 82, 150);
    g.font = '20px Arial, sans-serif';
    g.fillText('pista libera', 338, 133);
    g.fillStyle = '#ffffff';
    g.font = '15px Arial, sans-serif';
    g.textAlign = 'right';
    g.fillText('tocca il tablet per giocare', w - 14, h - 14);
  });
}

// tablet del caricatore: scuro, col numero grande e le scritte chiare
function disegnoTablet(n) {
  return canvasTex(320, 248, (g, w, h) => {
    g.fillStyle = '#142033';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#eaf2ff';
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.font = 'bold 120px Arial, sans-serif';
    g.fillText(String(n), 66, h / 2 + 22);
    g.font = '20px Arial, sans-serif';
    g.fillText('Benvenuti al', 210, 62);
    g.font = 'bold 24px Arial, sans-serif';
    g.fillText('BINOTTOLAND', 210, 94);
    g.font = '18px Arial, sans-serif';
    g.fillText('pista pronta', 210, 168);
  });
}

// legno a doghe lungo la pista: 8 doghe per immagine, con le giunte sfalsate
function doghe(chiaro, scuro, giunta) {
  const t = canvasTex(512, 256, (g, w, h) => {
    const r = caso(39);
    for (let d = 0; d < 8; d++) {
      const y = (d * h) / 8;
      g.fillStyle = d % 2 ? chiaro : scuro;
      g.fillRect(0, y, w, h / 8);
      // la vena del legno, lungo la doga (in Blender un rumore stirato sopra le doghe)
      for (let v = 0; v < 7; v++) {
        const yv = y + 2 + r() * (h / 8 - 4),
          onda = (r() - 0.5) * 5;
        g.strokeStyle = r() > 0.5 ? 'rgba(70,40,20,0.10)' : 'rgba(255,240,220,0.10)';
        g.lineWidth = 1 + r() * 1.5;
        g.beginPath();
        g.moveTo(0, yv);
        g.bezierCurveTo(w * 0.3, yv + onda, w * 0.7, yv - onda, w, yv);
        g.stroke();
      }
      g.fillStyle = giunta;
      g.fillRect(0, y, w, 1);
      g.fillRect(Math.floor(r() * w), y, 2, h / 8);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  // la mappa dei pezzi di Blender è in metri: un'immagine ogni 3,2 m di lunghezza, 39 doghe in una pista
  t.repeat.set(1 / 3.2, 39 / (8 * BOWL.larghezzaPista));
  t.anisotropy = 8;
  return t;
}

// Le palle sono di «marmo» a due colori come in Blender (bowling_build.py, palla_marmo): lì il disegno è fatto coi
// nodi (un rumore che mescola i due colori), e i nodi non entrano nel file del modello; qui lo stesso rumore lo fa il
// programma grafico della palla. Colori di Blender, dal piatto verso il cofano: la fila dalla parte della pista
// dispari (arancio, rossa, blu, azzurra, verde acqua) e quella della pari (verde, corallo, viola, azzurra, verde).
const ARANCIO = [1.0, 0.35, 0.02, 0.9, 0.12, 0.02],
  ROSSA = [0.85, 0.02, 0.05, 0.35, 0.0, 0.02],
  BLU = [0.05, 0.25, 1.0, 0.02, 0.05, 0.35],
  AZZURRA = [0.8, 0.88, 1.0, 0.08, 0.3, 0.9],
  ACQUA = [0.0, 0.6, 0.55, 0.0, 0.25, 0.3],
  VERDE = [0.25, 0.8, 0.05, 0.02, 0.35, 0.05],
  CORALLO = [1.0, 0.25, 0.1, 0.7, 0.05, 0.02],
  VIOLA = [0.55, 0.1, 0.9, 0.15, 0.02, 0.35];
const PALLE = [
  [ARANCIO, ROSSA, BLU, AZZURRA, ACQUA],
  [VERDE, CORALLO, VIOLA, AZZURRA, VERDE]
];
// il materiale delle palle: il primo colore è quello dell'istanza, il secondo e il «seme» (ogni palla ha le sue
// macchie) sono due valori in più per istanza; il rumore è calcolato sul punto della palla, come in Blender
function materialePalle() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.12, envMapIntensity: 1.6 });
  m.name = 'bowling_palla_marmo';
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec3 colore2;\nattribute float seme;\nvarying vec3 vColore2;\nvarying vec3 vMarmo;'
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvColore2 = colore2;\nvMarmo = position * 3.0 + vec3(seme * 7.3, seme * 3.1, seme * 5.7);'
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vColore2;
varying vec3 vMarmo;
float casoMarmo(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
float rumoreMarmo(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(casoMarmo(i), casoMarmo(i + vec3(1, 0, 0)), f.x),
        mix(casoMarmo(i + vec3(0, 1, 0)), casoMarmo(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(casoMarmo(i + vec3(0, 0, 1)), casoMarmo(i + vec3(1, 0, 1)), f.x),
        mix(casoMarmo(i + vec3(0, 1, 1)), casoMarmo(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
float ondeMarmo(vec3 p) {
  return (rumoreMarmo(p) + 0.5 * rumoreMarmo(p * 2.0) + 0.25 * rumoreMarmo(p * 4.0) + 0.125 * rumoreMarmo(p * 8.0)) / 1.875;
}`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
vec3 piega = vec3(rumoreMarmo(vMarmo + 11.0), rumoreMarmo(vMarmo + 23.0), rumoreMarmo(vMarmo + 37.0)) - 0.5;
diffuseColor.rgb = mix(vColor, vColore2, smoothstep(0.42, 0.58, ondeMarmo(vMarmo + 3.0 * piega)));`
      );
  };
  return m;
}

export function buildBowlingRoom(kit) {
  const { glow, plane, point, scene, solid, std, wallMeshes, wallX, wallZ } = kit;
  const { x0, xa, xf, xh, xfondo, lato, mezza } = BOWL;
  const lunga = xfondo - x0;

  // ---------- muri, pavimento e soffitto (materiali come la sala biliardo: scelta del proprietario) ----------
  const muro = std(MURO_BOWLING, 0.85);
  wallX(x0, xfondo + 0.3, -lato - 0.15, muro);
  wallX(x0, xfondo + 0.3, lato + 0.15, muro);
  wallZ(-lato - 0.3, lato + 0.3, xfondo + 0.15, muro);
  // il muro d'ingresso è quello di fondo del biliardo (atrio.js), più largo: i due pezzi che mancano
  wallZ(-lato - 0.3, -6.3, ARCO.x, muro);
  wallZ(6.3, lato + 0.3, ARCO.x, muro);
  // sopra la porta: il muro con l'arco (rettangolo meno il mezzo cerchio), spesso quanto il muro
  {
    const forma = new THREE.Shape();
    const base = ARCO.alto - ARCO.mezza;
    forma.moveTo(-ARCO.z - ARCO.mezza, base);
    forma.absarc(-ARCO.z, base, ARCO.mezza, Math.PI, 0, true);
    forma.lineTo(-ARCO.z + ARCO.mezza, H);
    forma.lineTo(-ARCO.z - ARCO.mezza, H);
    forma.closePath();
    const g = new THREE.ExtrudeGeometry(forma, { depth: 0.15, bevelEnabled: false, curveSegments: 24 });
    g.rotateY(Math.PI / 2);
    // due mezzi muri da 15 cm: verso il biliardo col suo rosso, verso il bowling col rosso della sala
    for (const [m, x] of [
      [std('#6e2a26', 0.85), ARCO.x - 0.15],
      [muro, ARCO.x]
    ]) {
      const sopra = new THREE.Mesh(g, m);
      sopra.position.set(x, 0, 0);
      sopra.name = 'muro_arco_bowling';
      scene.add(sopra);
      wallMeshes.push(sopra);
    }
  }
  // parquet dell'atrio nella zona dei divani e lungo i due lati delle piste (sotto le piste niente: ci sono loro)
  const legno = (w, d, x, z) => {
    const t = parquet();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(w / 4, d / 4);
    plane(
      w,
      d,
      new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, metalness: 0.05 }),
      x,
      0,
      z,
      0,
      -Math.PI / 2
    );
  };
  legno(xa - x0, 2 * lato, (x0 + xa) / 2, 0);
  legno(xfondo - xa, lato - mezza, (xa + xfondo) / 2, -(lato + mezza) / 2);
  legno(xfondo - xa, lato - mezza, (xa + xfondo) / 2, (lato + mezza) / 2);
  // sotto piste e canaline un fondo scuro: dalle fessure non si vede il vuoto
  plane(xfondo - xa, 2 * mezza, std('#050506', 1), (xa + xfondo) / 2, -0.12, 0, 0, -Math.PI / 2);
  // soffitto a pannelli da 60 cm con la fuga scura, come in Blender (_quadrotti): due pannelli per lato nell'immagine
  const pannelli = canvasTex(256, 256, (g, w) => {
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        g.fillStyle = (i + j) % 2 ? '#ffffff' : '#f2f0f1';
        g.fillRect((i * w) / 2, (j * w) / 2, w / 2, w / 2);
      }
    g.fillStyle = '#4a4648';
    for (const p of [0, w / 2]) {
      g.fillRect(p - 1, 0, 3, w);
      g.fillRect(0, p - 1, w, 3);
    }
    g.fillRect(w - 1, 0, 1, w);
    g.fillRect(0, w - 1, w, 1);
  });
  pannelli.wrapS = pannelli.wrapT = THREE.RepeatWrapping;
  pannelli.repeat.set(lunga / 1.2, (2 * lato) / 1.2);
  plane(
    lunga,
    2 * lato,
    new THREE.MeshStandardMaterial({ color: '#6a4458', map: pannelli, roughness: 1 }),
    x0 + lunga / 2,
    H,
    0,
    0,
    Math.PI / 2
  );

  // ---------- urti: oltre la linea di fallo non si cammina; divani, tavolini e caricatori ----------
  solid(xf, xfondo, -lato, lato);
  for (const z of BOWL.coppie) {
    const { davanti, dietro, lungo } = BOWL.divano;
    solid(xa - lungo, xa, z - dietro, z - davanti);
    solid(xa - lungo, xa, z + davanti, z + dietro);
    solid(BOWL.tavolino.x0, BOWL.tavolino.x1, z - BOWL.tavolino.mezza, z + BOWL.tavolino.mezza);
    solid(BOWL.caricatore.x0, BOWL.caricatore.x1, z - BOWL.caricatore.mezza, z + BOWL.caricatore.mezza);
  }

  // ---------- luci del gioco: tre, come le altre sale (ogni luce in più pesa su tutto quello che si disegna) ----------
  // Forti: la sala è lunga 31 m e larga 15, ogni luce ne copre un terzo (con 30 la sala restava quella della luce
  // d'ambiente e le combinazioni del pannello delle luci non si vedevano)
  point('#ff5fc0', 130, xf + 5, 3.0, 0, 20); // piste vicine: rosa
  point('#ff7a3a', 110, xh - 5, 3.0, 0, 20); // piste lontane e birilli: arancio
  point('#5a6cff', 70, xa - 1.5, 3.0, 0, 15); // divani e rincorsa: blu-viola

  // ---------- insegna sopra la porta, dai due lati ----------
  for (const [x, verso] of [
    [ARCO.x - 0.165, -Math.PI / 2],
    [ARCO.x + 0.165, Math.PI / 2]
  ])
    plane(
      1.7,
      0.42,
      new THREE.MeshBasicMaterial({
        map: neonText('BOWLING', '#ff5fa8', 1024, 256, 'bold 150px "Arial Black", Arial, sans-serif'),
        transparent: true,
        depthWrite: false,
        color: new THREE.Color(2, 2, 2)
      }),
      x,
      ARCO.alto + 0.34,
      ARCO.z,
      verso
    ).name = 'insegna_bowling';

  // ---------- muro LED in fondo ----------
  const led = plane(
    2 * BOWL.led.mezza,
    BOWL.led.y1 - BOWL.led.y0,
    new THREE.MeshBasicMaterial({ map: disegnoLed(), color: new THREE.Color(2.2, 2.2, 2.2) }),
    BOWL.led.x,
    (BOWL.led.y0 + BOWL.led.y1) / 2,
    0,
    -Math.PI / 2
  );
  led.name = 'muro_led_bowling';

  // ---------- i pezzi di Blender ----------
  const sala = { birilli: [], palle: null, schermi: new Map() };
  const tvSpenta = std('#020308', 0.15);
  const materiali = {
    // piste chiare e lucide, rincorsa satinata
    bowling_acero: () =>
      new THREE.MeshStandardMaterial({
        map: doghe('#d9b48a', '#cfa67a', '#8a6a4a'),
        color: '#ffd9c4',
        roughness: 0.1,
        envMapIntensity: 2
      }),
    bowling_rincorsa_chiara: () =>
      new THREE.MeshStandardMaterial({ map: doghe('#d6d2cf', '#cbc6c3', '#9a9591'), roughness: 0.35 }),
    bowling_legno_ritorno: () => std('#6b2f1b', 0.3),
    // divani blu pieno, non elettrico (col colore di Blender sotto le luci del gioco venivano accesi come un'insegna)
    bowling_divanetto_blu_notte: () => std('#0d2678', 0.5),
    bowling_segni: () => {
      const m = std('#1a1210', 0.4);
      // frecce, pallini e linea di fallo stanno a meno di un millimetro dalla pista: da lontano tremolavano
      m.polygonOffset = true;
      m.polygonOffsetFactor = -2;
      m.polygonOffsetUnits = -2;
      return m;
    },
    // neon lungo le piste (crema-arancio, uno blu) e i pannellini sotto, che prendono la loro luce
    bowling_tubo_luce: () => glow('#ffb884', 1.7),
    bowling_tubo_luce_blu: () => glow('#4f7dff', 1.9),
    bowling_pannello_tubo: () =>
      new THREE.MeshStandardMaterial({
        color: '#5a2a14',
        roughness: 0.4,
        emissive: '#ff5a20',
        emissiveIntensity: 0.3
      }),
    bowling_led_bianco: () => glow('#fff4e6', 1.5),
    bowling_luce_faretto: () => glow('#ffc890', 1.1)
  };
  nuovoCaricatore().load(new URL('models/bowling.glb', import.meta.url).href, g => {
    const modello = g.scene;
    modello.name = 'sala_bowling';
    const fatti = new Map();
    const pezzo = nome => modello.getObjectByName(nome);
    const forme = nome => {
      const o = pezzo(nome),
        lista = [];
      o?.traverse(m => m.isMesh && lista.push(m));
      o?.removeFromParent();
      return lista;
    };
    // birilli: 10 per pista, lo stesso pezzo ripetuto (corpo bianco e righe rosse: due materiali, due pezzi)
    const posti = BOWL.piste.flatMap(z => postiBirilli(z));
    const m4 = new THREE.Matrix4();
    for (const f of forme('birillo')) {
      const tutti = new THREE.InstancedMesh(f.geometry, f.material, posti.length);
      posti.forEach((p, i) => tutti.setMatrixAt(i, m4.makeTranslation(p[0], p[1], p[2])));
      tutti.name = 'birilli_bowling';
      tutti.userData.mobile = true; // li muove il gioco: niente pannello delle luci né luci calcolate
      sala.birilli.push(tutti);
      scene.add(tutti);
    }
    // palle: 10 per caricatore, a istanze, ognuna col suo colore
    const [palla] = forme('palla');
    if (palla) {
      const dove = BOWL.coppie.flatMap(z => postiPalle(z));
      const tutte = new THREE.InstancedMesh(palla.geometry, materialePalle(), dove.length);
      const tinta = new THREE.Color(),
        secondo = new Float32Array(dove.length * 3),
        seme = new Float32Array(dove.length);
      dove.forEach(({ lato, i, p }, k) => {
        const c = PALLE[lato < 0 ? 0 : 1][i];
        tutte.setMatrixAt(k, m4.makeTranslation(p[0], p[1], p[2]));
        tutte.setColorAt(k, tinta.setRGB(c[0], c[1], c[2]));
        secondo.set(c.slice(3), k * 3);
        seme[k] = k;
      });
      palla.geometry.setAttribute('colore2', new THREE.InstancedBufferAttribute(secondo, 3));
      palla.geometry.setAttribute('seme', new THREE.InstancedBufferAttribute(seme, 1));
      tutte.name = 'palle_bowling';
      tutte.userData.mobile = true;
      sala.palle = tutte;
      scene.add(tutte);
    }
    modello.traverse(o => {
      if (!o.isMesh) return;
      // schermi: il disegno lo fa il gioco (la mappa dei pezzi di Blender va da 0 a 1, con l'alto in alto)
      const s = /^schermo_(punti|tablet|tv)_(\d+)$/.exec(o.name);
      if (s) {
        const n = Number(s[2]);
        if (s[1] === 'tv') o.material = tvSpenta;
        else {
          const t = s[1] === 'punti' ? disegnoPunti(n) : disegnoTablet(n);
          t.flipY = false;
          o.material = new THREE.MeshBasicMaterial({ map: t });
          o.material.name = s[1] === 'punti' ? 'schermo_punti' : 'schermo_tablet';
          sala.schermi.set(o.name, t);
        }
        return;
      }
      const nome = o.material.name;
      // la cornice della porta si vede da tutte e due le sale: resta con le luci del gioco, fuori dal calcolo delle
      // luci del biliardo (se no dal lato del bowling veniva buia)
      if (nome === 'bowling_cornice_porta') o.userData.mobile = true;
      if (!fatti.has(nome)) {
        let m = materiali[nome]?.();
        // i materiali di Blender con la vernice arrivano «fisici»: per il gioco bastano quelli normali (un programma
        // grafico in meno per ognuno, e sul telefono pesano meno)
        if (!m && o.material.isMeshPhysicalMaterial)
          m = new THREE.MeshStandardMaterial({
            color: o.material.color,
            roughness: o.material.roughness,
            metalness: o.material.metalness
          });
        if (m) m.name = nome;
        fatti.set(nome, m || o.material);
      }
      o.material = fatti.get(nome);
    });
    scene.add(modello);
  });
  return sala;
}
