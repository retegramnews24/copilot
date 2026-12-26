// Segnapunti a LED dentro i tavoli di air hockey e calcio balilla (scelta del proprietario, 26 dicembre 2026: niente
// punteggio sullo schermo, solo quello del tavolo). Chi gioca vede un display basso e inclinato sul bordo di fronte a sé;
// c'è solo mentre gioca, per chi guarda i tavoli restano com'erano. I modelli e le luci calcolate non cambiano.
import * as THREE from 'three';

const LARGO = 1024,
  ALTO = 192;

// un disegno solo, usato da tutti i display dello stesso tavolo
// girata: come le immagini dei modelli glTF (serve ai display fatti in Blender)
export function creaDisegno(colori) {
  const tela = document.createElement('canvas');
  tela.width = LARGO;
  tela.height = ALTO;
  const tex = new THREE.CanvasTexture(tela);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false; // come le immagini dei modelli glTF: altrimenti scritte e numeri vengono sottosopra
  tex.anisotropy = 8;
  let visto = '';
  // punti: [rosso, blu]; sopra e sotto: le due righe in mezzo; tinta: colore della riga sopra
  function scrivi({ punti, sopra = '', sotto = '', tinta = '#ffe9a8' }) {
    const chiave = [...punti, sopra, sotto, tinta].join('|');
    if (chiave === visto) return;
    visto = chiave;
    const c = tela.getContext('2d');
    c.fillStyle = '#05060a';
    c.fillRect(0, 0, LARGO, ALTO);
    for (const s of [0, 1]) {
      const cx = s ? 842 : 182,
        fondo = c.createRadialGradient(cx, 96, 10, cx, 96, 190);
      fondo.addColorStop(0, s ? 'rgba(59,139,255,.22)' : 'rgba(255,75,62,.22)');
      fondo.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = fondo;
      c.fillRect(s ? 512 : 0, 0, 512, ALTO);
      const cifre = String(punti[s]).padStart(2, '0');
      [...cifre].forEach((n, i) => cifra(c, cx - 93 + i * 110, 23, 146, Number(n), colori[s]));
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    riga(c, sopra, 66, 46, tinta);
    riga(c, sotto, 134, 40, '#9fb3c8');
    tex.needsUpdate = true;
  }
  return { tex, scrivi };
}

// una riga al centro, più piccola se non ci sta tra le cifre
function riga(c, testo, y, corpo, tinta) {
  c.fillStyle = tinta;
  c.font = `bold ${corpo}px system-ui, sans-serif`;
  const w = c.measureText(testo).width;
  if (w > 410) c.font = `bold ${Math.floor((corpo * 410) / w)}px system-ui, sans-serif`;
  c.fillText(testo, 512, y);
}

// cifre a sette segmenti, anche quelli spenti come sui segnapunti veri
function cifra(c, x, y, h, n, colore) {
  const w = h * 0.52,
    s = h * 0.1,
    m = h / 2;
  const acceso = [0x77, 0x24, 0x5d, 0x6d, 0x2e, 0x6b, 0x7b, 0x25, 0x7f, 0x6f][n];
  const segmenti = [
    [0, 0, 1],
    [0, 0, 0],
    [w, 0, 0],
    [0, m, 1],
    [0, m, 0],
    [w, m, 0],
    [0, h, 1]
  ]; // alto, alto sx, alto dx, mezzo, basso sx, basso dx, basso
  segmenti.forEach(([a, b, steso], i) => {
    const su = (acceso >> i) & 1;
    c.fillStyle = su ? colore : 'rgba(255,255,255,.055)';
    c.shadowBlur = su ? 18 : 0;
    c.shadowColor = colore;
    c.beginPath();
    const l = (steso ? w : m) - s * 0.5,
      p = (u, v) => (steso ? [x + a + s * 0.25 + u, y + b + v] : [x + a + v, y + b + s * 0.25 + u]);
    [
      [0, 0],
      [s / 2, -s / 2],
      [l - s / 2, -s / 2],
      [l, 0],
      [l - s / 2, s / 2],
      [s / 2, s / 2]
    ].forEach(([u, v], j) => c[j ? 'lineTo' : 'moveTo'](...p(u, v)));
    c.fill();
  });
  c.shadowBlur = 0;
}

// Il display basso: una cassetta nera sottile col disegno davanti. gruppo: il tavolo (y in su); at: il centro del suo
// bordo in basso; gira: attorno a y (0 guarda verso +z); inclina: quanto si piega all'indietro. Nascosto finché mostra(true)
export function creaDisplay(gruppo, tex, { largo, at, gira, inclina = 0.7 }) {
  const alto = (largo * ALTO) / LARGO,
    B = 0.012; // cornice
  const radice = new THREE.Group();
  radice.name = 'segnapunti_basso';
  radice.userData.nonUnire = radice.userData.mobile = true; // fuori dalle unioni e dalle luci calcolate
  radice.visible = false;
  radice.position.set(...at);
  radice.rotation.set(-inclina, gira, 0, 'YXZ');
  const cassa = new THREE.Mesh(
    new THREE.BoxGeometry(largo + 2 * B, alto + 2 * B, 0.02),
    new THREE.MeshStandardMaterial({ color: '#111214', roughness: 0.4 })
  );
  cassa.position.set(0, alto / 2 + B, -0.01);
  const forma = new THREE.PlaneGeometry(largo, alto),
    uv = forma.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); // il disegno è girato come nei modelli glTF
  const vetro = new THREE.Mesh(forma, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  vetro.position.set(0, alto / 2 + B, 0.0015);
  radice.add(cassa, vetro);
  gruppo.add(radice);
  return { mostra: si => (radice.visible = !!si) };
}
