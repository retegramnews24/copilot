// Schermi della sala bowling (docs/bowling.md): lo schermo dei punti sopra ogni pista e il tablet del caricatore.
// Li disegna sala-bowling.js all'inizio (pista libera, «Benvenuti al bowling di Binottoland») e bowling.js durante il
// gioco (chi gioca, i frame coi segni e i totali, a chi tocca).
import { punteggio } from '../bowling-regole.js?v=c9fcf0cf0f';

const BLU = '#10307a',
  GRIGIO = '#4a5878';

// lo schermo dei punti (512 × 296). dati: null = pista libera, se no { nomi, tiri (null = allenamento di un altro),
// tocca }
export function puntiSu(g, w, h, n, dati = null) {
  g.fillStyle = '#e9eef6';
  g.fillRect(0, 0, w, h);
  g.fillStyle = BLU;
  g.fillRect(0, h - 30, w, 30);
  g.textBaseline = 'middle';
  if (!dati) {
    // a riposo: a sinistra il riquadro col numero della pista, a destra il campo chiaro
    g.fillStyle = '#f6f9ff';
    g.fillRect(0, 0, 164, h - 30);
    g.fillStyle = '#9aa6bb';
    g.fillRect(164, 0, 2, h - 30);
    g.textAlign = 'center';
    g.fillStyle = GRIGIO;
    g.font = 'bold 22px Arial, sans-serif';
    g.fillText('PISTA', 82, 30);
    g.font = 'bold 150px Arial, sans-serif';
    g.fillText(String(n), 82, 150);
    g.font = '20px Arial, sans-serif';
    g.fillText('pista libera', 338, 133);
    g.fillStyle = '#ffffff';
    g.font = '15px Arial, sans-serif';
    g.textAlign = 'right';
    g.fillText('tocca il tablet per giocare', w - 14, h - 14);
    return;
  }
  // in gioco: in alto il numero e chi gioca, in mezzo i 10 frame, sotto a chi tocca
  g.fillStyle = '#f6f9ff';
  g.fillRect(0, 0, w, 64);
  g.fillStyle = GRIGIO;
  g.textAlign = 'center';
  g.font = 'bold 54px Arial, sans-serif';
  g.fillText(String(n), 38, 34);
  g.textAlign = 'left';
  g.fillStyle = '#14213d';
  g.font = 'bold 22px Arial, sans-serif';
  let nomi = dati.nomi;
  while (nomi.length > 4 && g.measureText(nomi).width > w - 90) nomi = nomi.slice(0, -2) + '…';
  g.fillText(nomi, 78, 33);
  if (dati.tiri) {
    const p = punteggio(dati.tiri);
    const x0 = 8,
      colonna = 41,
      y0 = 78;
    for (let f = 0; f < 10; f++) {
      const x = x0 + f * colonna,
        fr = p.frames[f];
      g.strokeStyle = '#9aa6bb';
      g.lineWidth = 1.5;
      g.strokeRect(x, y0, colonna, 116);
      g.fillStyle = GRIGIO;
      g.font = '12px Arial, sans-serif';
      g.textAlign = 'center';
      g.fillText(String(f + 1), x + colonna / 2, y0 + 12);
      if (!fr) continue;
      g.fillStyle = '#14213d';
      g.font = 'bold ' + (fr.segni.length > 2 ? 15 : 19) + 'px Arial, sans-serif';
      g.fillText(fr.segni.join(' '), x + colonna / 2, y0 + 44);
      if (fr.tot != null) {
        g.font = 'bold 19px Arial, sans-serif';
        g.fillText(String(fr.tot), x + colonna / 2, y0 + 88);
      }
    }
    // il totale
    const xt = x0 + 10 * colonna + 4;
    g.fillStyle = BLU;
    g.fillRect(xt, y0, w - xt - 6, 116);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.font = '12px Arial, sans-serif';
    g.fillText('TOT', (xt + w - 6) / 2, y0 + 12);
    g.font = 'bold 30px Arial, sans-serif';
    g.fillText(String(p.totale), (xt + w - 6) / 2, y0 + 66);
  } else {
    g.fillStyle = GRIGIO;
    g.textAlign = 'center';
    g.font = '22px Arial, sans-serif';
    g.fillText('allenamento', w / 2, 136);
  }
  g.fillStyle = '#ffffff';
  g.font = 'bold 16px Arial, sans-serif';
  g.textAlign = 'right';
  g.fillText(dati.tocca || '', w - 14, h - 14);
}

// il tablet del caricatore (320 × 248): il numero grande e «Benvenuti al bowling di Binottoland» (il proprietario, 18
// dicembre 2026), sotto se la pista è pronta o occupata
export function tabletSu(g, w, h, n, stato = 'pista pronta') {
  g.fillStyle = '#142033';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#eaf2ff';
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  g.font = 'bold 120px Arial, sans-serif';
  g.fillText(String(n), 66, h / 2 + 22);
  g.font = '19px Arial, sans-serif';
  g.fillText('Benvenuti al bowling', 210, 52);
  g.font = '17px Arial, sans-serif';
  g.fillText('di', 210, 78);
  g.font = 'bold 24px Arial, sans-serif';
  g.fillText('BINOTTOLAND', 210, 104);
  g.font = '18px Arial, sans-serif';
  g.fillStyle = stato === 'pista pronta' ? '#eaf2ff' : '#ffd257';
  g.fillText(stato, 210, 172);
}

const ridisegna = (t, fai) => {
  const c = t.image,
    g = c?.getContext?.('2d');
  if (!g) return;
  fai(g, c.width, c.height);
  t.needsUpdate = true;
};
export const disegnaSchermo = (t, n, dati) => ridisegna(t, (g, w, h) => puntiSu(g, w, h, n, dati));
export const disegnaTablet = (t, n, stato) => ridisegna(t, (g, w, h) => tabletSu(g, w, h, n, stato));
