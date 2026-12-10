// File dei giochi scaricati all'avvio (scripts/giochi-avvio.mjs → public/giochi-avvio.js; docs/finiture-lobby.md,
// «Tutto pronto all'avvio»): l'elenco è aggiornato, i file ci sono, e Zona e Lunapark restano fuori.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { elenco, testo } from '../scripts/giochi-avvio.mjs';

const scritto = readFileSync(new URL('../public/giochi-avvio.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
assert.equal(scritto, testo(), 'public/giochi-avvio.js non è aggiornato: lancia "npm run stamp"');
const lista = elenco();
assert.ok(lista.length > 50, 'troppo pochi file: ' + lista.length);
for (const u of lista) {
  assert.ok(!/^\/(zona|lunapark)\//.test(u), 'Zona e Lunapark si scaricano quando si entra: ' + u);
  assert.ok(existsSync(new URL('../public' + u.split('?')[0], import.meta.url)), 'file inesistente: ' + u);
}
// ci sono i giochi principali
for (const g of ['/biliardo/', '/gara/', '/golf/', '/moto-trial/', '/binotto-gt/', '/arcade/', '/simulator/'])
  assert.ok(
    lista.some(u => u.startsWith(g)),
    'manca ' + g
  );
console.log("PASS Giochi all'avvio: " + lista.length + ' file, senza Zona e Lunapark.');
