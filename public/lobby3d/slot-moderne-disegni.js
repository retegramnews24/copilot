// Disegni delle slot moderne (docs/slot.md, «Slot moderne»): temi, colori, simboli dei rulli disegnati e misure degli
// schermi. Li usa slot-moderne.js; stanno a parte perché il file non diventi troppo grande. Disegni nostri, niente di
// giochi esistenti.
import * as THREE from 'three';
import { SPECIAL, BONUS } from '../slot-moderne-rules.js?v=c0bc017803';
// ---------- temi: colori e simboli (disegni nostri, niente di giochi esistenti) ----------
export const THEMES = {
  pitstop: {
    bg: ['#1a1a1e', '#050507'],
    frame: '#e8b53a',
    accent: '#ffd24a',
    text: '#fff4d2',
    line: [
      '#ffd24a',
      '#ff4a3a',
      '#4ad2ff',
      '#7dff6a',
      '#ff7ae0',
      '#ffffff',
      '#ffa040',
      '#a07aff',
      '#40ffd0',
      '#ff4090'
    ],
    cards: ['#7a5cff', '#2f8aff', '#20b070', '#ff8a20', '#e83040'],
    font: '"Arial Black", Arial, sans-serif',
    syms: ['bandiera a scacchi', 'gomma', 'volante', 'casco'],
    special: 'trofeo',
    bonus: 'semaforo',
    game: 'GIRO DI PISTA'
  },
  deserto: {
    bg: ['#3a2210', '#140804'],
    frame: '#e0a850',
    accent: '#ffcf6a',
    text: '#fff0d0',
    line: [
      '#ffcf6a',
      '#2fd8c8',
      '#ff6a3a',
      '#9aff5a',
      '#ff7ae0',
      '#ffffff',
      '#ffa040',
      '#a07aff',
      '#40c0ff',
      '#ff4090'
    ],
    cards: ['#c05a2a', '#2a9ab0', '#5a9a2a', '#b08a20', '#a0302a'],
    font: 'Georgia, "Times New Roman", serif',
    syms: ['scarabeo', 'piramide', 'anfora', 'esploratore'],
    special: 'mappa',
    bonus: 'tomba',
    game: 'I VASI DELLA TOMBA'
  },
  forziere: {
    bg: ['#0c2040', '#020812'],
    frame: '#d8a848',
    accent: '#ffd870',
    text: '#eaf4ff',
    line: [
      '#ffd870',
      '#ff5a4a',
      '#4ae0ff',
      '#7dff6a',
      '#ff7ae0',
      '#ffffff',
      '#ffa040',
      '#a07aff',
      '#40ffd0',
      '#ff4090'
    ],
    cards: ['#6a4ad0', '#2a7ae0', '#1aa080', '#e08a20', '#d02a40'],
    font: '"Trebuchet MS", Arial, sans-serif',
    syms: ['bussola', 'pappagallo', 'nave', 'capitano'],
    special: 'forziere',
    bonus: 'timone',
    game: 'LA RUOTA DEL TIMONE'
  }
};
// schermi: dimensioni del disegno (come le proporzioni del modello) e dove stanno titolo, rulli e scritte
export const LAYOUT = {
  pitstop: { W: 768, H: 528, reels: [20, 16, 728, 420], info: [0, 446, 768, 82] },
  deserto: { W: 512, H: 800, top: [0, 0, 512, 214], reels: [8, 222, 496, 300], info: [0, 530, 512, 270] },
  forziere: { W: 512, H: 940, top: [0, 0, 512, 236], reels: [8, 246, 496, 300], info: [0, 556, 512, 384] }
};

export function canvasTexture(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.flipY = false; // UV di Blender
  t.userData.canvas = c;
  return t;
}
export function fitFont(g, text, max, size, family) {
  g.font = 'bold ' + size + 'px ' + family;
  while (g.measureText(text).width > max && size > 8) g.font = 'bold ' + --size + 'px ' + family;
}
export const rr = (g, x, y, w, h, r) => {
  g.beginPath();
  g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
};

// ---------- i simboli, disegnati (s = mezza altezza) ----------
function drawSymbol(g, theme, idx, s) {
  const T = THEMES[theme];
  g.save();
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const circle = (x, y, r, fill, stroke, lw = 0.05) => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = s * lw;
      g.stroke();
    }
  };
  const poly = (pts, fill, stroke, lw = 0.05) => {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x * s, y * s) : g.moveTo(x * s, y * s)));
    g.closePath();
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = s * lw;
      g.stroke();
    }
  };
  const grad = (y0, y1, a, b) => {
    const l = g.createLinearGradient(0, y0 * s, 0, y1 * s);
    l.addColorStop(0, a);
    l.addColorStop(1, b);
    return l;
  };
  if (idx < 5) {
    // le carte: lettere come un'insegna al neon (tubo colorato con l'alone, anima bianca, vetro scuro dentro)
    const txt = ['10', 'J', 'Q', 'K', 'A'][idx],
      col = T.cards[idx],
      y = s * 0.06;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    fitFont(g, txt, s * 1.6, s * 1.3, T.font);
    const glass = g.createLinearGradient(0, -s * 0.6, 0, s * 0.6);
    glass.addColorStop(0, 'rgba(255,255,255,0.22)');
    glass.addColorStop(0.5, 'rgba(0,0,0,0.25)');
    glass.addColorStop(1, 'rgba(0,0,0,0.5)');
    g.fillStyle = glass;
    g.fillText(txt, 0, y);
    g.shadowColor = col;
    g.shadowBlur = s * 0.4;
    g.lineWidth = s * 0.14;
    g.strokeStyle = col;
    g.strokeText(txt, 0, y);
    g.shadowBlur = s * 0.12;
    g.strokeText(txt, 0, y);
    g.shadowColor = '#ffffff';
    g.shadowBlur = s * 0.08;
    g.lineWidth = s * 0.045;
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.strokeText(txt, 0, y);
    g.restore();
    return;
  }
  const name = idx === SPECIAL ? T.special : idx === BONUS ? T.bonus : T.syms[idx - 5];
  switch (name) {
    // ----- Golden Pitstop -----
    case 'bandiera a scacchi': {
      g.strokeStyle = '#c8c8c8';
      g.lineWidth = s * 0.08;
      g.beginPath();
      g.moveTo(-s * 0.7, -s * 0.85);
      g.lineTo(-s * 0.7, s * 0.9);
      g.stroke();
      const n = 5,
        m = 4;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          const wave = k => Math.sin(k * 1.4) * s * 0.1;
          const x0 = -s * 0.66 + (i * s * 1.4) / n,
            x1 = x0 + (s * 1.4) / n,
            y0 = -s * 0.8 + (j * s * 1.0) / m,
            y1 = y0 + (s * 1.0) / m;
          g.beginPath();
          g.moveTo(x0, y0 + wave(i));
          g.lineTo(x1, y0 + wave(i + 1));
          g.lineTo(x1, y1 + wave(i + 1));
          g.lineTo(x0, y1 + wave(i));
          g.closePath();
          g.fillStyle = (i + j) % 2 ? '#111' : '#f4f4f4';
          g.fill();
        }
      break;
    }
    case 'gomma': {
      // gomma da corsa vista di tre quarti: spalla con la scritta gialla, cerchio con le razze, dado d'oro
      g.save();
      g.scale(1, 1);
      circle(0, 0, s * 0.92, grad(-0.9, 0.9, '#3a3a40', '#08080a'), '#000', 0.04);
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        g.strokeStyle = 'rgba(255,255,255,0.12)';
        g.lineWidth = s * 0.05;
        g.beginPath();
        g.moveTo(Math.cos(a) * s * 0.8, Math.sin(a) * s * 0.8);
        g.lineTo(Math.cos(a) * s * 0.9, Math.sin(a) * s * 0.9);
        g.stroke();
      }
      g.strokeStyle = '#ffd24a';
      g.lineWidth = s * 0.07;
      for (const a0 of [-2.6, -0.9, 0.7, 2.3]) {
        g.beginPath();
        g.arc(0, 0, s * 0.7, a0, a0 + 0.9);
        g.stroke();
      }
      circle(0, 0, s * 0.56, grad(-0.56, 0.56, '#f4f4f8', '#5a5a64'), '#1a1a1a', 0.04);
      g.strokeStyle = '#2a2a30';
      g.lineWidth = s * 0.1;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        g.beginPath();
        g.moveTo(Math.cos(a) * s * 0.14, Math.sin(a) * s * 0.14);
        g.lineTo(Math.cos(a) * s * 0.5, Math.sin(a) * s * 0.5);
        g.stroke();
      }
      circle(0, 0, s * 0.16, grad(-0.16, 0.16, '#fff0a0', '#a07010'), '#5a3a00', 0.03);
      g.restore();
      break;
    }
    case 'volante': {
      // volante da F1 a farfalla: impugnature rosse, schermo coi giri, levette e pulsanti colorati
      g.beginPath();
      g.moveTo(-s * 0.95, -s * 0.35);
      g.quadraticCurveTo(-s * 0.95, -s * 0.62, -s * 0.6, -s * 0.6);
      g.lineTo(s * 0.6, -s * 0.6);
      g.quadraticCurveTo(s * 0.95, -s * 0.62, s * 0.95, -s * 0.35);
      g.lineTo(s * 0.92, s * 0.35);
      g.quadraticCurveTo(s * 0.9, s * 0.7, s * 0.55, s * 0.62);
      g.lineTo(s * 0.3, s * 0.45);
      g.lineTo(-s * 0.3, s * 0.45);
      g.lineTo(-s * 0.55, s * 0.62);
      g.quadraticCurveTo(-s * 0.9, s * 0.7, -s * 0.92, s * 0.35);
      g.closePath();
      g.fillStyle = grad(-0.6, 0.7, '#3a3a42', '#0c0c10');
      g.fill();
      g.strokeStyle = '#9a9aa4';
      g.lineWidth = s * 0.035;
      g.stroke();
      for (const x of [-1, 1]) {
        rr(g, x * s * 0.78 - s * 0.16, -s * 0.5, s * 0.32, s * 1.05, s * 0.15);
        g.fillStyle = grad(-0.5, 0.55, '#ff5a3a', '#8a0a08');
        g.fill();
      }
      rr(g, -s * 0.36, -s * 0.42, s * 0.72, s * 0.38, s * 0.06);
      g.fillStyle = '#04141e';
      g.fill();
      g.strokeStyle = '#4ad2ff';
      g.lineWidth = s * 0.025;
      g.stroke();
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i < 3 ? '#3aff4a' : i < 6 ? '#ff3a2a' : '#4a8aff';
        g.fillRect(-s * 0.3 + i * s * 0.075, -s * 0.37, s * 0.055, s * 0.06);
      }
      g.fillStyle = '#ffffff';
      g.font = 'bold ' + Math.round(s * 0.2) + 'px Arial';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('P1', 0, -s * 0.16);
      for (const [x, y, c] of [
        [-0.42, 0.1, '#ffd24a'],
        [0.42, 0.1, '#7dff6a'],
        [-0.25, 0.3, '#4a8aff'],
        [0.25, 0.3, '#ff7ae0']
      ])
        circle(x * s, y * s, s * 0.075, c, '#000', 0.02);
      break;
    }
    case 'casco': {
      g.beginPath();
      g.moveTo(-s * 0.85, s * 0.35);
      g.bezierCurveTo(-s * 0.95, -s * 0.9, s * 0.85, -s * 0.95, s * 0.85, s * 0.1);
      g.lineTo(s * 0.8, s * 0.55);
      g.lineTo(-s * 0.6, s * 0.7);
      g.closePath();
      g.fillStyle = grad(-0.9, 0.7, '#fff4c0', '#c8901a');
      g.fill();
      g.strokeStyle = '#4a3000';
      g.lineWidth = s * 0.05;
      g.stroke();
      // striscia rossa e visiera scura
      g.beginPath();
      g.moveTo(-s * 0.7, -s * 0.35);
      g.bezierCurveTo(-s * 0.3, -s * 0.85, s * 0.4, -s * 0.8, s * 0.75, -s * 0.25);
      g.strokeStyle = '#d02a20';
      g.lineWidth = s * 0.14;
      g.stroke();
      g.beginPath();
      g.moveTo(-s * 0.15, -s * 0.12);
      g.lineTo(s * 0.84, -s * 0.12);
      g.lineTo(s * 0.82, s * 0.25);
      g.lineTo(-s * 0.05, s * 0.25);
      g.closePath();
      g.fillStyle = grad(-0.12, 0.25, '#4a6a9a', '#0a1020');
      g.fill();
      g.fillStyle = '#1a1a1a';
      g.font = 'bold ' + Math.round(s * 0.42) + 'px "Arial Black", Arial';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('B', -s * 0.42, s * 0.2);
      break;
    }
    case 'trofeo': {
      const gold = grad(-0.9, 0.9, '#fff6b0', '#b07a10');
      g.strokeStyle = '#a07010';
      g.lineWidth = s * 0.1;
      for (const x of [-1, 1]) {
        g.beginPath();
        g.arc(x * s * 0.55, -s * 0.35, s * 0.25, 0, Math.PI * 2);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(-s * 0.6, -s * 0.8);
      g.lineTo(s * 0.6, -s * 0.8);
      g.bezierCurveTo(s * 0.6, s * 0.05, s * 0.2, s * 0.2, s * 0.12, s * 0.3);
      g.lineTo(-s * 0.12, s * 0.3);
      g.bezierCurveTo(-s * 0.2, s * 0.2, -s * 0.6, s * 0.05, -s * 0.6, -s * 0.8);
      g.fillStyle = gold;
      g.fill();
      g.strokeStyle = '#6a4800';
      g.lineWidth = s * 0.04;
      g.stroke();
      poly(
        [
          [-0.12, 0.3],
          [0.12, 0.3],
          [0.2, 0.6],
          [-0.2, 0.6]
        ],
        gold,
        '#6a4800',
        0.04
      );
      rr(g, -s * 0.5, s * 0.6, s * 1.0, s * 0.3, s * 0.05);
      g.fillStyle = '#2a1a0a';
      g.fill();
      g.fillStyle = '#ffd24a';
      g.font = 'bold ' + Math.round(s * 0.2) + 'px Arial';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('BINOTTOLAND', 0, s * 0.76);
      starAt(g, 0, -s * 0.38, s * 0.2, '#fffbe0');
      break;
    }
    // ----- Mappa del Deserto -----
    case 'scarabeo': {
      for (const x of [-1, 1])
        for (const k of [-0.3, 0.1, 0.45]) {
          g.strokeStyle = '#3a2a10';
          g.lineWidth = s * 0.07;
          g.beginPath();
          g.moveTo(x * s * 0.3, k * s);
          g.lineTo(x * s * 0.75, k * s + s * 0.18);
          g.stroke();
        }
      g.beginPath();
      g.ellipse(0, s * 0.15, s * 0.45, s * 0.6, 0, 0, Math.PI * 2);
      g.fillStyle = grad(-0.45, 0.75, '#5affe8', '#0a6a7a');
      g.fill();
      g.strokeStyle = '#d8a020';
      g.lineWidth = s * 0.06;
      g.stroke();
      g.beginPath();
      g.moveTo(0, -s * 0.4);
      g.lineTo(0, s * 0.72);
      g.stroke();
      circle(0, -s * 0.55, s * 0.24, '#d8a020', '#5a3a00');
      circle(0, -s * 0.85, s * 0.12, '#ffcf3a', '#5a3a00');
      break;
    }
    case 'piramide': {
      circle(s * 0.55, -s * 0.55, s * 0.25, '#ffcf4a');
      poly(
        [
          [-0.9, 0.75],
          [0, -0.75],
          [0.9, 0.75]
        ],
        grad(-0.75, 0.75, '#ffe0a0', '#c08a3a'),
        '#6a4010',
        0.04
      );
      poly(
        [
          [0, -0.75],
          [0.9, 0.75],
          [0.15, 0.75]
        ],
        'rgba(90,50,10,0.45)'
      );
      g.strokeStyle = 'rgba(90,50,10,0.5)';
      g.lineWidth = s * 0.03;
      for (const k of [0.15, 0.45]) {
        g.beginPath();
        g.moveTo(-0.9 * s + (0.75 - k) * 0, k * s);
        g.lineTo(((-(k + 0.75) * 0.9) / 1.5) * s * -1 - 0 * s, k * s);
        g.stroke();
      }
      poly(
        [
          [-0.08, 0.75],
          [-0.08, 0.5],
          [0.08, 0.5],
          [0.08, 0.75]
        ],
        '#3a2008'
      );
      break;
    }
    case 'anfora': {
      g.beginPath();
      g.moveTo(-s * 0.25, -s * 0.75);
      g.lineTo(s * 0.25, -s * 0.75);
      g.bezierCurveTo(s * 0.2, -s * 0.45, s * 0.75, -s * 0.35, s * 0.6, s * 0.25);
      g.bezierCurveTo(s * 0.5, s * 0.7, s * 0.2, s * 0.85, 0, s * 0.85);
      g.bezierCurveTo(-s * 0.2, s * 0.85, -s * 0.5, s * 0.7, -s * 0.6, s * 0.25);
      g.bezierCurveTo(-s * 0.75, -s * 0.35, -s * 0.2, -s * 0.45, -s * 0.25, -s * 0.75);
      g.fillStyle = grad(-0.75, 0.85, '#e87a3a', '#7a2a0a');
      g.fill();
      g.strokeStyle = '#3a1000';
      g.lineWidth = s * 0.05;
      g.stroke();
      g.strokeStyle = '#2a1408';
      g.lineWidth = s * 0.09;
      for (const y of [-0.05, 0.4]) {
        g.beginPath();
        g.moveTo(-s * 0.6, y * s);
        g.quadraticCurveTo(0, y * s + s * 0.1, s * 0.6, y * s);
        g.stroke();
      }
      g.fillStyle = '#ffcf6a';
      for (let i = -2; i <= 2; i++)
        poly(
          [
            [i * 0.2 - 0.07, 0.22],
            [i * 0.2, 0.1],
            [i * 0.2 + 0.07, 0.22]
          ],
          '#ffcf6a'
        );
      break;
    }
    case 'esploratore': {
      // viso col casco coloniale e i baffi
      circle(0, s * 0.15, s * 0.5, grad(-0.35, 0.65, '#ffd2a8', '#c8885a'), '#5a3018');
      g.beginPath();
      g.ellipse(0, -s * 0.28, s * 0.88, s * 0.18, 0, 0, Math.PI * 2);
      g.fillStyle = '#d8c08a';
      g.fill();
      g.strokeStyle = '#5a4018';
      g.lineWidth = s * 0.04;
      g.stroke();
      g.beginPath();
      g.ellipse(0, -s * 0.42, s * 0.5, s * 0.45, 0, Math.PI, Math.PI * 2);
      g.fillStyle = grad(-0.9, -0.3, '#f0dca8', '#b89a5a');
      g.fill();
      g.stroke();
      g.fillStyle = '#6a3a18';
      g.fillRect(-s * 0.5, -s * 0.42, s * 1.0, s * 0.1);
      circle(-s * 0.18, s * 0.08, s * 0.06, '#1a1008');
      circle(s * 0.18, s * 0.08, s * 0.06, '#1a1008');
      g.beginPath();
      g.moveTo(-s * 0.32, s * 0.36);
      g.quadraticCurveTo(0, s * 0.18, s * 0.32, s * 0.36);
      g.quadraticCurveTo(0, s * 0.3, -s * 0.32, s * 0.36);
      g.fillStyle = '#3a2010';
      g.fill();
      g.strokeStyle = '#3a2010';
      g.lineWidth = s * 0.06;
      g.stroke();
      break;
    }
    case 'mappa': {
      g.save();
      g.rotate(-0.12);
      rr(g, -s * 0.85, -s * 0.65, s * 1.7, s * 1.3, s * 0.08);
      g.fillStyle = grad(-0.65, 0.65, '#fff0c0', '#d8b070');
      g.fill();
      g.strokeStyle = '#6a4818';
      g.lineWidth = s * 0.05;
      g.stroke();
      for (const x of [-0.85, 0.85]) {
        g.beginPath();
        g.ellipse(x * s, 0, s * 0.1, s * 0.68, 0, 0, Math.PI * 2);
        g.fillStyle = '#c8985a';
        g.fill();
        g.stroke();
      }
      g.setLineDash([s * 0.08, s * 0.08]);
      g.strokeStyle = '#8a3010';
      g.lineWidth = s * 0.05;
      g.beginPath();
      g.moveTo(-s * 0.55, s * 0.4);
      g.bezierCurveTo(-s * 0.2, -s * 0.1, s * 0.1, s * 0.45, s * 0.35, -s * 0.2);
      g.stroke();
      g.setLineDash([]);
      g.strokeStyle = '#d0201a';
      g.lineWidth = s * 0.1;
      g.beginPath();
      g.moveTo(s * 0.25, -s * 0.4);
      g.lineTo(s * 0.55, -s * 0.1);
      g.moveTo(s * 0.55, -s * 0.4);
      g.lineTo(s * 0.25, -s * 0.1);
      g.stroke();
      poly(
        [
          [-0.62, -0.1],
          [-0.45, -0.45],
          [-0.28, -0.1]
        ],
        '#c08a3a'
      );
      g.restore();
      break;
    }
    // ----- Forziere del Capitano -----
    case 'bussola': {
      circle(0, 0, s * 0.85, grad(-0.85, 0.85, '#ffe08a', '#9a6a1a'), '#4a3008');
      circle(0, 0, s * 0.68, '#f4ecd8', '#6a4818');
      g.fillStyle = '#6a4818';
      g.font = 'bold ' + Math.round(s * 0.2) + 'px Arial';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      [
        ['N', 0, -0.52],
        ['S', 0, 0.52],
        ['E', 0.52, 0],
        ['O', -0.52, 0]
      ].forEach(([t, x, y]) => g.fillText(t, x * s, y * s));
      poly(
        [
          [0, -0.42],
          [0.1, 0],
          [0, 0.42],
          [-0.1, 0]
        ],
        null,
        '#3a2a10',
        0.03
      );
      poly(
        [
          [0, -0.42],
          [0.1, 0],
          [-0.1, 0]
        ],
        '#d02a20'
      );
      poly(
        [
          [0, 0.42],
          [0.1, 0],
          [-0.1, 0]
        ],
        '#2a3a5a'
      );
      circle(0, 0, s * 0.06, '#d8a020');
      break;
    }
    case 'pappagallo': {
      g.beginPath();
      g.moveTo(s * 0.05, s * 0.2);
      g.lineTo(-s * 0.35, s * 0.95);
      g.lineTo(s * 0.15, s * 0.6);
      g.closePath();
      g.fillStyle = '#2a6ad8';
      g.fill();
      g.beginPath();
      g.ellipse(s * 0.05, s * 0.15, s * 0.38, s * 0.55, -0.35, 0, Math.PI * 2);
      g.fillStyle = grad(-0.4, 0.7, '#ff4a3a', '#a01010');
      g.fill();
      g.beginPath();
      g.ellipse(-s * 0.05, s * 0.25, s * 0.22, s * 0.42, -0.5, 0, Math.PI * 2);
      g.fillStyle = '#ffcf3a';
      g.fill();
      g.beginPath();
      g.ellipse(-s * 0.1, s * 0.35, s * 0.12, s * 0.3, -0.5, 0, Math.PI * 2);
      g.fillStyle = '#2aa84a';
      g.fill();
      circle(s * 0.28, -s * 0.45, s * 0.3, '#ff4a3a');
      circle(s * 0.35, -s * 0.5, s * 0.1, '#fff');
      circle(s * 0.37, -s * 0.5, s * 0.05, '#000');
      g.beginPath();
      g.moveTo(s * 0.52, -s * 0.5);
      g.quadraticCurveTo(s * 0.85, -s * 0.45, s * 0.6, -s * 0.15);
      g.lineTo(s * 0.5, -s * 0.3);
      g.closePath();
      g.fillStyle = '#3a3a3a';
      g.fill();
      break;
    }
    case 'nave': {
      g.beginPath();
      g.moveTo(-s * 0.9, s * 0.35);
      g.lineTo(s * 0.9, s * 0.35);
      g.lineTo(s * 0.65, s * 0.75);
      g.lineTo(-s * 0.65, s * 0.75);
      g.closePath();
      g.fillStyle = grad(0.35, 0.75, '#a0602a', '#4a2008');
      g.fill();
      g.strokeStyle = '#2a1004';
      g.lineWidth = s * 0.04;
      g.stroke();
      for (const x of [-0.45, -0.15, 0.15, 0.45]) circle(x * s, s * 0.52, s * 0.05, '#1a0a04');
      g.strokeStyle = '#4a2a10';
      g.lineWidth = s * 0.06;
      for (const x of [-0.3, 0.3]) {
        g.beginPath();
        g.moveTo(x * s, s * 0.35);
        g.lineTo(x * s, -s * 0.85);
        g.stroke();
      }
      for (const [x, y, w, h] of [
        [-0.3, -0.75, 0.5, 0.45],
        [-0.3, -0.25, 0.6, 0.5],
        [0.3, -0.7, 0.45, 0.4],
        [0.3, -0.25, 0.55, 0.5]
      ]) {
        g.beginPath();
        g.moveTo((x - w / 2) * s, y * s);
        g.quadraticCurveTo(x * s, (y + h / 2) * s, (x + w / 2) * s, y * s);
        g.lineTo((x + w / 2) * s, (y + h) * s);
        g.quadraticCurveTo(x * s, (y + h + 0.08) * s, (x - w / 2) * s, (y + h) * s);
        g.closePath();
        g.fillStyle = '#f4ecd8';
        g.fill();
        g.strokeStyle = '#8a7a5a';
        g.lineWidth = s * 0.02;
        g.stroke();
      }
      poly(
        [
          [0.3, -0.85],
          [0.6, -0.78],
          [0.3, -0.7]
        ],
        '#d02a20'
      );
      g.strokeStyle = '#4ac0ff';
      g.lineWidth = s * 0.06;
      g.beginPath();
      for (let i = 0; i <= 8; i++) g.lineTo(-s + (i * s) / 4, s * 0.85 + Math.sin(i * 1.6) * s * 0.05);
      g.stroke();
      break;
    }
    case 'capitano': {
      circle(0, s * 0.2, s * 0.48, grad(-0.25, 0.7, '#ffd2a8', '#c8885a'), '#5a3018');
      // barba
      g.beginPath();
      g.moveTo(-s * 0.45, s * 0.2);
      g.quadraticCurveTo(-s * 0.4, s * 0.95, 0, s * 0.95);
      g.quadraticCurveTo(s * 0.4, s * 0.95, s * 0.45, s * 0.2);
      g.quadraticCurveTo(0, s * 0.55, -s * 0.45, s * 0.2);
      g.fillStyle = '#5a2a10';
      g.fill();
      circle(-s * 0.17, s * 0.12, s * 0.06, '#1a1008');
      circle(s * 0.17, s * 0.12, s * 0.06, '#1a1008');
      // cappello a tre punte
      g.beginPath();
      g.moveTo(-s * 0.9, -s * 0.15);
      g.quadraticCurveTo(-s * 0.5, -s * 0.95, 0, -s * 0.85);
      g.quadraticCurveTo(s * 0.5, -s * 0.95, s * 0.9, -s * 0.15);
      g.quadraticCurveTo(0, -s * 0.38, -s * 0.9, -s * 0.15);
      g.fillStyle = '#1a1a2a';
      g.fill();
      g.strokeStyle = '#d8a848';
      g.lineWidth = s * 0.05;
      g.stroke();
      starAt(g, 0, -s * 0.55, s * 0.14, '#ffd870');
      break;
    }
    case 'forziere': {
      rr(g, -s * 0.85, -s * 0.1, s * 1.7, s * 0.85, s * 0.06);
      g.fillStyle = grad(-0.1, 0.75, '#a0602a', '#4a2008');
      g.fill();
      g.strokeStyle = '#2a1004';
      g.lineWidth = s * 0.04;
      g.stroke();
      // monete che escono
      for (const [x, y] of [
        [-0.45, -0.2],
        [-0.15, -0.32],
        [0.2, -0.28],
        [0.5, -0.18],
        [0.05, -0.12],
        [-0.3, -0.05]
      ])
        circle(x * s, y * s, s * 0.17, grad(y - 0.17, y + 0.17, '#fff6b0', '#c8901a'), '#7a5000', 0.03);
      g.beginPath();
      g.moveTo(-s * 0.85, -s * 0.1);
      g.lineTo(-s * 0.7, -s * 0.85);
      g.quadraticCurveTo(0, -s * 1.05, s * 0.7, -s * 0.85);
      g.lineTo(s * 0.85, -s * 0.1);
      g.lineTo(s * 0.75, -s * 0.55);
      g.quadraticCurveTo(0, -s * 0.75, -s * 0.75, -s * 0.55);
      g.closePath();
      g.fillStyle = grad(-1, -0.1, '#b8783a', '#5a2a0a');
      g.fill();
      g.stroke();
      g.fillStyle = '#d8a848';
      for (const x of [-0.6, 0.6]) g.fillRect(x * s - s * 0.07, -s * 0.1, s * 0.14, s * 0.85);
      rr(g, -s * 0.14, s * 0.05, s * 0.28, s * 0.3, s * 0.04);
      g.fillStyle = '#ffd870';
      g.fill();
      circle(0, s * 0.18, s * 0.05, '#2a1004');
      break;
    }
    // ----- simboli bonus (aprono il minigioco) -----
    case 'semaforo': {
      // il semaforo di partenza: cinque coppie di luci rosse
      rr(g, -s * 0.9, -s * 0.45, s * 1.8, s * 0.7, s * 0.12);
      g.fillStyle = '#16161a';
      g.fill();
      g.strokeStyle = '#ffd24a';
      g.lineWidth = s * 0.05;
      g.stroke();
      for (let i = 0; i < 5; i++) {
        circle(-s * 0.68 + i * s * 0.34, -s * 0.22, s * 0.12, '#ff2a1a', '#400');
        circle(-s * 0.68 + i * s * 0.34, s * 0.05, s * 0.12, '#ff2a1a', '#400');
      }
      g.strokeStyle = '#888';
      g.lineWidth = s * 0.08;
      g.beginPath();
      g.moveTo(0, -s * 0.45);
      g.lineTo(0, -s * 0.85);
      g.stroke();
      break;
    }
    case 'tomba': {
      // la porta della tomba con i segni incisi
      poly(
        [
          [-0.75, 0.8],
          [-0.6, -0.75],
          [0.6, -0.75],
          [0.75, 0.8]
        ],
        grad(-0.75, 0.8, '#e0b870', '#8a5a20'),
        '#4a2a08',
        0.05
      );
      poly(
        [
          [-0.4, 0.8],
          [-0.35, -0.35],
          [0.35, -0.35],
          [0.4, 0.8]
        ],
        '#1a0c04'
      );
      g.fillStyle = '#ffcf4a';
      for (let i = 0; i < 4; i++) {
        circle(-s * 0.48, -s * 0.5 + i * s * 0.32, s * 0.06, '#2fd8c8');
        circle(s * 0.48, -s * 0.5 + i * s * 0.32, s * 0.06, '#2fd8c8');
      }
      // occhio sopra la porta
      g.beginPath();
      g.ellipse(0, -s * 0.55, s * 0.2, s * 0.09, 0, 0, Math.PI * 2);
      g.fillStyle = '#fff6d0';
      g.fill();
      circle(0, -s * 0.55, s * 0.06, '#1a0c04');
      break;
    }
    case 'timone': {
      g.strokeStyle = '#7a4a1a';
      g.lineWidth = s * 0.12;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(Math.cos(a) * s * 0.92, Math.sin(a) * s * 0.92);
        g.stroke();
      }
      circle(0, 0, s * 0.62, null, '#a0602a', 0.16);
      circle(0, 0, s * 0.62, null, '#4a2008', 0.03);
      circle(0, 0, s * 0.2, grad(-0.2, 0.2, '#fff0a0', '#b8801a'), '#5a3a00');
      break;
    }
  }
  // i bonus hanno la scritta sotto
  if (idx === BONUS) {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    rr(g, -s * 0.7, s * 0.62, s * 1.4, s * 0.34, s * 0.08);
    g.fillStyle = '#d0201a';
    g.fill();
    g.fillStyle = '#fff';
    g.font = 'bold ' + Math.round(s * 0.26) + 'px "Arial Black", Arial';
    g.fillText('BONUS', 0, s * 0.8);
  }
  g.restore();
}
function starAt(g, x, y, r, fill) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5,
      k = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}

// un simbolo disegnato una volta sola, poi si copia (i rulli si ridisegnano a ogni passo mentre girano)
// I simboli del tema hanno il lucido in alto (solo sopra il disegno) e l'ombra sotto; il più alto, lo speciale e il
// bonus anche un alone di luce dietro.
const tiles = {};
const TILE = 192;
const AURA = { 8: 'accent', [SPECIAL]: '#ffe27a', [BONUS]: '#ff5a3a' };
function blank() {
  const c = document.createElement('canvas');
  c.width = c.height = TILE;
  return c;
}
export function tile(theme, idx) {
  const key = theme + idx;
  if (tiles[key]) return tiles[key];
  const N = TILE,
    a = blank(),
    ga = a.getContext('2d');
  ga.translate(N / 2, N / 2);
  drawSymbol(ga, theme, idx, N * 0.4);
  if (idx >= 5) {
    ga.setTransform(1, 0, 0, 1, 0, 0);
    ga.globalCompositeOperation = 'source-atop';
    const l = ga.createLinearGradient(0, N * 0.1, 0, N * 0.5);
    l.addColorStop(0, 'rgba(255,255,255,0.5)');
    l.addColorStop(1, 'rgba(255,255,255,0)');
    ga.fillStyle = l;
    ga.beginPath();
    ga.ellipse(N * 0.46, N * 0.27, N * 0.4, N * 0.2, -0.15, 0, Math.PI * 2);
    ga.fill();
  }
  const c = blank(),
    g = c.getContext('2d');
  const aura = AURA[idx] === 'accent' ? THEMES[theme].accent : AURA[idx];
  if (aura) {
    const r = g.createRadialGradient(N / 2, N / 2, N * 0.1, N / 2, N / 2, N * 0.5);
    r.addColorStop(0, aura + 'aa');
    r.addColorStop(0.55, aura + '33');
    r.addColorStop(1, aura + '00');
    g.fillStyle = r;
    g.fillRect(0, 0, N, N);
  }
  if (idx >= 5) {
    g.shadowColor = 'rgba(0,0,0,0.85)';
    g.shadowBlur = N * 0.05;
    g.shadowOffsetY = N * 0.025;
  }
  g.drawImage(a, 0, 0);
  return (tiles[key] = c);
}
