// Funzioni e costanti della scena 3D di F1 on paper!: texture, sponsor, bandiere, tempi (prima in scene3d.js;
// docs/pulizia-codice.md, tappa 14.24).
import * as THREE from 'three';

// qualità grafica: alta = bagliori, acqua che riflette, erba fitta, riflesso del sole; bassa = il minimo per i telefoni lenti
export const QUALITY = {
  alta: { post: true, ratio: 2, shadow: 2048, grass: 1, water: true, flare: true },
  media: { post: false, ratio: 1.5, shadow: 1024, grass: 0.45, water: false, flare: false },
  bassa: { post: false, ratio: 1, shadow: 512, grass: 0, water: false, flare: false }
};

export const GEAR_COL = { down: '#ef4444', same: '#22c55e', up: '#3b82f6' };

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

export function hashTrack(t) {
  let h = 2166136261;
  for (const p of t.outer) h = Math.imul(h ^ Math.round(p.x * 10 + p.y * 7), 16777619);
  return h >>> 0;
}

export function signedArea(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i],
      q = poly[(i + 1) % poly.length];
    a += p.x * q.y - q.x * p.y;
  }
  return a / 2;
}

// normali per vertice, rivolte verso l'asfalto
export function inwardNormals(poly, towardInside) {
  const ccw = signedArea(poly) > 0 ? 1 : -1,
    k = towardInside ? ccw : -ccw,
    n = poly.length;
  return poly.map((p, i) => {
    const a = poly[(i - 1 + n) % n],
      b = poly[(i + 1) % n];
    let dx = b.x - a.x,
      dy = b.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    dx /= l;
    dy /= l;
    return { x: -dy * k, y: dx * k };
  });
}

// per ogni punto del bordo: quanto è stretta la curva (0..1) e se ci va la sabbia (curva verso l'interno del poligono)
export function bends(poly) {
  // si misura la svolta su 8 punti per lato (4 caselle): stretta se il raggio è sotto le 16 caselle circa
  const n = poly.length,
    w = 8,
    ccw = signedArea(poly) > 0 ? 1 : -1;
  const raw = poly.map((p, i) => {
    const a = poly[(i - w + n) % n],
      b = poly[(i + w) % n];
    const d1x = p.x - a.x,
      d1y = p.y - a.y,
      d2x = b.x - p.x,
      d2y = b.y - p.y;
    return Math.atan2(d1x * d2y - d1y * d2x, d1x * d2x + d1y * d2y);
  });
  const tight = raw.map(ang => (Math.abs(ang) > 0.5 ? 1 : 0));
  const conv = raw.map((ang, i) => (tight[i] && ang * ccw > 0 ? 1 : 0));
  // allarga e ammorbidisce, così cordoli e sabbia entrano ed escono dolcemente
  const soft = (arr, grow, blur) => {
    const g = arr.map((_, i) => {
      for (let k = -grow; k <= grow; k++) if (arr[(i + k + n) % n]) return 1;
      return 0;
    });
    return g.map((_, i) => {
      let s = 0;
      for (let k = -blur; k <= blur; k++) s += g[(i + k + n) % n];
      return s / (2 * blur + 1);
    });
  };
  const t = soft(tight, 5, 4),
    o = soft(conv, 6, 6);
  return poly.map((_, i) => ({ tight: t[i], out: o[i] }));
}

export function texCanvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// telecamera: quanto ci si può avvicinare e allontanare
export const MIN_DIST = 2.5,
  MAX_DIST = 400;

// mappa delle increspature dell'acqua, creata al momento (onde morbide sovrapposte, poi convertite in normali)
export let WN = null;
export function waterNormals() {
  if (WN) return WN;
  const N = 256,
    h = new Float32Array(N * N),
    r = rng(31),
    waves = [];
  for (let i = 0; i < 14; i++)
    waves.push([
      Math.round(1 + r() * 7),
      Math.round(1 + r() * 7) * (r() < 0.5 ? -1 : 1),
      r() * 6.28,
      0.3 + r()
    ]);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let v = 0;
      for (const [a, b, p, w] of waves)
        v += (Math.sin(((a * x + b * y) / N) * Math.PI * 2 + p) * w) / (a + Math.abs(b));
      h[y * N + x] = v;
    }
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d'),
    img = g.createImageData(N, N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const dx = h[y * N + ((x + 1) % N)] - h[y * N + ((x - 1 + N) % N)],
        dy = h[((y + 1) % N) * N + x] - h[((y - 1 + N) % N) * N + x];
      let nx = -dx * 6,
        ny = -dy * 6,
        nz = 1;
      const l = Math.hypot(nx, ny, nz);
      nx /= l;
      ny /= l;
      nz /= l;
      const k = (y * N + x) * 4;
      img.data[k] = (nx * 0.5 + 0.5) * 255;
      img.data[k + 1] = (ny * 0.5 + 0.5) * 255;
      img.data[k + 2] = (nz * 0.5 + 0.5) * 255;
      img.data[k + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  WN = new THREE.CanvasTexture(c);
  WN.wrapS = WN.wrapT = THREE.RepeatWrapping;
  return WN;
}

// erba alta mossa dal vento: migliaia di fili, il movimento lo calcola la scheda grafica
export function grassMaterial() {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.userData.time = { value: 0 };
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = mat.userData.time;
    sh.vertexShader =
      'uniform float uTime;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec2 ip = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
      #else
        vec2 ip = vec2(0.0);
      #endif
      float hh = position.y * position.y;
      float gust = sin(uTime * 1.3 + ip.x * 0.11 + ip.y * 0.07) * 0.5 + 0.5;
      float w = sin(uTime * 2.4 + ip.x * 0.6 + ip.y * 0.45) * (0.35 + gust * 0.65);
      transformed.x += w * hh * 1.4;
      transformed.z += w * hh * 0.5;`
      );
  };
  return mat;
}

// ---------- sponsor anni '80 ----------
// ogni cartellone: colore di fondo del marchio, la scritta e un carattere simile (disegnati qui, nessuna immagine scaricata)
// binottoland = logo della community (scritta BINOTTO bianca e LAND gialla); binottocorsa = club "Binotto Corsa Competizione"
export const SPONSORS = [
  'binottoland',
  'elf',
  'goodyear',
  'marlboro',
  'binottocorsa',
  'denim',
  'michelin',
  'parmalat',
  'benetton',
  'motul',
  'binottoland',
  'rothmans',
  'camel',
  'bridgestone',
  'barclay',
  'binottocorsa',
  'jps',
  'shell',
  'firestone',
  'tag'
];
export const SPONSOR_TEX = new Map();

// logo del club Binotto Corsa Competizione: la scritta ritagliata dall'avatar del club (public/gara/binotto-corsa.png)
export let LOGO = null;
export function withLogo(cb) {
  if (!LOGO) {
    LOGO = new Image();
    LOGO.src = new URL('./binotto-corsa.png', import.meta.url).href;
    LOGO.cbs = [];
    LOGO.onload = () => LOGO.cbs.forEach(f => f(LOGO));
  }
  if (LOGO.complete && LOGO.naturalWidth) cb(LOGO);
  else LOGO.cbs.push(cb);
}
// disegna il logo al centro di una texture, il più grande possibile, sul suo rosso scuro
export function paintLogo(tex, pad = 0.04) {
  withLogo(im => {
    const c = tex.image,
      g = c.getContext('2d'),
      W = c.width,
      H = c.height;
    g.fillStyle = '#700b0b';
    g.fillRect(0, 0, W, H);
    const s = Math.min((W * (1 - pad * 2)) / im.width, (H * (1 - pad * 2)) / im.height),
      w = im.width * s,
      h = im.height * s;
    g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
    tex.needsUpdate = true;
  });
}

export function fitText(c, txt, font, maxW, size) {
  let s = size;
  do {
    c.font = font.replace('#', s);
    s -= 2;
  } while (c.measureText(txt).width > maxW && s > 10);
}

export function sponsorTex(key) {
  if (SPONSOR_TEX.has(key)) return SPONSOR_TEX.get(key);
  const W = 512,
    H = 122;
  const tex = texCanvas(W, H, c => {
    const txt = (t, color, font, size, y = H / 2 + 4, maxW = W - 60, x = W / 2) => {
      c.fillStyle = color;
      fitText(c, t, font, maxW, size);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(t, x, y);
    };
    const bg = col => {
      c.fillStyle = col;
      c.fillRect(0, 0, W, H);
    };
    switch (key) {
      case 'binottocorsa':
        bg('#700b0b');
        break;
      case 'binottoland': {
        // logo della community: base blu scura, bandierine a scacchi, BINOTTO bianco e LAND giallo, tondo e grosso
        bg('#151826');
        c.fillStyle = '#23283d';
        c.beginPath();
        c.roundRect(10, 12, W - 20, H - 24, 30);
        c.fill();
        const chk = x0 => {
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 4; j++) {
              c.fillStyle = (i + j) % 2 ? '#ffffff' : '#111111';
              c.fillRect(x0 + i * 9, 40 + j * 9, 9, 9);
            }
        };
        chk(30);
        chk(W - 66);
        const font = '900 #px "Arial Rounded MT Bold", "Arial Black", system-ui, sans-serif';
        fitText(c, 'BINOTTOLAND', font, W - 150, 64);
        const wB = c.measureText('BINOTTO').width,
          wL = c.measureText('LAND').width,
          x0 = W / 2 - (wB + wL) / 2,
          y = H / 2 + 4;
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.lineJoin = 'round';
        c.lineWidth = 9;
        c.strokeStyle = '#7f1d1d';
        c.strokeText('BINOTTO', x0, y + 3);
        c.strokeStyle = '#9a3412';
        c.strokeText('LAND', x0 + wB, y + 3);
        c.fillStyle = '#ffffff';
        c.fillText('BINOTTO', x0, y);
        c.fillStyle = '#facc15';
        c.fillText('LAND', x0 + wB, y);
        break;
      }
      case 'rolex': {
        // sopra il semaforo: Rolex (verde, corona e scritta oro) e il nome del gioco
        bg('#00603b');
        c.strokeStyle = '#c9a227';
        c.lineWidth = 4;
        c.strokeRect(6, 6, W - 12, H - 12);
        const cx = 70,
          cy = H / 2 - 8;
        c.fillStyle = '#d4af37';
        c.beginPath();
        c.moveTo(cx - 34, cy + 22);
        c.lineTo(cx - 40, cy - 14);
        c.lineTo(cx - 20, cy + 4);
        c.lineTo(cx - 12, cy - 22);
        c.lineTo(cx, cy + 2);
        c.lineTo(cx + 12, cy - 22);
        c.lineTo(cx + 20, cy + 4);
        c.lineTo(cx + 40, cy - 14);
        c.lineTo(cx + 34, cy + 22);
        c.closePath();
        c.fill();
        for (const dx of [-40, -12, 12, 40]) {
          c.beginPath();
          c.arc(cx + dx, cy - (Math.abs(dx) > 20 ? 16 : 25), 5, 0, 7);
          c.fill();
        }
        c.fillRect(cx - 34, cy + 26, 68, 7);
        c.fillStyle = '#e8d48a';
        c.font = 'bold 30px Georgia, "Times New Roman", serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('ROLEX', cx, H - 20);
        c.fillStyle = '#c9a227';
        c.fillRect(150, 22, 3, H - 44);
        txt(
          'F1 on paper!',
          '#ffffff',
          'italic 900 #px "Arial Black", Impact, sans-serif',
          64,
          H / 2 + 4,
          W - 200,
          150 + (W - 150) / 2
        );
        break;
      }
      case 'elf':
        bg('#ffffff');
        c.fillStyle = '#e4002b';
        c.beginPath();
        c.ellipse(W / 2, H / 2 + 6, 150, 44, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.ellipse(W / 2, H / 2 + 6, 132, 34, 0, 0, Math.PI * 2);
        c.fill();
        txt('elf', '#0033a0', 'italic 900 #px "Arial Black", Arial, sans-serif', 84, H / 2 + 2);
        break;
      case 'marlboro':
        bg('#ffffff');
        c.fillStyle = '#d2001f';
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(W, 0);
        c.lineTo(W, 30);
        c.lineTo(W / 2, 64);
        c.lineTo(0, 30);
        c.closePath();
        c.fill();
        txt('Marlboro', '#111111', 'bold #px Georgia, "Times New Roman", serif', 46, H - 28);
        break;
      case 'denim':
        bg('#0d0d0d');
        txt('DENIM', '#ffffff', '900 #px "Arial Black", Impact, sans-serif', 74, H / 2 - 4);
        txt('for men', '#bdbdbd', 'italic #px Georgia, serif', 22, H - 16);
        break;
      case 'parmalat':
        bg('#ffffff');
        c.fillStyle = '#0050a0';
        c.fillRect(0, H - 14, W, 14);
        txt(
          'parmalat',
          '#0050a0',
          'bold #px "Trebuchet MS", "Arial Rounded MT Bold", sans-serif',
          76,
          H / 2 - 4,
          W - 120,
          W / 2 + 26
        );
        c.fillStyle = '#e4002b';
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          c.beginPath();
          c.arc(70 + Math.cos(a) * 14, H / 2 - 4 + Math.sin(a) * 14, 9, 0, 7);
          c.fill();
        }
        c.fillStyle = '#ffd200';
        c.beginPath();
        c.arc(70, H / 2 - 4, 8, 0, 7);
        c.fill();
        break;
      case 'benetton':
        bg('#00843d');
        txt('UNITED COLORS OF', '#ffffff', 'bold #px Arial, sans-serif', 22, 26);
        txt('BENETTON.', '#ffffff', '900 #px "Arial Narrow", "Arial Black", sans-serif', 60, H / 2 + 18);
        break;
      case 'rothmans':
        bg('#ffffff');
        c.fillStyle = '#0b2d6b';
        c.fillRect(0, 0, W, 22);
        c.fillRect(0, H - 22, W, 22);
        c.fillStyle = '#c9a227';
        c.fillRect(0, 22, W, 4);
        c.fillRect(0, H - 26, W, 4);
        txt('Rothmans', '#0b2d6b', 'bold #px Georgia, "Times New Roman", serif', 54, H / 2 + 2);
        break;
      case 'camel':
        bg('#f6c900');
        txt('CAMEL', '#00205b', '900 #px "Arial Black", Impact, sans-serif', 84, H / 2 + 4);
        break;
      case 'barclay':
        bg('#ffffff');
        c.fillStyle = '#c8102e';
        c.fillRect(0, 0, 18, H);
        c.fillRect(W - 18, 0, 18, H);
        txt('Barclay', '#c8102e', 'italic bold #px Georgia, "Times New Roman", serif', 66, H / 2 + 4);
        break;
      case 'jps':
        bg('#050505');
        c.strokeStyle = '#c9a227';
        c.lineWidth = 3;
        c.strokeRect(10, 10, W - 20, H - 20);
        txt('JPS', '#c9a227', 'bold #px Georgia, "Times New Roman", serif', 60, H / 2 - 8);
        txt('JOHN PLAYER SPECIAL', '#c9a227', '#px Georgia, "Times New Roman", serif', 20, H - 26);
        break;
      case 'shell':
        bg('#ffd100');
        c.fillStyle = '#dd1d21';
        c.beginPath();
        c.arc(86, H / 2 + 22, 44, Math.PI, 0);
        c.lineTo(110, H / 2 + 34);
        c.lineTo(62, H / 2 + 34);
        c.closePath();
        c.fill();
        txt('Shell', '#dd1d21', 'bold #px Arial, Helvetica, sans-serif', 76, H / 2 + 4, W - 200, W / 2 + 50);
        break;
      case 'firestone':
        bg('#d71920');
        txt('Firestone', '#ffffff', 'italic 900 #px "Arial Black", Arial, sans-serif', 66, H / 2 + 4);
        break;
      case 'goodyear':
        // blu con la scritta gialla e il piede alato in mezzo
        bg('#0d3a8c');
        c.fillStyle = '#fdd20e';
        c.fillRect(0, H - 12, W, 12);
        txt(
          'GOOD',
          '#fdd20e',
          'italic 900 #px "Arial Black", Impact, sans-serif',
          60,
          H / 2 - 2,
          190,
          W / 2 - 112
        );
        txt(
          'YEAR',
          '#fdd20e',
          'italic 900 #px "Arial Black", Impact, sans-serif',
          60,
          H / 2 - 2,
          190,
          W / 2 + 112
        );
        c.fillStyle = '#fdd20e';
        c.beginPath();
        c.ellipse(W / 2, H / 2 - 2, 18, 10, -0.3, 0, 7);
        c.fill();
        c.beginPath();
        c.moveTo(W / 2 - 6, H / 2 - 10);
        c.lineTo(W / 2 + 22, H / 2 - 30);
        c.lineTo(W / 2 + 10, H / 2 - 6);
        c.closePath();
        c.fill();
        break;
      case 'bridgestone':
        bg('#ffffff');
        c.fillStyle = '#e4002b';
        c.fillRect(0, H - 14, W, 14);
        txt('BRIDGESTONE', '#111111', 'bold #px "Arial Black", Arial, sans-serif', 52, H / 2 - 2);
        break;
      case 'michelin':
        bg('#27509b');
        c.fillStyle = '#fce500';
        c.fillRect(0, 0, W, 10);
        c.fillRect(0, H - 10, W, 10);
        txt('MICHELIN', '#fce500', 'italic 900 #px "Arial Black", Impact, sans-serif', 70, H / 2 + 2);
        break;
      case 'motul':
        bg('#e30613');
        c.fillStyle = '#ffffff';
        c.fillRect(30, 18, 6, H - 36);
        c.fillRect(W - 36, 18, 6, H - 36);
        txt('MOTUL', '#ffffff', 'italic 900 #px "Arial Black", Impact, sans-serif', 84, H / 2 + 4);
        break;
      case 'tag':
        bg('#00573f');
        c.fillStyle = '#e4002b';
        c.fillRect(W / 2 - 150, H / 2 - 4, 300, 8);
        txt('TAG', '#ffffff', 'bold #px Arial, Helvetica, sans-serif', 42, H / 2 - 28);
        txt('Heuer', '#ffffff', 'italic bold #px Georgia, serif', 44, H / 2 + 32);
        break;
    }
  });
  tex.anisotropy = 8;
  if (key === 'binottocorsa') paintLogo(tex);
  SPONSOR_TEX.set(key, tex);
  return tex;
}

export function bboxOf(poly) {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const p of poly) {
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  return { minX, minY, maxX, maxY };
}

// frasi del pubblico (scritte come le ha volute la community)
export const SHOUTS = [
  'MAAII!!',
  'MAI PIUU!!',
  'Gooodoo !',
  'Grazie Ragazi !',
  "Guarda papa' un pollo",
  'Schiacciaaa!!',
  'O O O O MAX VERSTAPPEN !!',
  "I'm stupid",
  'Steeering Wheel HEEEY!!',
  'Eccocci qua!',
  "Tomma' vedi che li sotto si scivola",
  'Dimmi tu chi ce di fari',
  'SBATTEMU AH e namaffirmari !!',
  'ACCENDI ACCENDII !!!'
];

// bandiere delle squadre in mano al pubblico (disegnate, solo colori e nome)
export const TEAMS = ['ferrari', 'lotus', 'mclaren', 'brabham', 'andreamoda', 'binottocorsa'];
export const TEAM_TEX = new Map();
export function teamFlagTex(key) {
  if (TEAM_TEX.has(key)) return TEAM_TEX.get(key);
  const W = 256,
    H = 160;
  const tex = texCanvas(W, H, c => {
    const txt = (t, color, font, size, y, maxW = W - 30) => {
      c.fillStyle = color;
      fitText(c, t, font, maxW, size);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(t, W / 2, y);
    };
    const bg = col => {
      c.fillStyle = col;
      c.fillRect(0, 0, W, H);
    };
    switch (key) {
      case 'ferrari':
        bg('#d40000');
        c.fillStyle = '#ffd400';
        c.beginPath();
        c.moveTo(W / 2 - 34, 18);
        c.lineTo(W / 2 + 34, 18);
        c.lineTo(W / 2 + 34, 70);
        c.quadraticCurveTo(W / 2, 102, W / 2 - 34, 70);
        c.closePath();
        c.fill();
        c.fillStyle = '#009246';
        c.fillRect(W / 2 - 34, 18, 23, 7);
        c.fillStyle = '#fff';
        c.fillRect(W / 2 - 11, 18, 22, 7);
        c.fillStyle = '#ce2b37';
        c.fillRect(W / 2 + 11, 18, 23, 7);
        txt('F', '#111', 'italic 900 #px Georgia, serif', 48, 54);
        txt('FERRARI', '#ffd400', 'italic 900 #px "Arial Black", Impact, sans-serif', 36, 130);
        break;
      case 'lotus':
        bg('#004225');
        c.fillStyle = '#ffd100';
        c.beginPath();
        c.arc(W / 2, 62, 42, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#004225';
        c.beginPath();
        c.arc(W / 2, 62, 34, 0, Math.PI * 2);
        c.fill();
        txt('LOTUS', '#ffd100', 'bold #px Arial, Helvetica, sans-serif', 24, 62, 62);
        txt('TEAM LOTUS', '#ffd100', 'bold #px Arial, Helvetica, sans-serif', 30, 132);
        break;
      case 'mclaren':
        bg('#ffffff');
        c.fillStyle = '#e8002d';
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(W * 0.62, 0);
        c.lineTo(W * 0.38, H * 0.55);
        c.lineTo(0, H * 0.55);
        c.closePath();
        c.fill();
        txt('McLAREN', '#111827', 'italic 900 #px "Arial Black", Impact, sans-serif', 40, 122);
        break;
      case 'brabham':
        bg('#0b3d91');
        c.fillStyle = '#fff';
        c.fillRect(0, H * 0.55, W, H * 0.45);
        txt('BRABHAM', '#ffffff', 'bold #px Arial, Helvetica, sans-serif', 40, 50);
        txt('RACING', '#0b3d91', 'bold #px Arial, Helvetica, sans-serif', 30, 122);
        break;
      case 'andreamoda':
        bg('#0a0a0a');
        c.fillStyle = '#fff';
        c.fillRect(14, 74, W - 28, 3);
        txt('ANDREA', '#ffffff', 'italic #px Georgia, serif', 46, 44);
        txt('MODA', '#ffffff', 'italic bold #px Georgia, serif', 46, 112);
        break;
      default:
        bg('#700b0b');
    }
  });
  if (key === 'binottocorsa') paintLogo(tex, 0.08);
  TEAM_TEX.set(key, tex);
  return tex;
}

// corsia box: distanze dal bordo interno (muretto, corsia, box)
export const PIT = { wall: 0.9, lane0: 1.25, lane1: 3.7, g0: 3.95, g1: 6.3 };

// ora della gara: colori del cielo, luci e nebbia
export const TIMES = {
  day: {
    skyTop: '#3f86d6',
    skyBot: '#a9c8de',
    fog: 0xa9c8de,
    hemiSky: 0xd6e9f7,
    hemiGround: 0x4a6e36,
    hemiI: 1.15,
    sunCol: 0xfff1d6,
    sunI: 2.4,
    sunDir: [0.6, 1.4, 0.45],
    exp: 0.92,
    cloud: '#ffffff',
    clouds: 14,
    env: 0.55,
    hills: '#5f8a6c',
    bloom: 0.3,
    sky: { turbidity: 3, rayleigh: 2.4, mie: 0.003, mieG: 0.8, gain: 0.42 }
  },
  sunset: {
    skyTop: '#2f3f86',
    skyBot: '#e0956a',
    fog: 0xd99068,
    hemiSky: 0xffd9bd,
    hemiGround: 0x5d6a40,
    hemiI: 1.3,
    sunCol: 0xffb070,
    sunI: 2.5,
    sunDir: [1.3, 0.62, 0.35],
    exp: 1.0,
    cloud: '#ffcfae',
    clouds: 10,
    env: 0.45,
    hills: '#6d4c68',
    bloom: 0.5,
    sky: { turbidity: 10, rayleigh: 2.8, mie: 0.006, mieG: 0.85, gain: 0.55 }
  },
  night: {
    skyTop: '#03060f',
    skyBot: '#1a2a4c',
    fog: 0x111a30,
    hemiSky: 0x6a84c8,
    hemiGround: 0x1c261c,
    hemiI: 0.8,
    sunCol: 0xb4c4ff,
    sunI: 0.75,
    sunDir: [-0.5, 1.2, -0.4],
    exp: 1.25,
    night: true,
    clouds: 0,
    env: 0.12,
    hills: '#141c30',
    bloom: 0.9
  }
};
