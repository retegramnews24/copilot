# Binottoland Playground: istruzioni per Claude

Mini App Telegram del circolo, su Cloudflare Workers con Durable Objects. Cosa contiene l'app: `README.md`.
Questo file tiene solo le regole di lavoro, che valgono in ogni sessione.

## Prima di cominciare

1. Leggi `docs/stato.md`: cosa è in corso, cosa aspetta una prova, cosa è rimandato, cosa è già deciso.
2. Controlla ramo e file modificati (`git status --short --branch`). GitHub Desktop può essere rimasto su un altro
   ramo e altre sessioni possono lavorare nella stessa cartella: non toccare file che non hai modificato tu.
3. Per un gioco o una funzione, leggi il suo documento in `docs/` (tabella in fondo).

## Dove sta tutto

Tutte le informazioni di lavoro su Binottoland stanno in questo repo: questo file (regole), `docs/stato.md` (cosa è
in corso, rimandato, deciso) e un documento per gioco in `docs/`. Le sessioni si aprono dalla cartella del repo, così
questo file si carica da solo. Non tenere decisioni solo nelle note di Claude: vanno qui.

## Come lavorare

- **Parla e pensa sempre in italiano**, dal primo all'ultimo messaggio: anche i messaggi durante il lavoro, i
  riassunti, i riquadri finali, i passi del piano, le descrizioni dei comandi e i ragionamenti; mai una riga in
  inglese (richiesta del proprietario, da non dimenticare mai). Parole semplici. Mentre lavori scrivi poco; il dettaglio va alla fine.
- Consumi: una sessione per ogni lavoro. Nel browser leggi la pagina come testo; screenshot solo quando servono a
  chi guarda. Raggruppa i controlli in pochi comandi.
- **Lavoro a giri** (scelta del proprietario, 15 dicembre 2026): il proprietario dà una lista di cose; Claude le fa
  tutte di fila, le prova da solo nell'anteprima (pagine di prova in `anteprima/`, giro dei menu
  `anteprima/_prova-menu.js`) e solo alla fine dice cosa provare. Mai «fatto» senza averlo visto funzionare.
- **Meno domande**: grafica, menu e posizione dei tasti li decide Claude seguendo gli standard già scritti
  (`docs/menu-giochi.md`, `docs/tasti.md`). Al proprietario si chiedono solo regole di gioco, nomi e soldi (gettoni,
  premi), con domande a scelta. Le scelte già fatte stanno nel documento del gioco e in `docs/stato.md`: non riproporle.
- A fine lavoro aggiorna `docs/stato.md`, e il documento del gioco se è cambiata una regola.
- Una sola sessione alla volta modifica il codice: le analisi (per esempio quelle di Fable) sono in sola lettura
  mentre un'altra sessione lavora.

## Rami e rilascio

- Si lavora su `staging`, in questa cartella. `main` è nella cartella accanto, `..\copilot-main`.
- `staging` non si unisce mai in `main`: le modifiche si portano a mano (`docs/ambiente-di-prova.md`).
- Su `main` si porta solo dopo che la modifica è stata provata su staging e c'è l'ok.
- **Rilascio su `main` con un comando solo**: `node scripts/rilascio-main.mjs` (con `--prova` dice solo cosa farebbe).
  Porta l'albero di staging nella cartella di `main`, versione +1, timbri, commit su `main`, staging allo stesso
  numero con commit, controllo «Nessuna differenza». Poi il push di `main` (col sì del proprietario) e di staging.
  Le prove lunghe (i 9 passi) le fa GitHub dopo il push (azione «Test»): se una cade si corregge subito e si rilascia
  di nuovo. In locale prima del rilascio bastano le prove leggere. Non serve aspettarle: Cloudflare pubblica `main` da
  solo quando sono verdi (se GitHub tarda oltre 8 minuti o non risponde fa da sé tutte le prove senza browser, `scripts/deploy-gate.mjs`). Per
  sapere com'è andata: la pagina delle Actions di GitHub, non l'API senza accesso (60 richieste l'ora, finiscono).
- Controlli a mano di `docs/controlli-prima-del-rilascio.md`: quando li chiede il proprietario.

## Commit e push

- **Staging senza chiedere** (scelta del proprietario, 15 dicembre 2026): quando un giro è pronto e provato
  nell'anteprima, Claude fa da solo commit e push su `staging` (un commit per giro, che raggruppa i passi) e dice
  cosa è caricato. I file che non sono della sessione (per esempio `blender/`) restano fuori.
- **Push su `main` solo col sì del proprietario in chat**: prima si scrive cosa si carica, poi si aspetta il sì; un sì
  vale per un rilascio (`main` e poi staging riallineato). Mai push forzati. L'accesso a GitHub è quello salvato in Windows (Git Credential Manager), il push si fa con il git di
  GitHub Desktop.
- Messaggio in italiano, che dice cosa cambia per chi gioca. Se contiene virgolette: `git commit -F file`.
- Git non è nel PATH. Usa quello di GitHub Desktop, nella cartella `app-*` con il numero più alto:
  `%LOCALAPPDATA%\GitHubDesktop\app-*\resources\app\git\cmd\git.exe`.
- In PowerShell niente `git … | Select-Object -First N`: taglia l'uscita a metà, git chiude con codice 255 e il
  comando sembra fallito anche quando tutto è andato bene (era il finto errore dopo ogni push). Per controllare il
  ramo basta `git status --short --branch` intero; l'esito vero di un comando git è in `$LASTEXITCODE`.

## Prove

- Su `staging` prove leggere: i file di prova che riguardano i file cambiati, più `npm run release:check` e
  `npm run format:check`.
- I 9 passi di `.github/workflows/tests.yml` (`release:check`, `format:check`, `test`, `test:ui`,
  `test:simulator`, `test:access`, `test:table-runtime`, `test:multiplayer-runtime`, `test:pagine`) li fa GitHub
  dopo il push su `main`; in locale si lanciano solo quelli che servono al giro (o tutti se il proprietario lo chiede).
  Su GitHub girano insieme su più macchine (dal 15 dicembre 2026): i primi otto in un lavoro, `test:pagine` diviso in
  cinque parti (`PAGINE_PARTE`, una pagina con la Lobby 3D intera per parte: con una pagina così in più, una parte in
  più in `tests.yml` e `PARTI` in `tests/pagine.test.mjs`), le partite lunghe a parte (non bloccano).
- `test:pagine` apre le pagine dei giochi e dell'app in Chrome o Edge senza finestra (Playwright, `playwright-core`) e
  fallisce su un errore o un file mancante; controlla anche l'impronta della Lobby 3D. Pagina o gioco nuovo: va
  aggiunto all'elenco in `tests/pagine.test.mjs`. Utile anche su staging dopo una modifica a una pagina (circa 1 minuto).
- `npm test` lancia più file insieme, quanti sono i processori (`PROVE_INSIEME=1`: uno alla volta): una prova non scrive
  file nel repo e non usa una porta fissa. `tests/bilancia.test.mjs` pesa quello che si scarica all'avvio: se cade, prima
  si alleggerisce, poi si alza il tetto scrivendo il perché.
- Impronta della Lobby 3D cambiata apposta (una sala nuova, un muro o un mobile spostato): `node
  scripts/impronta-lobby.mjs` riscrive `anteprima/_prova-impronta.json` e dice cosa è cambiato (`--prova`: lo dice
  soltanto). Se cambia la forma di una sala con le luci calcolate va rifatto anche il suo calcolo
  (`node scripts/sale-luci.mjs <sala> --luci-codice`, `docs/finiture-lobby.md`).
- Dopo una modifica ai file di `public/` senza rilascio: `npm run stamp` aggiorna i timbri `?v=`, altrimenti
  `release:check` fallisce. Rifà anche `public/giochi-avvio.js`, l'elenco dei file dei giochi scaricati all'avvio
  (le piste dei giochi di corse dopo la barra, Zona e Lunapark per ultimi; lo controlla `tests/giochi-avvio.test.mjs`).
- I file elencati in `format:check` si formattano con `npm run format:simulator`.
- Dopo aver aggiunto, tolto o spostato un modulo importato all'avvio o dalla Lobby 3D: `npm run precarica` aggiorna
  l'elenco dei moduli precaricati in `index.html` (lo controlla `tests/precarica.test.mjs`).
- Su Windows `test:simulator` fallisce solo in locale se `public/arcade-link.js` ha gli a capo CRLF: portarlo a LF.

## File

- Niente `Set-Content -Encoding utf8` né `Get-Content -Raw` di PowerShell per scrivere file: aggiungono il BOM e
  rovinano le lettere accentate. Usa gli strumenti di modifica, oppure `[IO.File]` con UTF-8 senza BOM.
- A capo LF.
- Struttura del codice e regole per le modifiche: `docs/architecture/README.md`.
- Modelli 3D: sorgenti in `blender/*.blend`, esportati in `.glb` nella cartella `models` del gioco. Dopo ogni
  esportazione di un modello sopra i 500 KB: `node scripts/comprimi-modelli.mjs <file.glb>` (immagini KTX2, forme
  Draco; serve KTX-Software installato, `docs/prestazioni.md`). Nel gioco si caricano con `nuovoCaricatore()`
  (`public/caricatore-3d.js`), non con `new GLTFLoader()`.
- Blender (MCP): dopo `read_homefile` il contesto non ha `.object`, quindi costruire con bmesh pezzo per pezzo e
  pulire la scena da `bpy.data`; smussi con `bmesh.ops.bevel(..., clamp_overlap=True)`; tagli booleani uno per volta
  (due sovrapposti nello stesso taglio si annullano). Esportare in GLB con gli oggetti all'origine, `export_yup=True`;
  il davanti dei modelli guarda verso -Y (diventa +z in three).
- Blender: il proprietario guarda il lavoro direttamente in Blender, quindi niente immagini (`look`) in chat, salvo
  che le chieda.
- Anteprima locale: mai `file://`, sempre il piccolo server `node scripts/anteprima.mjs` sulla cartella `public/`
  (nelle sessioni di Claude: `Anteprima Binottoland` in `.claude/launch.json`, porta 8788). Le pagine di prova in git
  stanno in `anteprima/` (fuori da `public/`, mai online) e si aprono come `/_prova-lobby.html` e `/_prova-app.html`;
  la prima confronta da sola l'impronta della Lobby 3D.
- Il repo è pubblico: niente token, indirizzi email o dati di persone nei file.

## Dove sta cosa

| Argomento | Documento | Codice |
| --- | --- | --- |
| Stato dei lavori e decisioni | `docs/stato.md` | |
| Accesso e sessioni | `docs/accesso.md` | `auth.js` |
| Menu dei giochi: giro di controllo e piano dello standard | `docs/menu-giochi.md` | `anteprima/_prova-menu.js`, `anteprima/_prova-tavolo.html`, `public/games-catalog.js` |
| Lobby classica e pagina Giochi | `README.md` | `public/app.js`, `public/games-catalog.js`, `server/lobby/lobby-hub.js` |
| Lobby 3D | `docs/finiture-lobby.md` | `public/lobby3d/` |
| Calcio balilla | `docs/balilla.md` | `public/lobby3d/balilla*.js`, `anticipo.js` ed `effetti-tavolo.js` (comuni con l'air hockey), `anteprima/_prova-hockey-balilla.html` e `_prova-hockey-balilla-lobby.html`, `server/club/balilla-hub.js` |
| Ping pong | `docs/ping-pong.md` | `blender/pingpong*.blend`, `public/lobby3d/pingpong*.js`, `public/pingpong-fisica.js`, `anteprima/_prova-fionda.html` |
| Bowling (sala dietro il biliardo, gioco da soli e da 2 a 8 anche a squadre) | `docs/bowling.md` | `public/lobby3d/sala-bowling.js`, `bowling-misure.js`, `models/bowling.glb`; gioco: `public/bowling-fisica.js`, `public/bowling-regole.js`, `public/bowling-partita.js`, `server/club/bowling-hub.js`, `public/lobby3d/bowling.js`, `bowling-tiro.js`, `bowling-schermi.js`, `anteprima/_prova-bowling.html`, `anteprima/_prova-bowling-lobby.html`, `tests/bowling-*.test.mjs`; in Blender `blender/bowling_build.py` (sala ed `esporta()`), `blender/bowling_esporta.py`, `blender/bowling_fisica.py`, `blender/sala-biliardo-bowling.blend` |
| Freccette (angolo in sala biliardo, da soli e online da 2 a 8) | `docs/freccette.md` | `blender/freccette_build.py`, `blender/freccette.blend`, `blender/textures/freccette_*.jpg`, `public/lobby3d/sala-freccette.js`, `public/lobby3d/freccette.js`, `models/freccette.glb`, `anteprima/_prova-freccette-lobby.html`; gioco: `public/freccette-regole.js`, `public/freccette-volo.js`, `public/freccette-partita.js`, `server/club/freccette-hub.js`, `tests/freccette-*.test.mjs`, `anteprima/_prova-freccette.html` e `.glb` |
| Air hockey | `docs/air-hockey.md` | `blender/airhockey_build.py`, `public/airhockey-fisica.js`, `public/lobby3d/airhockey.js`, `server/club/airhockey-hub.js` |
| Giochi da tavolo | `docs/giochi-da-tavolo.md` | `server/games/board/` |
| Risiko (26 mappe: mondo, Italia e le 20 regioni; da soli, stesso telefono e online) | `docs/risiko.md` | `public/risiko/` (regole in `regole.js`, computer in `ia.js`), `public/risiko-link.js`, `server/games/risiko-server.js`, mappe da `scripts/risiko/`, tavolo in `public/lobby3d/table-risiko.js`, `tests/risiko*.test.*`, `anteprima/_prova-risiko.html` |
| Biliardo | `docs/biliardo.md` | `public/biliardo/`, `server/games/biliardo-server.js` |
| F1 on paper! | `docs/f1-on-paper.md` | `public/gara/`, `server/games/f1-server.js`, `public/f1-link.js` |
| Ruggine 89 | `docs/ruggine-89.md` | `public/ruggine/` |
| Zona Operativa (sparatutto) | `docs/zona-operativa.md` | `public/zona/`, `server/games/zona-server.js`, `server/games/zona-bots.js` |
| Golf | `docs/golf.md` | `public/golf/`, `server/games/golf-server.js` |
| Moto Trial | `docs/moto-trial.md` | `public/moto-trial/`, `server/games/moto-trial-server.js` |
| Binotto GT (corse in 3D) | `docs/binotto-gt.md` | `public/binotto-gt/`, `public/binotto-gt-link.js`, `server/games/binotto-gt-server.js`, `anteprima/_prova-gt-corsa.html`; scelta dell'auto nel menu `menu-auto.js`, foto in `foto/` (`anteprima/_prova-gt-foto.html`); luoghi veri: `public/binotto-gt/luoghi.js` (scritto da `scripts/luoghi-piste.py`), `particolari.js`; erba, ghiaia e vie di fuga `fughe.js` (scritto da `scripts/fughe-piste.py`); numeri delle frenate e cartelloni `cartelli.js`; cordoli `cordoli.js`, `cordoli-3d.js`, misure `cordoli-misure.js` (scritto da `scripts/cordoli-piste.py`), `anteprima/_prova-gt-cordoli.html`; lati dell'Eau Rouge copiati dalla foto `fuori-pista.js` (scritto da `scripts/fuori-pista.py`), `fuori-3d.js`; barriere `barriere.js`, `barriere-3d.js`, `barriere-misure.js` (scritto da `scripts/barriere-piste.py`), `anteprima/_prova-gt-barriere.html`; lastre del Karussell e scritte per terra `karussell.js`; cabinati: `blender/cabinato_guida_build.py`, `public/lobby3d/cabinati-gt.js`, `anteprima/_prova-gt-cabinati.html`; piste: `public/binotto-gt/circuiti.js`; Autodromo Binotto, inventato, `autodromo.js` (oggetti da `blender/autodromo_build.py`); Nürburgring intero e Nordschleife `nordschleife.js` (scritto da `scripts/nordschleife.py`); Le Mans `lemans.js` (scritto da `scripts/lemans.py`); Lusail `lusail.js`; Austin `austin.js` (scritto da `scripts/austin.py`); Fuji `fuji.js` (scritto da `scripts/fuji.py`); Bahrain `bahrain.js` (scritto da `scripts/bahrain.py`); Paul Ricard `paulricard.js` (scritto da `scripts/paulricard.py`); Brands Hatch `brandshatch.js` (scritto da `scripts/brandshatch.py`); Misano `misano.js` (scritto da `scripts/misano.py`); Magny-Cours `magnycours.js` (scritto da `scripts/magnycours.py`); guida `guida.js`, veicoli `veicoli.js`, suoni `motori.js`, urti `contatti.js`, asfalto `asfalto.js` e `traiettoria.js` (`anteprima/_prova-gt-asfalto.html`); fisica della GT `fisica-pista.js`, `urti-pista.js`, `scia.js`, `sporco.js`, `velocita.js`, suoni registrati `botti.js`, `cordolo-suono.js`, pad `pad.js`, regolazioni del menu `impostazioni.js`, luci, notte e dettaglio grafico `luci.js`, livree della GT `livree.js` e `livree/` (da `blender/gt_livree.py` e `gt_livree_gioco.py`, `tests/binotto-gt-livree.test.mjs`), hypercar (Ferrari 499P, `f499`) da `blender/ferrari_499p_*.py`, (Aston Martin Valkyrie, `valkyrie`) da `blender/valkyrie_*.py`, licenza in `blender/valkyrie_LICENZA.md`, (Toyota TR010, `toyota`) da `blender/toyota_*.py` (livree `toyota_livree.py`, linee in `toyota_pennellate.json`), licenza in `blender/toyota_LICENZA.md`, (Genesis GMR-001, `genesis`) da `blender/genesis_*.py`, licenza in `blender/genesis_LICENZA.md`, (Cadillac V-Series.R, in corso, per ora solo in Blender) da `blender/cadillac_*.py`, licenza in `blender/cadillac_LICENZA.md`, scelta della fisica `fisiche.js` (`tests/binotto-gt-fisica-pista.test.mjs`, `binotto-gt-urti.test.mjs`) (prova `anteprima/_prova-gt-guida.html`, `tests/binotto-gt-guida.test.mjs`, `tests/binotto-gt-contatti.test.mjs`); gioco dentro la Lobby, Link e dal vivo: `public/lobby3d/gt-cabinato.js`, `server/club/club-gt-live.js`, `anteprima/_prova-gt-amici.html`, `anteprima/_prova-gt-link.html` |
| Piste di Binotto GT fatte e da fare (da aprire prima di una pista nuova) | `docs/piste-da-fare.md` | |
| Squadre vere del GT World Challenge e dell’IMSA: numeri, livree e cosa manca | `docs/squadre-gt-world.md` | |
| Oggetti tipici delle piste di Binotto GT (in Blender e nel gioco) | `docs/oggetti-piste.md` | `blender/*_build.py` e `.blend` elencati nel documento, `blender/oggetti_piste_leggeri.py`, `public/binotto-gt/oggetti-posti.js`, `oggetti.js`, `tests/binotto-gt-oggetti.test.mjs`, `anteprima/_prova-gt-oggetti.html`, `anteprima/_prova-oggetti-piste.html` |
| Binotto Rally (rally su sterrato, grafica a cartone) | `docs/binotto-rally.md` | `public/binotto-rally/` (prove in `prove.js`, auto e aiuti in `auto-rally.js`), fisica e suono di `public/binotto-gt/`, `server/club/club-wallet.js` (record per prova), `tests/binotto-rally.test.mjs`; online: `public/binotto-rally/corsa.js`, `public/binotto-gt-link.js` (comune con GT), `server/games/binotto-rally-server.js`, `tests/binotto-rally-server.test.mjs`, `anteprima/_prova-rally-corsa.html`; cabinati 3 e 4: `public/lobby3d/cabinati-gt.js`, `gt-cabinato.js`; pagina di prova coi cursori `anteprima/_prova-rally.html` |
| Sbinno Kart (kart, da soli e online da 2 a 8 con urti; casco in sala biliardo di fronte alle freccette) | `docs/kart.md` | `public/sbinno-kart/` (guida in `fisica.js`, rete in `corsa.js`), `public/lobby3d/casco-kart.js`, `public/binotto-gt-link.js` (comune con GT), `server/games/sbinno-kart-server.js`, `server/club/club-wallet.js` (record per pista), `tests/sbinno-kart*.test.mjs`, `anteprima/_prova-kart-corsa.html`; in Blender `blender/kart*.blend`, `kart_build.py`, `kart_piste_build.py`, `kart_piste.json`, `kart_tracciato.py`, `kart_attrezzi.py`, `kart_esporta.py`, `casco_kart_build.py` |
| Jukebox della sala biliardo (video di YouTube, coda uguale per tutti) | `docs/jukebox.md` | `blender/jukebox_build.py`, `blender/jukebox.blend`, `public/jukebox-meccanica.js`, `public/lobby3d/jukebox.js`, `jukebox-menu.js`, `jukebox-suoni.js`, `server/club/club-jukebox.js`, `jukebox-dischi.js`, `tests/jukebox.test.mjs`, `anteprima/_prova-jukebox.html` |
| Acquedotto! e giochi arcade | `docs/acquedotto.md` | `public/arcade/` |
| Cabinati della sala giochi | `docs/cabinati.md` | `blender/cabinati.blend`, `public/lobby3d/cabinets.js`, `cabinet-art.js` |
| Binotto Simulator | `docs/binotto-simulator.md`, `docs/circuit-pits.md` | `simulator/`, `public/simulator/` |
| Birzebugia, la gatta del club | `docs/gatto.md` | `blender/birzebugia_blocchi.blend`, `public/lobby3d/gatto*.js` |
| Portale e scivolo | `docs/portale.md` | `public/portale-orario.js`, `public/lobby3d/scivolo*.js`, `server/club/club-portale.js`, `blender/portale_scivolo_build.py`, `blender/portale-scivolo.blend` |
| Sala della sicurezza (stanza segreta) | `docs/sala-sicurezza.md` | `public/lobby3d/security-room.js` |
| Sala poker, bar e barman (nella stanza segreta) | `docs/poker.md` | `blender/sala_poker*.py`, `blender/poker_build.py`, `blender/barman_mosse.py`, `public/lobby3d/sala-poker.js`, `barman.js`, `public/bar-menu.js`, `server/club/sala-poker.js`, `club-bar.js` |
| Slot machine | `docs/slot.md` | `public/lobby3d/slot.js`, `public/slot-rules.js`, `server/club/club-wallet.js` |
| Roulette | `docs/roulette.md` | `blender/roulette.blend`, `public/lobby3d/roulette.js`, `public/roulette-*.js`, `server/club/club-roulette.js` |
| Blackjack | `docs/blackjack.md` | `blender/blackjack*.py`, `public/blackjack-rules.js`, `public/lobby3d/blackjack.js`, `server/club/club-blackjack.js` |
| Cinema | `docs/cinema.md` | `public/cinema/`, `server/cinema/` |
| Radio | `docs/radio.md` | `public/radio.js`, `server/radio/` |
| Lavagna | | `public/blackboard/`, `server/blackboard/` |
| Riga di comando dell'amministratore (tasto `) | `docs/riga-di-comando.md` | `public/riga-comando.js`, `server/club/riga-comando.js` |
| Pannello di amministrazione (🛠: Luci, Terminale, Persone, Server) | `docs/riga-di-comando.md`, `docs/finiture-lobby.md` | `public/lobby3d/pannello-admin.js`, `pannello-luci.js`, `luci-base.js`, `server/club/luci-lobby.js`, `anteprima/_prova-comando.html` |
| Avvisi «tocca a te» | `docs/avvisi-turni.md` | `server/lobby/turn-notices.js` |
| Backup ed errori | `docs/backup-ed-errori.md` | `server/core/backup.js`, `scripts/backup.mjs` |
| Ambiente di prova | `docs/ambiente-di-prova.md` | |
| Controlli a mano prima di un rilascio | `docs/controlli-prima-del-rilascio.md` | |
| Tasti a schermo (Plancia, stile «Scuro e oro») | `docs/tasti.md`, `anteprima/_prova-tasti.html` | `public/lobby3d/stile.js`, `public/lunapark/lunapark.css`, `public/zona/zona.css` |
| Analisi area per area (1-11) | `docs/analisi-fable.md` | |
| Prestazioni: fotogrammi, compressione, precarico | `docs/prestazioni.md` | `public/lobby3d/grafica.js`, `luci.js`, pezzi fermi uniti `unisci-sale.js`, porte come finestre `portali.js`; misure sala per sala e confronto delle immagini `anteprima/_prova-misure.html`, vetri e mappe delle luci `anteprima/_prova-giro3.html` |
| Pulizia e ordine del codice (Area 14) | `docs/pulizia-codice.md` | |
