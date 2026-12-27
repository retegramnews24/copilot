// Binotto GT, la scia (docs/binotto-gt.md, «Fisica da pista»): per ora solo nella pagina di prova. Dietro un'auto l'aria è
// già smossa e ne resta meno da spostare. Forte in coda, poi si perde allontanandosi o uscendo di lato. Vale per tutti.
import { PASSO } from '/_prova-gt-fisica.js';
import { traiettoria } from '/_prova-gt-pilota.js';
// Misure vere: il massimo a circa 5 m, ancora qualcosa a 31 m, sulle stock car fino a 4 lunghezze. Qui comincia appena a
// 45 m (dieci auto) e cresce poco per volta, senza scalini.
export const PIENA = 5, // metri tra i paraurti: fin qui è tutta
  COMINCIA = 45,
  LARGA = 1.25;

// dove sta un'auto lungo la pista: metri dal traguardo e metri a sinistra della traiettoria (non del centro: in curva chi sta
// davanti è già dall'altra parte della strada, ma l'aria che ha smosso è ancora qui)
function posto(pista, q) {
  const p = pista.punti[q.indice],
    dx = q.x - p.x,
    dz = q.z - p.z;
  return [
    p.s + dx * p.tx + dz * p.tz,
    dx * p.sx + dz * p.sz - traiettoria(pista).e[q.indice],
    q.u * Math.cos(q.h - Math.atan2(p.tx, p.tz))
  ];
}
// quanta scia prende q (0-1) da un'altra auto. L'aria smossa resta sulla strada fatta, quindi si misura lungo la pista
export function sciaDa(pista, q, o) {
  const [sq, lq, vq] = posto(pista, q),
    [so, lo, vo] = posto(pista, o);
  if (vq < 20 || vo < 20) return 0;
  const giro = pista.lunghezza;
  let avanti = (so - sq) % giro;
  if (avanti < -giro / 2) avanti += giro;
  if (avanti > giro / 2) avanti -= giro;
  const vuoto = avanti - o.def.sagoma.dietro - q.def.sagoma.davanti;
  if (vuoto < -1.5 || vuoto > COMINCIA) return 0;
  const largo = LARGA + 0.022 * Math.max(0, vuoto),
    d = Math.min(1, (COMINCIA - vuoto) / (COMINCIA - PIENA)),
    cresce = d * d * (3 - 2 * d);
  return Math.exp(-(((lq - lo) / largo) ** 2)) * cresce * Math.min(1, (vo - 20) / 15);
}
// a ogni passo, per ogni auto: la più forte tra quelle davanti. L'aria non cambia di colpo
export function mettiScia(pista, q, tutte) {
  let forte = 0;
  for (const o of tutte) if (o !== q) forte = Math.max(forte, sciaDa(pista, q, o));
  q.scia += (forte - q.scia) * Math.min(1, PASSO / 0.25);
}
