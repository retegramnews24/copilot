// Binotto GT, la scia (docs/binotto-gt.md, «Fisica da pista»): per ora solo nella pagina di prova. Dietro un'auto l'aria è
// già smossa e ne resta meno da spostare. Forte in coda, poi si perde allontanandosi o uscendo di lato. Vale per tutti.
import { PASSO } from '/_prova-gt-fisica.js';
export const PIENA = 14, // metri tra i paraurti: fin qui è tutta
  CALA = 80, // poi si perde piano: a 95 m ne resta metà
  LARGA = 1.25;

// dove sta un'auto lungo la pista: metri dal traguardo e metri a sinistra del centro
function posto(pista, q) {
  const p = pista.punti[q.indice],
    dx = q.x - p.x,
    dz = q.z - p.z;
  return [p.s + dx * p.tx + dz * p.tz, dx * p.sx + dz * p.sz, q.u * Math.cos(q.h - Math.atan2(p.tx, p.tz))];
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
  if (vuoto < -1.5 || vuoto > 170) return 0;
  const largo = LARGA + 0.022 * Math.max(0, vuoto),
    d = Math.max(0, vuoto - PIENA) / CALA;
  return Math.exp(-(((lq - lo) / largo) ** 2)) * Math.exp(-0.7 * d * d) * Math.min(1, (vo - 20) / 15);
}
// a ogni passo, per ogni auto: la più forte tra quelle davanti. L'aria non cambia di colpo
export function mettiScia(pista, q, tutte) {
  let forte = 0;
  for (const o of tutte) if (o !== q) forte = Math.max(forte, sciaDa(pista, q, o));
  q.scia += (forte - q.scia) * Math.min(1, PASSO / 0.25);
}
