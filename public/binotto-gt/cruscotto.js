// Binotto GT: lo schermo e le lucine del cambio della GT nuova, accesi coi valori veri (docs/binotto-gt.md, «Cruscotto
// vivo»). Nel modello lo schermo ha numeri finti in rilievo (blender/gt_nuova_build.py, «schermo largo»): qui si tolgono e
// al loro posto va una tela disegnata. I valori li prepara strumenti.js.
import * as THREE from 'three';
import { scriviDelta, scriviTempo } from './giro.js?v=0722dc43dd';
import { LUCINE } from './strumenti.js?v=310c19739c';

const NITIDA = 0.75, // la tela è un po' più piccola del disegno: va mandata alla scheda video 20 volte al secondo
  L = 1024,
  H = 475; // punti della tela: come lo schermo del modello, 25 × 11,6 cm
const POSTO = [0.325, 0.802, 0.436], // centro dello schermo nel modello
  PIEGA = Math.atan(0.2), // guarda un po' in su
  OGNI = 50; // millisecondi tra un disegno e l'altro
const FONDO = '#04060c',
  BIANCO = '#f4f6fa',
  GRIGIO = '#8d97a8',
  SPENTO = '#1b2230',
  VERDE = '#35d46a',
  GIALLO = '#ffc928',
  ROSSO = '#ff3b30',
  BLU = '#3aa0ff';
const COLORI = [VERDE, VERDE, VERDE, GIALLO, GIALLO, GIALLO, ROSSO, ROSSO, BLU, BLU];

function disegna(g, d) {
  const testo = (t, x, y, alto, colore = BIANCO, dove = 'left', largo) => {
    g.font = `700 ${alto}px system-ui, "Segoe UI", Roboto, Arial, sans-serif`;
    g.textAlign = dove;
    g.fillStyle = colore;
    g.fillText(t, x, y, largo);
  };
  const riquadro = (x, y, l, a, colore, pieno) => {
    g.beginPath();
    g.roundRect(x, y, l, a, 10);
    if (pieno) ((g.fillStyle = colore), g.fill());
    else ((g.strokeStyle = colore), (g.lineWidth = 3), g.stroke());
  };
  g.textBaseline = 'middle';
  g.fillStyle = FONDO;
  g.fillRect(0, 0, L, H);

  // in alto: i giri
  const cambia = d.lucine === LUCINE;
  riquadro(16, 14, L - 32, 44, SPENTO, true);
  if (d.quota > 0.02)
    riquadro(16, 14, (L - 32) * d.quota, 44, cambia ? ROSSO : d.lucine ? GIALLO : VERDE, true);
  for (let k = 1000; k < d.massimo; k += 1000) {
    const x = 16 + ((L - 32) * k) / d.massimo;
    g.fillStyle = FONDO;
    g.fillRect(x - 2, 14, 4, 44);
    testo(String(k / 1000), x, 76, 22, GRIGIO, 'center');
  }

  // al centro: la marcia
  riquadro(400, 98, 224, 262, cambia ? ROSSO : BLU, cambia);
  testo(d.marcia, 512, 226, 220, BIANCO, 'center');
  testo(d.giri + ' giri', 512, 336, 30, cambia ? BIANCO : GRIGIO, 'center');

  // a sinistra: velocità, gas e freno, e lo stato dell'auto
  testo(String(d.kmh), 270, 142, 108, BIANCO, 'right');
  testo('km/h', 284, 168, 32, GRIGIO);
  for (const [nome, quanto, colore, y] of [
    ['GAS', d.gas, VERDE, 200],
    ['FRENO', d.freno, ROSSO, 240]
  ]) {
    testo(nome, 24, y + 16, 26, GRIGIO);
    riquadro(136, y, 240, 30, SPENTO, true);
    if (quanto > 0.02) riquadro(136, y, 240 * Math.min(1, quanto), 30, colore, true);
  }

  // quello che il gioco non calcola ancora resta col trattino (strumenti.js)
  [
    ['OLIO', d.olio, '°', 0],
    ['ACQUA', d.acqua, '°', 0],
    ['BENZ', d.benzina, ' L', 0],
    ['BATT', d.batteria, ' V', 1]
  ].forEach(([nome, quanto, unita, cifre], i) => {
    const x = 16 + (i % 2) * 184,
      y = 284 + Math.floor(i / 2) * 42;
    riquadro(x, y, 176, 36, SPENTO, true);
    testo(nome, x + 10, y + 19, 24, GRIGIO);
    testo(quanto === null ? '–' : quanto.toFixed(cifre) + unita, x + 166, y + 19, 26, BIANCO, 'right');
  });

  // a destra: i tempi
  testo(d.giro ? 'GIRO ' + d.giro : 'GIRO –', 650, 112, 28, GRIGIO);
  testo(scriviTempo(d.tempo), 1004, 168, 66, d.buono ? BIANCO : ROSSO, 'right', 354);
  testo('ULTIMO', 650, 226, 28, GRIGIO);
  testo(scriviTempo(d.ultimo), 1004, 226, 42, BIANCO, 'right');
  testo('MIGLIORE', 650, 278, 28, GRIGIO);
  testo(scriviTempo(d.migliore), 1004, 278, 42, '#c98bff', 'right');
  if (!d.buono) testo('NON VALE PER IL RECORD', 1004, 332, 28, ROSSO, 'right', 354);
  else {
    testo(d.settore ? 'SETTORE ' + d.settore : 'SETTORE', 650, 332, 28, GRIGIO);
    if (d.delta === null) testo('–', 1004, 332, 42, GRIGIO, 'right');
    else testo(scriviDelta(d.delta), 1004, 332, 42, d.delta < 0 ? VERDE : ROSSO, 'right');
  }

  // sotto: aiuti e spie. Pieni quando lavorano, col bordo quando sono solo inseriti
  [
    ['TC ' + (d.trazione || 'NO'), d.trazione, d.trazione && d.trazioneLavora, GIALLO],
    [d.abs ? 'ABS' : 'ABS NO', d.abs, d.abs && d.absLavora, GIALLO],
    ['FRENI ' + d.freni.toFixed(0) + '%', true, false, GRIGIO],
    ['SCIA', d.scia, d.scia, BLU],
    [['LUCI', 'ANABB.', 'ABBAGL.'][d.luci] || 'LUCI', d.luci > 0, d.luci > 0, d.luci > 1 ? BLU : VERDE]
  ].forEach(([scritta, c, lavora, colore], i) => {
    const x = 16 + i * 200;
    riquadro(x, 388, 192, 68, c ? colore : SPENTO, lavora);
    testo(scritta, x + 96, 424, 32, lavora ? FONDO : c ? BIANCO : GRIGIO, 'center', 176);
  });
}

// Lo schermino a destra sulla plancia: è il Racelogic, il cronometro di bordo, non la telecamera dietro (richiesta del
// proprietario, 30 dicembre 2026). In grande il distacco dal giro migliore in questo punto della pista; finché non
// c'è, il tempo del giro.
const LR = 512,
  HR = 245,
  VETRO = [0.138, 0.066],
  POSTO_R = [-0.135, 0.862, 0.52], // nel modello: telaio((-.135, -.520, .862), (.30, 1, .12))
  GIRO_R = [-Math.atan(0.12 / Math.hypot(0.3, 1)), Math.atan2(0.3, -1), 0, 'YXZ'];
function disegnaRacelogic(g, d) {
  const testo = (t, x, y, alto, colore, dove, largo) => {
    g.font = `700 ${alto}px system-ui, "Segoe UI", Roboto, Arial, sans-serif`;
    g.textAlign = dove;
    g.fillStyle = colore;
    g.fillText(t, x, y, largo);
  };
  const delta = d.vivo ?? d.delta;
  g.textBaseline = 'middle';
  g.fillStyle = FONDO;
  g.fillRect(0, 0, LR, HR);
  g.fillStyle = '#c8102e';
  g.fillRect(0, 0, LR, 42);
  testo('RACELOGIC', 14, 23, 28, BIANCO, 'left');
  testo(d.giro ? 'GIRO ' + d.giro : 'GIRO –', LR - 14, 23, 26, BIANCO, 'right');
  if (delta === null) testo(scriviTempo(d.tempo), LR / 2, 112, 104, BIANCO, 'center', LR - 28);
  else {
    g.fillStyle = delta < 0 ? '#0f8f3c' : '#c22a22';
    g.fillRect(0, 48, LR, 122);
    const mostrato = Math.min(99.99, Math.abs(delta)).toFixed(2);
    testo((delta < 0 ? '−' : '+') + mostrato, LR / 2, 112, 116, BIANCO, 'center', LR - 28);
  }
  testo(delta === null ? 'ULTIMO' : 'TEMPO', 14, 190, 22, GRIGIO, 'left');
  testo(scriviTempo(delta === null ? d.ultimo : d.tempo), 14, 222, 38, BIANCO, 'left', 236);
  testo('MIGLIORE', LR - 14, 190, 22, GRIGIO, 'right');
  testo(scriviTempo(d.migliore), LR - 14, 222, 38, '#c98bff', 'right', 236);
}

// la forma delle spie senza i numeri e le lucine finte dello schermo: una volta sola per modello, coi punti in comune
const ripulite = new WeakMap();
function senzaFinti(forma, posto) {
  if (ripulite.has(forma)) return ripulite.get(forma);
  const p = forma.attributes.position,
    v = new THREE.Vector3(),
    alContrario = posto.clone().invert(),
    finto = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(alContrario);
    finto.push(Math.abs(v.x) < 0.127 && v.y > -0.06 && v.y < 0.071 && Math.abs(v.z) < 0.006);
  }
  const n = forma.index ? forma.index.count : p.count,
    dove = k => (forma.index ? forma.index.getX(k) : k),
    resta = [];
  for (let k = 0; k < n; k += 3) {
    const t = [dove(k), dove(k + 1), dove(k + 2)];
    if (!t.every(i => finto[i])) resta.push(...t);
  }
  const nuova = new THREE.BufferGeometry();
  for (const [nome, a] of Object.entries(forma.attributes)) nuova.setAttribute(nome, a);
  nuova.setIndex(resta);
  ripulite.set(forma, nuova);
  return nuova;
}

// spie: il pezzo del modello con schermi e tasti (di questa auto sola: la sua forma cambia)
export function creaCruscotto(spie) {
  const gruppo = new THREE.Group(),
    tela = document.createElement('canvas');
  tela.width = Math.round(L * NITIDA);
  tela.height = Math.round(H * NITIDA);
  const g = tela.getContext('2d'),
    immagine = new THREE.CanvasTexture(tela);
  g.scale(NITIDA, NITIDA);
  immagine.colorSpace = THREE.SRGBColorSpace;
  // acceso da solo anche di notte (fisso: luci.js non lo scurisce)
  const luce = altro => {
    const m = new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, ...altro });
    m.userData.fisso = true;
    return m;
  };
  const vetro = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.116), luce({ map: immagine })),
    punti = new THREE.InstancedMesh(new THREE.CircleGeometry(0.0038, 16), luce({}), LUCINE);
  const telaR = document.createElement('canvas');
  telaR.width = LR;
  telaR.height = HR;
  const gR = telaR.getContext('2d'),
    immagineR = new THREE.CanvasTexture(telaR);
  immagineR.colorSpace = THREE.SRGBColorSpace;
  const racelogic = new THREE.Mesh(new THREE.PlaneGeometry(...VETRO), luce({ map: immagineR }));
  racelogic.rotation.set(...GIRO_R);
  racelogic.position.set(...POSTO_R).add(new THREE.Vector3(0, 0, 0.0015).applyEuler(racelogic.rotation));
  gruppo.position.set(...POSTO);
  gruppo.rotation.set(-PIEGA, Math.PI, 0, 'YXZ'); // verso chi guida
  gruppo.updateMatrix();
  spie.geometry = senzaFinti(spie.geometry, gruppo.matrix);
  vetro.position.z = 0.0015;
  const m = new THREE.Matrix4(),
    acceso = COLORI.map(c => new THREE.Color(c)),
    spento = new THREE.Color('#0d1016');
  for (let i = 0; i < LUCINE; i++) {
    punti.setMatrixAt(i, m.makeTranslation((i - (LUCINE - 1) / 2) * 0.0135, 0.0655, 0.0015));
    punti.setColorAt(i, spento);
  }
  gruppo.add(vetro, punti);
  g.fillStyle = FONDO;
  g.fillRect(0, 0, L, H);

  let disegnato = -Infinity,
    volta = 0,
    prima = '';
  return {
    pezzi: [gruppo, racelogic],
    // ora: millisecondi. Le lucine seguono ogni fotogramma, lo schermo 20 volte al secondo
    mostra(d, ora) {
      // al momento di cambiare lampeggiano tutte
      const buio = d.lucine === LUCINE && ora % 120 > 70,
        quali = buio ? 0 : d.lucine;
      if (String(quali) !== prima) {
        prima = String(quali);
        for (let i = 0; i < LUCINE; i++) punti.setColorAt(i, i < quali ? acceso[i] : spento);
        punti.instanceColor.needsUpdate = true;
      }
      if (ora - disegnato < OGNI) return;
      disegnato = ora;
      disegna(g, d);
      immagine.needsUpdate = true;
      // il Racelogic una volta su due: 10 al secondo, come quello vero
      if (volta++ % 2) return;
      disegnaRacelogic(gR, d);
      immagineR.needsUpdate = true;
    },
    togli() {
      for (const o of [gruppo, racelogic]) o.removeFromParent();
      immagine.dispose();
      immagineR.dispose();
      for (const o of [vetro, punti, racelogic]) (o.geometry.dispose(), o.material.dispose());
      punti.dispose();
    }
  };
}
