# Stato dei lavori

Una pagina sola, da leggere all'inizio di ogni sessione e da aggiornare alla fine. Qui non si racconta cosa è stato
fatto (quello è nella storia dei commit e nei documenti dei giochi): si scrive solo cosa serve per ripartire, cioè
cosa è in corso, cosa aspetta una prova, cosa è rimandato e cosa è già deciso. Quando un lavoro è chiuso e su `main`,
qui resta al massimo una riga.

Aggiornato il 5 dicembre 2026.

## Versioni

- `main` e `staging`: **1.0.90**, uguali (`branch-diff`: nessuna differenza). Rilascio del 4 dicembre chiesto dal
  proprietario: l'albero intero di staging su `main`, tutti i 9 passi delle prove. App vera alla 1.0.90
  (`/api/health`). Il primo push (`fce3fac`) non è stato pubblicato: su GitHub falliva «Pagine nel browser», che lì
  girava per la prima volta (causa più probabile: la Lobby 3D lenta senza scheda video, impronta presa a 20 s).
  Corretto con `e9cf1bd` (impronta riprovata fino a 140 s, 60 s per pagina): prove verdi. **Le prove in due elencate qui
  sotto («In corso») non erano ancora fatte**: ora si fanno sull'app vera; i controlli a mano di
  `docs/controlli-prima-del-rilascio.md` restano da fare.
- 1.0.90: partite degli altri dal vivo in sala giochi e giochi occupati (`docs/partite-dal-vivo.md`), Birzebugia che
  segue subito chi entra, splash con i passi del caricamento, base comune dei collegamenti e delle stanze dei giochi,
  F1 a blocchi nell'archivio, punti facoltativi delle analisi (rialzi del balilla), prova delle pagine nel browser.
- 1.0.89: Zona online di nuovo giocabile (si fermava su «Carico…» dalla 1.0.74) e resto dell'analisi di Fable
  (15.6, 15.8, 15.9: `app.js` diviso ancora, suoni brevi e pezzi della Zona in comune, timbri dappertutto). Diario in
  `docs/pulizia-codice.md`.
- 1.0.88: pulizia e ordine del codice (Area 14 di Fable), verifica di Fable (Area 15), radio del bancone uguale
  dappertutto (`docs/radio.md`).
- 1.0.82-1.0.87: Birzebugia, la gatta del club, e le sue correzioni (`docs/gatto.md`); 1.0.85: Esc per scendere da
  giostre e giochi.
- Più indietro: Lunapark (`docs/lunapark.md`), slot (`docs/slot.md`), gettoni e premi (`docs/gettoni.md`), cabinati
  (`docs/cabinati.md`), sala della sicurezza (`docs/sala-sicurezza.md`), macchinette (`docs/macchinetta.md`), Zona
  Operativa (`docs/zona-operativa.md`), analisi di Fable aree 1-15 (`docs/analisi-fable.md`). Tutto su `main`.

## In corso

**Da portare su `main`:** film del cinema, lettore del film nella Lobby, primo disegno della Lobby e radio (qui
sotto), dopo la prova su staging e l'ok.
Prove col DevTools di Telegram (`docs/prove-con-devtools.md`, risultati in fondo): fatte 1, 2, 4 e 5 sul computer
(5: nessuna perdita di memoria evidente); della 3 provati in due flipper, slot e balilla: a posto (dalla sua Console corretti, non ancora in un
commit: la radio che riprovava all'infinito una stazione spenta, `docs/radio.md`, e gli avvisi del suono delle
monete); restano 6
(script pronto: `prove-devtools/registra-giochi.js`), 7 e poi il telefono. Dalla 2: al ritorno dal Lunapark la Lobby scatta per circa
1,7 s (rifà la preparazione delle luci), da guardare.

**Film della Lobby col lettore della pagina del cinema (5 dicembre; su staging i passi `0efa790` e `79000ba`, il
lettore nel riquadro `0556e77`).** Scelta del proprietario: nella sala cinema della Lobby 3D il film gira
nel lettore della pagina del cinema (`public/cinema/lettore.html` in un riquadro sullo schermo, stesso codice
`playStream`), senza più il suono «da sala» con Web Audio (`docs/cinema.md`). Scoperto provando: il canale TV in prova
manda pezzi di audio rovinati che fermano **qualunque** lettore, anche quello della pagina del cinema; ora nella Lobby
il film si riapre da solo dopo mezzo secondo (prima 3; visto su staging: ripartito 3 volte in pochi minuti), nella pagina del cinema compare «Canale non riproducibile» col tasto per
ripartire. Nella Console le righe «[Cinema] …» dicono ogni ripresa. Passate `npm test`, `release:check`,
`format:check`, `test:pagine` (19 pagine, con il lettore). Registro riusabile del video:
`prove-devtools/registra-film.js` (fuori da git). `tests/encoding.test.js` salta `prove-devtools/`. **Da provare su
staging:** qualche minuto di canale TV nella sala cinema della Lobby (volume che cambia avvicinandosi, film che riparte
da solo dopo un blocco); guardare anche se la luce del proiettore e la locandina seguono ancora il film.
**Radio: stazioni senza permesso CORS ricordate (5 dicembre, commit `3ebef0d`, su staging).** Visto nella Console del
DevTools di Telegram (`docs/prove-con-devtools.md`): a ogni apertura la radio provava Rai Radio 1 col lettore con
l'equalizzatore, falliva (errore CORS) e ripartiva col lettore semplice. Ora il dispositivo se lo ricorda per 30
giorni (`docs/radio.md`). Provato nell'anteprima; passate `npm test`, `release:check`, `format:check`, `test:pagine`.
Nuovo anche `docs/prove-con-devtools.md`: come usare il DevTools di Telegram e le 7 prove da fare (computer, poi
telefono); cartella `prove-devtools/` per i file delle registrazioni, fuori da git (`.gitignore`).

**Film del cinema solo vicino al cinema (5 dicembre, commit `dcdfbb4`, su staging).** Da una registrazione delle
prestazioni dell'app vera: appena aperta la Lobby 3D si scaricavano 2 MB in 5 secondi da un canale TV in proiezione,
perché il film si accendeva in tutto il corridoio dell'atrio, compreso il punto dove si comincia. Ora solo in sala o
entro 4 m dalla porta (`docs/cinema.md`). Passate `npm test`, `release:check`, `test:pagine`. **Da provare su
staging:** con un film in proiezione, entrare nella Lobby (niente video) e poi camminare verso il cinema (il film
parte prima che si apra il sipario). Commit `dcdfbb4`, su staging.

**Primo disegno della Lobby più svelto (5 dicembre, commit `69e2269`, su staging).** Il blocco di circa mezzo
secondo all'apertura della Lobby 3D era three.js che, al primo uso di ogni programma grafico, aspettava la scheda
video per leggerne il registro degli errori. Spento quel controllo (`luci.js`, `docs/finiture-lobby.md`, «Primo
disegno»): nell'anteprima il primo disegno passa da 240 a 40 ms. Passate `npm test`, `release:check`, `format:check`,
`test:pagine` (impronta uguale). **Da provare su staging:** registrazione delle prestazioni all'apertura della
Lobby, sul computer e se possibile sul telefono; la Lobby deve vedersi come prima.

**Partite dal vivo in sala giochi (4 dicembre, commit `d5f6ccc`, su `main` con la 1.0.90).** Tutto in
`docs/partite-dal-vivo.md`. Flipper: chi gioca manda 20 fotografie al secondo, chi è a circa 9 m vede pallina,
palette, luci e punteggio, con i suoni più piano. Slot: **guasto trovato e corretto**, il giro non arrivava mai agli
altri (il server scartava le slot dalla posa); ora i rulli partono con la leva e si fermano sugli stessi simboli.
Balilla: messaggi più corti (da circa 780 a 350 caratteri) e più fluido per chi guarda. Prove passate (`npm test`,
`test:multiplayer-runtime`, `test:pagine`, controlli); nell'anteprima la pallina finta si vede muovere.
Poi (stesso giorno): **giochi occupati** (flipper, slot, balilla con lato pieno, cabinati e Pong pieni: un altro non
entra e non paga, il tasto dice chi sta giocando), **record dei flipper** provati col server vero
(`tests/flipper-runtime.test.mjs`), **Birzebugia** che saluta chi entra cambia strada subito se la persona si sposta
e lei la vede (`docs/gatto.md`).
**Da provare in due su staging** (tappa 4 del documento): flipper, slot e balilla, uno gioca e l'altro guarda,
anche entrando a partita iniziata e chiudendo l'app di chi gioca; l'altro prova a giocare allo stesso gioco
(«occupato»); un record al flipper visto dall'altro telefono; entrare nel club e camminare subito via mentre
Birzebugia arriva.

**Splash con i passi del caricamento, barra che scorre, favicon (4 dicembre, commit `a8339ba`, `29a2e94`,
`c20a0f6`, caricati su staging). Provato dal proprietario sul telefono: tutto a posto. Pronto per `main`.**
- Sotto la barra una riga grigia scrive il passo vero: «Codice dell'app: N di 145 file» (file precaricati di
  `index.html` già arrivati), «Script di Telegram», «Accesso con Telegram», «Partite, chat e avvisi», «Collego la sala
  partite» (da `app.js`, in `window.binottolandAvvio`), e per la Lobby 3D «Codice della Lobby 3D», «Modelli e immagini
  3D: N di 66 · nome del file», «Preparo le luci delle sale», «Preparo il film del cinema», «Apro la Lobby»; passi in
  parallelo separati da «·». Nella Lobby classica solo la riga. Accesso non riuscito: la riga sparisce, resta il messaggio.
- Lo script dello splash sta subito dopo lo splash in `index.html`: con la rete lenta si apre dopo 0,3 secondi invece
  di 2,9. Per questo nella Lobby classica lo splash aspetta anche che l'accesso sia fatto (al massimo 25 secondi).
- La barra scorre sempre: raggiunge il valore vero in circa mezzo secondo e intanto avanza piano verso la fine del
  passo in corso (`next` di `loading()` in `lobby3d.js`), senza superarlo né tornare indietro. Pesi: 0-8% file del
  codice, fino al 10% avvio della 3D, 70% modelli e immagini, 12% luci, 8% film. Il numero di file della Lobby si
  ricorda in `localStorage` (`binottoland-lobby3d-file`).
- Luci delle sale sul computer vero (RTX 3080 Ti): circa 0,35 secondi, 119 programmi di disegno.
- Favicon `public/favicon.svg` (scelta del proprietario: «B» con le tre strisce dello splash); tolto `allowfullscreen`
  doppione dal riquadro del cinema.

**Base comune dei collegamenti ai giochi (analisi 5.6, parte del telefono), 4 dicembre, commit `ffe0c53`, su
staging.** `public/gioco-link.js`: `createGameFrame` (riquadro del gioco, Telegram: Indietro, scorrimento, conferma di
chiusura, vibrazione; margini; messaggi dell'iframe) e `createPoller` (aggiornamento delle partite a turni, «Collegamento
perso / ripreso», partita chiusa). `f1-link.js`, `biliardo-link.js`, `golf-link.js` e `moto-link.js` ci mettono solo le
loro regole; quello che fanno resta uguale. Piccole differenze: il Golf ora mette il fuoco sul gioco quando si apre
e, dopo tre errori di fila, manda al gioco «Collegamento perso» (il gioco per ora non lo mostra); chiudendo Golf e Moto
Trial si toglie anche la conferma di chiusura (che non accendono mai). Prova nuova `tests/gioco-link.test.mjs`; tutti
gli 8 passi passati. Nell'anteprima, con i collegamenti veri e i giochi veri negli iframe: F1, Biliardo e Golf online
(aggiornamento, vibrazione, conferma di chiusura, uscita dal gioco, «lascia»), Biliardo e Moto Trial da soli.
**Da provare in due su staging:** una gara di F1, una partita di Biliardo e una di Golf online, una corsa di Moto
Trial; uscire con Indietro e con «Esci».

**Prova delle pagine nel browser (4 dicembre, commit `2a3fa2c`, su staging; scelta del proprietario: anche su
GitHub).** `npm run test:pagine` (`tests/pagine.test.mjs`): accende il server dell'anteprima e apre in Chrome o Edge
senza finestra 18 pagine (giochi, arcade, cinema, lavagna, app di prova, Lobby 3D con l'impronta); fallisce su un
errore non gestito o un file mancante, e per la Zona aspetta che il gioco finisca l'avvio. Dipendenza nuova
`playwright-core` 1.65.2 (Apache-2.0, solo per le prove; usa il Chrome già installato, nessun browser scaricato).
Provata al contrario: con il guasto della Zona rimesso fallisce sulla Zona online. Nono passo in
`.github/workflows/tests.yml` («Pagine nel browser», con il Chrome della macchina di GitHub): **non ancora girato su
GitHub**, girerà al prossimo push su `main` (oppure a mano: Actions → Test → Run workflow sul ramo staging). Circa
1 minuto, metà per la Lobby 3D.

**Base comune delle stanze dei giochi online (analisi 5.6, parte del server), 4 dicembre, commit `5af495d`, su
staging.** `server/games/stanza-a-turni.js` (`StanzaATurni`): Lobby, salvataggio, sveglia, attesa di 30 minuti,
partita finita tenuta 5 minuti, chi è assente, chiusura della sala, gettone all'ingresso; F1, Biliardo e Golf ci
mettono solo le loro regole. `server/games/sala-dal-vivo.js` (`SalaDalVivo`): collegamenti aperti, messaggi a tutti,
ricollegamento da un'altra finestra, risultato, sala vuota chiusa dopo un minuto; per Moto Trial e Pong (scelta del
proprietario: anche loro). `lobbyPost` in `worker-shared.js`. **Golf allineato a F1 e Biliardo (scelta del
proprietario):** la stanza in attesa si chiude dopo 30 minuti (prima 15); la Lobby riceve il risultato solo se ci sono
vincitori; a gara non finita la chiude solo chi l'ha creata (o gli altri se lei non si fa sentire da 20 secondi), e
nel gioco il tasto «Chiudi» lo vedono solo chi l'ha creata e, a gara finita, tutti. Prova nuova
`tests/stanza-a-turni.test.mjs`; in `multiplayer-runtime` la chiusura del Golf da parte di un ospite ora è rifiutata.
Passate `release:check`, `format:check`, `npm test` (72 file), `test:table-runtime`, `test:multiplayer-runtime`.
**Da provare in due su staging**, insieme ai collegamenti qui sopra: una partita di Golf chiusa da chi l'ha creata
(l'ospite non vede «Chiudi»), una corsa di Moto Trial e una partita di Pong online.

**F1 on paper!, gara a blocchi nell'archivio del server (analisi 11.8, scelta del proprietario: mosse e percorsi), 4
dicembre, commit `5af495d`, su staging.** `server/games/f1-archivio.js`: mosse e percorsi delle auto in blocchi da 100
righe, «f1» tiene il resto; a ogni scelta si riscrive solo l'ultimo blocco (gara a 8 di 2.000 giri: 37 kB in media
invece di 1,6 MB). Le gare salvate nel modo vecchio si leggono e passano ai blocchi da sole. La stanza base ha `load` e
`store` che F1 cambia. Prova nuova `tests/f1-archivio.test.mjs`; passate `release:check`, `format:check`, `npm test`
(73 file), `test:table-runtime`. **Da provare in due su staging:** una gara online, anche uscendo e rientrando.

**Punti facoltativi delle analisi (scelta del proprietario: tutti tranne 4.11), 4 dicembre, commit `5af495d`, su
staging.** Dettagli nel diario di `docs/pulizia-codice.md`.
- **4.4, balilla:** rialzi ai lati delle porte al posto dei piccoli rialzi d'angolo (`docs/balilla.md`). **Cambia il
  gioco: da provare su staging** (palla ferma vicino alle porte: deve tornare verso la difesa o il portiere; guardare
  anche come si vedono i rialzi).
- **4.8, flipper:** niente oggetti nuovi a ogni passo della fisica; partite uguali al bit a prima (12 partite a caso).
- **4.12, biliardo:** un solo limite di durata del colpo, 30 secondi di gioco, uguale per server e animazione (prima
  l'animazione si fermava dopo 40 secondi veri). Il kickback del flipper era già stato tolto.
- **7.6, 7.9, 7.11:** prove nuove `tests/flipper-gt.test.mjs` (Binotto GT e partite a caso sui due tavoli) e
  `tests/club-messaggi.test.mjs` (sgabelli e classifica del flipper attraverso i messaggi); `lobby-presence` con
  l'orologio finto (86 ms invece di attese vere).
- **7.10:** `expedition-runtime` ora si chiama `multiplayer-runtime`; questa e `ui-scopa` sono divise in parti che
  falliscono da sole (`tests/parti.mjs`). Dividendo `ui-scopa` è venuto fuori che la prova del Golf andava aggiornata
  al tasto «Chiudi» nuovo (ora prova anche l'ospite).
- Prove passate dopo tutti i pezzi (4 dicembre): i 9 passi più `test:partite-lunghe`.
- **7.13:** `npm run test:partite-lunghe` (balilla e biliardo con seme fisso, circa 2 minuti); su GitHub è un passo in
  più che non blocca, **non ancora girato su GitHub**.

## Da provare quando capita

Cose arrivate su `main` senza una prova mirata; nessuna è un guasto noto. Il proprietario dice quali togliere.

- **Sul telefono:** Lunapark (6 MB da scaricare: quanto ci mette, scalda?), mappa del deserto della Zona (750.000
  triangoli: scalda, scatta?), F1 «Contro l'IA» con 7 bot (i bot ci mettono troppo a pensare?).
- **Da ascoltare:** fusa e miagolio di Birzebugia (sintetizzati, forse da rifare); suoni del Lunapark.
- **Da guardare:** ingresso del Lunapark dalla città (aiuole e palme: scelte consigliate da Claude, da confermare,
  `docs/lunapark.md`); in Zona le braccia e le altre armi mirando (vista solo la pistola), la lente del Ruggito, il
  mouse libero al bordo della finestra con due monitor; Forza 4 vero sul tavolo 3D visto da un'altra persona.

## Rimandato

- Zona Operativa: richieste del proprietario (più armi a terra, da dove arriva uno sparo, audio migliore) in
  `docs/zona-operativa.md`, «Richieste del proprietario ancora da fare».
- Sala tavoli: la partita vera anche sugli altri tavoli dopo Forza 4 (Scacchi, Dama, carte, Scarabeo, Battaglia
  navale), uno alla volta (`docs/finiture-lobby.md`).
- Premi del Binotto Simulator che non arrivano alla Lobby (`docs/gettoni.md`).
- Moto Trial: tempo minimo in proporzione al circuito (analisi 13.7). Prova nel server vero della rivincita di Pong e
  del collegamento senza gettoni.
- Lunapark: tappa 3 dei suoni, musica unica (`docs/lunapark.md`).
- Labyrinth (15.2): se in Archivio compaiono righe «Partita N · Checkmate!» che non si aprono, sono vecchie spedizioni:
  si tolgono con una correzione piccola in `server/lobby/lobby-hub.js`.
- Lobby 3D, meno oggetti disegnati (analisi 3.4 e 3.5): solo se il telefono scalda; prima guardare Debug → «Misure
  della Lobby 3D».
- Punto facoltativo dell'analisi non scelto (4 dicembre): 4.11, i due casi del 5 birilli da decidere e scrivere in
  `docs/biliardo.md`.
- Balilla: rifare in `blender/tavolo-balilla.blend` i rialzi ai lati delle porte (oggi li disegna il codice sopra il
  modello, che ha ancora quelli d'angolo vecchi; `docs/balilla.md`). Da fare con Blender aperto.
- Il vecchio Birzebugia realistico in Blender è fermo (`docs/gatto.md`, in fondo).
- Solo su questo computer: in `public/` restano pagine `_prova-*` di lavori vecchi, fuori da git; le copie di
  `_prova-lobby.html` e `_prova-app.html` sono superate da quelle in `anteprima/` e si possono cancellare.

## Da ricordare

- Le prove nuove girano su GitHub solo quando si carica su `main` (su staging l'azione «Test» non parte). Se un passo
  fallisce solo lì, il nome del file si legge nel log del passo su GitHub (lo guarda il proprietario). Dopo un push su
  `main` l'app vera cambia numero in circa 5 minuti.
- Su `main` si porta l'albero intero di staging in un colpo (`docs/pulizia-codice.md`, «Staging e main»), dopo la
  prova su staging e l'ok; prima controllare che le correzioni fatte solo su `main` ci siano anche su staging.

## Decisioni già prese (non riproporre)

**In generale**

- Nomi unici: «Impostazioni» e «Lavagna», non «Settings» e «Blackboard».
- Tolti per scelta: Labyrinth, il flipper a pagina intera, lo Sprint di F1.
- Costi e limiti di Cloudflare non interessano: l'app la usano al massimo 7-8 persone.
- Niente qualità automatica per i telefoni lenti.
- Per ora poche analisi nuove.
- Avvisi dei giochi nella campanella, non nella chat (dalla 1.0.30). Nella Lobby 3D stanno sulla bacheca: aperta
  con «Apri», ogni avviso ha il suo tasto (Entra, Riprendi…), come nella campanella (dalla 1.0.44).
- Commit solo quando lo chiede il proprietario; il push lo fa Claude solo dopo il suo sì in chat, uno per volta
  (o lui da GitHub Desktop).
- Le informazioni di lavoro su Binottoland stanno solo qui nel repo (`CLAUDE.md`, questo file, i documenti dei
  giochi), non nelle note di Claude.
- Pagine di prova in git nella cartella `anteprima/`, fuori da `public/`.

**Soldi, gettoni e premi** (tutto in `docs/gettoni.md`, `docs/slot.md`)

- Le vincite delle slot, jackpot compreso, restano nel vassoio della slot; i gettoni in giro vanno bene così (slot al
  95%, nessun tetto ai premi; si guarda più avanti se i saldi salgono troppo).
- Balilla: un gettone a partita, niente premi; tempi minimi Ruggine 89 30 s, Pong col computer 20 s (cambiabili).
- Gettoniera della Zona con già 3 ingressi pagati: il gettone resta a te.

**F1 on paper!**

- In gara tutti scelgono la mossa insieme e si aspetta l'ultimo; sulla linea di partenza ci si mette a turno.
- La pista è approvata se sulla linea verde c'è posto per tutte le auto affiancate; non conta la larghezza.
- Niente colline, niente replay a fine gara, niente doppio tocco per muovere, niente griglia di partenza sfalsata.
- Niente avviso Telegram «tocca a te»: si gioca insieme, con il minuto per mossa.
- Bot in tutti e tre i modi (Contro l'IA, Stesso telefono, online), piloti più bot al massimo 8 auto; online li sceglie
  chi crea e li cambia in sala d'attesa, i posti liberi restano vuoti al via; guidano come l'IA di oggi.
- Due marchi distinti: «Binotto Corsa Competizione» (uno sponsor tra gli altri) e «Binottoland». Mai foto di
  persone come loghi.

**Calcio balilla** (tutto in `docs/balilla.md`)

- La pallina esce con Spazio dal computer o con un tocco al centro dal telefono, chiunque sia seduto.
- I punti contano solo da due giocatori in su; il punteggio non si azzera a mano.
- La taratura sul telefono (ingranaggio con i quattro cursori) resta.

**Lobby 3D**

- Stile A «Circolo italiano anni '60» per pareti e finiture; i mobili della sala tavoli invece sono moderni.
- Modanature lunghe fatte in codice, oggetti singoli in Blender.
- Sala cinema: scelte in `docs/finiture-lobby.md`, «Sala cinema».
- Radio del bancone: una sola per Lobby 3D e Lunapark, uguale dappertutto (niente distanza dalle casse), spenta solo al
  cinema, con un volume solo (`docs/radio.md`).
- Precaricamento dei moduli: resta per tutti, anche per chi usa la Lobby classica (Area 15, D1).
- Macchinette (caffè e snack, carrello dei popcorn, hot dog): tutto quello che succede si vede da tutti, e una
  macchinetta la usa una persona alla volta (`docs/macchinetta.md`). Si può uscire mentre prepara: finisce e tiene
  il prodotto finché chi ha ordinato è nel club, e chiunque lo può ritirare. Sul computer si mangia e si beve con la F.
- Partite degli altri dal vivo (`docs/partite-dal-vivo.md`): suoni del flipper anche per chi guarda, più piano; la
  partita del flipper si vede solo a circa 9 m dal tavolo; il vassoio della slot resta privato. Gioco occupato: un
  altro non può giocare (flipper uno per tavolo, slot una per macchina, balilla due per lato, cabinati e Pong pieni).
- Porta del Lunapark: da fuori si apre solo col pulsante. Sala della sicurezza: stanza vuota con la porta invisibile,
  tasto solo all'admin (`docs/sala-sicurezza.md`).
- Birzebugia: G5 e G13 dell'analisi restano così; `blender/birzebugia.blend` (il vecchio realistico) mai su GitHub
  (`docs/gatto.md`).

**Altri giochi**

- Acquedotto!: suono dell'acqua rilassante, pochissime bolle, niente fruscio; acqua trasparente e fluida.
- Biliardo: regole ufficiali; fisica sempre uguale su tutti i dispositivi (niente `sin`, `cos`, `exp` in
  `physics.js`).
- Ruggine 89: piste create dal codice; Blender eventualmente solo per i modelli. È un gioco originale.
- Zona Operativa: tutte le scelte (nome, modalità, 8 persone più bot, 5 minuti, armi a terra, 4 armi più coltello,
  deserto, low-poly, comandi, menù) stanno in `docs/zona-operativa.md`. Niente di Counter-Strike, nemmeno la pianta
  delle sue mappe.
- Lunapark: regola per il codice **fisica accurata**; tutte le scelte in `docs/lunapark.md`.
