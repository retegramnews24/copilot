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
// PAGINE_PORTA: per lanciare due parti insieme sullo stesso computer, ognuna sulla sua porta
const PORT = Number(process.env.PAGINE_PORTA) || 8797;
const base = 'http://localhost:' + PORT;

// pagina → segno che l'avvio è finito (facoltativo) e quanto aspettarlo
// le pagine che aspettano tutta la Lobby 3D: 420 s (15 dicembre 2026: sulla macchina di GitHub, 4 processori e niente
// scheda video, la Lobby della 1.1.20 è stata pronta a 267 s e _prova-gt-amici non ha fatto in tempo a sedersi entro 300)
const PESANTE = 420000;
const PAGES = [
  ['/zona/index.html', 'typeof globalThis.zonaStato === "function"'],
  ['/zona/index.html?online', 'typeof globalThis.zonaStato === "function"'],
  ['/lunapark/index.html'],
  ['/gara/index.html'],
  ['/biliardo/index.html'],
  ['/risiko/index.html'],
  ['/golf/index.html'],
  ['/moto-trial/index.html'],
  ['/ruggine/index.html'],
  // Ruggine 89 in più giocatori senza server (anteprima/_prova-ruggine-gara.html): scheda «Nuova gara» nel gioco
  [
    '/_prova-ruggine-gara.html?vuoto',
    '!!document.getElementById("gioco").contentDocument?.querySelector("#netCard canvas.mappa")'
  ],
  ['/lunar-lander-3d/index.html'],
  // Binotto GT (docs/binotto-gt.md): autodromo disegnato e primo fotogramma fatto
  ['/binotto-gt/index.html', 'window.binottoGT?.pronto === true'],
  // Binotto Rally (docs/binotto-rally.md): menu col Bosco dei Pini dietro, primo fotogramma fatto
  ['/binotto-rally/index.html', 'window.rallyGioco?.pronto === true'],
  // Binotto Rally online senza server (anteprima/_prova-rally-corsa.html): sala d'attesa con Bruno
  [
    '/_prova-rally-corsa.html',
    'document.getElementById("gioco").contentWindow?.rallyGioco?.pronto === true && !document.getElementById("gioco").contentDocument.getElementById("stanza").hidden'
  ],
  // Sbinno Kart (docs/kart.md): menu con la pista dietro; online con due giochi e il server vero nella pagina
  ['/sbinno-kart/index.html', 'window.kartGioco?.pronto === true'],
  [
    '/_prova-kart-corsa.html',
    'window.giochi?.length === 2 && window.giochi.every(f => f.contentWindow?.kartGioco?.pronto === true && !f.contentDocument.getElementById("stanza").hidden)'
  ],
  // i 4 cabinati da guida di Binotto GT nella Lobby 3D con due amici finti seduti (anteprima/_prova-gt-cabinati.html)
  ['/_prova-gt-cabinati.html', 'window.pronto === true'],
  // vista da fuori e visore (anteprima/_prova-gt-amici.html): seduto al cabinato 2, la corsa sullo schermo. Come
  // _prova-lobby.html aspetta la Lobby tutta caricata e preparata: PESANTE (420 s), perché sulla macchina di GitHub (senza scheda
  // video) ci vuole di più (13 dicembre, 1.1.6: Lobby pronta in 148 s su GitHub contro 82 s con la 1.1.4, mentre in
  // locale col disegno senza scheda video e 4 processori le due versioni sono pari, circa 78 s)
  [
    '/_prova-gt-amici.html?giro&pista=monza', // prima seduto, poi un amico che guarda: la pianta di Monza coi puntini
    'window.pronto === true && window.sedutoVisto === true',
    PESANTE,
    // finestra piccola: senza scheda video un disegno costa un terzo in meno (30 dicembre 2026: a finestra intera, su GitHub,
    // la 1.1.40 non ha finito in 420 s la prima volta). La grafica Bassa invece non cambiava quasi niente
    { width: 640, height: 360 }
  ],
  // Link tra cabinati, sala d'attesa, gara singola e campionato (anteprima/_prova-gt-link.html): seduto al cabinato
  [
    '/_prova-gt-link.html',
    'window.pronto === true && window.lobby.pose()?.station === "binotto-gt"',
    PESANTE
  ],
  // Binotto GT in corsa senza server (anteprima/_prova-gt-corsa.html): stanza arrivata nel gioco
  [
    '/_prova-gt-corsa.html',
    '!!document.getElementById("gioco").contentDocument?.querySelector("#stanza-piloti li")'
  ],
  // in due col server vero (anteprima/_prova-gt-due.html): chi crea e chi entra hanno tutti e due il menu delle auto
  [
    '/_prova-gt-due.html?b=berlina',
    'window.giochi?.length === 2 && window.giochi.every((f, i) => f.contentDocument?.querySelector("#stanza.grande #classi:not([hidden])") && f.contentWindow.binottoGT?.stato().auto === ["gt", "berlina"][i])'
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
  // il tiro del bowling (anteprima/_prova-bowling.html): sala e personaggio caricati, e un tiro intero senza dita
  // (prende la palla, rincorsa, la lascia nella tasca): dieci birilli giù
  ['/_prova-bowling.html', 'window.pronto === true && window.prova.tiroDiProva() === 10'],
  // il tiro delle freccette (anteprima/_prova-freccette.html): angolo di Blender caricato e un tiro perfetto mirato
  // alla tripla 20 che vale 60
  ['/_prova-freccette.html', 'window.pronto === true && window.prova.colpo(0, 0.103).punti === 60'],
  // il bowling dentro la Lobby 3D col server finto e un'amica finta (anteprima/_prova-bowling-lobby.html): Lobby
  // pronta e gioco del bowling agganciato. Aspetta tutta la Lobby: PESANTE
  ['/_prova-bowling-lobby.html', 'window.pronto === true && !!globalThis.bowlingProva?.piste', PESANTE],
  // le freccette dentro la Lobby 3D col server finto e un'amica finta (anteprima/_prova-freccette-lobby.html): Lobby
  // pronta e gioco delle freccette agganciato. Aspetta tutta la Lobby: PESANTE
  ['/_prova-freccette-lobby.html', 'window.pronto === true && !!globalThis.freccetteProva?.stato', PESANTE],
  // fuoco del caminetto della sala poker (anteprima/_prova-fuoco.html): caminetto caricato e fuoco acceso
  ['/_prova-fuoco.html', '!!window.fuocoProva?.()'],
  // sala poker dentro la Lobby (anteprima/_prova-sala-poker.html): modello della sala arrivato (150 s: su GitHub 60 s
  // con la 1.1.6)
  ['/_prova-sala-poker.html', '!!window.salaPokerProva?.pezzi?.get("pavimento")', 150000],
  // quadri di William, Nike e Milky coi lumini (anteprima/_prova-quadri.html): tutti e tre caricati, con la fiammella
  ['/_prova-quadri.html', 'window.quadri?.quadri.filter(q => q.fiamma).length === 3'],
  // la Lobby 3D da sola: confronta l'impronta della scena con quella salvata (anteprima/_prova-impronta.json); la
  // pagina riprova fino a 370 s, perché sulla macchina di GitHub (senza scheda video) la Lobby si carica piano
  ['/_prova-lobby.html', 'window.improntaEsito !== undefined', PESANTE]
];

// Su GitHub le pagine si dividono in tre lavori che girano insieme (PAGINE_PARTE=1, 2 o 3, in
// .github/workflows/tests.yml; 15 dicembre 2026, il proprietario: «facciamo di meglio»): le tre che aspettano tutta
// la Lobby 3D (circa 2,5 minuti l'una sulla macchina di GitHub) una per parte, le altre a turno. Senza PAGINE_PARTE
// (in locale) tutte. Le parti sono tante quante le pagine pesanti (19 dicembre 2026: arrivata la quarta, la prova del
// bowling nella Lobby, la parte 1 ne aveva due e il giro passava da 6 a 11 minuti): se se ne aggiunge una, una parte in
// più anche in .github/workflows/tests.yml (matrix.parte). 19 dicembre 2026: la quinta, le freccette nella Lobby
const PARTI = 5;
const parte = Number(process.env.PAGINE_PARTE) || 0;
let leggere = 0,
  pesanti = 0;
const DA_APRIRE = PAGES.filter(([, , wait = 60000]) => {
  const p = wait >= PESANTE ? pesanti++ % PARTI : leggere++ % PARTI;
  return !parte || p === parte - 1;
});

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
        // PAGINE_SENZA_SCHEDA=1: disegno senza scheda video anche in locale, come sulle macchine di GitHub
        args: [
          '--enable-unsafe-swiftshader',
          '--mute-audio',
          ...(process.env.PAGINE_SENZA_SCHEDA ? ['--disable-gpu', '--use-angle=swiftshader'] : [])
        ]
      });
    } catch (error) {
      if (channel === channels.at(-1)) throw error;
    }
}

// Misure dell'avvio della Lobby 3D, scritte nel registro (13 dicembre: su GitHub la Lobby della 1.1.6 ci metteva il
// doppio della 1.1.4, in locale no): quando arriva ogni fase, i file rimasti più a lungo in caricamento e come avanza
// la preparazione delle sale. Gira solo nelle pagine che hanno window.lobby, mentre la prova aspetta.
async function misuraLobby(page, fine) {
  const t0 = Date.now(),
    fasi = [],
    file = new Map(),
    sale = [];
  let fase = null,
    ultimaSala = -99,
    prima = Date.now();
  while (!fine.fatto) {
    const step = await page.evaluate(() => window.lobby?.loading?.()?.step ?? null).catch(() => null);
    const ora = Date.now(),
      sec = (ora - t0) / 1000;
    if (step !== null) {
      const tipo = step.split(':')[0] || 'pronta';
      if (tipo !== fase) fasi.push(Math.round(sec) + ' s ' + tipo);
      fase = tipo;
      const nome = step.split(' · ')[1];
      if (nome) file.set(nome, (file.get(nome) || 0) + (ora - prima) / 1000);
      if (tipo === 'Preparo le sale' && sec - ultimaSala >= 10) {
        sale.push(Math.round(sec) + ' s ' + step.split(': ')[1]);
        ultimaSala = sec;
      }
    }
    prima = ora;
    await new Promise(r => setTimeout(r, 500));
  }
  if (!fasi.length) return [];
  const lenti = [...file]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([n, s]) => n + ' ' + s.toFixed(0) + ' s');
  return [
    'fasi: ' + fasi.join(' · '),
    'file più lunghi: ' + lenti.join(' · '),
    ...(sale.length ? ['sale: ' + sale.join(' · ')] : [])
  ];
}

const server = await startServer();
const browser = await launch();
// come disegna il browser della prova (su GitHub senza scheda video) e quanti processori vede
{
  const page = await browser.newPage();
  const info = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    return {
      disegno: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'sconosciuto',
      processori: navigator.hardwareConcurrency,
      compresse: (gl?.getSupportedExtensions() || []).filter(e => /compressed|parallel/.test(e)).join(' ')
    };
  });
  console.log('browser: ' + info.disegno + ' · processori ' + info.processori + ' · ' + info.compresse);
  await page.close();
}
const failed = [];
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await context.addInitScript(() => localStorage.setItem('binottoland-sound', 'off'));
  // 60 secondi per pagina: la macchina di GitHub, senza scheda video, è molto più lenta di un computer di casa
  for (const [path, ready, wait = 60000, finestra] of DA_APRIRE) {
    const t0 = Date.now();
    const page = await context.newPage();
    if (finestra) await page.setViewportSize(finestra);
    const problems = [];
    page.on('pageerror', error => problems.push('errore: ' + error.message));
    page.on('response', response => {
      const url = new URL(response.url());
      // /api/… non c'è nell'anteprima: le pagine lo sanno gestire
      if (url.origin === base && !url.pathname.startsWith('/api/') && response.status() >= 400)
        problems.push('file mancante (' + response.status() + '): ' + url.pathname);
    });
    const fine = { fatto: false };
    const misure = misuraLobby(page, fine);
    try {
      await page.goto(base + path, { waitUntil: 'load', timeout: 60000 });
      if (ready) await page.waitForFunction(ready, null, { timeout: wait, polling: 250 });
      // Lobby 3D: l'impronta diversa si scrive per intero, così si vede cosa cambia anche dal registro di GitHub
      const impronta = await page.evaluate(() => window.improntaEsito);
      if (impronta !== undefined && impronta !== 'uguale')
        problems.push('impronta della Lobby 3D diversa: ' + JSON.stringify(impronta).slice(0, 800));
      // la rete ferma serve solo a raccogliere gli errori arrivati tardi: al massimo 20 s (19 dicembre 2026: nella
      // pagina degli amici al cabinato GT Playwright non la segnalava mai, anche senza richieste, e la prova aspettava
      // in silenzio tutti i 420 s della pagina: la parte 1 su GitHub durava 11 minuti invece di 4)
      else await page.waitForLoadState('networkidle', { timeout: Math.min(wait, 20000) }).catch(() => {});
      await page.waitForTimeout(1500); // ancora un attimo per gli errori arrivati subito dopo l'avvio
    } catch (error) {
      problems.push(
        ready ? 'avvio non finito (' + ready + '): ' + error.message.split('\n')[0] : error.message
      );
    }
    fine.fatto = true;
    const righe = await misure;
    await page.close();
    const time = ((Date.now() - t0) / 1000).toFixed(1);
    if (problems.length) {
      failed.push(path);
      console.log('FAIL ' + path + ' (' + time + ' s)\n  ' + [...new Set(problems)].join('\n  '));
    } else console.log('ok   ' + path + ' (' + time + ' s)');
    for (const riga of righe) console.log('     ' + riga);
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
    DA_APRIRE.length +
    ' pagine aperte in un browser vero' +
    (parte ? ' (parte ' + parte + ' di ' + PARTI + ')' : '') +
    ', nessun errore e nessun file mancante.'
);
