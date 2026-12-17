# Pulizia e ordine del codice (Area 14)

Piano per mettere ogni pezzo di codice nel file dove deve stare, senza cambiare niente per chi gioca. Nasce
dall'analisi di Fable «Area 14: ordine e pulizia del codice» (3 dicembre 2026, staging 1.0.87) e dalle scelte del
proprietario dello stesso giorno. Si lavora su `staging`, una tappa alla volta, una sessione sola.

## Cosa non va oggi

- `public/lobby3d/lobby3d.js`: una funzione sola (`buildLobby3D`) di circa 3.160 righe e 236 KB. Cresce in fretta.
- 43 file `.js` sciolti nella radice; la cartella `server/` decisa in `docs/architecture/README.md` non c'è ancora.
- `worker.js` contiene regole che non sono sue: controllo della posa (giostre, autoscontri, gatta) e tutta la vita
  di un tavolo.
- `public/app.js` (80 KB) tiene insieme Lobby classica, tavoli, sessione, portafoglio e i ponti verso Lobby 3D,
  Zona e Lunapark.
- Pezzi copiati in più file (macchinette, suoni brevi, Esc, Lunapark), cose che nessuno usa (audio del Lunapark,
  resti di Labyrinth), cinque moduli importati una volta con il timbro `?v=` e una senza.
- Quasi nessuna prova si accorge se uno spostamento rompe un import sul telefono: per questo prima si mettono le
  reti di sicurezza, poi si sposta.

## Scelte del proprietario (3 dicembre 2026)

- **Nomi dei file nuovi in italiano** (come `gatto.js`, `gettoni.js`).
- **Quanto dividere:** un pezzo esce da un file solo se serve davvero: perché è una cosa a sé (una sala, un
  oggetto), perché così si può provare da solo (sicurezza), perché si lavora meglio, o perché si può caricare dopo.
  Se non serve, resta dov'è. Vale per `lobby3d.js` e per tutti gli altri file.
- **Cartelle del server:** `server/games/board/` per i giochi da tavolo, gli altri giochi tutti in `server/games/`.
  In radice restano `worker.js`, `auth.js`, `api.js`.
- **Rilascio su `main`: tutto alla fine**, in un rilascio solo, dopo che tutto è provato su staging.
- **Audio non usati del Lunapark:** si tolgono (`musica_circo.mp3`, `musica_bossa.mp3`, `musica_valzer.mp3`,
  `gabbiano_1`-`4.wav`; restano nella storia di git).
- **Labyrinth:** si toglie tutto, anche la riga che svuota le vecchie spedizioni alla loro sveglia
  (`worker.js`, «vecchie spedizioni di Labyrinth»). Effetto: se su `main` ne resta una, alla sveglia non succede
  niente e i suoi dati restano lì, senza danni. La chiave `labyrinth-appearance` sui telefoni resta (è solo il
  nome dove è salvato l'aspetto: cambiarla lo farebbe perdere).
- **ESLint sì**, solo per le prove (gratis, licenza MIT, non entra nel Worker): trova i nomi usati ma non più
  definiti dopo uno spostamento.
- **Tetto di 60 KB** per i file nuovi, dove ha senso: i file grandi di oggi possono solo scendere; i file di soli
  dati (`public/simulator/geometry.js`, `public/zona/map-deserto.js`) sono esclusi.

Scelte di Claude, da cambiare se il proprietario vuole: `simulator/` resta dov'è. Decise alla loro tappa: i pezzi
comuni a Lobby e Lunapark vanno in `public/personaggio/` (14.27); flipper, slot e macchinette **non** si caricano
dopo (14.28). Ancora da decidere: cartelle per i file sciolti di `public/` (dopo tutto il resto, se servono).

## Regole per tutte le tappe

- Mai cambiare nomi degli endpoint, percorsi interni, nomi degli oggetti (`idFromName(...)`) né lo stato salvato.
- Prima si sposta, poi si cambia: le tappe 14.1-14.24 non cambiano niente per chi gioca.
- Ogni tappa che tocca `public/` vuole `npm run stamp`; ogni import nuovo si scrive già con `?v=`.
- Se un file spostato è negli elenchi `format:*` di `package.json`, si aggiornano tutti e due.
- Prove di ogni tappa: quelle indicate, più `npm run release:check` e `npm run format:check`.
- Gli indirizzi di `lobby3d/lobby3d.js`, `app.js` e delle pagine dei giochi non cambiano: si aggiungono solo file.
- Commit solo quando lo chiede il proprietario; di solito uno per tappa o per gruppo di tappe.

## Staging e main con il rilascio unico alla fine

- Prima di cominciare `node scripts/branch-diff.mjs` deve dire «Nessuna differenza».
- Durante il lavoro staging e `main` saranno diversi a lungo. Conseguenze:
  - un guasto urgente su `main` si corregge a mano su `main` com'è, e poi a mano su staging nel posto nuovo;
  - le cose nuove (giochi, ritocchi) aspettano, oppure si fanno su staging e arrivano su `main` col rilascio unico.
- Alla fine (piano dell'Area 15 di Fable, scelta del proprietario del 3 dicembre: **l'albero intero di staging in un
  colpo**, non più `sposta.mjs` e copia a mano: i file cambiati sono 239 e prima della pulizia i due rami erano uguali
  byte per byte):
  1. Su staging: correzioni dell'Area 15, commit, push con l'ok.
  2. Prove su staging in due (telefono e computer). Per prime le cose che la verifica non può coprire: apertura con un
     film acceso e con un amico già dentro; sul telefono joystick, pinch e tasti; macchinette e slot; Zona e Lunapark
     andata e ritorno; un tavolo con l'orologio; una gara di F1; le pagine del Simulator.
  3. Controllo 15.2: cercare nell'ultimo backup di `main` le voci `game:` con gioco `labyrinth`.
  4. Nella cartella di `main` (`..\copilot-main`, pulita): `git restore --source=staging --staged --worktree -- .`
     porta tutti i file di staging, tolti compresi. Non è un'unione: la storia resta separata.
     `git diff --staged staging --stat` deve restare vuoto.
  5. `npm ci` (ci sono dipendenze nuove: ESLint), `npm run release`, tutti gli 8 passi, i controlli a mano di
     `docs/controlli-prima-del-rilascio.md` (tutti, in due).
  6. Un commit solo, push con l'ok. Poi `/api/health` deve dire il numero nuovo; aprire l'app vera.
  7. Staging prende lo stesso numero (`npm run release -- 1.0.xx`); `node scripts/branch-diff.mjs` deve dire «Nessuna
     differenza» (lo strumento trova da solo il git di GitHub Desktop).
  8. Se va male: si annulla quell'unico commit e si rilascia di nuovo. Il formato dei dati salvati non è cambiato.

## Le tappe

### Fase 0: reti di sicurezza (prima di spostare qualsiasi cosa)

| Tappa | Cosa | Prove |
| --- | --- | --- |
| 14.1 | Prova nuova `tests/imports.test.mjs`: impacchetta in memoria con esbuild ogni ingresso (app, radio, intro, pagine dei giochi, worker) e fallisce se un file manca o un nome importato non esiste; controlla che ogni file sia importato sempre con lo stesso timbro. Si correggono i 5 import doppi. `release:check` non deve più saltare in silenzio un file che non esiste (`scripts/release.mjs`) | `npm test` |
| 14.2 | Prova nuova `tests/file-sizes.test.mjs`: 60 KB per i file nuovi, i grandi in un elenco col loro peso che può solo scendere, file di soli dati esclusi | `npm test` |
| 14.3 | ESLint solo per i nomi non definiti e gli import sbagliati, dentro le prove | `npm test` |
| 14.4 | `scripts/sposta.mjs` con la tabella `scripts/spostamenti.json` (sposta con `git mv` e riscrive gli import ovunque, `package.json` compreso); `tests/encoding.test.js` salta `.test-bundle`; `auth.js` in `format:simulator`; un solo impacchettamento per i due passi runtime | tutti gli 8 passi |
| 14.5 | Prove che oggi si rompono spostando: `simulator-ui` impacchetta invece di togliere gli import, `touch-device` guarda la cartella e non un file. In `lobby3d.js` una funzione `impronta()` (oggetti, luci, triangoli, punti d'azione, muri, posa in sei posizioni fisse): si salva quella di oggi nell'anteprima | `test:simulator`, `npm test` |

### Fase 1: il server in `server/` (solo spostamenti, con `sposta.mjs`)

| Tappa | File | Rischio | Prove e cosa guardare su staging |
| --- | --- | --- | --- |
| 14.6 | `server/radio/`, `server/blackboard/`, `server/cinema/` (8 file) | basso | prove `radio-*`, `cinema-*`, `abuse-limits`, runtime; radio, lavagna, un video |
| 14.7 | `server/games/board/`: regole e motori dei tavoli (13 file) | basso-medio | `npm test`, `test:ui`, `test:table-runtime`; Scopa col computer, Forza 4 in due |
| 14.8 | `server/games/`: Pong, F1, biliardo, golf, Moto Trial, Zona e i suoi bot (7 file) | basso-medio | prove dei giochi, runtime; Pong e F1 in due |
| 14.9 | `server/core/` (`worker-shared.js`, `socket-limits.js`, `backup.js`, `telegram-bot.js`), `server/lobby/` (`lobby-hub.js`, `leaderboard.js`, `turn-notices.js`), `server/club/` (`club-*.js`, `balilla-hub.js`); aggiornare `CLAUDE.md` («Dove sta cosa») e `docs/architecture/README.md` | medio | tutti gli 8 passi; balilla, sgabelli, gettoni, slot in due |

Restano in `public/` i file che usano sia il telefono sia il server (`messages.js`, `coin-games.js`,
`slot-rules.js`, le regole dei giochi): il server li importa da lì.

### Fase 2: `worker.js` e `lobby-hub.js` fanno solo il loro lavoro

| Tappa | Cosa | Rischio | Prove e cosa guardare |
| --- | --- | --- | --- |
| 14.10 | `server/club/posa.js`: controllo della posa, giostre, gatta; prova nuova (camminare, seduti, ogni giostra, numeri fuori limite, gatta solo da chi guida) | medio | la nuova, `lobby-presence`, runtime; Lobby e Lunapark in due, autoscontri, carezza |
| 14.11 | `server/club/messaggi.js`: radio, volume, porta segreta, flipper, sgabelli, portafoglio | medio | `club-wallet`, `club-slot`, `pinball-top`, `seat-grace`, runtime; cambio gettoni, slot, flipper, radio |
| 14.12 | `server/games/board/tavolo.js`: nuova partita, mossa, orologio, bot. In `worker.js` resta la classe `Room` che instrada (`wrangler.jsonc` la cerca lì) | medio-alto | tutti gli 8 passi; una partita lunga con l'orologio e una col computer |
| 14.13 | `lobby-hub.js` in tre: presenze, avvisi, e la funzione `lobby()` come tabella percorso → funzione | medio | `lobby-presence`, `abuse-limits`, `app-modules`, `f1`, runtime |

### Fase 3: la Lobby 3D

Stesso metodo dei moduli già staccati (`cabinets.js`, `corridor.js`, `lunapark-door.js`, `security-room.js`):
ricevono gli strumenti (`scene`, `box`, `colliders`…) e restituiscono i loro comandi; lo stato che cambia sta in un
oggetto solo passato ai moduli. Ogni modulo nuovo deve registrare ascoltatori e intervalli in modo che `destroy` li
pulisca (oggi lo fa solo durante la costruzione). In `lobby3d.js` restano scena, camera, ciclo `frame`, `show`,
`hide`, `destroy`, `sleep`, `wake` e l'`api`. Ogni tappa: prove `imports`, `file-sizes`, `touch-device`,
`table-live`, `gatto-strade`, e `impronta()` identica nell'anteprima (a suoni spenti). Per ogni pezzo si controlla
prima se uscire serve davvero (regola del proprietario sopra).

| Tappa | File nuovi (in `public/lobby3d/`) | Rischio | Cosa guardare |
| --- | --- | --- | --- |
| 14.14 | `costanti.js`, `stile.js`, `luci.js`, `misure.js`, `muri.js` | basso | tutte le sale, luci cambiando sala, Debug → Misure |
| 14.15 | `bacheca.js`, `atrio.js`, `sala-biliardo.js`, `sala-tavoli.js` | basso-medio | bacheca e chat, divano, Forza 4 sul tavolo |
| 14.16 | `sala-cinema.js`, `proiezione.js`, `locandina.js` | medio | un film vero da telefono e computer (audio su iPhone) |
| 14.17 | `suoni.js`, `mixer.js`, `avvisi.js` | medio | volumi di radio, tavoli e flipper; «collegamento perso» |
| 14.18 | `portafoglio.js`, `macchinette.js` | medio-alto | in due: cambio, cibo, vassoio, slot, Lega (sezione 7 dei controlli) |
| 14.19 | `sgabelli.js`, `sala-giochi.js`, `porte.js` | medio | in due: sgabello, Zona col gettone, Lunapark andata e ritorno, porta segreta |
| 14.20 | `posa.js`, `persone.js`, `gatta-lobby.js`, con una prova di `posa.js` senza grafica | alto | in due: sezioni 2 e 3 dei controlli, salto, colpi, cibo in mano, carezze |
| 14.21 | `comandi.js`, `movimento.js` (con una prova di urti e distanze), `sedute.js`, `aiuto.js` | alto | sezioni 1-4 su telefono e computer: joystick, pinch, mouse agganciato, Esc ovunque |

### Fase 4: `app.js`, F1 e Simulator

| Tappa | Cosa | Rischio | Prove e cosa guardare |
| --- | --- | --- | --- |
| 14.22 | Ponti di `app.js`: `club-3d.js`, `zona-ponte.js`, `lunapark-ponte.js`, `orologio-server.js`, `portafoglio-app.js`; prova nuova dei pagamenti (accettato, rifiutato, risposta persa e riprovata) | medio | la nuova, `test:ui`, `lobby-link`; Zona e Lunapark andata e ritorno, pagare una giostra |
| 14.23 | Resto di `app.js`: sessione, Lobby classica, tavolo, archivio, presenze. Restano in `app.js` gli import, `APP_VERSION`, la navigazione e i nomi che `ui-scopa` cerca | medio | `test:ui`, `app-modules`, `test:access`; sezioni 5 e 6 dei controlli |
| 14.24 | `public/gara/scene3d.js` in sette (texture, ambiente, pista, pubblico, box, auto, camera). Si può fare in qualsiasi momento | basso-medio | `f1*`, `gara-drawn-tracks`; una gara contro l'IA, qualità bassa e alta |
| 14.25 | `public/simulator/app.js` a pagine (bozze, aiuto, una pagina per file) | medio | `test:simulator`; ogni pagina, una bozza che si salva |

### Dopo: le tappe che cambiano qualcosa

| Tappa | Cosa |
| --- | --- |
| 14.26 | Togliere il codice morto: audio del Lunapark e Labyrinth (scelte sopra), le due esportazioni mai usate |
| 14.27 | Moduli comuni: base delle macchinette, base dei giochi a premio, un aiuto solo per i suoni brevi, pezzi comuni a Lobby e Lunapark (dove metterli: da decidere) |
| 14.28 | `modulepreload` per avvio e Lobby 3D (non si vede niente di diverso); caricare dopo flipper, slot e macchinette (da decidere: compaiono un attimo dopo) |
| 14.29 | Formattare con Prettier `server/` e i file nuovi |

Poi il rilascio unico su `main` (sezione «Staging e main» sopra).

## Stato

- 3 dicembre 2026: piano scritto e scelte fatte.
- **14.1 fatta** (3 dicembre, non in un commit): prova nuova `tests/imports.test.mjs` (impacchetta con esbuild i 173
  file di `public/` e il Worker; si accorge di un file che manca, di un nome non esportato e di un file importato sia
  con `?v=` sia senza, provato rompendo apposta un import). Corretti i 4 file importati anche senza timbro
  (`sicilian-cards.js`, `scarabeo-data.js`, `messages.js` nella lavagna, `lobby3d/textures.js`). `release:check` ora
  fallisce se un timbro `?v=` punta a un file che non esiste (prima lo saltava), e `npm run stamp` lo segnala. Passate
  `npm test` (54 file), `test:ui`, `release:check`, `format:check`. Non provata nell'anteprima: cambiano solo i timbri
  di 5 import. Restano senza timbro i file importati solo senza (Fable ne conta 17): si guardano in una tappa a parte.
- **14.2 fatta** (3 dicembre, non in un commit): prova nuova `tests/file-sizes.test.mjs`. Conta il codice dell'app
  (radice, `public/` senza `vendor/` e `_prova-*`, `simulator/`, `server/`; non prove e script), misure con a capo
  LF. Tetto 60 KB; i grandi di oggi hanno il loro tetto (misura più 2 KB, per non bloccare una correzione piccola):
  `lobby3d.js` 233, `gara/scene3d.js` 143, `simulator/app.js` 97, `app.css` 81, `app.js` 79, `worker.js` 62 (oggi
  59,8). Quando uno scende di oltre 10 KB la prova dice a quanto abbassare il tetto. Esclusi i dati
  (`simulator/geometry.js`, `zona/map-deserto.js`). Provata con un file finto da 67 KB: si ferma. Passate
  `npm test` (55 file), `release:check`, `format:check`.
- **14.3 fatta** (3 dicembre, non in un commit): ESLint 10.16.0 con `globals` ed `espree` (dipendenze solo di
  sviluppo, licenza MIT, non entrano nel Worker). Configurazione `eslint.config.js` con una regola sola,
  `no-undef`: browser per `public/`, Worker di Cloudflare per il server (con `WebSocketPair`), Node per prove e
  script. Giulio Simulator usa tre script classici che si passano i nomi: la configurazione li legge dai file stessi.
  Nel codice non c'era nessun nome davvero mancante. Si lancia con `npm run lint` (3-4 s) ed è dentro `npm test`
  (`tests/lint.test.mjs`); provato con un nome inventato: lo trova. Passate `npm test` (56 file), `release:check`,
  `format:check`. Le tappe 14.1-14.3 sono nel commit `2c7d128` (staging, non ancora su GitHub).
- **14.4 fatta** (3 dicembre, non in un commit):
  - `scripts/sposta.mjs` con la tabella `scripts/spostamenti.json` (vuota finché non comincia la fase 1). Sposta i
    file e riscrive i percorsi relativi tra virgolette in tutti i `.js`/`.mjs`/`.html` (sia di chi è spostato sia di
    chi lo cita), `src`/`href` negli `.html` e i nomi negli script di `package.json`; alla fine elenca le citazioni
    rimaste per nome (commenti, documenti) da guardare a mano. Con `--prova` dice solo cosa farebbe. Prova
    `tests/sposta.test.mjs` su una cartella finta; provato a vuoto sul repo vero con i due file della radio:
    riscrive `api.js` e le due prove, restano da guardare solo due righe di `docs/analisi-fable.md`.
  - `scripts/test-bundle.mjs`: i due passi runtime impacchettano il Worker solo se un sorgente è più nuovo del
    pacchetto; lanciati uno dopo l'altro, wrangler lavora una volta sola.
  - `tests/encoding.test.js` salta `.test-bundle`; `auth.js` è anche in `format:simulator`.
  - **Tutti gli 8 passi passati** (`npm test` 57 file).
- **14.5 fatta** (3 dicembre, non in un commit):
  - `tests/simulator-ui.test.js` impacchetta `public/simulator/app.js` con esbuild (disegno, pannelli e cabina di
    guida finti) invece di togliere gli import dal testo: regge la divisione in più file.
  - `tests/touch-device.test.mjs` guarda tutta la cartella `public/lobby3d/`, non il solo `lobby3d.js`.
  - `lobby.impronta()` nella Lobby 3D: oggetti, mesh, luci, triangoli, muri, i punti dove si preme un tasto (della
    gatta solo il nome, perché gira), gli urti e la posa in sei punti fissi. Quella di oggi è salvata in
    `anteprima/_prova-impronta.json` (2.911 oggetti, 1.163.023 triangoli, 98 punti, 95 urti), uguale tra due aperture
    (fino all'Area 15 stava in `tests/impronta-lobby3d.json`).
  - **Come si confronta** dopo ogni modifica che non deve cambiare la scena: anteprima (`Anteprima Binottoland`),
    pagina `/_prova-lobby.html`, aspettare 20 s: la pagina confronta da sola e scrive in alto a sinistra «Impronta
    uguale a quella salvata» oppure l'elenco delle differenze (anche in `window.improntaEsito`). Le pagine di prova
    stanno in `anteprima/`, in git ma fuori da `public/` (Area 15, scelta del proprietario): le serve solo
    `scripts/anteprima.mjs`, allo stesso indirizzo di prima. Il campo `look` della posa non si confronta: è la testa
    che segue lo sguardo e dipende da dove guarda la visuale in quel momento.
  - Passate `npm test` (57 file), `test:simulator`, `release:check`, `format:check`.
  - **La fase 0 è finita** (commit `aaa9008`).
- **14.6 fatta** (3 dicembre, commit `1f2a67a`; i commit `2c7d128`, `aaa9008`, `1f2a67a` sono su GitHub, ramo
  `staging`): con `scripts/sposta.mjs` gli 8 file di radio, lavagna e cinema sono
  in `server/radio/`, `server/blackboard/`, `server/cinema/`; import riscritti da soli in `api.js`, `worker.js`,
  `telegram-bot.js`, cinque prove e `package.json`. Aggiornati a mano `CLAUDE.md` e `docs/architecture/README.md`;
  `docs/analisi-fable.md` resta com'è (è la fotografia del momento dell'analisi). `scripts/spostamenti.json` ora
  **cresce tappa dopo tappa**: lo strumento salta gli spostamenti già fatti, così alla fine si rilancia intero su
  `main`. Passate `release:check`, `format:check`, `npm test` (57 file), `test:table-runtime`,
  `test:multiplayer-runtime` (cinema, Telegram, YouTube). **Da guardare su staging** dopo il push: radio del
  bancone, una lavagna, un video al cinema.
- **14.7 fatta** (3 dicembre, non in un commit): i 13 file dei giochi da tavolo (regole, computer, serie di
  partite, scacchi, dama, Forza 4, Scopa, Briscola, UNO, Scarabeo, Battaglia navale) sono in
  `server/games/board/`; import riscritti da soli in `api.js`, `worker.js`, `lobby-hub.js`, `turn-notices.js`, nelle
  regole stesse, in 10 prove e in `package.json`. `lobby-hub.js` e `tests/table-rules.test.js` riformattati con
  Prettier (le righe d'import erano diventate troppo lunghe). Aggiornati `CLAUDE.md` e
  `docs/architecture/README.md`. Passate `release:check`, `format:check`, `npm test` (57 file), `test:ui`,
  `test:table-runtime`, `test:multiplayer-runtime`. **Da guardare su staging:** una Scopa contro il computer e
  Forza 4 in due.
- **14.8 fatta** (3 dicembre, non in un commit): i 7 server dei giochi online (Pong, F1, biliardo, golf, Moto
  Trial, Zona e i suoi bot) sono in `server/games/`; import riscritti da soli in `api.js`, `worker.js`, nei server
  stessi, in 8 prove e in `package.json`. Restano i commenti che citano i file per nome (per esempio «zona-server.js»
  in `public/zona/`): il nome non è cambiato, si capisce ancora. Aggiornati `CLAUDE.md` (anche la Zona, che non è
  più «da fare») e `docs/architecture/README.md`. Passate `release:check`, `format:check`, `npm test` (57 file),
  `test:ui`, `test:table-runtime` (F1, biliardo), `test:multiplayer-runtime` (Pong, golf, Moto Trial). **Da
  guardare su staging, in due:** Pong e una gara di F1. Le tappe 14.7-14.8 sono nel commit `69ee254`.
- **14.9 fatta** (3 dicembre, non in un commit): i 12 file di club, Lobby e base sono in `server/core/`
  (`worker-shared.js`, `socket-limits.js`, `backup.js`, `telegram-bot.js`), `server/lobby/` (`lobby-hub.js`,
  `leaderboard.js`, `turn-notices.js`) e `server/club/` (`club-*.js`, `balilla-hub.js`). Nella radice restano solo
  `worker.js`, `auth.js`, `api.js` (e `eslint.config.js`). Corretto un errore dello strumento: in `package.json`
  aveva cambiato anche `public/leaderboard.js`, che ha lo stesso nome (ora tocca solo il percorso intero; la prova lo
  controlla). Riscritti `CLAUDE.md` («Dove sta cosa») e `docs/architecture/README.md` (struttura di oggi, tolto
  Labyrinth e la vecchia «destinazione»). **Tutti gli 8 passi passati.** **La fase 1 è finita.** Da guardare su
  staging, in due: balilla, sgabelli, gettoni, slot (più quello delle tappe 14.6-14.8).
- **14.10-14.13 fatte** (3 dicembre, di fila su richiesta del proprietario, non in un commit). Con piccoli programmi
  che spostano il testo così com'è (niente riscritto a mano), poi Prettier:
  - **14.10** posa del club in `server/club/posa.js` (`clubPose`, con `nearNow`, `catState`, `RIDE_LIMITS`): il
    worker passa `closed`, `canGuideCat()` e `machineUse(pose)`. Prova nuova `tests/pose.test.mjs` (app nascosta,
    in giro, seduti, Lunapark e ogni giostra, ore, macchinine, gatta solo da chi guida, macchinette).
  - **14.11** messaggi del club in `server/club/messaggi.js` (`clubMessage(room, ws, a, b)`: radio, volume, porta
    segreta, flipper, sgabelli, portafoglio; restituisce `NOT_MINE` se il messaggio non è del club).
  - **14.12** vita del tavolo in `server/games/board/tavolo.js`: classe `TableRoom` (metodi del tavolo,
    `tableRequest`, `tableAlarm`); `Room` la estende, quindi stesso `this` e stessi metodi. In `worker.js` restano
    ingresso, instradamento, collegamenti e la classe `Room`: da circa 1.300 righe (59,8 KB) a 348 (15,6 KB), tolto
    dall'elenco dei file grandi.
  - **14.13** `lobby-hub.js` in tre: `server/lobby/lobby-presence.js` (classe `LobbyPresence`: chi c'è, movimenti,
    guida della gatta, ultimo giro di giostra; `LobbyHub` la estende), `server/lobby/lobby-notices.js` (avvisi di
    tavoli e vittorie, ancora esportati da `lobby-hub.js`), e `lobby()` come tabella percorso → funzione (15 rotte,
    una funzione ciascuna: `leaderboardRoute`, `createRoute`…). `lobby-hub.js` da 895 a 710 righe.
  - File nuovi negli elenchi di Prettier. **Tutti gli 8 passi passati** (`npm test` 58 file). **La fase 2 è
    finita.** Da guardare su staging, in due: Lobby 3D e Lunapark (camminare, autoscontri, carezza alla gatta), cambio
    gettoni, slot, flipper, radio, una partita lunga con l'orologio e una col computer.
  - Prossima: fase 3, Lobby 3D (14.14: costanti, stile, luci, misure, muri), con l'impronta da confrontare.
- **14.14 fatta** (3 dicembre, non in un commit): da `public/lobby3d/lobby3d.js` escono, spostati così come sono
  con un piccolo programma, `costanti.js` (misure delle sale, `ARCADE`, `BOARD`), `stile.js` (il CSS), `muri.js`
  (`createWalls`: materiali, scatole, piani, urti, muri, porte, stanze, finiture delle pareti; il murale della sala
  giochi si legge con `muri.arcadeFinish`), `luci.js` (`createLights`: luci per stanza e loro preparazione) e
  `misure.js` (`createStats`: Debug → Misure). `lobby3d.js` da 230 a 214 KB (tetto abbassato a 217).
  `tests/game-keys.test.mjs` prende `ARCADE` e `BOARD` da `costanti.js` invece di leggerli dal testo.
  **Impronta identica** nell'anteprima (stessa firma del file salvato: 2.911 oggetti, 1.163.023 triangoli, 98 punti,
  95 urti); luci giuste in 5 sale e misure che funzionano, nessun errore. Passate `release:check`, `format:check`,
  `npm test` (58 file), `test:ui`. Le tappe 14.9-14.14 sono nel commit `76cf404`.
- **14.15 fatta** (3 dicembre, non in un commit). Strumento nuovo **`scripts/stacca-pezzo.mjs <da> <a> <file>
  <funzione> [--prova]`**: con l'analisi degli scope di ESLint stacca un blocco di righe di `buildLobby3D` in un
  modulo; calcola cosa il pezzo riceve (un oggetto `kit`) e cosa restituisce, copia gli import che usa; le variabili
  che cambiano nel tempo passano con get/set (nel pezzo `kit.nome`, fuori `<oggetto>.nome`, per esempio
  `bacheca.boardOpen`). Si ferma da solo se un nome servirebbe prima di essere pronto o se un'istruzione sta a cavallo
  del taglio. Staccati: `atrio.js` (`buildAtrium`), `bacheca.js` (`buildBoard`, con `boardOpen` e `boardAt` in
  get/set), `sala-biliardo.js` (`buildBilliardRoom`), `sala-tavoli.js` (`buildCardRoom`; luce del soffitto e
  sgabelli restano per la 14.19). `lobby3d.js` da 214 a 180 KB (tetto 183). **Impronta identica** dopo ogni passo;
  la bacheca si apre con E e si chiude con Esc; nessun errore. Passate `release:check`, `format:check`, `npm test`
  (58 file), `test:ui`.
- **14.16 fatta** (3 dicembre, non in un commit): con `scripts/stacca-pezzo.mjs` staccati `sala-cinema.js`
  (`buildCinemaRoom`: sala, tende, rampa, divanetti, applique, schermo; `salaCinema.sconceLight` in get/set),
  `proiezione.js` (`buildProjector`: cabina, fascio, obiettivo col film in piccolo, luci col film;
  `proiezione.filmOn`, `filmVideo`, `filmReadable` in get/set) e `locandina-cinema.js` (`buildPoster`). Ordine: dal
  fondo verso l'alto (prima la locandina), perché i nomi dichiarati dopo passano con un get. Corretto lo strumento:
  metteva un «set» anche su nomi che non si possono riassegnare (const, function); lo ha visto la prova degli import
  (esbuild), non ESLint. Restano in `lobby3d.js` suono del film, volumi e avvisi (14.17) e la riproduzione del film,
  intrecciata con loro. `lobby3d.js` da 180 a 159 KB (tetto 162). **Impronta identica**; seduti su un divanetto del
  cinema e in piedi con Esc, nessun errore. Il film vero non si prova nell'anteprima (serve l'app): **da guardare su
  staging** un film da telefono e computer. Passate `release:check`, `format:check`, `npm test` (58 file), `test:ui`.
  Prossima: 14.17 (suoni, mixer, avvisi).
- **14.17 fatta** (3 dicembre, non in un commit): staccati `film.js` (`buildFilm`: riproduzione del film, YouTube e
  stream, sincronia, suono della sala, allineamento sullo schermo; molte variabili del suono passano con get/set),
  `avvisi.js` (`buildNotices`: `notice`, `connection`) e `mixer.js` (`buildVolumes`: volumi di cinema e radio e il
  pannello dei volumi; `mixer.cinemaLevel`, `heard`, `lastYT` in get/set). Lo stato del suono del film (contesto audio,
  `unlockCinemaSound`) resta in `lobby3d.js`: serve a film, volumi, macchinette e suoni dei tavoli. **Non fatto
  `suoni.js`:** i suoni brevi stanno in tre punti diversi (tavoli, Zona, effetti) e unirli cambia il codice: va con la
  14.26 (moduli comuni). `lobby3d.js` da 159 a 150 KB (tetto 153). **Impronta identica**; avviso che compare, tutti i
  volumi presenti, entrata in sala cinema, `syncProjection`, `sleep`/`wake` senza errori. Passate `release:check`,
  `format:check`, `npm test` (58 file), `test:ui`.
- **14.18 fatta** (3 dicembre, non in un commit): staccati `portafoglio.js` (`buildWallet`: saldo sempre in vista,
  vassoi, premi, Lega Giochi, `payGame`, `spend`; `portafoglio.wallet`, `coinBox`, `slots`… in get/set) e
  `macchinette.js` (`buildMachines`: macchinette del caffè, popcorn, hot dog, cambia-gettoni e slot, uso e ordini,
  cibo e cola in mano, quello che fanno gli altri). Lo stato delle macchinette (`vendMode`, `atMachine`, `held`,
  `drink`…) resta in `lobby3d.js`, perché lo usa anche il personaggio; passa con get/set. `lobby3d.js` da 150 a
  125 KB (tetto 128). **Impronta identica**; saldo «50 BTN · 7 gettoni», entrata e uscita dalla macchinetta del
  caffè, slot rossa con le puntate e la leva, nessun errore. Pagamenti veri non provati (servono il server e l'app):
  **da guardare su staging, in due**, la sezione 7 dei controlli a mano (cambio, cibo, vassoio, slot, Lega). Passate
  `release:check`, `format:check`, `npm test` (58 file), `test:ui`.
- **14.19 fatta** (3 dicembre, non in un commit): staccati `sgabelli.js` (`buildStools`: sgabelli, prendere e posare,
  richieste al server; `sgabelli.carrying`, `requested` in get/set), `sala-giochi.js` (`buildArcade`: cabinati,
  balilla, flipper, casse, volume dei tavoli; `salaGiochi.pinballKind`, `tableBus`… in get/set), `porte.js`
  (`buildDoors`: porta della Zona con la gettoniera e corridoio, porta e pulsante del Lunapark) e `porta-segreta.js`
  (`buildSecretDoor`: sala della sicurezza). Restano in `lobby3d.js` le pareti della sala tavoli e le rifiniture
  stanza per stanza (piccole). Lezione: se il primo commento di un pezzo è anche il segno di fine del pezzo prima,
  dopo lo stacco il segno sparisce; lo strumento si è fermato da solo («usato prima del pezzo») invece di sbagliare.
  `tests/game-keys.test.mjs` ora legge tutta la cartella `public/lobby3d/`. `lobby3d.js` da 125 a 104 KB (tetto
  107). **Impronta identica**; flipper che si apre (posa «flipper») e si chiude con Esc, pulsante del Lunapark (posa
  «lb»), nessun errore. Sgabello portato e gettone della Zona non provati (serve il server): **da guardare su
  staging, in due**. Passate `release:check`, `format:check`, `npm test` (58 file), `test:ui`. Qui il piano
  prevedeva il terzo rilascio; con la scelta «tutto alla fine» si va avanti. Le tappe 14.15-14.19 sono nel commit
  `fdf3294`; i commit fino a qui sono su GitHub, ramo `staging`.
- **14.20 fatta** (3 dicembre, non in un commit): staccati `posa.js` (`buildPose`: `currentPose` e `descriptor`, la
  posa che si manda al server), `persone.js` (`buildPeers`: gli altri giocatori, le loro pose, colpi e nomi sopra la
  testa; `persone.peerDt` in get/set) e `gatta-lobby.js` (`buildCat`: la gatta, chi la guida, chiamate e carezze;
  `gattaLobby.catGuide`, `catPets`, `catCalls` in get/set). Prova nuova **`tests/lobby3d-posa.test.mjs`**: la posa
  senza grafica, con un kit finto (in giro, abbassati, ferma, balilla, flipper e flipper GT, cinema, colori, gatta).
  `lobby3d.js` da 104 a 90 KB (tetto 93). **Impronta identica**; con un amico finto (una seconda Lobby creata nella
  pagina con `app.peers`) il suo personaggio compare (50 oggetti in più), la gatta è guidata da chi ha l'id più
  piccolo e il suo stato passa nella posa, la carezza di chi guida va diretta alla gatta (il contatore serve agli
  altri). Nessun errore. Passate `release:check`, `format:check`, `npm test` (59 file), `test:ui`,
  `test:multiplayer-runtime`. **Da guardare su staging, in due:** sezioni 2 e 3 dei controlli a mano (salto, colpi,
  cibo in mano, carezze viste dall'altro). Prossima: 14.21 (comandi, movimento, sedute, aiuto).
- **14.21 fatta** (3 dicembre, non in un commit): staccati `comandi.js` (`buildControls`: tastiera, mouse agganciato,
  joystick, pinch, tasti d'azione del telefono), `movimento.js` (`buildMovement`: `step`, il passo di ogni fotogramma:
  camminare, urti, salto, cosa c'è vicino, porte e sale) e `sedute.js` (`buildSeats`: sedersi, alzarsi, monitor del
  Pong, pannello dell'aiuto). Quattro funzioni che i pezzi ricevono mentre la Lobby si costruisce (`resetMovement`,
  `restoreActivityView`, `collide`, `launch`) restano in `lobby3d.js`, spostate più in alto (una dichiarazione di
  funzione vale in tutta la funzione che la contiene: spostarla non cambia niente). Restano in `lobby3d.js` anche
  scena, camera, ciclo `frame`, salto, vista dagli occhi, `show`, `hide`, `destroy`, `sleep`, `wake` e l'`api`:
  **da 230 KB (3.271 righe) a 62 KB**, tetto 65. Prova automatica di urti e distanze **non fatta**: `movimento.js`
  riceve 65 nomi dalla Lobby e una prova finta sarebbe più lunga del pezzo; coprono gli urti l'impronta e l'anteprima.
  **Impronta identica**; nell'anteprima: si cammina (2,3 m in un secondo), il muro ferma a −5,70 (muro a −6,15 meno
  metà spessore e ingombro), salto, vista dagli occhi, aiuto con H, seduti sul divano e in piedi con Esc, nessun
  errore. Passate `release:check`, `format:check`, `npm test` (59 file), `test:ui`, `test:multiplayer-runtime`.
  **La fase 3 è finita.** Da guardare su staging: sezioni 1-4 dei controlli a mano, su telefono e computer (joystick,
  pinch, mouse agganciato, Esc ovunque). Prossima: fase 4 (14.22: i ponti di `app.js`). Le tappe 14.20-14.21 sono
  nel commit `f0d82a3`.
- **14.22 fatta** (3 dicembre, non in un commit). `scripts/stacca-pezzo.mjs` ora stacca anche pezzi del primo livello
  di un file qualsiasi (`--sorgente public/app.js --primo-livello`). Staccati da `public/app.js`:
  `portafoglio-app.js` (`createWallet`: saldo nella pagina Giochi, pagamento dei giochi a gettone, e i piccoli stati
  della porta segreta e della gatta che stavano in mezzo; `portafoglioApp.walletState` in get/set), `zona-ponte.js`
  (`createZoneBridge`: entrata e uscita dalla Zona) e `lunapark-ponte.js` (`createLunaparkBridge`: entrata e uscita dal
  parco, pose, amici, orologio del server, pagamenti; `lunaparkPonte.lunaOpen`, `lunaPose` in get/set). **Non fatti**
  `club-3d.js` e `orologio-server.js`: i pezzi di avvio della Lobby 3D sono sparsi in tre punti di `app.js` e unirli
  vorrebbe spostare righe che girano all'avvio, cosa che può cambiare l'ordine; l'orologio del server lo usa solo il
  parco ed è rimasto con lui. Prova nuova **`tests/lunapark-pagamenti.test.mjs`** (prima nessuna prova): pagato,
  rifiutato dal server, senza gettoni, saldo in arrivo, risposta persa e riprovata con lo stesso numero, cibo in BTN,
  messaggi da un'altra pagina ignorati. `app.js` da 77 a 69 KB (tetto 72). Passate `release:check`, `format:check`,
  `npm test` (60 file), `test:ui`, `test:access`. L'app vera non si apre nell'anteprima (serve Telegram): **da
  guardare su staging** Zona e Lunapark andata e ritorno, pagare una giostra e un gelato, la pagina Giochi senza
  gettoni. Prossima: 14.23 (il resto di `app.js`).
- **14.23 fatta** (3 dicembre, non in un commit): staccati da `public/app.js`, dal fondo verso l'alto,
  `presenze.js` (`createPeopleList`: elenco delle persone e spettatori della Lobby classica; `sendPresence` resta in
  `app.js` perché altri pezzi la ricevono all'avvio), `archivio.js` (`createArchive`: archivio e replay),
  `creazione-tavoli.js` (`createTableCreation`: creare un tavolo, modi, serie), `tavolo-app.js` (`createTableView`:
  aprire un tavolo, `render`, collegamento, uscire) e `lobby-classica.js` (`createClassicLobby`: Lobby classica,
  «Adesso», profilo, posti). `createGame` lo usa solo `tests/ui-scopa.test.mjs` (`window.__qa`): lo strumento non lo
  restituiva e l'ho aggiunto a mano. **Non fatto** `sessione.js`: `request`, `api`, `refreshSession` e
  `startSession` stanno in punti lontani del file. `app.js` da 69 a 40 KB (dall'inizio: 77 KB), tolto dall'elenco
  dei file grandi. Passate `release:check`, `format:check`, `npm test` (60 file), `test:ui` (Scopa, tutorial,
  tavoli, classifiche, chat, Moto Trial, Golf, Cinema, Arcade), `test:access`, `test:simulator`. **Da guardare su
  staging:** sezioni 5 e 6 dei controlli a mano (Lobby classica, tavoli, archivio). Prossima: 14.24 (scena di F1).
- **14.24 fatta** (3 dicembre, non in un commit): `public/gara/scene3d.js` diviso in sette con un programma che sposta
  il testo così com'è: `scene-texture.js` (funzioni e costanti libere: texture, sponsor, bandiere, tempi, e `QUALITY`,
  che `scene3d.js` esporta ancora) e sei file di metodi della classe `Race3D`: `scene-ambiente.js` (cielo, montagne,
  laghetto, prato, lampioni, bosco, ruota panoramica…), `scene-pista.js` (cordoli, ghiaia, barriere, sponsor,
  semaforo, ponti), `scene-pubblico.js` (tribune, tifosi), `scene-box.js` (corsia e box), `scene-auto.js` (auto,
  movimenti, effetti, scie, segni, anteprima) e `scene-camera.js` (vista, comandi, scelta col dito). Ogni file
  esporta un oggetto di metodi; `scene3d.js` li rimette nel prototipo di `Race3D`, non enumerabili come i metodi di
  una classe. Nella classe restano costruttore, `resize`, `setQuality`, `build` e `frame`. `scene3d.js` da 141 a
  18 KB, tolto dall'elenco dei file grandi; tutti i file nuovi sono formattati con Prettier (la cartella `gara/` è
  già negli elenchi). **Provato nell'anteprima** con `gara/index.html?dev`, una pista ovale costruita con le regole
  del gioco e `startRace`: la gara parte, 70 metodi nel prototipo, due auto, circa 80.000 triangoli, nessun errore.
  Passate `release:check`, `format:check`, `npm test` (60 file), `test:ui`. **Da guardare su staging:** una gara
  contro l'IA dall'inizio alla fine, qualità bassa e alta, box. Prossima: 14.25 (Simulator a pagine).
- **14.25 fatta** (3 dicembre, non in un commit): con `scripts/stacca-pezzo.mjs --primo-livello` staccati da
  `public/simulator/app.js`, dal fondo verso l'alto, `pagine-sessioni.js` (prove libere, sessioni, muretto box,
  telemetria, evento), `aiuto.js` (guida, schede di aiuto, debriefing, regolamento, finestre), `pagine-gara.js`
  (strategie, calendario, campionato, gara, community), `pagine-squadra.js` (primo avvio, paddock, squadra, mercato,
  box e preset) e `bozze.js` (bozze della chat e dei moduli, comandi in coda, salvataggio automatico). Restano in
  `app.js` intestazione, `render`, `poll`, `api`, navigazione e i pannelli. `qualifyingClock` la usa solo
  `tests/simulator-ui.test.js` (`window.qa`): aggiunta a mano a quello che restituisce `pagine-gara.js`. `app.js` da
  94 a 32 KB, tolto dall'elenco dei file grandi; file nuovi formattati con Prettier (la cartella è già negli
  elenchi). Passate `release:check`, `format:check`, `npm test` (60 file), `test:ui`, `test:simulator` (con
  l'interfaccia in jsdom). **Da guardare su staging:** ogni pagina del Simulator e una bozza che si salva da sola.
- **La fase 4 è finita.** Restano le tappe che cambiano qualcosa (14.26-14.29) e il rilascio unico su `main`.
  Elenco dei file grandi oggi: solo `public/lobby3d/lobby3d.js` (62 KB, tetto 65) e `public/app.css` (79 KB).
  Le tappe 14.22-14.25 sono nel commit `5c6d9d3`, su GitHub (`staging`).
- **14.26 fatta** (3 dicembre, non in un commit), secondo le scelte del proprietario:
  - **audio del Lunapark non usati tolti** (`git rm`, restano nella storia): le tre musiche (circo, valzer, bossa) e i
    quattro gabbiani, 2,3 MB; `public/lunapark/suoni/LEGGIMI.txt` aggiornato. Il parco si apre nell'anteprima senza
    chiedere quei file e senza errori;
  - **resti di Labyrinth tolti:** i collegamenti `lab` nel worker (un collegamento vecchio ora si chiude come
    qualsiasi collegamento sconosciuto, «Sola lettura»), la sveglia che svuotava le vecchie spedizioni (se su `main`
    ne resta una, alla sveglia non succede niente e i suoi dati restano lì, senza danni), l'ascolto di
    `labyrinth:equipment` e lo zaino del personaggio in `avatar-figure.js` (nessuno lo chiedeva più). La chiave
    `labyrinth-appearance` resta (cambiarla farebbe perdere l'aspetto salvato sui telefoni);
  - **tolti anche i due filtri** sui dati salvati che nascondevano le vecchie partite di Labyrinth
    (`server/lobby/lobby-hub.js`, elenco dei tavoli; `server/lobby/leaderboard.js`, classifiche), su richiesta del
    proprietario dopo l'avviso: se nel server ne restano, potrebbero ricomparire nell'elenco e nelle classifiche. Il
    filtro di Cluedo resta;
  - **esportazioni mai usate tolte:** `isDevMode` (`games-catalog.js`) ed `elencoSorgenti` (`lunapark/sorgenti.js`).
  - Passate `release:check`, `format:check`, `npm test` (60 file), `test:ui`, `test:table-runtime`,
    `test:multiplayer-runtime`. Prossima: 14.27 (moduli comuni).
- **Guasto trovato dal proprietario su staging (3 dicembre): l'app si fermava al 99% del caricamento.** Causa: dopo
  la 14.17 l'oggetto del pezzo `film.js` si chiama `film`, ma in `loadingState` di `lobby3d.js` c'era già una
  variabile locale `film`; lo strumento ha scritto `film.projectionReady`, che leggeva la variabile locale non ancora
  pronta. Succede quando al cinema c'è un film acceso: il personaggio parte a z 1,8, davanti alla porta del cinema,
  il film parte appena la Lobby si apre e il conteggio dello splash va in errore («Cannot access 'film' before
  initialization»), lasciandolo fermo al 99%. Nell'anteprima non si vedeva perché non c'era nessun film.
  **Corretto** (la variabile locale ora si chiama `filmReady`); riprodotto nell'anteprima con un film finto prima
  della correzione (errore a ogni controllo) e provato dopo (nessun errore). Perché non succeda più: prova nuova
  **`tests/nomi-oscurati.test.mjs`** (nessuna variabile interna può avere il nome di un oggetto dei pezzi; ha
  trovato solo questo caso) e `scripts/stacca-pezzo.mjs` si ferma se il nome dell'oggetto esiste già da qualche parte
  nel file. Pagina di prova locale nuova `public/_prova-app.html` (fuori da git): l'app vera con Telegram e server
  finti in un browser vero, con splash e Lobby 3D; con il codice corretto arriva al 100% e apre la 3D. Passate
  `release:check`, `format:check`, `npm test` (61 file), `test:ui`. Tutto nel commit `ea0467b`, su GitHub (`staging`).
- **14.27 fatta in parte** (3 dicembre, non in un commit). Strumento nuovo **`scripts/metti-in-comune.mjs <file comune>
  <nomi> <file...> [--prova]`**: controlla che le funzioni siano identiche (a parte gli spazi) in tutti i file e che
  non usino variabili del proprio file, le toglie, aggiunge l'import e le scrive nel file comune. Messe in comune:
  - `public/lobby3d/macchinette-base.js`: `piece` (era in 4 macchinette), `setMaterial` (3), `canvasTexture` (2),
    `fitFont` (2);
  - `public/lobby3d/tavoli-texture.js`: `texture` (era uguale in `table-cards.js` e `table-scarabeo.js`);
  - `public/lunapark/rumore.js`: il rumore bianco di 2 secondi di calcinculo e ruota (prima ognuno nel suo
    `snd.noise`, ora uno per contesto audio).
  **Non fatti, perché unirli cambierebbe il comportamento:** gli altri rumori del parco (lunghi 0,5 o 1 secondo, e
  quello «marrone» delle montagne russe), i `panner` (diversi), `toWorld`/`toLocal` (legati alle matrici di ogni
  gioco), le funzioni `tone` dei suoni brevi (12 file, tutte diverse), le cinque funzioni doppie di `zona/zona.js` e
  `zona/online.js` (usano scena, camera e impostazioni del proprio file: andrebbero riscritte).
  **Pezzi comuni a Lobby 3D e Lunapark** (scelta del proprietario: cartella nuova `public/personaggio/`):
  `lobby3d/character.js` → `personaggio/personaggio.js`, `lobby3d/coin-slot.js` → `personaggio/gettoniera.js`
  (con `scripts/sposta.mjs`, nella tabella), il modello `lobby3d/models/personaggio.glb` →
  `personaggio/models/personaggio.glb` (il codice lo cerca accanto a sé), e `vendingSounds` staccata da
  `lobby3d/vending.js` in `personaggio/suoni-monete.js`. Aggiornati `docs/lunapark.md` e
  `docs/architecture/README.md`. Nell'anteprima Lobby 3D e Lunapark caricano tutto dalla cartella nuova.
- **14.28, prima parte fatta** (3 dicembre, non in un commit): **precaricamento dei moduli**. `scripts/precarica.mjs`
  (`npm run precarica`) calcola con esbuild tutti i moduli importati da `app.js` e dalla Lobby 3D (solo gli import
  statici: giochi, Zona e Lunapark restano a quando servono) e li scrive in `public/index.html` come
  `<link rel="modulepreload">`, subito dopo la mappa degli import (prima la farebbero ignorare). Gli indirizzi sono
  quelli che l'app chiede davvero, timbro compreso: `npm run stamp` li tiene aggiornati come gli altri. Tolto un
  doppione (`lobby3d.js` senza e con timbro). Prova nuova `tests/precarica.test.mjs` (l'elenco deve essere aggiornato)
  e regola in `CLAUDE.md`. **Nell'anteprima** (`_prova-app.html`): 139 moduli nell'elenco, tutti i 142 moduli partono
  insieme tra 46 e 49 ms (prima a cascata), `lobby3d.js` prima di `app.js`, nessun file scaricato due volte, splash
  al 100% e Lobby 3D aperta, nessun errore. Passate `release:check`, `format:check`, `npm test` (62 file),
  `test:ui`. **Scelta del proprietario (D11):** flipper, slot e macchinette **non** si caricano dopo: restano come
  sono, pronti all'apertura della Lobby. Con questo la 14.28 è chiusa.
- **14.29 fatta** (3 dicembre, non in un commit): formattati con Prettier tutti i 112 file nuovi o spostati dalla
  pulizia (64 non lo erano: i pezzi della Lobby 3D e di `app.js`, i file di `server/` che non erano negli elenchi) e
  `scripts/run-tests.mjs`. Negli elenchi `format:check` e `format:simulator` ora ci sono `server/**/*.js`,
  `scripts/*.mjs`, `public/personaggio/*.js` e i 44 file nuovi fuori da cartelle già elencate. `tests/game-keys.test.mjs`
  cerca l'elenco dei giochi senza badare a spazi e a capo. Restano fuori dal formato i file vecchi che la pulizia non
  ha toccato (per esempio `lobby3d.js`, `gatto.js`, il Lunapark): si formattano quando si toccano, come dice
  `docs/architecture/README.md`. **Impronta identica**, l'app vera nell'anteprima arriva al 100% e apre la Lobby 3D,
  **tutti gli 8 passi passati** (`npm test` 62 file).
- **Le tappe del piano sono finite** (14.1-14.29). Restano: le prove su staging (elenco nei punti «Da guardare su
  staging» qui sopra, in due, su telefono e computer) e poi il rilascio unico su `main` (sezione «Staging e main»). **Impronta identica**, il parco si apre senza errori e il rumore comune dura 2 s,
  uno per contesto audio. Passate `release:check`, `format:check`, `npm test` (61 file), `test:ui`.
- **Verifica di Fable (Area 15) e correzioni** (3 dicembre, non in un commit; analisi e scelte del proprietario in
  `docs/analisi-fable.md`, «Area 15»). Nessun guasto nuovo trovato. Fatte:
  - **15.3:** prova nuova `tests/incollatura-pezzi.test.mjs` sui 35 pezzi staccati (valore passato fermo che fuori
    cambia, get preso una volta sola, scrittura senza set o persa, nome interno uguale a «kit» o a un oggetto dei
    pezzi); provata anche al contrario (rimesso l'errore, scatta). In `porta-segreta.js` il parametro `kit` della
    boiserie ora si chiama `finiture`.
  - **15.4:** piano di rilascio nuovo qui sopra («Staging e main»); `scripts/branch-diff.mjs` trova da solo il git di
    GitHub Desktop e non fa più rumore sui file spostati (`--no-renames`). Oggi dice: 117 solo su staging, 50 solo
    su `main`, 78 diversi.
  - **15.5:** la riga della bacheca è tornata in `lobby3d.js`; `sala-biliardo.js` non restituisce più niente.
  - **15.7:** pagine di prova `_prova-lobby.html` e `_prova-app.html` in git nella cartella `anteprima/`, con
    l'impronta (`_prova-impronta.json`) e il confronto fatto dalla pagina. Le altre pagine `public/_prova-*` restano
    solo su questo computer (fuori da git); ci sono ancora anche le vecchie copie delle due pagine, che l'anteprima
    non usa più: si possono cancellare a mano.
  - **Non fatta per scelta:** 15.1 (il precaricamento resta com'è per tutti).
  - **15.2 non fatta per scelta del proprietario:** rilascio senza guardare il backup; se in Archivio compaiono vecchie
    spedizioni di Labyrinth («Partita N · Checkmate!» che non si aprono) si tolgono dopo. Restano 15.6, 15.8 e 15.9.
  - Insieme, la **radio del bancone uguale dappertutto** (`docs/radio.md`).
  - **Impronta uguale**, l'app nell'anteprima apre la Lobby 3D senza errori. Passate `release:check`,
    `format:check`, `npm test` (63 file).
- **Rilascio unico su `main`: 1.0.88** (3 dicembre). Commit `a34e10d` su staging, radio e prove in due fatte dal
  proprietario su staging («funziona tutto»), poi l'albero intero di staging nella cartella di `main`, `npm ci`,
  `npm run release`, tutti gli 8 passi. **La pulizia del codice è chiusa.** Il primo push su `main` non è stato
  pubblicato: su GitHub falliva `tests/imports.test.mjs` (la regola per gli indirizzi che cominciano con «/» prendeva
  anche i file di partenza, che su Linux hanno il percorso che comincia con «/»). Corretta la prova, secondo push
  (`53d0005`): prove verdi, app vera alla 1.0.88 il 4 dicembre.
- **15.6 e 15.8 fatte** (4 dicembre, non in un commit; solo strumenti e prove, niente che cambi l'app):
  - `scripts/stacca-pezzo.mjs` si ferma anche su un `return` del contenitore dentro il pezzo e su un altro «kit»
    dentro una funzione del pezzo, e **avvisa** («Da controllare a mano») quando il pezzo restituisce una `function`,
    che staccata vale solo dopo la riga del pezzo. Prova nuova `tests/stacca-pezzo.test.mjs`.
  - `scripts/metti-in-comune.mjs` confronta **per parole** (spazi, a capo e commenti non contano; quello che sta
    dentro le scritte sì) e ora è una funzione che si può provare. La prova nuova `tests/metti-in-comune.test.mjs`
    ha trovato subito un difetto: lo strumento non creava la cartella del file comune se mancava. Corretto.
  - Prova nuova `tests/risorse.test.mjs`: ogni modello, immagine, suono o carattere scritto per intero nel codice di
    `public/` deve esistere, con le maiuscole giuste (73 riferimenti). Provata al contrario: scatta su un file che
    non c'è e su una maiuscola sbagliata.
- **15.9, scelta del proprietario (4 dicembre): tutti e quattro i pezzi** (timbri, prova del camminare, dividere
  ancora `app.js`, suoni brevi e doppioni della Zona). **Fatti i primi due, non in un commit; lavoro fermato qui su
  richiesta del proprietario** (memo in `docs/stato.md`, «In corso»):
  - **A, timbri:** i 16 file importati solo senza `?v=` timbrati in tutti i 50 punti (più `blackboard/index.html` e
    `lunar-lander-3d/index.html`); restano senza timbro solo le librerie in `vendor/`. `tests/imports.test.mjs`
    fallisce se un file di `public/` è importato senza timbro. `npm run precarica` rifatto. Passati `format:check`,
    `npm test` (66 file), `test:ui`, `test:simulator`, `test:access`; anteprima: 142 moduli, nessuno doppio.
  - **B, urti:** `public/lobby3d/urti.js` (`collideBoxes`, senza grafica) e prova `tests/lobby3d-urti.test.mjs` sugli
    ostacoli veri dell'impronta. `collide` in `lobby3d.js` resta una `function` (i pezzi la ricevono mentre la Lobby
    si costruisce, prima della sua riga: come `const` darebbe errore). Elenco dei moduli precaricati: 140. **Impronta
    e anteprima non ancora rifatte dopo questo pezzo.**
  - **C, `app.js` diviso ancora** (4 dicembre, sera; a mano e non con `stacca-pezzo`, per non portarsi dietro un
    «kit» di get/set dove bastava passare tre funzioni): `public/sessione.js` (`createSession`: accesso, token,
    `request`, `api`, rinnovo), `public/club-3d.js` (`createClub3D`: preparazione, apertura e riapertura della
    Lobby 3D, prima in tre punti di `app.js`), `public/orologio-server.js` (`createServerClock`, uscito da
    `lunapark-ponte.js`). `startSession` resta in `app.js` (tocca Lobby, chat, avvisi), ma l'accesso vero è
    `session.signIn()`. Prove nuove `tests/sessione.test.mjs`, `tests/orologio-server.test.mjs`; in
    `tests/ui-scopa.test.mjs` la Lobby 3D resta fuori dal pacchetto di esbuild. Impronta uguale, anteprima senza
    errori, tutti gli 8 passi passati.
  - **D, suoni brevi e doppioni della Zona** (4 dicembre, sera, con l'ok del proprietario):
    - `public/suoni-brevi.js` (`blip`): un oscillatore con discesa di tono, attacco (o partenza piena), spegnimento
      e coda. Le funzioni `tone` di 13 file ora lo chiamano tenendo i loro parametri: Biliardo, Ruggine 89, Zona,
      flipper, persone, sala giochi e slot della Lobby 3D, anelli, autoscontri, calcinculo, pugno, tiro e passi del
      Lunapark. Il suono resta lo stesso; uniche differenze: il volume non parte mai sotto 0,0002 (prima a volume
      zero partiva da zero) e l'oscillatore si stacca quando finisce. Restano le loro Acquedotto, F1 e monete
      (inviluppi diversi, con tenuta). Prova `tests/suoni-brevi.test.mjs` (contesto audio finto); nell'anteprima con
      un contesto audio vero i picchi sono quelli chiesti e dopo c'è silenzio.
    - `public/zona/comune.js`: impostazioni, `uiRefs`, `angleDiff`, caricamento dei modelli (`createLoad`),
      misura della finestra e lente del Ruggito (`createView`), prima uguali in `zona.js` e `online.js`. Le altre
      funzioni con lo stesso nome (`select`, `decal`, `frame`, `updateHud`…) sono diverse e restano nei due file.
    - **Guasto trovato e corretto:** dalla 1.0.74 (28 novembre) la partita online della Zona si fermava nel
      caricamento (`resetGuns()` leggeva `serverSlot1` prima della sua riga): spostata la riga. C'è anche su `main`.
    - Su staging nel commit `8a3a0a7`, provato dal proprietario («funziona»), su `main` come **1.0.89**
      (`b513608`, albero intero di staging, tutti gli 8 passi). **15.9 chiusa.**
    - Tre file erano con gli a capo CRLF (`biliardo/sound.js`, `lobby3d/flipper3d.js`, `ruggine/sound.js`): ora LF.
- **Analisi 5.6, base comune dei collegamenti ai giochi** (4 dicembre, non in un commit): `public/gioco-link.js` con
  `createGameFrame` (riquadro e Telegram) e `createPoller` (aggiornamento delle partite a turni), usati da
  `f1-link.js`, `biliardo-link.js`, `golf-link.js` e `moto-link.js`. Prova `tests/gioco-link.test.mjs`. Dettagli e
  differenze piccole in `docs/stato.md`, «In corso». Resta la parte del server (`f1-server.js`,
  `biliardo-server.js`, `golf-server.js`).
- **Analisi 5.6, parte del server** (4 dicembre, non in un commit). Scelte del proprietario: una classe base che le
  stanze estendono; il Golf allineato a F1 e Biliardo; anche Moto Trial e Pong.
  - `server/games/stanza-a-turni.js`, `StanzaATurni`: `fetch` (init, state con `after`, GET in più come la pista
    di F1, limite di 512 caratteri, close, azioni), `alarm`, `save` con `nextAlarm`, `update` (risultato solo con
    vincitori), `remove`, `absence`, `payToJoin` (gettone e rimborso), `closeRefused`. Ogni gioco mette `create`,
    `act` (true = salva e aggiorna la Lobby, `'save'` = solo salva, null = azione sconosciuta), `advance`,
    `summary`, e se serve `view`, `read`, `prepare`, `owner`, `nextAlarm`, `clear`. `AWAY` (20 secondi) sta nella
    base; `f1-server.js` e `biliardo-server.js` la riesportano per le prove. Le funzioni pure dei giochi restano
    dove erano.
  - `server/games/sala-dal-vivo.js`, `SalaDalVivo`: `connections`, `send`, `sendAll`, `replace` (stessa persona da
    un'altra finestra), `accept` e `upgraded` (risposta 101), `markClosed`, `emptyLater`, `lobby`, `reportResult`
    (errori solo nel registro), `closeIfEmpty`. Moto Trial e Pong la estendono; Pong tiene il suo `peers` (solo
    collegamenti aperti, in ordine di posto).
  - `lobbyPost` in `server/core/worker-shared.js`: ogni chiamata alla Lobby dalle stanze porta la chiave interna
    (prima Moto Trial e Pong mandavano update e remove senza: la Lobby non la chiede, quindi non cambia niente).
  - Golf: attesa 30 minuti invece di 15; niente risultato senza vincitori; chiusura come F1 e Biliardo (lato server
    e tasto «Chiudi» in `public/golf/game.js`); cancellando la sala si tolgono tutto il salvataggio e la sveglia.
    Corretto `tests/multiplayer-runtime.test.js`, che voleva la chiusura da parte di un ospite.
  - Righe (senza le vuote): nei cinque file da 1.765 a 1.424; le due basi ne hanno 186 e 83. Zona non toccata
    (stanza molto diversa).
  - Prova nuova `tests/stanza-a-turni.test.mjs`. Passate `release:check`, `format:check`, `npm test`,
    `test:table-runtime`, `test:multiplayer-runtime`, `test:pagine`.
- **Analisi 11.8, F1 a blocchi nell'archivio** (4 dicembre, non in un commit; scelta del proprietario: mosse e
  percorsi). `server/games/f1-archivio.js`: `storeRace(storage, m, known)` scrive i blocchi cambiati ("f1-moves:k",
  "f1-path:auto:k", 100 righe l'uno; a gruppi di 128 chiavi, prima i blocchi e poi "f1" con `stored`, le righe di ogni
  elenco) e restituisce il nuovo `known`; `loadRace(storage)` rimette insieme la gara e legge anche il modo vecchio.
  Nella base `StanzaATurni` due punti nuovi, `load` e `store`, che `F1Room` cambia (`this.known` in memoria, rifatto a
  ogni lettura). Misura: gara a 8 di 2.000 giri, 1,6 MB a salvataggio prima, 37 kB in media ora. Prova nuova
  `tests/f1-archivio.test.mjs`; passate `release:check`, `format:check`, `npm test` (73 file), `test:table-runtime`.
- **Punti facoltativi delle analisi** (4 dicembre, non in un commit). Scelta del proprietario: 4.4, 4.8, 4.12, 7.6,
  7.9, 7.10, 7.11, 7.13; non la 4.11.
  - **4.8:** in `public/flipper/physics.js` e `physics-gt.js` i bersagli hanno già spessore ed elasticità (prima una
    copia a ogni passo), la velocità prima dell'urto in due numeri, la copia dell'elenco delle palline sempre la
    stessa (`stepping`), le due funzioni delle corsie pronte una volta sola; tolto un `else if` vuoto. Controllo:
    versione vecchia (da git) e nuova con le stesse mosse a caso, 6 semi × 2 tavoli × 4 minuti: uguali al bit.
  - **4.12:** il kickback non c'era più. `public/biliardo/physics.js`: `MAX_SHOT` (30 s) e `SHOT_STEPS`; in
    `main.js` l'animazione conta i passi del colpo e si ferma allo stesso passo del server.
  - **4.4:** `balilla-rules.js`: `cornerHeight` ora è il rialzo ai lati della porta (due piani, `cornerPlanes`),
    `cornerSlope` dà la pendenza; `reachable` esportata per le prove. Misura (palla ferma su una griglia di 1 cm,
    4 secondi): rimesse lontano dalle sponde da 967 a 24 punti su 7.839; restano la sponda e le strisce tra due aste.
    `balilla.js` disegna i rialzi fuori dal mobile, così restano col tavolo di Blender. Prova in
    `tests/balilla-bar.test.mjs`. Impronta della Lobby 3D aggiornata: solo gli 8 triangoli dei rialzi in più
    (2.919 oggetti, 2.265 mesh, 1.163.031 triangoli); tutto il resto uguale.
  - **7.6:** `tests/flipper-gt.test.mjs`: cancelletto a ogni forza, tre rampe (dritta e veloce sì, lenta no), Esse =
    giro, Pit lane ai box, box e multiball, partite a caso con seme fisso sui due tavoli (numeri validi, palline sul
    tavolo, punti interi, velocità sotto 7 m/s, nessuna pallina ferma in campo per 20 secondi).
  - **7.9:** `tests/club-messaggi.test.mjs`: `clubMessage` con collegamenti finti: sgabelli (siedi, preso, fuori dal
    club, altezza nei limiti, porta e posa, collegamento nuovo della stessa persona) e flipper (inizio con gettone e
    conferma, punteggio in classifica e a tutti, punteggio senza partita, senza gettoni).
  - **7.10:** `tests/parti.mjs` (`createParts`: `part(nome, fn)` e `finish()`, che esce con errore se una parte è
    fallita). `multiplayer-runtime.test.js` (prima `expedition-runtime`, che cercava il server in `/tmp/labyrinth…`;
    ora `.test-bundle/worker.js`) in 13 parti, `ui-scopa.test.mjs` in 6; i dati usati da più parti stanno fuori.
  - **7.11:** `tests/lobby-presence.test.mjs` con `mock.timers` di Node (setTimeout e Date): 30 giri su 30 passati.
  - **7.13:** `tests/partite-lunghe.mjs` (`--minuti`, `--seme`), `npm run test:partite-lunghe`, passo «Partite
    lunghe a caso (non blocca)» con `continue-on-error` in `.github/workflows/tests.yml`. Mezzo minuto: 188 partite
    di balilla e 188 di biliardo senza problemi.
- **17 dicembre 2026:** `lobby3d.js` era risalito a 65,2 KB (tetto 65, `tests/file-sizes.test.mjs` cadeva dal commit
  8434a48). Con `scripts/stacca-pezzo.mjs 290 310 credenza-radio.js buildRadioCounter` staccato il mobile della radio
  con la radio sopra (`public/lobby3d/credenza-radio.js`): `lobby3d.js` a 63,4 KB, tetto sempre 65. **Impronta
  identica**; `npm run precarica` rifatto (216 moduli).
