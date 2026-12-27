// Binotto GT, i disegni su canvas usati dalla scena (scena.js) e dai luoghi veri (particolari.js).
import * as THREE from 'three';

export function tela(w, h, disegna, ripeti = false) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  disegna(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (ripeti) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// numeri a caso sempre uguali (alberi, pubblico), così la pista è identica a ogni apertura
export function caso(seme = 7) {
  let s = seme;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

export function scritta(testo, sotto, fondo, colore, w = 512, h = 128) {
  return tela(w, h, (g, W, H) => {
    g.fillStyle = fondo;
    g.fillRect(0, 0, W, H);
    g.fillStyle = colore;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `900 ${Math.round(H * (sotto ? 0.46 : 0.6))}px system-ui, sans-serif`;
    g.fillText(testo, W / 2, sotto ? H * 0.4 : H / 2, W * 0.92);
    if (sotto) {
      g.font = `700 ${Math.round(H * 0.2)}px system-ui, sans-serif`;
      g.fillText(sotto, W / 2, H * 0.8, W * 0.9);
    }
  });
}

// file di gradini col pubblico: dall'alto in basso lungo la tribuna, una accanto all'altra in salita
export const pubblico = () =>
  tela(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = '#7d8590';
      g.fillRect(0, 0, w, h);
      const r = caso(5);
      const colori = ['#d8432f', '#f2c230', '#2f6fd8', '#eeeeee', '#2a2a2a', '#3aa057', '#e07a2a'];
      for (let x = 0; x < 8; x++) {
        g.fillStyle = '#5f6670';
        g.fillRect(x * 32 + 26, 0, 6, h);
        for (let y = 0; y < 64; y++)
          if (r() < 0.75) {
            g.fillStyle = colori[Math.floor(r() * colori.length)];
            g.fillRect(x * 32 + 8, y * 4 + 0.5, 14, 3);
          }
      }
    },
    true
  );
