// Binotto GT: lo schermo e le lucine del cambio della GT nuova e delle hypercar, accesi coi valori veri
// (docs/binotto-gt.md, «Cruscotto vivo»). Nel modello lo schermo ha numeri finti in rilievo (blender/gt_nuova_build.py, «schermo largo»): qui si tolgono e
// al loro posto va una tela disegnata; nella Ferrari 499P lo schermo sta sul volante e gira con lui. I valori li prepara strumenti.js.
import * as THREE from 'three';
import { scriviDelta, scriviTempo } from './giro.js?v=0722dc43dd';
import { LUCINE } from './strumenti.js?v=f9d6e625d2';

const NITIDA = 0.75, // la tela è un po' più piccola del disegno: va mandata alla scheda video 20 volte al secondo
  L = 1024,
  H = 475; // punti della tela: come lo schermo del modello, 25 × 11,6 cm
const OGNI = 50; // millisecondi tra un disegno e l'altro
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
  HR_ALTO = 360; // quello della Ferrari è più alto: in fondo c'è anche la velocità
function disegnaRacelogic(g, d, alto) {
  const testo = (t, x, y, alto, colore, dove, largo) => {
    g.font = `700 ${alto}px system-ui, "Segoe UI", Roboto, Arial, sans-serif`;
    g.textAlign = dove;
    g.fillStyle = colore;
    g.fillText(t, x, y, largo);
  };
  const delta = d.vivo ?? d.delta;
  g.textBaseline = 'middle';
  g.fillStyle = FONDO;
  g.fillRect(0, 0, LR, alto);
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
  if (alto === HR) return;
  g.fillStyle = SPENTO;
  g.fillRect(0, 252, LR, alto - 252);
  testo(String(d.kmh), 200, 310, 84, BIANCO, 'right');
  testo('km/h', 212, 326, 30, GRIGIO, 'left');
  testo(d.settore ? 'SETTORE ' + d.settore : 'SETTORE', LR - 14, 280, 24, GRIGIO, 'right');
  if (d.delta === null) testo('–', LR - 14, 324, 44, GRIGIO, 'right');
  else testo(scriviDelta(d.delta), LR - 14, 324, 44, d.delta < 0 ? VERDE : ROSSO, 'right');
}

// Lo schermo sul volante della Ferrari 499P: 9,3 × 3,6 cm, quindi poche cose e grandi
const HV = 396;
function disegnaVolante(g, d) {
  const testo = (t, x, y, alto, colore = BIANCO, dove = 'center', largo) => {
    g.font = `700 ${alto}px system-ui, "Segoe UI", Roboto, Arial, sans-serif`;
    g.textAlign = dove;
    g.fillStyle = colore;
    g.fillText(t, x, y, largo);
  };
  const riquadro = (x, y, l, a, colore, pieno) => {
    g.beginPath();
    g.roundRect(x, y, l, a, 10);
    if (pieno) ((g.fillStyle = colore), g.fill());
    else ((g.strokeStyle = colore), (g.lineWidth = 4), g.stroke());
  };
  const cambia = d.lucine === LUCINE;
  g.textBaseline = 'middle';
  g.fillStyle = FONDO;
  g.fillRect(0, 0, L, HV);
  riquadro(12, 8, L - 24, 22, SPENTO, true);
  if (d.quota > 0.02)
    riquadro(12, 8, (L - 24) * d.quota, 22, cambia ? ROSSO : d.lucine ? GIALLO : VERDE, true);

  // al centro marcia e velocità
  if (cambia) riquadro(392, 42, 240, 176, ROSSO, true);
  testo(d.marcia, 512, 136, 190);
  testo(String(d.kmh), 548, 258, 72, BLU, 'right');
  testo('km/h', 558, 268, 28, GRIGIO, 'left');

  // ai lati i tempi
  const delta = d.vivo ?? d.delta;
  [
    ['ULTIMO', scriviTempo(d.ultimo), BIANCO, 12, 42],
    ['MIGLIORE', scriviTempo(d.migliore), '#c98bff', 12, 168],
    [d.giro ? 'GIRO ' + d.giro : 'GIRO –', scriviTempo(d.tempo), d.buono ? BIANCO : ROSSO, 652, 42],
    [
      'DISTACCO',
      delta === null ? '–' : scriviDelta(delta),
      delta === null ? GRIGIO : delta < 0 ? VERDE : ROSSO,
      652,
      168
    ]
  ].forEach(([nome, quanto, colore, x, y]) => {
    riquadro(x, y, 360, 116, SPENTO);
    testo(nome, x + 14, y + 24, 26, GRIGIO, 'left');
    testo(quanto, x + 346, y + 76, 66, colore, 'right', 332);
  });

  // sotto: aiuti e spie, come sulla GT
  [
    ['TC ' + (d.trazione || 'NO'), d.trazione, d.trazione && d.trazioneLavora, GIALLO],
    [d.abs ? 'ABS' : 'ABS NO', d.abs, d.abs && d.absLavora, GIALLO],
    ['FRENI ' + d.freni.toFixed(0) + '%', true, false, GRIGIO],
    ['SCIA', d.scia, d.scia, BLU],
    [['LUCI', 'ANABB.', 'ABBAGL.'][d.luci] || 'LUCI', d.luci > 0, d.luci > 0, d.luci > 1 ? BLU : VERDE]
  ].forEach(([scritta, c, lavora, colore], i) => {
    const x = 12 + i * 202;
    riquadro(x, 308, 192, 76, c ? colore : SPENTO, lavora);
    testo(scritta, x + 96, 348, 36, lavora ? FONDO : c ? BIANCO : GRIGIO, 'center', 176);
  });
}

// Lo schermo sul volante della Valkyrie, 10,6 × 6,5 cm: caselle ai lati, marcia al centro e una fila di spie sotto, come nel modello
const HA = 628,
  CASELLA = '#121a26';
const scrive = g => ({
  testo(t, x, y, alto, colore = BIANCO, dove = 'center', largo) {
    g.font = `700 ${alto}px system-ui, "Segoe UI", Roboto, Arial, sans-serif`;
    g.textAlign = dove;
    g.fillStyle = colore;
    g.fillText(t, x, y, largo);
  },
  casella(x, y, l, a, colore = CASELLA) {
    g.beginPath();
    g.roundRect(x, y, l, a, 9);
    g.fillStyle = colore;
    g.fill();
  }
});
const AZZURRO = '#45b8ff',
  VIOLA = '#c98bff';
// elettrico: la Toyota, che ha lo stesso schermo, al posto di settore e freni mostra il giro e il motore elettrico
function disegnaAston(g, d, elettrico = false) {
  const { testo, casella } = scrive(g),
    cambia = d.lucine === LUCINE,
    delta = d.vivo ?? d.delta;
  g.textBaseline = 'middle';
  g.fillStyle = FONDO;
  g.fillRect(0, 0, L, HA);
  [
    [d.giro ? 'GIRO ' + d.giro : 'GIRO', scriviTempo(d.tempo), d.buono ? BIANCO : ROSSO],
    ['MIGLIORE', scriviTempo(d.migliore), VIOLA],
    ['ULTIMO', scriviTempo(d.ultimo), GIALLO],
    [
      'DISTACCO',
      delta === null ? '–' : scriviDelta(delta),
      delta === null ? GRIGIO : delta < 0 ? VERDE : ROSSO
    ],
    elettrico
      ? ['GIRI', String(d.giri), BIANCO]
      : ['SETTORE', d.settore ? String(d.settore) : '–', BIANCO],
    elettrico
      ? [
          'ELETTRICO',
          ['RICARICA', '–', 'SPINGE'][d.elettrico + 1],
          [VERDE, GRIGIO, AZZURRO][d.elettrico + 1]
        ]
      : ['FRENI', d.freni.toFixed(0) + ' %', GIALLO]
  ].forEach(([nome, quanto, colore], i) => {
    const x = i < 3 ? 8 : 668,
      y = 12 + (i % 3) * 146;
    casella(x, y, 348, 134);
    testo(nome, x + 16, y + 26, 26, GRIGIO, 'left');
    testo(quanto, x + 174, y + 84, 62, colore, 'center', 320);
  });
  if (cambia) casella(372, 12, 280, 256, ROSSO);
  testo(d.marcia, 512, 148, 250);
  testo(String(d.kmh), 512, 334, 92, AZZURRO);
  testo('km/h', 512, 400, 30, GRIGIO);
  [
    ['TC', d.trazione ? String(d.trazione) : 'NO', d.trazione && d.trazioneLavora, AZZURRO],
    ['ABS', d.abs ? 'SÌ' : 'NO', d.abs && d.absLavora, GIALLO],
    ['GAS', Math.round(d.gas * 100), false, VERDE],
    elettrico
      ? ['FRENI', d.freni.toFixed(0), false, GIALLO]
      : ['FRENO', Math.round(d.freno * 100), false, ROSSO],
    ['SCIA', d.scia ? 'SÌ' : '–', d.scia, AZZURRO],
    ['LUCI', ['NO', 'ANAB', 'ABB'][d.luci] || 'NO', d.luci > 1, d.luci ? VERDE : BIANCO]
  ].forEach(([nome, quanto, lavora, colore], i) => {
    const x = 8 + i * 170;
    casella(x, 470, 158, 146, lavora ? colore : CASELLA);
    testo(nome, x + 79, 498, 25, lavora ? FONDO : GRIGIO);
    testo(quanto, x + 79, 562, 58, lavora ? FONDO : colore, 'center', 144);
  });
}
// il suo Racelogic, 14 × 8,4 cm: tempo del giro e distacco in grande, sotto le tre caselle e i settori
const HT = 307;
function disegnaTempi(g, d) {
  const { testo, casella } = scrive(g),
    delta = d.vivo ?? d.delta;
  g.textBaseline = 'middle';
  g.fillStyle = FONDO;
  g.fillRect(0, 0, LR, HT);
  casella(4, 4, LR - 8, 36, '#35b6f2');
  testo('RACELOGIC', 14, 23, 25, FONDO, 'left');
  testo(d.giro ? 'GIRO ' + d.giro : 'GPS', LR - 14, 23, 22, FONDO, 'right');
  testo('TEMPO', 14, 58, 17, GRIGIO, 'left');
  testo(scriviTempo(d.tempo), 168, 108, 74, d.buono ? BIANCO : ROSSO, 'center', 306);
  testo('DISTACCO', 420, 58, 17, GRIGIO);
  casella(338, 72, 166, 70, delta === null ? CASELLA : delta < 0 ? VERDE : ROSSO);
  testo(
    delta === null ? '–' : (delta < 0 ? '−' : '+') + Math.min(99.99, Math.abs(delta)).toFixed(2),
    421,
    109,
    50,
    delta === null ? GRIGIO : FONDO,
    'center',
    154
  );
  [
    ['ULTIMO', scriviTempo(d.ultimo), BIANCO],
    ['MIGLIORE', scriviTempo(d.migliore), VIOLA],
    ['KM/H', String(d.kmh), AZZURRO]
  ].forEach(([nome, quanto, colore], i) => {
    const x = 4 + i * 170;
    casella(x, 152, 164, 74);
    testo(nome, x + 82, 167, 16, GRIGIO);
    testo(quanto, x + 82, 200, 40, colore, 'center', 150);
  });
  for (let i = 1; i <= 3; i++) {
    const qui = d.settore === i;
    casella(4 + (i - 1) * 170, 236, 164, 64, qui ? AZZURRO : CASELLA);
    testo('SETTORE ' + i, 86 + (i - 1) * 170, 269, 25, qui ? FONDO : GRIGIO);
  }
}

// dove stanno schermi e lucine in ogni auto, nelle misure del suo modello. sulVolante: il posto è quello rispetto al perno
// Il radar della Toyota, a destra dello specchietto, 9,6 × 5,6 cm: la corsia dietro di noi; chi si avvicina scende e si ingrandisce;
// verde se è lontano, giallo e poi rosso da vicino, coi secondi che ci separano
const HP = 299;
function disegnaRadar(g, d) {
  const { testo } = scrive(g),
    primo = d.dietro[0],
    colore = m => (m < 12 ? ROSSO : m < 30 ? GIALLO : VERDE),
    X = (lato, y) => LR / 2 + lato * (10 + (y / HP) * 24);
  g.textBaseline = 'middle';
  g.fillStyle = FONDO;
  g.fillRect(0, 0, LR, HP);
  g.strokeStyle = '#39465c';
  g.lineWidth = 4;
  for (const lato of [-5.4, -1.8, 1.8, 5.4]) {
    g.beginPath();
    g.moveTo(X(lato, 50), 50);
    g.lineTo(X(lato, HP), HP);
    g.stroke();
  }
  testo('RADAR', 12, 22, 24, GRIGIO, 'left');
  // dalla più lontana, così la più vicina resta sopra
  for (const a of [...d.dietro].reverse()) {
    const q = 1 - a.metri / 60, // lontana in alto, piccola; vicina in basso, grande
      y = 62 + q * (HP - 104),
      x = X(a.lato, y),
      r = 10 + q * 22;
    g.fillStyle = colore(a.metri);
    g.beginPath();
    for (const [i, [u, v]] of [[-1, 0.8], [0, -0.3], [1, 0.8], [1, 0.1], [0, -1], [-1, 0.1]].entries())
      g[i ? 'lineTo' : 'moveTo'](x + u * r, y + v * r);
    g.fill();
  }
  if (!primo) return testo('LIBERO', LR - 12, 22, 24, VERDE, 'right');
  testo(
    primo.secondi === null ? primo.metri.toFixed(0) + ' m' : primo.secondi.toFixed(1) + ' s',
    LR - 12,
    34,
    54,
    colore(primo.metri),
    'right'
  );
}

const CRUSCOTTI = {
  gt: {
    posto: [0.325, 0.802, 0.436],
    piega: Math.atan(0.2), // guarda un po' in su
    vetro: [0.25, 0.116],
    alto: H,
    disegna,
    luci: { quante: LUCINE, passo: 0.0135, alte: 0.0655, raggio: 0.0038 },
    racelogic: {
      posto: [-0.135, 0.862, 0.52], // nel modello: telaio((-.135, -.520, .862), (.30, 1, .12))
      giro: [-Math.atan(0.12 / Math.hypot(0.3, 1)), Math.atan2(0.3, -1), 0, 'YXZ'],
      vetro: [0.138, 0.066],
      alto: HR
    },
    finti: true // numeri in rilievo nel modello, da togliere
  },
  // misure da ferrari_499p_build.py: volante_schermo, volante_led e schermo_vetro
  f499: {
    sulVolante: true,
    posto: [0, 0.034, 0],
    fermo: [0.145, 0.675, 0.7], // nella vista cruscotto, senza volante: misure dell'auto
    ingrandito: 1.7, // solo lì: quello vero è piccolo (richiesta del proprietario, 2 gennaio 2027)
    piega: Math.atan(0.1),
    vetro: [0.0933, 0.0362],
    alto: HV,
    disegna: disegnaVolante,
    luci: { quante: 14, passo: 0.0056, alte: 0.0287, raggio: 0.0018 },
    racelogic: {
      posto: [-0.2796, 0.68, 0.7375],
      giro: [0, Math.atan2(0.429, -0.595), 0, 'YXZ'],
      vetro: [0.1368, 0.096],
      alto: HR_ALTO
    }
  },
  // misure da valkyrie_interni.py (volante_schermo, volante_luci, tempi_vetro); il file del gioco è 0,248 m più avanti
  valkyrie: {
    sulVolante: true,
    posto: [0, 0.0009, -0.0048],
    fermo: [0.205, 0.69, 0.9],
    piega: Math.PI / 10,
    vetro: [0.106, 0.065],
    alto: HA,
    disegna: disegnaAston,
    luci: { quante: 10, passo: 0.011, alte: 0.066, raggio: 0.0021, arco: 0.9 },
    racelogic: {
      posto: [-0.118, 0.768, 1.06],
      giro: [-Math.atan2(0.072, 0.7909), Math.atan2(0.323, -0.722), 0, 'YXZ'],
      vetro: [0.14, 0.084],
      alto: HT,
      disegna: disegnaTempi
    },
    numeri: true // numeri finti in pezzi a parte, da togliere (resta la barra dorata di fianco al Racelogic)
  },
  // misure da toyota_interni.py (volante_vetro, volante_luci, tempi_vetro, radar_vetro); nel gioco 0,2055 m più avanti e 0,033 più in basso
  toyota: {
    sulVolante: true,
    posto: [0, 0.0462, -0.0062],
    fermo: [0.167, 0.715, 0.64],
    piega: 0, // il volante è dritto
    vetro: [0.109, 0.0656],
    alto: HA,
    disegna: (g, d) => disegnaAston(g, d, true),
    luci: { quante: 15, passo: 0.0062, alte: 0.043, raggio: 0.0021, arco: 0.4 },
    racelogic: {
      posto: [0.182, 0.885, 0.7655],
      giro: [Math.atan2(0.048, 0.5802), Math.atan2(-0.016, -0.58), 0, 'YXZ'], // verso gli occhi
      vetro: [0.1204, 0.0722],
      alto: HT,
      disegna: disegnaTempi
    },
    radar: {
      posto: [-0.214, 0.893, 0.7715],
      giro: [Math.atan2(0.056, 0.698), Math.atan2(0.38, -0.586), 0, 'YXZ'],
      vetro: [0.096, 0.056],
      alto: HP,
      disegna: disegnaRadar
    },
    numeri: 'tutti'
  },
  // misure da genesis_interni.py (volante_vetro, volante_luci, tempi_vetro, radar_vetro); nel gioco 0,1937 m più avanti
  genesis: {
    sulVolante: true,
    posto: [0, 0.0519, -0.0202],
    fermo: [0.1688, 0.672, 0.75],
    piega: 0, // il volante è dritto
    vetro: [0.099, 0.06],
    alto: HA,
    disegna: (g, d) => disegnaAston(g, d, true),
    luci: { quante: 10, passo: 0.011, alte: 0.0489, raggio: 0.0021, arco: 2.08 },
    racelogic: {
      posto: [0.1688, 0.703, 0.9337],
      giro: [-Math.atan2(0.127, 0.64), Math.PI, 0, 'YXZ'], // verso gli occhi
      vetro: [0.0924, 0.0554],
      alto: HT,
      disegna: disegnaTempi
    },
    radar: {
      posto: [-0.3181, 0.708, 0.8107],
      giro: [0, Math.atan2(0.5571, -0.8305), 0, 'YXZ'],
      vetro: [0.0964, 0.055],
      alto: HP,
      disegna: disegnaRadar
    },
    numeri: 'tutti'
  }
};

const nelloSchermo = v => Math.abs(v.x) < 0.127 && v.y > -0.06 && v.y < 0.071 && Math.abs(v.z) < 0.006;
// la forma delle spie senza i numeri e le lucine finte dello schermo: una volta sola per modello, coi punti in comune
const ripulite = new WeakMap();
function senzaFinti(forma, posto, via = nelloSchermo) {
  if (ripulite.has(forma)) return ripulite.get(forma);
  const p = forma.attributes.position,
    v = new THREE.Vector3(),
    alContrario = posto.clone().invert(),
    finto = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(alContrario);
    finto.push(via(v));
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

// Dove si vedono, in punti dello schermo (largo × alto), il cronometro in alto e il bordo del radar accanto: lì in mezzo c'è lo
// specchio dell'auto. Solo la Toyota li ha così in alto; per le altre null. occhio: la telecamera, nelle misure dell'auto
export function cronometroInAlto(chi, occhio, campo, largo, alto) {
  const C = CRUSCOTTI[chi];
  if (!C?.radar) return null;
  const camera = new THREE.PerspectiveCamera(campo, largo / alto, 0.01, 100);
  camera.position.copy(occhio);
  camera.lookAt(occhio.x, occhio.y - 1.2, occhio.z + 20); // come muoviCamera in gioco.js
  camera.updateMatrixWorld();
  // la cassa è un po' più grande del vetro
  const bordi = ({ posto, giro, vetro }) => {
    const gira = new THREE.Euler(...giro),
      punti = [-1, 1].flatMap(u =>
        [-1, 1].map(v => {
          const p = new THREE.Vector3(u * (vetro[0] / 2 + 0.009), v * (vetro[1] / 2 + 0.008), 0);
          p.applyEuler(gira).add(new THREE.Vector3(...posto)).project(camera);
          return [((p.x + 1) / 2) * largo, ((1 - p.y) / 2) * alto];
        })
      ),
      [x, y] = [0, 1].map(k => punti.map(p => p[k]));
    return { sx: Math.min(...x), dx: Math.max(...x), su: Math.min(...y), giu: Math.max(...y) };
  };
  return { ...bordi(C.racelogic), radar: bordi(C.radar).sx };
}

// pezzi: quelli di questa auto sola (la forma delle spie cambia); corpo: dove attaccare quello che non gira col volante
export function creaCruscotto(chi, pezzi, corpo) {
  const C = CRUSCOTTI[chi],
    { quante } = C.luci,
    gruppo = new THREE.Group(),
    tela = document.createElement('canvas');
  tela.width = Math.round(L * NITIDA);
  tela.height = Math.round(C.alto * NITIDA);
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
  const vetro = new THREE.Mesh(new THREE.PlaneGeometry(...C.vetro), luce({ map: immagine })),
    punti = new THREE.InstancedMesh(new THREE.CircleGeometry(C.luci.raggio, 16), luce({}), quante);
  // gli schermini fermi: il Racelogic e, sulla Toyota, il radar di chi arriva da dietro
  const fermi = [C.racelogic, C.radar].filter(Boolean).map(R => {
    const tela = document.createElement('canvas');
    tela.width = LR;
    tela.height = R.alto;
    const immagine = new THREE.CanvasTexture(tela);
    immagine.colorSpace = THREE.SRGBColorSpace;
    const schermo = new THREE.Mesh(new THREE.PlaneGeometry(...R.vetro), luce({ map: immagine }));
    schermo.rotation.set(...R.giro);
    schermo.position.set(...R.posto).add(new THREE.Vector3(0, 0, 0.0015).applyEuler(schermo.rotation));
    return { R, g: tela.getContext('2d'), immagine, schermo };
  });
  gruppo.position.set(...C.posto);
  gruppo.rotation.set(-C.piega, Math.PI, 0, 'YXZ'); // verso chi guida
  gruppo.updateMatrix();
  if (C.finti) pezzi.spie.geometry = senzaFinti(pezzi.spie.geometry, gruppo.matrix);
  if (C.numeri) {
    const [{ schermo }] = fermi;
    schermo.updateMatrix();
    if (C.numeri === 'tutti') pezzi.numeri.visible = false;
    else
      pezzi.numeri.geometry = senzaFinti(pezzi.numeri.geometry, schermo.matrix, v => Math.abs(v.x) < 0.078);
    pezzi.volante.getObjectByName('volante_numeri').visible = false;
  }
  vetro.position.z = 0.0015;
  const m = new THREE.Matrix4(),
    acceso = Array.from(
      { length: quante },
      (_, i) => new THREE.Color(COLORI[Math.floor((i * COLORI.length) / quante)])
    ),
    spento = new THREE.Color('#0d1016');
  for (let i = 0; i < quante; i++) {
    const x = (i - (quante - 1) / 2) * C.luci.passo;
    punti.setMatrixAt(i, m.makeTranslation(x, C.luci.alte - (C.luci.arco || 0) * x * x, 0.0015));
    punti.setColorAt(i, spento);
  }
  gruppo.add(vetro, punti);
  (C.sulVolante ? pezzi.volante : corpo).add(gruppo);
  // vista cruscotto: il volante non c'è, e dove lo schermo stava lì sopra si appoggia fermo sulla plancia, nella sua cornice
  let cornice = null;
  function stacca(si) {
    if (!C.sulVolante) return;
    if (si && !cornice) {
      const giu = -C.vetro[1] / 2 - 0.006,
        su = Math.max(C.luci.alte, C.vetro[1] / 2) + 0.007;
      cornice = new THREE.Mesh(
        new THREE.BoxGeometry(C.vetro[0] + 0.014, su - giu, 0.018),
        new THREE.MeshLambertMaterial({ color: 0x101114 })
      );
      cornice.position.set(0, (su + giu) / 2, -0.009);
      gruppo.add(cornice);
    }
    if (cornice) cornice.visible = si;
    gruppo.position.set(...(si ? C.fermo : C.posto));
    gruppo.rotation.set(si ? -0.15 : -C.piega, Math.PI, 0, 'YXZ');
    gruppo.scale.setScalar(si ? C.ingrandito || 1 : 1);
    (si ? corpo : pezzi.volante).add(gruppo);
  }
  corpo.add(...fermi.map(f => f.schermo));
  g.fillStyle = FONDO;
  g.fillRect(0, 0, L, C.alto);

  let disegnato = -Infinity,
    volta = 0,
    prima = '';
  return {
    stacca,
    // ora: millisecondi. Le lucine seguono ogni fotogramma, lo schermo 20 volte al secondo
    mostra(d, ora) {
      // al momento di cambiare lampeggiano tutte
      const buio = d.lucine === LUCINE && ora % 120 > 70,
        quali = buio ? 0 : Math.round((d.lucine * quante) / LUCINE);
      if (String(quali) !== prima) {
        prima = String(quali);
        for (let i = 0; i < quante; i++) punti.setColorAt(i, i < quali ? acceso[i] : spento);
        punti.instanceColor.needsUpdate = true;
      }
      if (ora - disegnato < OGNI) return;
      disegnato = ora;
      C.disegna(g, d);
      immagine.needsUpdate = true;
      // il Racelogic una volta su due: 10 al secondo, come quello vero
      if (volta++ % 2) return;
      for (const { R, g, immagine } of fermi) {
        (R.disegna || disegnaRacelogic)(g, d, R.alto);
        immagine.needsUpdate = true;
      }
    },
    togli() {
      for (const o of [gruppo, ...fermi.map(f => f.schermo)]) o.removeFromParent();
      immagine.dispose();
      for (const f of fermi) f.immagine.dispose();
      for (const o of [vetro, punti, ...fermi.map(f => f.schermo)]) (o.geometry.dispose(), o.material.dispose());
      punti.dispose();
      cornice?.geometry.dispose();
      cornice?.material.dispose();
    }
  };
}
