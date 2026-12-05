// Schermi delle slot moderne (docs/slot.md, «Slot moderne»), stile da sala giochi al neon: fondo a tema, titolo
// col nome in tubi di neon, jackpot in una cornice con le lampadine che corrono, finestra dei rulli scura con la
// cornice al neon e le luci attorno, pannello coi numeri a LED, tabella delle vincite, scritta dei giri gratis coi
// raggi, insegna, pannello del mobile e fianchi. Le parti ferme si disegnano una volta (cache) e si copiano; a ogni
// passo si ridisegnano solo le luci e le scritte che cambiano. Li usa slot-moderne.js.
import { MODERN_NAMES, TOP, SPECIAL, BONUS, PAY, SCATTER } from '../slot-moderne-rules.js?v=c0bc017803';
import { THEMES, fitFont, rr, tile } from './slot-moderne-disegni.js?v=96ed9713d1';

// colori dei neon per tema: il principale (come i led del mobile) e il secondo
const NEON = {
  pitstop: ['#ffc838', '#ff3a5a'],
  deserto: ['#2fd8c8', '#ff9a3a'],
  forziere: ['#38a8ff', '#ffd870']
};

// scritta al neon: tubo colorato con l'alone e l'anima bianca
export function neon(g, txt, x, y, size, color, family, max = 9999) {
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  fitFont(g, txt, max, Math.round(size), family);
  const lw = Math.max(2, size * 0.08);
  g.shadowColor = color;
  g.shadowBlur = size * 0.55;
  g.lineWidth = lw * 1.4;
  g.strokeStyle = color;
  g.strokeText(txt, x, y);
  g.shadowBlur = size * 0.2;
  g.strokeText(txt, x, y);
  g.shadowColor = '#ffffff';
  g.shadowBlur = size * 0.08;
  g.lineWidth = Math.max(1, lw * 0.45);
  g.strokeStyle = '#ffffff';
  g.strokeText(txt, x, y);
  g.restore();
}
// scritta d'oro piena col bordo scuro e il riflesso (per le cifre grandi)
export function goldText(g, txt, x, y, size, family, max = 9999, glow = '#ffb020') {
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  fitFont(g, txt, max, Math.round(size), family);
  const l = g.createLinearGradient(0, y - size * 0.5, 0, y + size * 0.5);
  l.addColorStop(0, '#fffbe0');
  l.addColorStop(0.45, '#ffd24a');
  l.addColorStop(0.55, '#e09010');
  l.addColorStop(1, '#fff0a0');
  g.shadowColor = glow;
  g.shadowBlur = size * 0.45;
  g.lineWidth = size * 0.12;
  g.strokeStyle = '#3a1a00';
  g.strokeText(txt, x, y);
  g.shadowBlur = 0;
  g.fillStyle = l;
  g.fillText(txt, x, y);
  g.restore();
}
// lampadina accesa (sprite con l'alone, una per colore)
const bulbs = {};
function bulb(color) {
  if (bulbs[color]) return bulbs[color];
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d'),
    r = g.createRadialGradient(16, 16, 1, 16, 16, 16);
  r.addColorStop(0, '#ffffff');
  r.addColorStop(0.25, color);
  r.addColorStop(0.6, color + '55');
  r.addColorStop(1, color + '00');
  g.fillStyle = r;
  g.fillRect(0, 0, 32, 32);
  return (bulbs[color] = c);
}
// lampadine attorno a un rettangolo: lit(k) dice se la k-esima è accesa
export function bulbsAround(g, x, y, w, h, step, size, colorOn, lit) {
  const pts = [];
  const nx = Math.max(2, Math.round(w / step)),
    ny = Math.max(2, Math.round(h / step));
  for (let i = 0; i < nx; i++) pts.push([x + (i * w) / nx, y]);
  for (let i = 0; i < ny; i++) pts.push([x + w, y + (i * h) / ny]);
  for (let i = 0; i < nx; i++) pts.push([x + w - (i * w) / nx, y + h]);
  for (let i = 0; i < ny; i++) pts.push([x, y + h - (i * h) / ny]);
  pts.forEach(([px, py], k) => {
    if (lit(k, pts.length)) g.drawImage(bulb(colorOn), px - size, py - size, size * 2, size * 2);
    else {
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.beginPath();
      g.arc(px, py, size * 0.22, 0, Math.PI * 2);
      g.fill();
    }
  });
}

export function createScreenArt(name) {
  const T = THEMES[name],
    [N1, N2] = NEON[name],
    NAME = MODERN_NAMES[name].toUpperCase();
  const cache = new Map();
  // disegno fermo in un canvas a parte, rifatto solo quando cambia la chiave
  function cached(key, w, h, paint) {
    let c = cache.get(key);
    if (!c) {
      c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      paint(c.getContext('2d'), w, h);
      cache.set(key, c);
      if (cache.size > 24) cache.delete(cache.keys().next().value);
    }
    return c;
  }

  // fondo a tema: carbonio con le strisce (pitstop), cielo stellato sulle dune (deserto), mare di notte (forziere)
  function bg(g, x, y, w, h) {
    g.drawImage(
      cached('bg' + w + 'x' + h, w, h, (c, W, H) => {
        const l = c.createLinearGradient(0, 0, 0, H);
        l.addColorStop(0, T.bg[0]);
        l.addColorStop(1, T.bg[1]);
        c.fillStyle = l;
        c.fillRect(0, 0, W, H);
        if (name === 'pitstop') {
          for (let yy = 0; yy < H; yy += 10)
            for (let xx = 0; xx < W; xx += 10) {
              c.fillStyle = (xx + yy) % 20 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.25)';
              c.fillRect(xx, yy, 10, 10);
            }
          c.strokeStyle = 'rgba(255,200,56,0.08)';
          c.lineWidth = 14;
          for (let k = -H; k < W; k += 70) {
            c.beginPath();
            c.moveTo(k, H);
            c.lineTo(k + H, 0);
            c.stroke();
          }
        } else if (name === 'deserto') {
          c.fillStyle = 'rgba(255,240,200,0.6)';
          for (let k = 0; k < 60; k++) c.fillRect((k * 97) % W, (k * 57) % (H * 0.6), 2, 2);
          for (const [yy, col] of [
            [0.78, 'rgba(160,90,40,0.35)'],
            [0.88, 'rgba(120,60,20,0.45)']
          ]) {
            c.fillStyle = col;
            c.beginPath();
            c.moveTo(0, H);
            for (let xx = 0; xx <= W; xx += 16) c.lineTo(xx, H * yy - Math.sin(xx / 60 + yy * 7) * H * 0.04);
            c.lineTo(W, H);
            c.closePath();
            c.fill();
          }
        } else {
          c.fillStyle = 'rgba(255,255,255,0.6)';
          for (let k = 0; k < 70; k++) c.fillRect((k * 89) % W, (k * 53) % (H * 0.7), 2, 2);
          c.strokeStyle = 'rgba(80,180,255,0.15)';
          c.lineWidth = 3;
          for (let yy = H * 0.7; yy < H; yy += 18) {
            c.beginPath();
            for (let xx = 0; xx <= W; xx += 12) c.lineTo(xx, yy + Math.sin(xx / 22 + yy) * 5);
            c.stroke();
          }
        }
      }),
      x,
      y,
      w,
      h
    );
  }

  // titolo: nome al neon, «JACKPOT» e la cifra d'oro dentro una cornice con le lampadine che corrono
  function title(g, x, y, w, h, { jackpot, clock = 0, win = false, compact = false }) {
    g.drawImage(
      cached('title' + w + 'x' + h + ':' + jackpot + ':' + compact, w, h, (c, W, H) => {
        bg(c, 0, 0, W, H);
        // raggi di luce dal centro
        c.save();
        c.translate(W / 2, H * 0.7);
        for (let k = 0; k < 16; k++) {
          c.rotate((Math.PI * 2) / 16);
          c.fillStyle = k % 2 ? N1 + '14' : N2 + '0c';
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(-W * 0.08, -W);
          c.lineTo(W * 0.08, -W);
          c.closePath();
          c.fill();
        }
        c.restore();
        neon(c, NAME, W / 2, H * (compact ? 0.28 : 0.2), H * (compact ? 0.3 : 0.2), N1, T.font, W - 40);
        const bx = W * 0.14,
          bw = W * 0.72,
          by = H * (compact ? 0.52 : 0.38),
          bh = H * (compact ? 0.42 : 0.52);
        rr(c, bx, by, bw, bh, bh * 0.2);
        const inside = c.createLinearGradient(0, by, 0, by + bh);
        inside.addColorStop(0, 'rgba(0,0,0,0.85)');
        inside.addColorStop(1, 'rgba(40,20,0,0.85)');
        c.fillStyle = inside;
        c.fill();
        c.save();
        c.shadowColor = N2;
        c.shadowBlur = 16;
        c.lineWidth = 4;
        c.strokeStyle = N2;
        c.stroke();
        c.restore();
        neon(c, 'JACKPOT', W / 2, by + bh * 0.25, bh * 0.22, N2, T.font, bw - 30);
        goldText(c, jackpot + ' BTN', W / 2, by + bh * 0.64, bh * 0.42, T.font, bw - 120);
        const s = Math.min(bh * 0.8, W * 0.12);
        c.drawImage(tile(name, TOP), bx - s * 0.75, by + bh / 2 - s / 2, s, s);
        c.drawImage(tile(name, TOP), bx + bw - s * 0.25, by + bh / 2 - s / 2, s, s);
      }),
      x,
      y,
      w,
      h
    );
    // lampadine attorno al jackpot: corrono piano, al jackpot lampeggiano tutte
    const bx = x + w * 0.14,
      bw = w * 0.72,
      by = y + h * (compact ? 0.52 : 0.38),
      bh = h * (compact ? 0.42 : 0.52);
    const step = Math.floor(clock * (win ? 10 : 6));
    bulbsAround(
      g,
      bx + 6,
      by + 6,
      bw - 12,
      bh - 12,
      Math.max(18, bh / 4),
      Math.max(5, bh * 0.07),
      '#ffe27a',
      (k, n) => (win ? step % 2 === 0 : (k + step) % 4 === 0 || (n - k + step) % 7 === 0)
    );
  }

  // dietro ai rulli: colonne scure di vetro con i separatori al neon
  function reelBack(g, x, y, w, h) {
    g.drawImage(
      cached('reels' + w + 'x' + h, w, h, (c, W, H) => {
        const cw = W / 5;
        for (let i = 0; i < 5; i++) {
          const l = c.createLinearGradient(i * cw, 0, (i + 1) * cw, 0);
          l.addColorStop(0, '#05060a');
          l.addColorStop(0.5, T.bg[0]);
          l.addColorStop(1, '#05060a');
          c.fillStyle = l;
          c.fillRect(i * cw, 0, cw, H);
          const v = c.createRadialGradient(i * cw + cw / 2, H / 2, 4, i * cw + cw / 2, H / 2, H * 0.6);
          v.addColorStop(0, N1 + '22');
          v.addColorStop(1, N1 + '00');
          c.fillStyle = v;
          c.fillRect(i * cw, 0, cw, H);
        }
        c.save();
        c.shadowColor = N1;
        c.shadowBlur = 8;
        c.strokeStyle = N1 + 'aa';
        c.lineWidth = 2;
        for (let i = 1; i < 5; i++) {
          c.beginPath();
          c.moveTo(i * cw, 4);
          c.lineTo(i * cw, H - 4);
          c.stroke();
        }
        c.restore();
      }),
      x,
      y,
      w,
      h
    );
  }
  // davanti ai rulli: cornice al neon a due tubi e le lampadine che corrono (veloci mentre gira, tutte alla vincita)
  function reelFrame(g, x, y, w, h, { clock = 0, mode = 'fermo' }) {
    g.save();
    // vetro: riflesso in alto e ombra in basso
    const glass = g.createLinearGradient(0, y, 0, y + h);
    glass.addColorStop(0, 'rgba(255,255,255,0.10)');
    glass.addColorStop(0.18, 'rgba(255,255,255,0)');
    glass.addColorStop(0.82, 'rgba(0,0,0,0)');
    glass.addColorStop(1, 'rgba(0,0,0,0.55)');
    g.fillStyle = glass;
    g.fillRect(x, y, w, h);
    const pulse =
      mode === 'vince' ? (Math.floor(clock * 8) % 2 ? 1 : 0.4) : 0.75 + 0.25 * Math.sin(clock * 3);
    g.globalAlpha = pulse;
    g.shadowColor = N1;
    g.shadowBlur = 18;
    g.lineWidth = 5;
    g.strokeStyle = N1;
    rr(g, x - 3, y - 3, w + 6, h + 6, 14);
    g.stroke();
    g.shadowColor = N2;
    g.shadowBlur = 12;
    g.lineWidth = 3;
    g.strokeStyle = N2;
    rr(g, x - 9, y - 9, w + 18, h + 18, 18);
    g.stroke();
    g.globalAlpha = 1;
    g.shadowBlur = 0;
    g.restore();
    const speed = mode === 'gira' ? 18 : mode === 'vince' ? 10 : 4,
      step = Math.floor(clock * speed);
    bulbsAround(g, x - 9, y - 9, w + 18, h + 18, 26, 7, mode === 'vince' ? '#ffffff' : '#ffe27a', (k, n) =>
      mode === 'vince' ? (k + step) % 2 === 0 : (k + step) % 5 === 0 || (k + step) % 5 === 1
    );
  }

  // in basso: la scritta del momento al neon e tre riquadri a LED (gettoni, puntata, vincita)
  function info(g, x, y, w, h, { a, b, credit, bet, win, clock = 0, hot = false }) {
    bg(g, x, y, w, h);
    g.save();
    g.shadowColor = N1;
    g.shadowBlur = 10;
    g.fillStyle = N1;
    g.fillRect(x, y, w, 3);
    g.restore();
    const tall = h > 150,
      msgH = tall ? 70 : 30;
    const flash = hot && Math.floor(clock * 6) % 2;
    neon(g, a, x + w / 2, y + (tall ? 34 : 18), tall ? 40 : 24, flash ? '#ffffff' : N1, T.font, w - 30);
    if (b) {
      g.save();
      g.fillStyle = T.text;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      fitFont(g, b, w - 30, tall ? 20 : 14, 'Arial');
      g.fillText(b, x + w / 2, y + (tall ? 62 : 0));
      g.restore();
    }
    // riquadri a LED
    const boxes = [
      ['GETTONI', credit],
      ['PUNTATA', bet],
      ['VINCITA', win]
    ];
    const by = y + msgH + (tall ? 8 : 4),
      bh = tall ? 58 : h - msgH - 8,
      bw = (w - 40) / 3;
    boxes.forEach(([label, value], i) => {
      const bx = x + 12 + i * (bw + 8);
      rr(g, bx, by, bw, bh, 8);
      g.fillStyle = 'rgba(0,0,0,0.75)';
      g.fill();
      g.save();
      g.shadowColor = N2;
      g.shadowBlur = 8;
      g.strokeStyle = N2;
      g.lineWidth = 2;
      g.stroke();
      g.restore();
      g.save();
      g.fillStyle = N2;
      g.font = 'bold ' + Math.round(bh * 0.24) + 'px Arial';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(label, bx + bw / 2, by + bh * 0.24);
      g.shadowColor = '#ff3a1a';
      g.shadowBlur = 10;
      g.fillStyle = '#ff6a3a';
      fitFont(g, String(value), bw - 12, Math.round(bh * 0.5), '"Courier New", monospace');
      g.fillText(String(value), bx + bw / 2, by + bh * 0.66);
      g.restore();
    });
    return by + bh;
  }
  // tabella delle vincite in una cornice al neon
  function pays(g, x, y, w, h, freeSym = -1) {
    g.drawImage(
      cached('pays' + w + 'x' + h + ':' + freeSym, w, h, (c, W, H) => {
        rr(c, 6, 6, W - 12, H - 12, 12);
        c.fillStyle = 'rgba(0,0,0,0.55)';
        c.fill();
        c.save();
        c.shadowColor = N1;
        c.shadowBlur = 10;
        c.strokeStyle = N1 + 'cc';
        c.lineWidth = 2;
        c.stroke();
        c.restore();
        const rows = [
          [TOP, 'JACKPOT', PAY[TOP][4], PAY[TOP][3]],
          [7, PAY[7][5], PAY[7][4], PAY[7][3]],
          [6, PAY[6][5], PAY[6][4], PAY[6][3]],
          [5, PAY[5][5], PAY[5][4], PAY[5][3]],
          [4, PAY[4][5], PAY[4][4], PAY[4][3]],
          [SPECIAL, SCATTER[5], SCATTER[4], SCATTER[3]],
          [BONUS, 'MINIGIOCO', '', '']
        ];
        if (H < 230) {
          // poco spazio: due colonne, ogni simbolo con «5 · 4 · 3» accanto
          const list = rows.slice(0, 6),
            per = 3,
            cw = (W - 24) / 2,
            rh = (H - 20 - (freeSym >= 0 ? 0 : 0)) / per;
          list.forEach(([s, ...v], i) => {
            const cx = 12 + Math.floor(i / per) * cw,
              cy = 10 + (i % per) * rh,
              ts = Math.min(rh, 64);
            c.drawImage(
              tile(name, freeSym >= 0 && i === 5 ? freeSym : s),
              cx + 4,
              cy + (rh - ts) / 2,
              ts,
              ts
            );
            const txt = freeSym >= 0 && i === 5 ? 'SI ALLARGA' : v.join(' · ');
            if (s === TOP || (freeSym >= 0 && i === 5))
              neon(c, txt, cx + ts + (cw - ts) / 2, cy + rh / 2, rh * 0.32, N2, 'Arial', cw - ts - 12);
            else goldText(c, txt, cx + ts + (cw - ts) / 2, cy + rh / 2, rh * 0.36, 'Arial', cw - ts - 12);
          });
          return;
        }
        const head = 26,
          rh = Math.min(44, (H - head - 14 - (freeSym >= 0 ? 60 : 0)) / rows.length);
        c.textBaseline = 'middle';
        c.textAlign = 'center';
        c.fillStyle = N2;
        c.font = 'bold 14px Arial';
        const cols = [W * 0.42, W * 0.62, W * 0.82];
        ['×5', '×4', '×3'].forEach((t, i) => c.fillText(t, cols[i], 22));
        rows.forEach(([s, ...v], i) => {
          const yy = 6 + head + i * rh;
          if (i % 2) {
            c.fillStyle = 'rgba(255,255,255,0.05)';
            c.fillRect(12, yy, W - 24, rh);
          }
          c.drawImage(tile(name, s), 22, yy, rh, rh);
          if (s === BONUS || s === TOP) {
            neon(
              c,
              String(v[0]),
              s === BONUS ? W * 0.6 : cols[0],
              yy + rh / 2,
              rh * 0.42,
              s === BONUS ? '#ff5a3a' : '#ffd24a',
              'Arial',
              W * 0.42
            );
            if (s === TOP)
              v.slice(1).forEach((t, k) =>
                goldText(c, String(t), cols[k + 1], yy + rh / 2, rh * 0.48, 'Arial')
              );
          } else v.forEach((t, k) => goldText(c, String(t), cols[k], yy + rh / 2, rh * 0.48, 'Arial'));
        });
        if (freeSym >= 0) {
          neon(c, 'SI ALLARGA', W * 0.4, H - 40, 20, N2, T.font, W * 0.6);
          c.drawImage(tile(name, freeSym), W * 0.72, H - 70, 56, 56);
        }
      }),
      x,
      y,
      w,
      h
    );
  }
  // scritta grande coi raggi che girano (giri gratis, minigioco, jackpot)
  function burst(g, x, y, w, h, text, sym = -1, clock = 0, color = N1) {
    g.save();
    g.fillStyle = 'rgba(0,0,0,0.78)';
    g.fillRect(x, y, w, h);
    g.translate(x + w / 2, y + h / 2);
    g.rotate(clock * 0.8);
    for (let k = 0; k < 18; k++) {
      g.rotate((Math.PI * 2) / 18);
      g.fillStyle = k % 2 ? color + '30' : '#ffffff14';
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(-h * 0.18, -Math.max(w, h));
      g.lineTo(h * 0.18, -Math.max(w, h));
      g.closePath();
      g.fill();
    }
    g.restore();
    const big = 1 + 0.06 * Math.sin(clock * 8);
    neon(g, text, x + w / 2, y + h * (sym >= 0 ? 0.24 : 0.5), h * 0.2 * big, color, T.font, w - 30);
    if (sym >= 0) {
      const s = h * 0.5 * big;
      g.drawImage(tile(name, sym), x + w / 2 - s / 2, y + h * 0.4, s, s);
    }
  }
  // insegna in cima al mobile
  function sign(c, jackpot) {
    const g = c.getContext('2d');
    title(g, 0, 0, c.width, c.height, { jackpot, compact: true });
  }
  // pannello davanti al mobile
  function panel(c) {
    const g = c.getContext('2d'),
      W = c.width,
      H = c.height;
    bg(g, 0, 0, W, H);
    g.drawImage(tile(name, SPECIAL), 14, 40, 210, 210);
    neon(g, MODERN_NAMES[name], 370, 70, 40, N1, T.font, 260);
    neon(g, '10 LINEE · GIRI · BONUS', 370, 140, 22, N2, 'Arial', 260);
    goldText(g, 'PUNTA 1 · 2 · 5 · 10', 370, 190, 26, 'Arial', 260);
    neon(g, 'BINOTTOLAND', 370, 244, 26, '#ffffff', T.font, 260);
    g.save();
    g.shadowColor = N1;
    g.shadowBlur = 14;
    g.strokeStyle = N1;
    g.lineWidth = 5;
    rr(g, 6, 6, W - 12, H - 12, 16);
    g.stroke();
    g.restore();
  }
  return {
    N1,
    N2,
    bg,
    title,
    reelBack,
    reelFrame,
    info,
    pays,
    burst,
    sign,
    panel,
    side: c => paintSide(c, name)
  };
}

// fianchi disegnati, come i cabinati della sala giochi (cabinet-art.js): stesso disegno sui due lati, 300 × 1280
export function paintSide(c, name) {
  const T = THEMES[name];
  const g = c.getContext('2d'),
    W = 300,
    H = 1280;
  const vtext = (txt, x, y, size, color) => {
    g.save();
    g.translate(x, y);
    g.rotate(-Math.PI / 2);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    fitFont(g, txt, H * 0.62, size, T.font);
    g.lineWidth = 8;
    g.strokeStyle = '#000';
    g.strokeText(txt, 0, 0);
    g.fillStyle = color;
    g.fillText(txt, 0, 0);
    g.restore();
  };
  const sym = (idx, x, y, s) => g.drawImage(tile(name, idx), x - s / 2, y - s / 2, s, s);
  if (name === 'pitstop') {
    // fibra di carbonio, banda d'oro, bandiera a scacchi in cima, linee della velocità
    g.fillStyle = '#121214';
    g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 12)
      for (let x = 0; x < W; x += 12) {
        g.fillStyle = (x + y) % 24 ? '#1c1c20' : '#0e0e10';
        g.fillRect(x, y, 12, 12);
      }
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 10; c++) {
        g.fillStyle = (r + c) % 2 ? '#111' : '#f4f4f4';
        g.fillRect(c * 30, r * 30, 30, 30);
      }
    const gold = g.createLinearGradient(0, 0, W, 0);
    gold.addColorStop(0, '#8a6010');
    gold.addColorStop(0.5, '#ffe27a');
    gold.addColorStop(1, '#8a6010');
    g.fillStyle = gold;
    g.fillRect(W * 0.62, 90, 26, H - 90);
    g.strokeStyle = 'rgba(255,210,74,0.35)';
    g.lineWidth = 4;
    for (let k = 0; k < 9; k++) {
      g.beginPath();
      g.moveTo(10, 300 + k * 90);
      g.lineTo(W * 0.5, 260 + k * 90);
      g.stroke();
    }
    sym(TOP, W / 2, 240, 220);
    sym(SPECIAL, W / 2, H - 190, 240);
    vtext(MODERN_NAMES[name].toUpperCase(), W * 0.3, H * 0.55, 64, '#ffd24a');
  } else if (name === 'deserto') {
    // tramonto sulle dune, il sole, la piramide e lo scarabeo
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#2a1440');
    sky.addColorStop(0.45, '#c0502a');
    sky.addColorStop(0.7, '#ffb04a');
    sky.addColorStop(1, '#e8a050');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,0.7)';
    for (let k = 0; k < 30; k++) g.fillRect((k * 97) % W, (k * 61) % 380, 3, 3);
    g.beginPath();
    g.arc(W * 0.55, H * 0.6, 90, 0, Math.PI * 2);
    g.fillStyle = '#ffe07a';
    g.fill();
    g.fillStyle = '#6a3a18';
    g.beginPath();
    g.moveTo(W * 0.1, H * 0.78);
    g.lineTo(W * 0.5, H * 0.58);
    g.lineTo(W * 0.95, H * 0.78);
    g.closePath();
    g.fill();
    for (const [y, c] of [
      [0.8, '#c88a3a'],
      [0.88, '#b0702a'],
      [0.95, '#8a5018']
    ]) {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(0, H * y);
      for (let x = 0; x <= W; x += 20) g.lineTo(x, H * y - Math.sin(x / 40 + y * 9) * 22);
      g.lineTo(W, H);
      g.lineTo(0, H);
      g.closePath();
      g.fill();
    }
    sym(TOP, W / 2, 200, 220);
    sym(5, W * 0.7, H - 120, 150);
    sym(SPECIAL, W * 0.3, H - 110, 150);
    vtext(MODERN_NAMES[name].toUpperCase(), W * 0.22, H * 0.4, 60, '#fff0c0');
  } else {
    // mare di notte, la luna, la nave, l'isola con la palma e il forziere
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#02081a');
    sky.addColorStop(0.6, '#0c2a5a');
    sky.addColorStop(1, '#0a3a6a');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff';
    for (let k = 0; k < 40; k++) g.fillRect((k * 89) % W, (k * 53) % 700, 2, 2);
    g.beginPath();
    g.arc(W * 0.7, 150, 55, 0, Math.PI * 2);
    g.fillStyle = '#fff6d0';
    g.fill();
    g.beginPath();
    g.arc(W * 0.78, 135, 50, 0, Math.PI * 2);
    g.fillStyle = '#02081a';
    g.fill();
    // isola e palma
    g.fillStyle = '#d8b070';
    g.beginPath();
    g.ellipse(W * 0.3, H * 0.86, 130, 40, 0, Math.PI, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#6a4018';
    g.lineWidth = 12;
    g.beginPath();
    g.moveTo(W * 0.3, H * 0.86 - 30);
    g.quadraticCurveTo(W * 0.25, H * 0.76, W * 0.35, H * 0.7);
    g.stroke();
    g.fillStyle = '#2a8a3a';
    for (let k = 0; k < 5; k++) {
      g.beginPath();
      g.ellipse(W * 0.35, H * 0.7, 80, 16, -0.6 + k * 0.5, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = 'rgba(120,200,255,0.5)';
    g.lineWidth = 4;
    for (let y = H * 0.88; y < H; y += 26) {
      g.beginPath();
      for (let x = 0; x <= W; x += 15) g.lineTo(x, y + Math.sin(x / 25 + y) * 6);
      g.stroke();
    }
    sym(7, W / 2, H * 0.5, 230);
    sym(TOP, W / 2, 330, 200);
    sym(SPECIAL, W * 0.72, H - 120, 150);
    vtext(MODERN_NAMES[name].toUpperCase(), W * 0.18, H * 0.45, 56, '#ffd870');
  }
  // cornice
  g.strokeStyle = T.frame;
  g.lineWidth = 10;
  g.strokeRect(5, 5, W - 10, H - 10);
}
