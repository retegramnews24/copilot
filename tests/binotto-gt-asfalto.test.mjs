// Binotto GT: la traiettoria disegnata sull'asfalto (public/binotto-gt/traiettoria.js) su tutte le piste.
import assert from 'node:assert/strict';
import test from 'node:test';
import { PISTE, pistaDa } from '../public/binotto-gt/circuiti.js';
import { LARGHEZZA } from '../public/binotto-gt/pista.js';
import { traiettoria } from '../public/binotto-gt/traiettoria.js';

for (const { id } of PISTE)
  test(`${id}: la traiettoria resta in pista, senza scatti, e taglia le curve`, () => {
    const pista = pistaDa(id),
      { lato, gomma, frena } = traiettoria(pista),
      n = pista.punti.length;
    let dentro = 0,
      curve = 0;
    for (let i = 0; i < n; i++) {
      assert.ok(Math.abs(lato[i]) < LARGHEZZA / 2 - 1, `fuori al campione ${i}`);
      assert.ok(Math.abs(lato[i] - lato[(i + 1) % n]) < 1, `scatto al campione ${i}`);
      for (const v of [gomma[i], frena[i]]) assert.ok(v >= -1e-5 && v <= 1 + 1e-5);
      if (Math.abs(pista.punti[i].curva) > 1 / 60) {
        curve++;
        if (lato[i] * pista.punti[i].curva > 0) dentro++;
      }
    }
    assert.ok(dentro > curve * 0.6, `interno solo in ${dentro} campioni su ${curve}`);
    assert.ok(Math.max(...frena) > 0.9, 'nessuna frenata');
  });
