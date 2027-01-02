// Bilancia del peso (Area 16, 16.38; docs/prestazioni.md): quanto si scarica all'avvio, per cartella e in totale. Il
// peso era cresciuto di 8 MB in una versione senza che nessuna prova lo dicesse.
// I tetti sono la misura del 30 dicembre 2026 più un margine piccolo. Possono solo scendere: se una cosa nuova pesa
// davvero, prima si prova ad alleggerirla (scripts/comprimi-modelli.mjs), poi si alza il tetto scrivendo qui il perché.
// MB da un milione di byte; i file di testo contano con gli a capo LF, così il peso è uguale su Windows e su GitHub.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import { GIOCHI_FILE, PISTE_FILE, SALE_PESANTI } from '../public/giochi-avvio.js';

const pub = fileURLToPath(new URL('../public/', import.meta.url));

// File dei giochi, che la schermata di caricamento aspetta. Le cartelle non scritte qui: 0,3 MB l'una.
const TETTO_GIOCHI = 11.3;
const TETTI = {
  'binotto-gt': 5.2, // la Genesis: voci, schermi e foto del menu (5,15 prima)
  simulator: 0.95,
  gara: 0.75,
  vendor: 1.65,
  lobby3d: 1.2, // i suoni del primo uso
  risiko: 0.85,
  biliardo: 0.35
};
const TETTO_CARTELLA = 0.3;
// File di una pista sola, scaricati dopo la schermata di caricamento
// 31 dicembre 2026: 11,8 per la prima hypercar (0,95 MB il modello, 0,13 i suoi schermi); ne arrivano altre sette
// 1 gennaio 2027: 13 per la seconda, la Valkyrie (1,17 MB il modello: il V12 e gli interni hanno più pezzi)
// 2 gennaio 2027: 14,2 per la terza, la Toyota (1,24 MB il modello, 0,02 il tetto metallizzato)
// 2 gennaio 2027: 15,8 per la quarta, la Genesis (1,66 MB il modello: forma, interni e sospensioni più fitti)
const TETTO_PISTE = 15.8;
// Zona e Lunapark, scaricati piano a Lobby aperta
const TETTO_PESANTI = 16.7;
// Moduli precaricati da index.html (npm run precarica)
const TETTO_PRECARICO = 3.75;
// Luci calcolate delle sale (Media e Alta): forme .gz e immagini .webp (scripts/luci-leggere.mjs)
const TETTO_LUCI = 12.3;
// Un modello .glb da solo: 0,7 MB; più grandi solo questi
const TETTO_MODELLO = 0.7;
const MODELLI = {
  'lunapark/models/lunapark.glb': 6.6,
  'zona/models/deserto.glb': 6.4,
  'lobby3d/models/sala-poker.glb': 3.3,
  'lunapark/models/lunapark_lontano.glb': 2.3,
  'binotto-gt/models/gt.glb': 1.8,
  'binotto-gt/models/f499.glb': 1,
  'binotto-gt/models/valkyrie.glb': 1.2,
  'binotto-gt/models/toyota.glb': 1.3,
  'binotto-gt/models/genesis.glb': 1.7,
  'lobby3d/models/poker.glb': 1.65,
  'lobby3d/models/roulette.glb': 1.25,
  'lobby3d/models/freccette.glb': 0.83,
  'lobby3d/models/blackjack.glb': 0.75
};

const TESTO = /\.(m?js|css|html|json|svg|txt)$/;
const mb = file => {
  const p = join(pub, file);
  if (!TESTO.test(file)) return statSync(p).size / 1e6;
  return Buffer.byteLength(readFileSync(p, 'utf8').replace(/\r\n/g, '\n')) / 1e6;
};
const pesa = indirizzi =>
  [...new Set(indirizzi.map(u => u.split('?')[0].replace(/^\//, '')))].map(file => ({ file, mb: mb(file) }));
const somma = lista => lista.reduce((t, x) => t + x.mb, 0);
const troppo = [];
const controlla = (cosa, peso, tetto) => {
  if (peso > tetto) troppo.push(`${cosa}: ${peso.toFixed(2)} MB, tetto ${tetto} MB`);
};

const giochi = pesa(GIOCHI_FILE);
const cartelle = new Map();
for (const x of giochi) {
  const nome = x.file.includes('/') ? x.file.split('/')[0] : '(file sciolti)';
  cartelle.set(nome, (cartelle.get(nome) || 0) + x.mb);
}
for (const [nome, peso] of cartelle)
  controlla('giochi, cartella ' + nome, peso, TETTI[nome] ?? TETTO_CARTELLA);
for (const nome of Object.keys(TETTI))
  assert.ok(cartelle.has(nome), nome + ' non è più nell’elenco: toglierlo da TETTI');
controlla("giochi all'avvio in tutto", somma(giochi), TETTO_GIOCHI);

const piste = pesa(PISTE_FILE);
controlla('piste', somma(piste), TETTO_PISTE);

const pesanti = pesa(SALE_PESANTI);
controlla('Zona e Lunapark', somma(pesanti), TETTO_PESANTI);

const pagina = readFileSync(join(pub, 'index.html'), 'utf8');
const moduli = [...pagina.matchAll(/<link rel="modulepreload" href="([^"]+)"/g)].map(m => m[1]);
assert.ok(moduli.length > 100, 'moduli precaricati non trovati in index.html');
const precarico = pesa(moduli);
controlla('moduli precaricati', somma(precarico), TETTO_PRECARICO);

const luci = readdirSync(join(pub, 'lobby3d/models')).filter(f => /-luci\.\w+$/.test(f));
assert.ok(!luci.some(f => /\.(bin|png)$/.test(f)), 'luci non alleggerite: node scripts/luci-leggere.mjs');
controlla('luci calcolate', somma(pesa(luci.map(f => 'lobby3d/models/' + f))), TETTO_LUCI);

const modelli = readdirSync(pub, { recursive: true })
  .map(f => relative('.', f).replaceAll('\\', '/'))
  .filter(f => f.endsWith('.glb') && !/(^|\/)_prova/.test(f));
assert.ok(modelli.length > 50, 'modelli non trovati');
for (const f of modelli) controlla('modello ' + f, mb(f), MODELLI[f] ?? TETTO_MODELLO);
for (const f of Object.keys(MODELLI))
  assert.ok(modelli.includes(f), f + ' non esiste più: toglierlo da MODELLI');

console.log(
  `Giochi all'avvio ${somma(giochi).toFixed(2)} MB (${giochi.length} file), piste ${somma(piste).toFixed(2)} MB, moduli precaricati ` +
    `${somma(precarico).toFixed(2)} MB (${moduli.length}), Zona e Lunapark ${somma(pesanti).toFixed(2)} MB.\n` +
    'I 10 file più grossi dei giochi:\n' +
    giochi
      .sort((a, b) => b.mb - a.mb)
      .slice(0, 10)
      .map(x => `  ${x.mb.toFixed(2)} MB  ${x.file}`)
      .join('\n')
);
assert.deepEqual(troppo, [], 'Troppo peso (vedi in testa a questo file):\n  ' + troppo.join('\n  '));
console.log('PASS Bilancia del peso: avvio, sale pesanti, precarico e modelli entro i tetti.');
