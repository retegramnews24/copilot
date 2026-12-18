// Riscrive l'impronta della Lobby 3D (anteprima/_prova-impronta.json) con quella della scena di adesso.
//   node scripts/impronta-lobby.mjs          scrive il file e dice cosa è cambiato
//   node scripts/impronta-lobby.mjs --prova  dice solo cosa cambierebbe
// Serve dopo una modifica voluta a muri, mobili, luci o punti d'azione (una sala nuova, un mobile spostato): prima si
// guardano le differenze scritte qui, poi si tiene il file nuovo. Dopo una modifica che NON deve cambiare la scena
// (docs/pulizia-codice.md) non si usa: lì l'impronta deve restare uguale (anteprima/_prova-lobby.html, test:pagine).
// Apre la Lobby dell'anteprima in Chrome o Edge senza finestra, come tests/pagine.test.mjs.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const file = join(root, 'anteprima/_prova-impronta.json');
const PORT = 8796;

const server = spawn(process.execPath, [join(root, 'scripts/anteprima.mjs'), String(PORT)], {
  stdio: ['ignore', 'pipe', 'inherit']
});
await new Promise((ok, ko) => {
  server.stdout.on('data', d => String(d).includes('Anteprima') && ok());
  server.on('exit', code => ko(Error("server dell'anteprima uscito: " + code)));
});
let browser, nuova;
for (const channel of ['chrome', 'msedge'])
  try {
    browser = await chromium.launch({ channel, headless: true, args: ['--mute-audio'] });
    break;
  } catch (e) {
    if (channel === 'msedge') throw e;
  }
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.addInitScript(() => localStorage.setItem('binottoland-sound', 'off'));
  await page.goto(`http://localhost:${PORT}/_prova-lobby.html`);
  await page.waitForFunction(() => window.lobby?.loading?.().ready, null, { timeout: 180000 });
  // modelli e luci arrivano a tappe: l'impronta è buona quando resta uguale per tre letture di fila
  nuova = await page.evaluate(async () => {
    const leggi = () => {
      const i = JSON.parse(JSON.stringify(window.lobby.impronta()));
      const fissa = JSON.parse(JSON.stringify(i));
      for (const posa of fissa.pose || []) delete posa.look; // la testa segue lo sguardo: non è la scena
      return [i, JSON.stringify(fissa)];
    };
    let prima = '',
      uguali = 0,
      ultima;
    for (let k = 0; k < 90 && uguali < 3; k++) {
      await new Promise(r => setTimeout(r, 3000));
      const [i, firma] = leggi();
      uguali = firma === prima ? uguali + 1 : 0;
      prima = firma;
      ultima = i;
    }
    return uguali < 3 ? null : ultima;
  });
} finally {
  await browser.close();
  server.kill();
}
if (!nuova) {
  console.error("L'impronta non si è fermata in 4 minuti e mezzo: niente da scrivere.");
  process.exit(1);
}
const salvata = JSON.parse(readFileSync(file, 'utf8'));
for (const k of ['oggetti', 'mesh', 'luci', 'triangoli', 'muri'])
  if (salvata[k] !== nuova[k]) console.log(`${k}: ${salvata[k]} → ${nuova[k]}`);
for (const k of ['punti', 'urti']) {
  const a = new Set(salvata[k]),
    b = new Set(nuova[k]);
  for (const x of salvata[k]) if (!b.has(x)) console.log(`${k}, tolto: ${x}`);
  for (const x of nuova[k]) if (!a.has(x)) console.log(`${k}, nuovo: ${x}`);
}
const senzaSguardo = i => JSON.stringify((i.pose || []).map(({ look, ...resto }) => resto));
if (senzaSguardo(salvata) !== senzaSguardo(nuova)) console.log('pose: cambiate');
if (process.argv.includes('--prova')) console.log('(--prova: file non scritto)');
else {
  writeFileSync(file, JSON.stringify(nuova, null, 2) + '\n');
  console.log('Scritto ' + file);
}
