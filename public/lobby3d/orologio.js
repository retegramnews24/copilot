// Orologio delle palle da biliardo nella sala giochi (richiesta del proprietario, 10 dicembre 2026, con la foto di un
// orologio vero): quadrante bianco con le 12 palle al posto dei numeri (dall'1 giallo al 12 viola a righe), il
// triangolo, lancette d'ottone e quella rossa dei secondi. Segna l'ora italiana vera (Europe/Rome), uguale per tutti.
// Sul muro sinistro entrando dall'atrio (z 6, quello di flipper, blackjack e roulette), a metà, sopra il blackjack.
import * as THREE from 'three';

export const OROLOGIO = { x: -13, y: 2.45, z: 5.985, raggio: 0.3 };

// palle: [colore, a righe]
const PALLE = [
  ['#f2c21b', false],
  ['#1f4fb4', false],
  ['#d0262b', false],
  ['#5b2a86', false],
  ['#f07a1f', false],
  ['#1d8a46', false],
  ['#8a1f2a', false],
  ['#111114', false],
  ['#f2c21b', true],
  ['#1f4fb4', true],
  ['#d0262b', true],
  ['#5b2a86', true]
];

function quadrante() {
  const S = 1024,
    c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d'),
    m = S / 2;
  // fondo bianco con un'ombra leggera verso il bordo
  const fondo = g.createRadialGradient(m, m * 0.9, S * 0.1, m, m, m);
  fondo.addColorStop(0, '#ffffff');
  fondo.addColorStop(0.85, '#f4f4f2');
  fondo.addColorStop(1, '#dcdcd8');
  g.fillStyle = fondo;
  g.fillRect(0, 0, S, S);
  // triangolo delle palle, a sinistra del centro
  g.save();
  g.translate(m - 150, m - 20);
  g.rotate(-0.1);
  g.lineJoin = 'round';
  g.lineWidth = 16;
  g.strokeStyle = '#141414';
  g.beginPath();
  g.moveTo(-62, -48);
  g.lineTo(62, -48);
  g.lineTo(0, 62);
  g.closePath();
  g.stroke();
  g.restore();
  const r = 62,
    giro = m - 112;
  PALLE.forEach(([colore, righe], i) => {
    const a = ((i + 1) / 12) * Math.PI * 2,
      x = m + Math.sin(a) * giro,
      y = m - Math.cos(a) * giro;
    // ombra sotto la palla
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.beginPath();
    g.ellipse(x + 8, y + 12, r, r * 0.92, 0, 0, Math.PI * 2);
    g.fill();
    g.save();
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = righe ? '#f6f4ee' : colore;
    g.fillRect(x - r, y - r, r * 2, r * 2);
    if (righe) {
      g.fillStyle = colore;
      g.fillRect(x - r, y - r * 0.55, r * 2, r * 1.1);
    }
    // volume: luce in alto a sinistra, buio in basso a destra
    const luce = g.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.05, x, y, r * 1.05);
    luce.addColorStop(0, 'rgba(255,255,255,0.75)');
    luce.addColorStop(0.25, 'rgba(255,255,255,0.12)');
    luce.addColorStop(0.7, 'rgba(0,0,0,0)');
    luce.addColorStop(1, 'rgba(0,0,0,0.38)');
    g.fillStyle = luce;
    g.fillRect(x - r, y - r, r * 2, r * 2);
    g.restore();
    // cerchio bianco col numero
    g.fillStyle = '#fbfaf6';
    g.beginPath();
    g.arc(x, y + 2, r * 0.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#151515';
    g.font = `800 ${i + 1 >= 10 ? 38 : 44}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(i + 1), x, y + 4);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// lancetta: lunga l oltre il perno e c dietro, larga w; gira attorno al perno nel piano dell'orologio
function lancetta(l, c, w, d, mat, z) {
  const geo = new THREE.BoxGeometry(w, l + c, d);
  geo.translate(0, (l - c) / 2, 0);
  const m = new THREE.Mesh(geo, mat);
  m.position.z = z;
  return m;
}

const ORA = new Intl.DateTimeFormat('it-IT', {
  timeZone: 'Europe/Rome',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
  hourCycle: 'h23'
});
// ore, minuti e secondi dell'ora italiana adesso
export function oraItaliana(quando = new Date()) {
  const p = Object.fromEntries(ORA.formatToParts(quando).map(x => [x.type, Number(x.value)]));
  return { h: p.hour % 12, m: p.minute, s: p.second };
}

export function buildOrologio(scene) {
  const { x, y, z, raggio: R } = OROLOGIO;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = Math.PI; // il davanti verso la sala (-z)
  const cassa = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, 0.04, 48).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#f1f1ee', roughness: 0.5 })
  );
  cassa.position.z = 0.02;
  // un po' di luce sua: con le luci viola della sala il bianco veniva grigio-lilla
  const disegno = quadrante();
  const faccia = new THREE.Mesh(
    new THREE.CircleGeometry(R * 0.985, 64),
    new THREE.MeshStandardMaterial({
      map: disegno,
      emissiveMap: disegno,
      emissive: '#ffffff',
      emissiveIntensity: 0.35,
      roughness: 0.45
    })
  );
  faccia.position.z = 0.0405;
  const ottone = new THREE.MeshStandardMaterial({ color: '#c9a03a', roughness: 0.3, metalness: 0.85 });
  const rosso = new THREE.MeshStandardMaterial({ color: '#d0262b', roughness: 0.4 });
  const ore = lancetta(R * 0.48, R * 0.08, 0.018, 0.004, ottone, 0.046);
  const minuti = lancetta(R * 0.72, R * 0.1, 0.012, 0.004, ottone, 0.051);
  const secondi = lancetta(R * 0.8, R * 0.18, 0.005, 0.003, rosso, 0.056);
  const perno = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.024, 16).rotateX(Math.PI / 2), ottone);
  perno.position.z = 0.052;
  g.add(cassa, faccia, ore, minuti, secondi, perno);
  for (const o of g.children) o.castShadow = o === cassa;
  scene.add(g);
  // la lancetta dei secondi va a scatti come un orologio al quarzo; si guarda l'ora 5 volte al secondo
  let ultimo = -1;
  function segna() {
    const { h, m, s } = oraItaliana();
    if (s === ultimo) return;
    ultimo = s;
    const giro = Math.PI * 2;
    secondi.rotation.z = -(s / 60) * giro;
    minuti.rotation.z = -((m + s / 60) / 60) * giro;
    ore.rotation.z = -((h + m / 60) / 12) * giro;
  }
  segna();
  setInterval(segna, 200);
  return g;
}
