// Binotto GT, guida e suoni nuovi (docs/binotto-gt.md, «Guida nuova»), ancora in anteprima: ogni veicolo ha i suoi
// numeri, in curva non ondeggia, di traverso ci va solo se lo si chiede, ne esce senza ripartire dall'altra parte.
import assert from 'node:assert/strict';
import { VEICOLI } from '../anteprima/_prova-gt-veicoli.js';
import { nuovaAuto, passo, PASSO, pilota } from '../anteprima/_prova-gt-guida.js';
import { MOTORI, registraMotore, mescola } from '../anteprima/_prova-gt-suono.js';
import { costruisciPista, fondo, localizza, partenza, urtaBarriere } from '../public/binotto-gt/pista.js';
import { nuovoGiro, aggiornaGiro } from '../public/binotto-gt/giro.js';

const piano = () => ({ tipo: 'asfalto', presa: 1, rotola: 0.012, i: -1 });
const aiuti = { abs: true, trazione: true, sterzoDolce: true };
const guida = (a, c, secondi, ogni) => {
  for (let i = 0; i < secondi / PASSO; i++) {
    passo(a, { sterzo: 0, gas: 0, freno: 0, aiuti, ...c }, piano);
    ogni?.(a, i * PASSO);
  }
};
const beta = a => Math.atan2(a.v, a.u);
const partita = (D, u) => Object.assign(nuovaAuto(0, 0, 0, D), { u, marcia: 2 });
const pista = costruisciPista();
const cento = {};

for (const [k, D] of Object.entries(VEICOLI)) {
  // 1. scatto e velocità massima
  let a = nuovaAuto(0, 0, 0, D),
    t = 0;
  guida(a, { gas: 1 }, 60, () => {
    t += PASSO;
    if (!cento[k] && a.u >= 100 / 3.6) cento[k] = t;
  });
  assert.ok(cento[k] && Math.abs(a.x) < 0.01, k + ' va dritto');

  // 2. curva lunga a fondo sterzo: resta in linea e il muso non ondeggia
  a = Object.assign(nuovaAuto(0, 0, 0, D), { u: 25, marcia: 3 });
  let min = 9,
    max = 0;
  guida(a, { sterzo: 1, gas: 0.35 }, 3, (_, s) => {
    if (s > 1.6) ((min = Math.min(min, a.r)), (max = Math.max(max, a.r)));
  });
  assert.ok(a.traverso < 0.18, k + ' con la sola sterzata resta in linea: ' + a.traverso.toFixed(2));
  assert.ok(max - min < 0.09, k + ' non ondeggia: ' + (max - min).toFixed(3));

  // 3. freno a mano: va di traverso, mai in testacoda; a sterzo dritto e in controsterzo si raddrizza senza ripartire
  for (const esce of [0, -1]) {
    a = partita(D, 22);
    let punta = 0,
      altra = 0;
    guida(a, { sterzo: 1, manoFreno: true }, 0.5, () => (punta = Math.max(punta, a.traverso)));
    guida(a, { sterzo: 0.7, gas: 1 }, 1.5, () => (punta = Math.max(punta, a.traverso)));
    guida(a, { sterzo: esce }, 0.45);
    guida(a, { gas: 1 }, 1.5, () => (altra = Math.max(altra, beta(a))));
    assert.ok(punta > 0.24 && punta < 0.95, k + ' di traverso ' + punta.toFixed(2));
    assert.ok(altra < 0.17, k + ' non riparte dall’altra parte: ' + altra.toFixed(2));
    assert.ok(a.traverso < 0.06, k + ' alla fine è dritto');
  }

  // 3b. frenando a fondo si gira lo stesso (richiesta del proprietario: coi tasti il freno è sempre tutto)
  const lato = (quanto, freno) => {
    a = partita(D, 40);
    a.guida.frenaGira = quanto;
    let somma = 0;
    guida(a, { sterzo: 1, freno }, 1.2, (_, s) => s > 0.4 && (somma += (Math.abs(a.ay) * PASSO) / 0.8));
    return somma;
  };
  const libera = lato(1, 0),
    prima = lato(0, 1),
    ora = lato(1, 1);
  const detto = [libera, prima, ora].map(x => x.toFixed(1)).join(' / ');
  assert.ok(
    ora > prima * 1.1 && ora > libera * 0.8,
    k + ' gira frenando (senza freno / prima / ora): ' + detto
  );

  // 3c. senza controllo di trazione slittano le ruote che spingono (la berlina, a quattro, dietro), e a schermo si
  // vedono girare più delle altre; col controllo acceso non slitta nessuna
  for (const trazione of [false, true]) {
    a = partita(D, 14);
    const slitta = [0, 0];
    guida(a, { sterzo: 1, gas: 1, aiuti: { ...aiuti, trazione } }, 1.5, () =>
      a.ruote.forEach((w, i) => (slitta[i < 2 ? 0 : 1] += w.slitta))
    );
    const [tira, libere] = D.davanti === 1 ? [0, 1] : [1, 0];
    if (trazione) assert.ok(slitta[0] + slitta[1] < 1, k + ': il controllo di trazione tiene');
    else {
      assert.ok(
        slitta[tira] > 20 && slitta[libere] < 1,
        k + ' slitta con le ruote giuste: ' + slitta.map(Math.round)
      );
      const gira = i => Math.max(a.ruote[i].vista, a.ruote[i + 1].vista);
      assert.ok(gira(tira * 2) > gira(libere * 2) + 1, k + ': a schermo si vede quali slittano');
    }
  }

  // 4. un giro intero pulito
  const via = partenza(pista),
    g = nuovoGiro(pista);
  a = nuovaAuto(via.x, via.z, via.h, D);
  a.indice = via.indice;
  let giro = null,
    urti = 0;
  for (let s = 0; s < 200 && !giro; s += PASSO) {
    passo(a, { ...pilota(pista, a, localizza), aiuti: { abs: true, trazione: true } }, (x, z, i) =>
      fondo(pista, x, z, i)
    );
    if (urtaBarriere(pista, a) > 0.5) urti++;
    giro = aggiornaGiro(g, localizza(pista, a.x, a.z, a.indice).s, PASSO).find(e => e.tipo === 'giro');
  }
  assert.ok(giro && !urti, k + ' fa un giro senza urti');
}
assert.ok(cento.gt < cento.berlina && cento.berlina < cento.muscle, 'la GT scatta più di tutte');
assert.ok(cento.muscle < cento.utilitaria && cento.utilitaria < cento.furgone, 'il furgone è il più lento');

// 5. suoni: un motore per veicolo, numeri sani, niente picchi tagliati, giunta senza scalino
for (const D of Object.values(VEICOLI)) {
  const M = MOTORI[D.motore];
  assert.ok(M && M.regimi.at(-1) >= D.limitatore * 0.98, D.nome + ': registrazioni fino al limitatore');
  for (const gas of [1, 0]) {
    const d = registraMotore(M, M.regimi[2], gas, 22050, 0.5);
    assert.ok(
      d.every(x => Number.isFinite(x) && Math.abs(x) < 1),
      D.nome + ': suono sano'
    );
    assert.ok(Math.abs(d[0] - d.at(-1)) < 0.35, D.nome + ': si ripete senza stacchi');
  }
  const pesi = mescola(M.regimi, (M.regimi[1] + M.regimi[2]) / 2);
  assert.ok(Math.abs(pesi.reduce((s, x) => s + x * x, 0) - 1) < 1e-9);
}
console.log('PASS Binotto GT, guida nuova: 5 veicoli, curva, traverso, uscita, giro e motori.');
