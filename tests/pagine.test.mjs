// Prova delle pagine in un browser vero (npm run test:pagine, anche su GitHub prima di pubblicare main): accende il
// server dell'anteprima (scripts/anteprima.mjs), apre una per una le pagine dei giochi e dell'app in Chrome o Edge
// senza finestra e fallisce se una pagina ha un errore non gestito o non trova un suo file (modello, immagine,
// modulo). Nata dal guasto della Zona online (dalla 1.0.74 al 4 dicembre si fermava nel caricamento e nessuna prova
// apriva la pagina). Per alcune pagine aspetta anche il segno che il gioco è arrivato in fondo all'avvio.
// Il browser: BROWSER=chrome o BROWSER=msedge; senza, prova Chrome e poi Edge (le macchine di GitHub hanno Chrome).
import { spawn } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8797;
const base = 'http://localhost:' + PORT;

// pagina → segno che l'avvio è finito (facoltativo) e quanto aspettarlo
const PAGES = [
  ['/zona/index.html', 'typeof globalThis.zonaStato === "function"'],
  ['/zona/index.html?online', 'typeof globalThis.zonaStato === "function"'],
  ['/lunapark/index.html'],
  ['/gara/index.html'],
  ['/biliardo/index.html'],
  ['/golf/index.html'],
  ['/moto-trial/index.html'],
  ['/ruggine/index.html'],
  ['/lunar-lander-3d/index.html'],
  // Binotto GT (docs/binotto-gt.md): autodromo disegnato e primo fotogramma fatto
  ['/binotto-gt/index.html', 'window.binottoGT?.pronto === true'],
  // i 4 cabinati da guida di Binotto GT nella Lobby 3D con due amici finti seduti (anteprima/_prova-gt-cabinati.html)
  ['/_prova-gt-cabinati.html', 'window.pronto === true'],
  // vista da fuori e visore (anteprima/_prova-gt-amici.html): seduto al cabinato 2, la corsa sullo schermo. Come
  // _prova-lobby.html aspetta la Lobby tutta caricata e preparata: 150 s, perché sulla macchina di GitHub (senza scheda
  // video) ci vuole di più (con la 1.1.4, preparazione completa delle sale, 45 s qui col disegno senza scheda video)
  [
    '/_prova-gt-amici.html',
    'window.pronto === true && window.lobby.pose()?.station === "binotto-gt"',
    150000
  ],
  // Link tra cabinati, sala d'attesa, gara singola e campionato (anteprima/_prova-gt-link.html): seduto al cabinato
  ['/_prova-gt-link.html', 'window.pronto === true && window.lobby.pose()?.station === "binotto-gt"', 150000],
  // Binotto GT in corsa senza server (anteprima/_prova-gt-corsa.html): stanza arrivata nel gioco
  [
    '/_prova-gt-corsa.html',
    '!!document.getElementById("gioco").contentDocument?.querySelector("#stanza-piloti li")'
  ],
  ['/arcade/acquedotto.html'],
  ['/arcade/number-connect.html'],
  ['/arcade/pong.html'],
  ['/arcade/giulio-simulator.html'],
  ['/arcade/binotto-simulator.html'],
  ['/cinema/index.html'],
  // lettore del cinema da solo, quello che la Lobby 3D mette in un riquadro sullo schermo della sala
  ['/cinema/lettore.html', 'typeof window.binottolandLettore?.play === "function"'],
  ['/blackboard/index.html'],
  // l'app vera con Telegram e server finti (anteprima/_prova-app.html): accesso fatto e nessun errore
  ['/_prova-app.html', 'document.getElementById("name")?.textContent === "Prova"'],
  // i simboli delle slot moderne disegnati (anteprima/_prova-slot-moderne.html)
  ['/_prova-slot-moderne.html', 'window.pronto === true'],
  // banco di prova del ping pong (anteprima/_prova-pingpong.html): tavolo e racchetta caricati, fisica che gira
  ['/_prova-pingpong.html', 'window.pronto === true'],
  // ping pong «La fionda» (anteprima/_prova-fionda.html): tavolo, personaggi e tiro calcolato
  ['/_prova-fionda.html', 'window.pronto === true'],
  // fuoco del caminetto della sala poker (anteprima/_prova-fuoco.html): caminetto caricato e fuoco acceso
  ['/_prova-fuoco.html', '!!window.fuocoProva?.()'],
  // sala poker dentro la Lobby (anteprima/_prova-sala-poker.html): modello della sala arrivato
  ['/_prova-sala-poker.html', '!!window.salaPokerProva?.pezzi?.get("pavimento")'],
  // quadri di William, Nike e Milky coi lumini (anteprima/_prova-quadri.html): tutti e tre caricati, con la fiammella
  ['/_prova-quadri.html', 'window.quadri?.quadri.filter(q => q.fiamma).length === 3'],
  // la Lobby 3D da sola: confronta l'impronta della scena con quella salvata (anteprima/_prova-impronta.json); la
  // pagina riprova fino a 140 s, perché sulla macchina di GitHub (senza scheda video) la Lobby si carica piano
  ['/_prova-lobby.html', 'window.improntaEsito !== undefined', 150000]
];

function startServer() {
  const server = spawn(process.execPath, [join(root, 'scripts/anteprima.mjs'), String(PORT)], {
    stdio: ['ignore', 'pipe', 'inherit']
  });
  return new Promise((ok, ko) => {
    server.stdout.on('data', d => String(d).includes('Anteprima') && ok(server));
    server.on('exit', code => ko(Error("server dell'anteprima uscito: " + code)));
  });
}

async function launch() {
  const channels = process.env.BROWSER ? [process.env.BROWSER] : ['chrome', 'msedge'];
  for (const channel of channels)
    try {
      return await chromium.launch({
        channel,
        headless: true,
        args: ['--enable-unsafe-swiftshader', '--mute-audio']
      });
    } catch (error) {
      if (channel === channels.at(-1)) throw error;
    }
}

const server = await startServer();
const browser = await launch();
const failed = [];
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await context.addInitScript(() => localStorage.setItem('binottoland-sound', 'off'));
  // 60 secondi per pagina: la macchina di GitHub, senza scheda video, è molto più lenta di un computer di casa
  for (const [path, ready, wait = 60000] of PAGES) {
    const t0 = Date.now();
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', error => problems.push('errore: ' + error.message));
    page.on('response', response => {
      const url = new URL(response.url());
      // /api/… non c'è nell'anteprima: le pagine lo sanno gestire
      if (url.origin === base && !url.pathname.startsWith('/api/') && response.status() >= 400)
        problems.push('file mancante (' + response.status() + '): ' + url.pathname);
    });
    try {
      await page.goto(base + path, { waitUntil: 'load', timeout: 60000 });
      if (ready) await page.waitForFunction(ready, null, { timeout: wait, polling: 250 });
      // Lobby 3D: l'impronta diversa si scrive per intero, così si vede cosa cambia anche dal registro di GitHub
      const impronta = await page.evaluate(() => window.improntaEsito);
      if (impronta !== undefined && impronta !== 'uguale')
        problems.push('impronta della Lobby 3D diversa: ' + JSON.stringify(impronta).slice(0, 800));
      else await page.waitForLoadState('networkidle', { timeout: wait }).catch(() => {});
      await page.waitForTimeout(1500); // ancora un attimo per gli errori arrivati subito dopo l'avvio
    } catch (error) {
      problems.push(
        ready ? 'avvio non finito (' + ready + '): ' + error.message.split('\n')[0] : error.message
      );
    }
    await page.close();
    const time = ((Date.now() - t0) / 1000).toFixed(1);
    if (problems.length) {
      failed.push(path);
      console.log('FAIL ' + path + ' (' + time + ' s)\n  ' + [...new Set(problems)].join('\n  '));
    } else console.log('ok   ' + path + ' (' + time + ' s)');
  }
} finally {
  await browser.close();
  server.kill();
}
if (failed.length) {
  console.log('\nPagine con problemi: ' + failed.join(', '));
  process.exit(1);
}
console.log(
  '\nPASS Pagine: ' +
    PAGES.length +
    ' pagine aperte in un browser vero, nessun errore e nessun file mancante.'
);
