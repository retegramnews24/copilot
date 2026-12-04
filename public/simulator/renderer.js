import { shapes, position } from './geometry.js?v=89eefaaa57';
import { pitLayout, pitPosition, clearance } from './pit-layout.js?v=6932654251';
let cached = null,
  canvas = null,
  camera = { zoom: 1, x: 0, y: 0 },
  pointer = null;
export function getCamera() {
  return { ...camera };
}
export function setCamera(value) {
  if (value && ['zoom', 'x', 'y'].every(k => Number.isFinite(value[k])))
    camera = {
      zoom: Math.max(1, Math.min(4, value.zoom)),
      x: Math.max(-2000, Math.min(2000, value.x)),
      y: Math.max(-2000, Math.min(2000, value.y))
    };
}
export function resetCamera() {
  camera = { zoom: 1, x: 0, y: 0 };
}
export function attachCanvas(el) {
  canvas = el;
  el.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      camera.zoom = Math.max(1, Math.min(4, camera.zoom - e.deltaY * 0.0015));
    },
    { passive: false }
  );
  // One finger pans, two fingers pinch-zoom, a double tap zooms in (or back to fit).
  const touches = new Map();
  let pinch = null,
    lastTap = 0;
  const zoomAt = (zoom, cx, cy) => {
    const r = el.getBoundingClientRect(),
      next = Math.max(1, Math.min(4, zoom)),
      k = next / camera.zoom,
      px = cx - r.left - r.width / 2,
      py = cy - r.top - r.height / 2;
    camera.x = px - (px - camera.x) * k;
    camera.y = py - (py - camera.y) * k;
    camera.zoom = next;
  };
  el.onpointerdown = e => {
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    el.setPointerCapture(e.pointerId);
    if (touches.size === 2) {
      const [a, b] = [...touches.values()];
      pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, zoom: camera.zoom };
      pointer = null;
      return;
    }
    const now = performance.now();
    if (now - lastTap < 300) {
      zoomAt(camera.zoom > 1.5 ? 1 : 2.5, e.clientX, e.clientY);
      if (camera.zoom === 1) camera.x = camera.y = 0;
      lastTap = 0;
    } else lastTap = now;
    pointer = { x: e.clientX, y: e.clientY };
  };
  el.onpointermove = e => {
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && touches.size >= 2) {
      const [a, b] = [...touches.values()];
      zoomAt((pinch.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.dist, (a.x + b.x) / 2, (a.y + b.y) / 2);
      return;
    }
    if (!pointer) return;
    camera.x += e.clientX - pointer.x;
    camera.y += e.clientY - pointer.y;
    pointer = { x: e.clientX, y: e.clientY };
  };
  el.onpointerup = el.onpointercancel = e => {
    touches.delete(e.pointerId);
    if (touches.size < 2) pinch = null;
    pointer = null;
  };
}
function landscape(idx) {
  const pts = shapes[idx],
    bg = document.createElement('canvas');
  bg.width = 2000;
  bg.height = 1300;
  const g = bg.getContext('2d');
  g.scale(2, 2);
  const urban = idx === 12,
    water = [4, 5, 10, 12].includes(idx);
  let seed = 291 + idx;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const gradient = g.createLinearGradient(0, 0, 1000, 650);
  gradient.addColorStop(0, urban ? '#6b766f' : '#4c6850');
  gradient.addColorStop(0.55, urban ? '#59696b' : '#35583e');
  gradient.addColorStop(1, urban ? '#354f59' : '#233f33');
  g.fillStyle = gradient;
  g.fillRect(0, 0, 1000, 650);
  for (let i = 0; i < 8000; i++) {
    g.fillStyle = i % 2 ? '#bfd39b09' : '#122a200f';
    g.fillRect(rand() * 1000, rand() * 650, rand() * 8, 1 + rand() * 2);
  }
  if (water) {
    g.fillStyle = '#265968';
    g.beginPath();
    g.moveTo(0, 550);
    g.bezierCurveTo(100, 440, 160, 590, 340, 560);
    g.bezierCurveTo(510, 530, 700, 720, 1000, 580);
    g.lineTo(1000, 650);
    g.lineTo(0, 650);
    g.fill();
    g.strokeStyle = '#7dc1bc18';
    g.lineWidth = 1;
    for (let i = 0; i < 120; i++) {
      const x = rand() * 1000,
        y = 570 + rand() * 80;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 15 + rand() * 30, y);
      g.stroke();
    }
  }
  if (urban) {
    for (let i = 0; i < 22; i++) {
      const x = 130 + i * 37,
        y = 610 + Math.sin(i) * 12;
      g.save();
      g.translate(x, y);
      g.rotate(-0.25);
      g.fillStyle = '#112c3a88';
      g.beginPath();
      g.ellipse(2, 3, 5, 15, 0, 0, 7);
      g.fill();
      g.fillStyle = '#e1e8de';
      g.beginPath();
      g.ellipse(0, 0, 4, 13, 0, 0, 7);
      g.fill();
      g.fillStyle = '#688795';
      g.fillRect(-2, -5, 4, 10);
      g.restore();
    }
  }
  const near = (x, y, r) => pts.some(p => (p[0] * 1000 - x) ** 2 + (p[1] * 650 - y) ** 2 < r * r);
  for (let i = 0; i < 1600; i++) {
    const x = rand() * 1000,
      y = rand() * 650;
    if (near(x, y, 29) || (water && y > 555)) continue;
    if (urban) {
      if (i > 220) continue;
      const a = 8 + rand() * 16,
        b = 7 + rand() * 13;
      g.fillStyle = '#142e3355';
      g.fillRect(x + 4, y + 5, a, b);
      g.fillStyle = ['#b2b2a2', '#929d98', '#d2c9aa', '#a3aaa4'][i % 4];
      g.fillRect(x, y, a, b);
      g.fillStyle = '#586c6d';
      g.fillRect(x + 2, y + 2, a - 4, b - 4);
      g.fillStyle = '#dfe8df99';
      for (let n = 3; n < a - 3; n += 4) g.fillRect(x + n, y + 2, 2, 2);
    } else {
      const r = 3 + rand() * 7;
      g.fillStyle = '#061d1b50';
      g.beginPath();
      g.ellipse(x + 4, y + 5, r * 1.4, r * 0.8, 0, 0, 7);
      g.fill();
      const gr = g.createRadialGradient(x - 2, y - 3, 1, x, y, r);
      gr.addColorStop(0, ['#5b7947', '#507447', '#648050'][i % 3]);
      gr.addColorStop(1, '#234b35');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    }
  }
  const path = new Path2D();
  pts.forEach((p, i) => (i ? path.lineTo(p[0] * 1000, p[1] * 650) : path.moveTo(p[0] * 1000, p[1] * 650)));
  path.closePath();
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = '#182d2790';
  g.lineWidth = 29;
  g.stroke(path);
  g.strokeStyle = urban ? '#8e989a' : '#71947c';
  g.lineWidth = 34;
  g.stroke(path);
  g.strokeStyle = '#acac8f';
  g.lineWidth = 24;
  g.stroke(path);
  g.strokeStyle = '#c6bea0';
  g.lineWidth = 21;
  g.stroke(path);
  g.strokeStyle = '#ede8d8';
  g.lineWidth = 17;
  g.stroke(path); // Curbs follow corners rather than painting a continuous red stripe along straights.
  for (let j = 0; j < 600; j++) {
    const a = position(j / 600, pts),
      b = position((j + 1) / 600, pts),
      before = position((j - 3) / 600, pts),
      after = position((j + 3) / 600, pts);
    if (Math.abs(Math.atan2(Math.sin(after[2] - before[2]), Math.cos(after[2] - before[2]))) < 0.14) continue;
    g.strokeStyle = j % 2 ? '#efeee1' : '#d65050';
    g.lineWidth = 17;
    g.beginPath();
    g.moveTo(a[0] * 1000, a[1] * 650);
    g.lineTo(b[0] * 1000, b[1] * 650);
    g.stroke();
  }
  g.strokeStyle = '#a6afa6';
  g.lineWidth = 13.5;
  g.stroke(path);
  g.strokeStyle = '#2b343a';
  g.lineWidth = 12;
  g.stroke(path);
  g.strokeStyle = '#3d474b';
  g.lineWidth = 9;
  g.stroke(path);
  g.strokeStyle = '#ffffff06';
  g.lineWidth = 3;
  g.stroke(path);
  const pit = pitLayout(idx);
  g.save();
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.beginPath();
  pit.lane.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  g.strokeStyle = '#dae4d2';
  g.lineWidth = pit.width + 2;
  g.stroke();
  g.strokeStyle = '#63747b';
  g.lineWidth = pit.width;
  g.stroke();
  g.strokeStyle = '#f6cf72';
  g.lineWidth = 0.7;
  g.setLineDash([3, 3]);
  g.stroke();
  g.setLineDash([]);
  for (const [j, p] of pit.garage.entries()) {
    g.save();
    g.translate(...p);
    g.rotate(pit.angle);
    g.scale(pit.garageSize / 8, pit.garageSize / 8);
    g.shadowColor = '#07151bbb';
    g.shadowBlur = 5;
    g.shadowOffsetY = 3;
    g.fillStyle = '#e3e4d6';
    g.fillRect(-4, -5, 8, 10);
    g.shadowBlur = 0;
    g.shadowOffsetY = 0;
    g.fillStyle = ['#de5e62', '#42c8bd', '#e2b54f', '#658ff0', '#b993e1'][j % 5];
    g.fillRect(-3, -4, 6, 3);
    g.fillStyle = '#344852';
    g.fillRect(-3, 1, 6, 3);
    g.restore();
  }
  g.restore();
  const st = position(pit.phase, pts);
  g.save();
  g.translate(st[0] * 1000, st[1] * 650);
  g.rotate(st[2]);
  for (let a = 0; a < 2; a++)
    for (let b = 0; b < 8; b++) {
      g.fillStyle = (a + b) % 2 ? '#0a1119' : '#eeeedd';
      g.fillRect(a * 1.8 - 2, b * 1.4 - 5.6, 1.8, 1.4);
    }
  g.restore();
  // Grandstands stand clear of the centerline; scenery is deliberately stylised.
  for (const f of [0.08, 0.35, 0.66, 0.83]) {
    const p = position(f, pts);
    const gx = p[0] * 1000 - Math.sin(p[2]) * 26,
      gy = p[1] * 650 + Math.cos(p[2]) * 26;
    if (
      clearance(
        [gx, gy],
        pts.map(q => [q[0] * 1000, q[1] * 650])
      ) < 22 ||
      clearance([gx, gy], pit.lane) < 28 ||
      pit.garage.some(q => Math.hypot(gx - q[0], gy - q[1]) < 28)
    )
      continue;
    g.save();
    g.translate(p[0] * 1000, p[1] * 650);
    g.rotate(p[2]);
    g.fillStyle = '#12242d55';
    g.fillRect(-20, 25, 48, 14);
    g.fillStyle = '#b2b8af';
    g.fillRect(-23, 20, 48, 12);
    for (let j = 0; j < 4; j++) {
      g.strokeStyle = j % 2 ? '#718594' : '#557083';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(-21, 22 + j * 2);
      g.lineTo(22, 22 + j * 2);
      g.stroke();
    }
    g.restore();
  }
  if (idx === 0)
    for (const [label, f] of [
      ['LA SOURCE', 0.025],
      ['EAU ROUGE', 0.12],
      ['KEMMEL', 0.23],
      ['LES COMBES', 0.35],
      ['POUHON', 0.55],
      ['STAVELOT', 0.73],
      ['BLANCHIMONT', 0.85],
      ['BUS STOP', 0.96]
    ]) {
      const p = position(f, pts);
      g.font = '600 9.2px system-ui';
      const tw = g.measureText(label).width;
      g.fillStyle = '#0b2426bb';
      g.fillRect(p[0] * 1000 - 3, p[1] * 650 - 25, tw + 8, 13);
      g.fillStyle = '#d4e6c9';
      g.fillText(label, p[0] * 1000 + 1, p[1] * 650 - 16);
    }
  return bg;
}
export function draw(data, follow, followCamera, received) {
  if (!canvas || !canvas.isConnected || !data) return;
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (w < 2 || h < 2) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const x = canvas.getContext('2d'),
    r = data.race,
    idx = Math.min(r?.round ?? data.round, 12),
    pts = shapes[idx];
  if (cached?.idx !== idx) cached = { idx, image: landscape(idx) };
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.fillStyle = '#13271f';
  x.fillRect(0, 0, w, h);
  const scale = Math.min(w / 1000, h / 650) * 1.04;
  // Keep the map on screen: at zoom 1 it stays centred and whole, zoomed in it can pan to its edges.
  const maxX = (1000 * scale * camera.zoom - w) / 2 + 12,
    maxY = (650 * scale * camera.zoom - h) / 2 + 12;
  camera.x = Math.max(-Math.max(12, maxX), Math.min(Math.max(12, maxX), camera.x));
  camera.y = Math.max(-Math.max(12, maxY), Math.min(Math.max(12, maxY), camera.y));
  const dt = Math.min(3.3, Math.max(0, (performance.now() - received) / 1000));
  const progress = c =>
    c.progress +
    (r.active && !c.finished && !c.dnf && !c.pitTime
      ? ((c.speed || 0) / 3600 / data.tracks[idx][1]) * dt
      : 0);
  x.save();
  x.translate(w / 2 + camera.x, h / 2 + camera.y);
  x.scale(scale * camera.zoom, scale * camera.zoom);
  const tracked = r?.cars.find(c => c.id === follow);
  if (followCamera && tracked) {
    const p = tracked.pitTime
      ? pitPosition(idx, 0.5)
      : position(progress(tracked) + pitLayout(idx).phase, pts);
    x.scale(2, 2);
    x.translate(-p[0] * 1000, -p[1] * 650);
  } else x.translate(-500, -325);
  x.drawImage(cached.image, 0, 0, 1000, 650);
  for (const c of r?.cars || []) {
    if (c.dnf) continue;
    const pitFraction = c.pitTime ? (c.pitTotal ? 1 - c.pitTime / c.pitTotal : 0.5) : 0;
    const p = c.pitTime
      ? pitPosition(
          idx,
          pitFraction < 0.2 ? pitFraction * 2.5 : pitFraction > 0.8 ? 0.5 + (pitFraction - 0.8) * 2.5 : 0.5
        )
      : position(progress(c) + pitLayout(idx).phase, pts);
    x.save();
    x.translate(p[0] * 1000, p[1] * 650);
    x.rotate(p[2]);
    x.translate(0, c.pitTime ? 0 : ((Number(c.slot) || 0) - 0.5) * 2);
    const colors = c.colors;
    x.shadowColor = '#06101bcc';
    x.shadowBlur = 2;
    x.shadowOffsetY = 2;
    x.fillStyle = '#090d13';
    for (const a of [-4, 3]) for (const b of [-4, 2]) x.fillRect(a, b, 2.5, 2);
    x.strokeStyle = '#8d989e';
    x.lineWidth = 0.45;
    x.beginPath();
    x.moveTo(-3, -3);
    x.lineTo(0, 0);
    x.lineTo(-3, 3);
    x.moveTo(4, -3);
    x.lineTo(1, 0);
    x.lineTo(4, 3);
    x.stroke();
    x.fillStyle = colors[0];
    x.beginPath();
    x.moveTo(7, 0);
    x.lineTo(2, -1.2);
    x.lineTo(0, -2);
    x.lineTo(-4, -2.5);
    x.lineTo(-5, 0);
    x.lineTo(-4, 2.5);
    x.lineTo(0, 2);
    x.lineTo(2, 1.2);
    x.closePath();
    x.fill();
    x.shadowBlur = 0;
    x.shadowOffsetY = 0;
    x.fillStyle = colors[1] || colors[0];
    x.fillRect(-4, -0.6, 10, 1.2);
    x.fillStyle = colors[2] || colors[0];
    x.fillRect(-6, -3.3, 1.6, 6.6);
    x.fillRect(5, -3.2, 1.5, 6.4);
    x.fillStyle = '#0c1724';
    x.beginPath();
    x.ellipse(0, 0, 1.7, 1, 0, 0, 7);
    x.fill();
    x.fillStyle = '#eee8cb';
    x.beginPath();
    x.arc(0.4, 0, 0.6, 0, 7);
    x.fill();
    if (c.id === follow) {
      x.strokeStyle = '#ffe2a1';
      x.lineWidth = 0.8;
      x.beginPath();
      x.arc(0, 0, 10, 0, 7);
      x.stroke();
    }
    x.restore();
  }
  x.restore();
}
