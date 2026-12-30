// Il cancello di pubblicazione (scripts/deploy-gate.mjs) con risposte finte di GitHub e un orologio finto: quando
// pubblica, quando si ferma, e che resti sempre nel tempo che dà Cloudflare.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ATTESA_MS, PROVE_QUI, TETTO_MS, cancello } from '../scripts/deploy-gate.mjs';

const MIN = 60000;
const azione = readFileSync(new URL('../.github/workflows/tests.yml', import.meta.url), 'utf8');
const SHA = 'a'.repeat(40);
const verde = { name: 'Test', status: 'completed', conclusion: 'success' };
const rosso = { name: 'Test', status: 'completed', conclusion: 'failure', html_url: 'pagina' };
const inCorso = { id: 5, name: 'Test', status: 'in_progress', html_url: 'pagina' };

// github(minuti) dice cosa risponde GitHub in quel momento: un giro, null (nessun giro) o un errore
async function gira(github, { env = {}, cade = null, durata = 7 * MIN, lavori = [] } = {}) {
  let adesso = 0,
    domande = 0;
  const lanciate = [];
  const codice = await cancello({
    env: { WORKERS_CI: '1', WORKERS_CI_BRANCH: 'main', WORKERS_CI_COMMIT_SHA: SHA, ...env },
    chiedi: async indirizzo => {
      domande++;
      if (indirizzo.includes('/runs/5/jobs')) return { ok: true, json: async () => ({ jobs: lavori }) };
      const giro = github(adesso / MIN);
      if (giro instanceof Error) throw giro;
      if (typeof giro === 'number') return { ok: false, status: giro };
      const altro = { name: 'Altro', status: 'completed', conclusion: 'failure' };
      return { ok: true, json: async () => ({ workflow_runs: giro ? [altro, giro] : [altro] }) };
    },
    lancia: script => {
      lanciate.push(script);
      adesso += durata / PROVE_QUI.length;
      return script === cade ? 1 : 0;
    },
    ora: () => adesso,
    dormi: async ms => {
      adesso += ms;
    },
    scrivi: () => {}
  });
  return { codice, lanciate, domande, minuti: adesso / MIN };
}

// staging e locale: niente prove e niente domande
for (const env of [{ WORKERS_CI_BRANCH: 'staging' }, { WORKERS_CI: '' }]) {
  const r = await gira(() => rosso, { env });
  assert.deepEqual([r.codice, r.domande, r.lanciate.length], [0, 0, 0]);
}
// GitHub ha finito: vale il suo esito, senza rifare niente
let r = await gira(() => verde);
assert.deepEqual([r.codice, r.lanciate.length, r.minuti], [0, 0, 0]);
r = await gira(() => rosso);
assert.deepEqual([r.codice, r.lanciate.length], [1, 0]);
// giornata normale: si aspetta e si pubblica quando diventa verde
r = await gira(m => (m < 1 ? null : m < 6 ? inCorso : verde));
assert.deepEqual([r.codice, r.lanciate.length], [0, 0]);
assert.ok(r.minuti >= 6 && r.minuti < 6.5);
// GitHub lento: si fanno qui tutte le prove, poi si aspetta ancora l'esito delle pagine nel browser
r = await gira(m => (m < 15.5 ? inCorso : rosso));
assert.equal(
  r.codice,
  1,
  'una pagina rotta scoperta mentre il cancello fa le sue prove ferma la pubblicazione'
);
assert.deepEqual(r.lanciate, PROVE_QUI);
r = await gira(m => (m < 15.5 ? inCorso : verde));
assert.equal(r.codice, 0);
// GitHub non finisce mai: si pubblica con le prove fatte qui, dentro il tempo
r = await gira(() => inCorso);
assert.deepEqual([r.codice, r.lanciate.length], [0, PROVE_QUI.length]);
assert.ok(r.minuti * MIN <= TETTO_MS, 'fuori tempo: ' + r.minuti + ' minuti');
assert.ok(ATTESA_MS + 7 * MIN <= TETTO_MS && TETTO_MS <= 17 * MIN, 'i 20 minuti di Cloudflare');
// ... ma se una parte è già rossa ci si ferma; le partite lunghe non contano
const caduta = name => ({ name, status: 'completed', conclusion: 'failure' });
r = await gira(() => inCorso, { lavori: [caduta('Pagine nel browser (parte 2)')] });
assert.equal(r.codice, 1, 'una parte già caduta ferma la pubblicazione');
r = await gira(() => inCorso, { lavori: [caduta('Partite lunghe a caso (non blocca)')] });
assert.equal(r.codice, 0);
assert.ok(azione.includes('name: Partite lunghe a caso (non blocca)'), 'il nome che il cancello riconosce');
// GitHub torna a rispondere dopo le prove fatte qui: vale il suo esito
r = await gira(m => (m < 10 ? 403 : rosso));
assert.equal(r.codice, 1);
// GitHub giù, richieste finite, commit sconosciuto: subito le prove qui, poi (se il commit si conosce) si riprova finché c'è tempo
for (const [github, env] of [
  [() => Error('rete'), {}],
  [() => 403, {}],
  [() => verde, { WORKERS_CI_COMMIT_SHA: '' }]
]) {
  r = await gira(github, { env });
  assert.deepEqual([r.codice, r.lanciate.length], [0, PROVE_QUI.length]);
  assert.ok(r.minuti >= 7 && r.minuti * MIN <= TETTO_MS, r.minuti + ' minuti');
}
// una prova che cade qui ferma tutto, qualunque sia
for (const cade of PROVE_QUI) {
  r = await gira(() => Error('rete'), { cade });
  assert.equal(r.codice, 1, cade);
  assert.equal(r.lanciate.at(-1), cade);
}
// le prove del cancello sono quelle di GitHub, tranne le pagine nel browser e le partite lunghe (che non bloccano)
const passi = new Set([...azione.matchAll(/npm (?:run ([\w:-]+)|(test)\b)/g)].map(m => m[1] || m[2]));
for (const fuori of ['test:pagine', 'test:partite-lunghe']) assert.ok(passi.delete(fuori), fuori);
assert.deepEqual([...passi].sort(), [...PROVE_QUI].sort(), 'PROVE_QUI diverso dai passi di tests.yml');
console.log('PASS Cancello di pubblicazione: esiti di GitHub, prove fatte qui, tempi.');
