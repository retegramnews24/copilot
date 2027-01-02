// File dei giochi scaricati all'avvio (scripts/giochi-avvio.mjs → public/giochi-avvio.js; docs/finiture-lobby.md,
// «Tutto pronto all'avvio»): l'elenco è aggiornato, i file ci sono, e Zona e Lunapark restano fuori.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { diPista, elenco, testo } from '../scripts/giochi-avvio.mjs';
import { GIOCHI_FILE, PISTE_FILE } from '../public/giochi-avvio.js';

const scritto = readFileSync(new URL('../public/giochi-avvio.js', import.meta.url), 'utf8').replace(
  /\r\n/g,
  '\n'
);
assert.equal(scritto, testo(), 'public/giochi-avvio.js non è aggiornato: lancia "npm run stamp"');
const lista = elenco();
assert.ok(lista.length > 50, 'troppo pochi file: ' + lista.length);
for (const u of lista) {
  assert.ok(!/^\/(zona|lunapark)\//.test(u), 'Zona e Lunapark si scaricano quando si entra: ' + u);
  assert.ok(existsSync(new URL('../public' + u.split('?')[0], import.meta.url)), 'file inesistente: ' + u);
}
// i file di una pista sola stanno nel loro elenco, che la schermata di caricamento non aspetta: niente si perde
assert.deepEqual([...GIOCHI_FILE, ...PISTE_FILE].sort(), lista);
assert.ok(!GIOCHI_FILE.some(diPista) && PISTE_FILE.every(diPista));
const ha = (l, nome) => l.some(u => u.split('?')[0] === nome);
for (const nome of [
  '/binotto-gt/models/casino-monaco.glb',
  '/binotto-gt/models/austin-fuori.png',
  '/binotto-gt/models/f499.glb',
  '/binotto-gt/models/f499-abitacolo.webp',
  '/binotto-gt/models/valkyrie.glb',
  '/binotto-gt/models/toyota.glb',
  '/binotto-gt/models/genesis.glb',
  '/binotto-gt/models/toyota-metallo.webp',
  '/simulator/assets/circuit-3.webp',
  '/sbinno-kart/models/porto.glb',
  '/sbinno-kart/pista-porto.js'
])
  assert.ok(ha(PISTE_FILE, nome), nome + ' non serve appena si apre il gioco');
for (const nome of [
  '/binotto-gt/models/gt.glb',
  '/binotto-gt/models/muscle.glb',
  '/binotto-gt/models/tribuna-autodromo.glb',
  '/binotto-gt/austin.js',
  '/sbinno-kart/models/kart.glb',
  '/simulator/assets/avatar.webp'
])
  assert.ok(ha(GIOCHI_FILE, nome), nome + ' serve appena si apre il gioco');
// delle livree della GT all'avvio c'è solo la menta
assert.ok(ha(GIOCHI_FILE, '/binotto-gt/models/gt-livrea-menta.webp'));
assert.ok(
  !lista.some(u => u.startsWith('/binotto-gt/livree/')),
  'le altre livree si scaricano quando si scelgono'
);
// ci sono i giochi principali
for (const g of ['/biliardo/', '/gara/', '/golf/', '/moto-trial/', '/binotto-gt/', '/arcade/', '/simulator/'])
  assert.ok(
    lista.some(u => u.startsWith(g)),
    'manca ' + g
  );
console.log("PASS Giochi all'avvio: " + lista.length + ' file, senza Zona e Lunapark.');
