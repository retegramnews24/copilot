// Etichette delle bottiglie della sala poker (docs/poker.md, «Etichette»): il nome della bevanda scritto sulla fascia
// dell'etichetta, verso la sala. Le coordinate «a giro» le mette Blender (blender/sala_poker_materiali.py,
// uv_etichette: u attorno alla bottiglia con 0,5 davanti, v dal basso all'alto della fascia); qui si disegnano tutte le
// etichette in una tela sola e ogni bottiglia prende la sua (una copia del materiale con la sua parte della tela).
// Nomi di bevande, nessun marchio vero; sotto, piccolo, «Binottoland».
import * as THREE from 'three';

const NOMI = {
  cachaca: 'Cachaça',
  liquore_caffe: 'Liquore al caffè',
  champagne_rose: 'Champagne rosé',
  succo_lime: 'Succo di lime',
  succo_pomodoro: 'Succo di pomodoro',
  nel_secchiello: 'Champagne'
};
const nome = k => NOMI[k] || k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, ' ');
const COL = 4,
  RIGHE = 16,
  CW = 256,
  CH = 128;

export function etichette(sala) {
  // le bottiglie: i pezzi «bottiglia_…» (e quella nel secchiello) con la fascia dell'etichetta
  const bottiglie = [];
  sala.traverse(o => {
    const m = /^(?:bottiglia_(.+)|champagne_(nel_secchiello))$/.exec(o.name);
    if (!m) return;
    const fasce = [];
    o.traverse(p => {
      if (p.isMesh && [].concat(p.material).some(x => x.name.startsWith('sp_etichetta'))) fasce.push(p);
    });
    if (fasce.length) bottiglie.push({ chiave: m[1] || m[2], fasce });
  });
  if (!bottiglie.length) return;
  const tela = document.createElement('canvas');
  tela.width = CW * COL;
  tela.height = CH * RIGHE;
  const g = tela.getContext('2d');
  const base = new THREE.CanvasTexture(tela);
  base.colorSpace = THREE.SRGBColorSpace;
  base.anisotropy = 4;
  base.flipY = false; // come le texture del glb (le coordinate del glb hanno v = 0 in alto)
  bottiglie.slice(0, COL * RIGHE).forEach(({ chiave, fasce }, i) => {
    const c = i % COL,
      r = Math.floor(i / COL);
    const nera = fasce.some(p => [].concat(p.material).some(x => x.name === 'sp_etichetta_nera'));
    disegna(g, c * CW, r * CH, nome(chiave), nera);
    // la parte della tela di questa bottiglia
    const t = base.clone();
    t.repeat.set(1 / COL, 1 / RIGHE);
    t.offset.set(c / COL, r / RIGHE);
    for (const p of fasce) {
      const via = [].concat(p.material).map(m => {
        if (!m.name.startsWith('sp_etichetta')) return m;
        const n = m.clone();
        n.map = t;
        n.color.set('#ffffff');
        return n;
      });
      p.material = Array.isArray(p.material) ? via : via[0];
    }
  });
  base.needsUpdate = true;
}

// un'etichetta: carta chiara con l'inchiostro scuro, o nera con l'oro; il nome al centro (davanti alla bottiglia)
function disegna(g, x, y, testo, nera) {
  const carta = nera ? '#141414' : '#efe6cf',
    inchiostro = nera ? '#d9b45a' : '#2a1a10',
    filo = nera ? '#b8902f' : '#8a6a2a';
  g.save();
  g.translate(x, y);
  g.fillStyle = carta;
  g.fillRect(0, 0, CW, CH);
  g.strokeStyle = filo;
  g.lineWidth = 3;
  g.strokeRect(CW * 0.27, 10, CW * 0.46, CH - 20);
  g.lineWidth = 1;
  g.strokeRect(CW * 0.27 + 5, 15, CW * 0.46 - 10, CH - 30);
  g.fillStyle = inchiostro;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const parole = testo.split(' ');
  const righe = parole.length > 1 && testo.length > 9 ? [parole[0], parole.slice(1).join(' ')] : [testo];
  let px = righe.length > 1 ? 21 : 26;
  g.font = `700 ${px}px Georgia, 'Times New Roman', serif`;
  while (Math.max(...righe.map(t => g.measureText(t).width)) > CW * 0.4 && px > 10)
    g.font = `700 ${--px}px Georgia, 'Times New Roman', serif`;
  righe.forEach((t, k) => g.fillText(t, CW / 2, CH / 2 - 8 + (k - (righe.length - 1) / 2) * (px + 2)));
  g.font = `600 9px Arial, sans-serif`;
  g.fillText('BINOTTOLAND', CW / 2, CH - 26);
  g.restore();
}
