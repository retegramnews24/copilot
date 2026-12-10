// Binotto GT: pilota automatico semplice. Segue la linea di mezzo (punto da raggiungere più avanti quando si va
// forte) e frena in tempo per le curve che arrivano, restando sotto il limite delle gomme. Serve alle prove
// (tests/binotto-gt.test.mjs) e al giro di prova della pagina (?pilota); più avanti potrà guidare le auto del
// computer.
import { localizza } from './pista.js?v=cee509897f';
import { GT } from './fisica.js?v=318751cd47';

export function pilotaAutomatico(pista, auto, prudenza = 0.7) {
  const P = pista.punti,
    n = P.length;
  const l = localizza(pista, auto.x, auto.z, auto.indice);
  const vel = Math.hypot(auto.u, auto.v);
  const avanti = Math.round((6 + vel * 0.45) / pista.passo);
  const q = P[(l.i + avanti) % n];
  const dx = q.x - auto.x,
    dz = q.z - auto.z;
  const fx = Math.sin(auto.h),
    fz = Math.cos(auto.h);
  const ang = Math.atan2(dx * fz - dz * fx, dx * fx + dz * fz);
  const sterzo = Math.atan((2 * (GT.a + GT.b) * Math.sin(ang)) / Math.hypot(dx, dz)) / GT.sterzoMax;
  // velocità giusta per le curve dei prossimi 200 m (frenata a 7,5 m/s²)
  const presa = 9.81 * GT.presa * prudenza;
  let limite = 90;
  for (let k = 1; k < 100; k++) {
    const p = P[(l.i + k) % n];
    const vc = Math.sqrt(presa / Math.max(1e-4, Math.abs(p.curva)));
    limite = Math.min(limite, Math.sqrt(vc * vc + 2 * 7.5 * k * pista.passo));
  }
  return {
    sterzo: Math.max(-1, Math.min(1, sterzo)),
    gas: vel < limite - 1 ? 1 : vel < limite ? 0.3 : 0,
    freno: vel > limite + 1.5 ? 1 : 0,
    manoFreno: false
  };
}
