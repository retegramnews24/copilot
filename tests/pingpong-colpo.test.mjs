// Previsioni e gesto dell'allenamento di ping pong (anteprima/_prova-pingpong-colpo.js, docs/ping-pong.md): la strada
// della pallina col rimbalzo, la battuta dell'altro che rimbalza prima dalla sua parte, la forza del gesto.
import assert from 'node:assert/strict';
import * as F from '../public/pingpong-fisica.js';
import { creaColpo } from '../anteprima/_prova-pingpong-colpo.js';

const K = creaColpo(F);
const { PARAMETRI: P, lancio, TAVOLO } = F;

// 1. una pallina dal computer: la strada ha i punti dopo il rimbalzo nella mia metà, e il punto comodo davanti a me
{
  const b = lancio({ da: [-1.75, TAVOLO.H + 0.25, 0], a: [0.8, 0], v0: 7, top: 15 }, P);
  const tr = K.traccia(b, P, { adesso: 0 });
  assert.ok(tr.tocca && tr.punti.length > 20, 'punti dopo il rimbalzo');
  assert.ok(
    tr.punti.every(q => q.p[0] > 0.7),
    'tutti nella mia metà, dopo il rimbalzo'
  );
  const alto = tr.punti.find(q => q.v[1] < 0 && q.p[1] < K.C.ALTEZZA);
  const q = K.scegli(tr, { x: alto.p[0] + K.C.AVANTI, z: alto.p[2] + 0.08, yaw: 0 }, 0);
  assert.ok(q && Math.abs(q.p[1] - K.C.ALTEZZA) < 0.05, 'punto comodo a circa 0,98 m');
}
// 2. la battuta dell'altro rimbalza prima dalla sua parte: la previsione la salta e trova dove colpirla
{
  const b = lancio({ da: [-1.4, 0.98, 0.25], a: [-0.5, 0.1], v0: 4, top: 35 }, P);
  const tr = K.traccia(b, P, { saltaAltro: true });
  assert.ok(tr.tocca && tr.punti.length > 10, 'battuta del computer: punti dove colpirla');
}
// 3. la forza del gesto
{
  const storia = [0, 0.02, 0.04, 0.06, 0.08, 0.1].map(t => ({ t, yaw: t * 5, pitch: 0 }));
  assert.equal(K.forzaGesto(storia, 0.1), 1, 'gesto svelto: forza piena');
  assert.equal(
    K.forzaGesto(
      storia.map(s => ({ ...s, yaw: 0.001 * s.t })),
      0.1
    ),
    0,
    'mouse fermo: forza zero'
  );
}

console.log("PASS ping pong, previsioni: strada della pallina, battuta dell'altro, forza del gesto.");
