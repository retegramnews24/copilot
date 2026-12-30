// Binotto GT, luci della scena (docs/binotto-gt.md, «GT più bella»). Ora del giorno, fari che illuminano la strada, luce
// rossa dietro in frenata, ombra vera dell'auto e riflessi presi dalla pista che scorre.
import * as THREE from 'three';
import { mettiAsfalto } from './asfalto.js?v=c3fe5b7c9d';
import { aspetto } from './modelli.js?v=631a5c6c17';

// cielo: colori dall'alto all'orizzonte; terra: quello che si riflette da sotto; basi: quanto restano accesi i cartelli e le
// colline, che non prendono luce
export const ORE = {
  giorno: {
    nome: 'Giorno',
    cielo: ['#4f8fd6', '#9cc7ee', '#dcebf8'],
    terra: '#59654d',
    nebbia: ['#b7d3ec', 250, 1100],
    sopra: ['#dcecff', '#5b7a45', 1.5],
    sole: ['#fff3dd', 1.7, [-300, 500, 200]],
    basi: 1,
    fari: 0
  },
  tramonto: {
    nome: 'Tramonto',
    cielo: ['#33457a', '#c9807a', '#ffc07a'],
    terra: '#3b3a38',
    nebbia: ['#d99a78', 180, 1000],
    sopra: ['#a9a4c8', '#4d4238', 0.95],
    sole: ['#ffab66', 2.3, [-420, 120, 180]],
    basi: 0.72,
    fari: 1
  },
  notte: {
    nome: 'Notte',
    cielo: ['#03050c', '#0a1122', '#1a2438'],
    terra: '#05070a',
    nebbia: ['#0b111d', 60, 900],
    sopra: ['#3d5078', '#10141a', 0.62],
    sole: ['#a9bfff', 0.4, [-250, 420, -160]],
    basi: 0.16,
    fari: 1
  }
};
export const LIVELLI = { basso: 'Basso', medio: 'Medio', alto: 'Alto' };
// quanti punti dello schermo si disegnano, al massimo, per ogni punto della pagina
export const NITIDO = { basso: 1.5, medio: 1.5, alto: 2 };

function tela(w, h, disegna) {
  const c = document.createElement('canvas');
  ((c.width = w), (c.height = h));
  disegna(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// il cielo tutto intorno; di notte con le stelle e la luna, che sta dalla parte della sua luce
function volta(O, stelle) {
  const t = tela(4096, 2048, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, O.cielo[0]);
    s.addColorStop(0.32, O.cielo[1]);
    s.addColorStop(0.5, O.cielo[2]);
    s.addColorStop(0.505, O.terra);
    s.addColorStop(1, O.terra);
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    const [x, y, z] = O.sole[2],
      // come three mette una foto tonda del cielo intorno alla scena
      cx = (Math.atan2(z, x) / (2 * Math.PI) + 0.5) * w,
      cy = (0.5 - Math.asin(y / Math.hypot(x, y, z)) / Math.PI) * h;
    if (stelle) {
      let seme = 5;
      const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 1500; i++) {
        const su = Math.acos(caso()) / Math.PI;
        g.fillStyle = `rgba(${200 + caso() * 55},${215 + caso() * 40},255,${0.2 + 0.8 * caso() ** 3})`;
        const q = caso() > 0.96 ? 2 : 1;
        g.fillRect(caso() * w, su * h * 0.97, q, q);
      }
    }
    // l'alone si disegna anche di là dal bordo: a destra e a sinistra la foto si ricongiunge
    for (const x of [cx - w, cx, cx + w]) astro(g, x, cy, w, h);
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
  function astro(g, cx, cy, w, h) {
    const a = g.createRadialGradient(cx, cy, 0, cx, cy, stelle ? 220 : 640);
    a.addColorStop(0, stelle ? 'rgba(170,195,255,0.35)' : 'rgba(255,226,170,0.9)');
    a.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = a;
    g.fillRect(0, 0, w, h * 0.5);
    g.fillStyle = stelle ? '#eef2ff' : '#fff6e0';
    g.beginPath();
    g.arc(cx, cy, stelle ? 16 : 24, 0, 7);
    g.fill();
  }
}
// la luce dei due fari sulla strada: due macchie allungate, sopra tagliate nette (gli abbaglianti no)
function fascio(alti) {
  return tela(1024, 1024, (g, w, h) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    const macchia = (x, y, rx, ry, a) => {
      g.save();
      g.translate(x * w, y * h);
      g.scale(rx * w, ry * h);
      const s = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      s.addColorStop(0, `rgba(236,243,255,${a})`);
      s.addColorStop(0.35, `rgba(225,236,255,${a * 0.5})`);
      s.addColorStop(0.7, `rgba(210,225,255,${a * 0.13})`);
      s.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = s;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    };
    for (const x of [0.44, 0.56]) {
      macchia(x, 0.525, 0.2, alti ? 0.09 : 0.06, 0.6);
      macchia(x, 0.585, 0.5, 0.13, 0.62);
    }
    macchia(0.5, 0.7, 0.5, 0.29, 0.75);
    if (alti) macchia(0.5, 0.49, 0.2, 0.12, 0.8);
    if (!alti) {
      g.globalCompositeOperation = 'multiply';
      const t = g.createLinearGradient(0, 0.46 * h, 0, 0.51 * h);
      t.addColorStop(0, '#0b0c0e');
      t.addColorStop(1, '#fff');
      g.fillStyle = t;
      g.fillRect(0, 0, w, h);
    }
  });
}

// I fari prendono la strada di striscio e i muretti in pieno: con la luce che serve all'asfalto un muretto bianco sarebbe
// una macchia. Quello che sta in piedi ne riceve quindi meno di quello che sta in piano (vale solo per queste luci).
const PEZZO = 'getSpotLightInfo( spotLight, geometryPosition, directLight );',
  FRENO_LUCE = `${PEZZO}
  directLight.color *= mix( 0.07, 1.0, pow2( dot( geometryNormal, normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) ) ) );`;
if (!THREE.ShaderChunk.lights_fragment_begin.includes(PEZZO))
  console.error('luci: three è cambiato, fari da rivedere');
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(PEZZO, FRENO_LUCE);

// Stop che pulsano mentre l'ABS lavora, come sulle auto da corsa vere: dice se in questo momento gli stop sono spenti.
// Finito l'ABS restano accesi fissi finché si frena
const PULSA = 4.5; // volte al secondo (9 era troppo veloce, proprietario)
export function absAttacca(auto, conAbs, adesso) {
  // in rettilineo la fisica non arriva a bloccare le ruote: la staccata forte (pedale quasi a fondo, da più di 60 km/h) si
  // riconosce dal pedale. In curva l'ABS entra davvero, anche con meno freno
  const forte = auto.freno > 0.85 && auto.u > 17,
    entra = auto.freno > 0.3 && auto.u > 4 && auto.ruote.some(w => w.molla < 0.95),
    lavora = conAbs && !auto.burnout && (forte || entra);
  if (lavora) {
    // si parte sempre da spenti: il primo colpo si vede subito
    if (!(auto.absFino > adesso)) auto.absDa = adesso;
    auto.absFino = adesso + 0.16;
  }
  return auto.absFino > adesso && auto.freno > 0.05 && ((adesso - auto.absDa) * PULSA) % 1 < 0.5;
}

// lampeggio dei fari: sei colpi
const COLPI = 6,
  COLPO = 0.22; // secondi, metà acceso e metà spento (0.17 era un po' troppo veloce, proprietario)

export function creaLuci(renderer) {
  let ora = 'giorno',
    livello = 'alto',
    accese = 0,
    lampiDa = -9,
    scena = null,
    cose = null; // le luci che ci sono già nella scena
  const cieli = {},
    ombre = { basso: 0, medio: 1024, alto: 2048 };
  // --- i fari: una luce sola che disegna due fasci. Sta più in alto dei fari veri: da 60 cm la strada lontana la
  // prenderebbe di striscio e resterebbe nera
  const bassi = fascio(false),
    alti = fascio(true),
    fari = new THREE.SpotLight('#eaf2ff', 0, 300, 0.72, 0.3, 1),
    rossa = new THREE.SpotLight('#ff1608', 0, 16, 1.5, 1, 1.3); // guarda indietro: non tinge l'auto stessa
  // il cruscotto acceso: da dentro, al buio, si vedono volante e plancia
  const quadro = new THREE.PointLight('#9fc4ff', 0, 1.6, 1.5);
  fari.map = bassi;
  fari.visible = rossa.visible = quadro.visible = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // --- riflessi: la scena vista dall'auto nelle sei direzioni, due per fotogramma, o una nei fotogrammi in cui si
  // disegna anche lo specchietto (così pesano uguale); finite le sei la vernice cambia
  const cubo = new THREE.WebGLCubeRenderTarget(192, { type: THREE.HalfFloatType, generateMipmaps: false }),
    occhio = new THREE.CubeCamera(0.4, 700, cubo),
    pmrem = new THREE.PMREMGenerator(renderer);
  occhio.coordinateSystem = renderer.coordinateSystem;
  occhio.updateCoordinateSystem();
  let filtrato = null,
    lato = 0,
    pieno = false;
  const fisso = {}; // riflessi fermi del livello medio, uno per ora
  function riflessiFermi() {
    return (fisso[ora] ??= pmrem.fromEquirectangular(
      (cieli[ora] ??= volta(ORE[ora], ora === 'notte'))
    ).texture);
  }
  function facce(gruppo, quante) {
    // le luci dell'auto si azzerano senza nasconderle: cambiarne il numero farebbe ricalcolare tutti i materiali
    const vista = gruppo?.visible,
      [f, q] = [fari.intensity, rossa.intensity];
    fari.intensity = rossa.intensity = 0;
    if (gruppo) gruppo.visible = false;
    let intero = false;
    const ombreSi = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    for (let k = 0; k < quante; k++) {
      renderer.setRenderTarget(cubo, lato);
      renderer.render(scena, occhio.children[lato]);
      lato = (lato + 1) % 6;
      if (!lato) intero = pieno = true;
    }
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = ombreSi;
    [fari.intensity, rossa.intensity] = [f, q];
    if (gruppo) gruppo.visible = vista;
    if (!intero) return;
    const nuovo = !filtrato;
    filtrato = pmrem.fromCubemap(cubo.texture, filtrato);
    if (nuovo) aspetto({ riflessi: filtrato.texture });
  }

  function applica() {
    if (!scena) return;
    const O = ORE[ora],
      vera = livello !== 'basso';
    // «basso» di giorno è la scena com'è sempre stata
    scena.background =
      ora === 'giorno' && !vera ? new THREE.Color(0x9cc7ee) : (cieli[ora] ??= volta(O, ora === 'notte'));
    scena.fog.color.set(O.nebbia[0]);
    [scena.fog.near, scena.fog.far] = O.nebbia.slice(1);
    const { sopra, sole } = cose;
    sopra.color.set(O.sopra[0]);
    // di giorno la luce che sale da terra resta quella della pista (nel deserto di Lusail non è verde)
    if (ora === 'giorno') sopra.groundColor.copy(cose.terra);
    else sopra.groundColor.set(O.sopra[1]);
    sopra.intensity = O.sopra[2];
    sole.color.set(O.sole[0]);
    sole.intensity = O.sole[1];
    sole.position.set(...O.sole[2]);
    renderer.shadowMap.enabled = vera;
    if (sole.castShadow !== vera || (vera && sole.shadow.mapSize.x !== ombre[livello])) {
      sole.castShadow = vera;
      sole.shadow.map?.dispose();
      sole.shadow.map = null;
      if (vera) {
        sole.shadow.mapSize.setScalar(ombre[livello]);
        const c = sole.shadow.camera;
        ((c.left = c.bottom = -7), (c.right = c.top = 7), (c.near = 5), (c.far = 90));
        c.updateProjectionMatrix();
        sole.shadow.bias = -0.0004;
        sole.shadow.normalBias = 0.02;
        sole.shadow.radius = 2.5;
      }
    }
    mettiAsfalto(scena, vera);
    scena.traverse(o => {
      if (!o.isMesh || cose.auto.has(o)) return;
      if (o.material.isMeshLambertMaterial || o.material === scena.userData.asfalto?.vero || o.userData.fuga)
        o.receiveShadow = vera;
      for (const m of [o.material].flat())
        if (m.isMeshBasicMaterial && !m.userData.fisso) {
          // tre numeri e non un THREE.Color: chi copia il materiale (l'ombra sotto l'auto, modelli.js) copia userData
          // passando da JSON, e un Color ne esce rotto (era il rettangolo nero dietro l'auto)
          m.userData.pieno ??= m.color.toArray();
          m.color.fromArray(m.userData.pieno).multiplyScalar(O.basi);
        }
    });
    const vecchio = filtrato;
    ((filtrato = null), (pieno = false), (lato = 0));
    aspetto({ livello, riflessi: vera ? riflessiFermi() : null });
    vecchio?.dispose(); // dopo: fino a qui la vernice lo stava usando
  }
  // il lampeggio adesso: 2 acceso, 0 spento, null se non si lampeggia
  function lampo() {
    const t = (performance.now() / 1000 - lampiDa) / COLPO;
    return t < COLPI ? (t % 1 < 0.5 ? 2 : 0) : null;
  }
  const luci = {
    get lampo() {
      return lampo();
    },
    lampeggia() {
      if (performance.now() / 1000 - lampiDa > COLPI * COLPO) lampiDa = performance.now() / 1000;
    },
    get ora() {
      return ora;
    },
    get livello() {
      return livello;
    },
    get accese() {
      return accese;
    },
    // la scena nuova di una pista; auto = i gruppi da non toccare
    monta(nuova, auto = []) {
      scena = nuova;
      cose = {
        sopra: scena.children.find(o => o.isHemisphereLight),
        sole: scena.children.find(o => o.isDirectionalLight),
        auto: new Set()
      };
      cose.terra = cose.sopra.groundColor.clone();
      for (const g of auto) g?.traverse(o => cose.auto.add(o));
      scena.add(cose.sole.target, fari, fari.target, rossa, rossa.target, quadro, occhio);
      applica();
    },
    smonta() {
      cose?.sole.shadow.map?.dispose();
      if (cose) cose.sole.shadow.map = null;
      for (const o of [fari, fari.target, rossa, rossa.target, quadro, occhio]) o.removeFromParent();
    },
    // i fari si accendono e si spengono da soli col buio
    metti(q) {
      if (q.ora) ((ora = q.ora), (accese = ORE[ora].fari));
      if (q.livello) livello = q.livello;
      applica();
    },
    cambiaFari: () => (accese = (accese + 1) % 3),
    // ogni fotogramma, prima di disegnare. fermi = i riflessi restano quelli di adesso (sullo schermo del cabinato);
    // quante = direzioni dei riflessi da rifare adesso
    aggiorna(auto, gruppo, dentro, fermi = false, quante = 2) {
      const s = Math.sin(auto.h),
        c = Math.cos(auto.h),
        y = auto.y || 0,
        sale = s * (auto.gx || 0) + c * (auto.gz || 0) - (auto.pitch || 0) * 0.7;
      fari.visible = rossa.visible = quadro.visible = accese > 0 || ora !== 'giorno';
      const fascioOra = lampo() ?? accese; // 0 spenti, 1 anabbaglianti, 2 abbaglianti
      if (!fascioOra) fari.intensity = 0;
      quadro.intensity = dentro && ora !== 'giorno' ? 0.09 : 0;
      quadro.position.set(auto.x + c * 0.3 + s * 0.05, y + 1.02, auto.z - s * 0.3 + c * 0.05);
      if (fascioOra) {
        fari.map = fascioOra === 2 ? alti : bassi;
        fari.intensity = fascioOra === 2 ? 2500 : 1900;
        fari.position.set(auto.x + s * 0.4, y + 3.3, auto.z + c * 0.4);
        fari.target.position.set(auto.x + s * 40, y + 2.2 + sale * 40, auto.z + c * 40);
        fari.target.updateMatrixWorld();
      }
      rossa.intensity = auto.frena && !auto.stopSpento ? 26 : accese ? 3 : 0;
      rossa.position.set(auto.x - s * 2.4, y + 0.75, auto.z - c * 2.4);
      rossa.target.position.set(auto.x - s * 6, y - 0.4, auto.z - c * 6);
      rossa.target.updateMatrixWorld();
      if (livello === 'basso') return;
      const d = ORE[ora].sole[2],
        k = 45 / Math.hypot(...d);
      cose.sole.target.position.set(auto.x, y, auto.z);
      cose.sole.position.set(auto.x + d[0] * k, y + d[1] * k, auto.z + d[2] * k);
      cose.sole.target.updateMatrixWorld();
      if (livello === 'alto' && !fermi && quante) {
        occhio.position.set(auto.x, y + 0.9, auto.z);
        occhio.updateMatrixWorld(true);
        facce(gruppo, quante);
      }
    }
  };
  return luci;
}
