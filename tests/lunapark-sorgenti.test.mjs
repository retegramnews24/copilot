// Motore unico dei suoni del Lunapark (public/lunapark/sorgenti.js, piano dei suoni tappa 1, docs/lunapark.md):
// ogni suono chiesto dai file del parco è nella tabella, la legge della distanza dà i numeri giusti, l'aria chiude gli
// acuti solo da lontano, oltre la distanza massima la sorgente è spenta, e nessun file crea più panner per conto suo.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SUONI, calo, aria } from '../public/lunapark/sorgenti.js';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'lunapark');
const files = readdirSync(dir).filter(f => f.endsWith('.js') && f !== 'sorgenti.js');
const used = new Set();
for (const f of files) {
  const text = readFileSync(join(dir, f), 'utf8');
  assert.ok(!/createPanner\(/.test(text), f + ': le sorgenti si chiedono al motore (sorgenti.js), non con createPanner');
  for (const m of text.matchAll(/'((?:ruota|calcinculo|montagne|autoscontri|bancarella|tiro|pesca|anelli|pugno)-[a-z]+|chiosco)'/g))
    used.add(m[1]);
}
for (const id of used) assert.ok(SUONI[id], 'suono usato ma non in tabella: ' + id);
for (const id of Object.keys(SUONI)) assert.ok(used.has(id), 'suono in tabella ma non usato: ' + id);
for (const [id, s] of Object.entries(SUONI)) {
  assert.ok(s.raggio > 0 && s.gruppo && s.oggetto, id + ': raggio, gruppo e oggetto');
}

// la legge di tutti: −6 dB a ogni raddoppio oltre il raggio, niente di più vicino del raggio
const dB = x => 20 * Math.log10(x);
assert.equal(calo('calcinculo-motore', 2), 1, 'dentro il raggio non cresce');
assert.ok(Math.abs(dB(calo('calcinculo-motore', 20)) - dB(calo('calcinculo-motore', 10)) + 6.02) < 0.01, '−6 dB a ogni raddoppio');
// spenta oltre la distanza massima (32 volte il raggio, se la tabella non dice altro)
assert.ok(calo('autoscontri-motore', 95) > 0);
assert.equal(calo('autoscontri-motore', 97), 0);
assert.ok(calo('autoscontri-campanello', 190) > 0, 'il campanello ha la sua distanza massima');
// l'aria: vicino passa tutto, da lontano gli acuti calano
assert.equal(aria(5), 20000);
assert.ok(aria(40) < 8000 && aria(40) > 5000);
assert.ok(aria(100) < aria(40));
console.log('PASS Lunapark suoni: una tabella sola, una legge sola, aria e distanza massima.');
