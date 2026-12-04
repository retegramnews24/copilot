# Stato dei lavori

Una pagina sola, da leggere all'inizio di ogni sessione e da aggiornare alla fine. Qui non si racconta cosa è stato
fatto (quello è nella storia dei commit e nei documenti dei giochi): si scrive solo cosa serve per ripartire, cioè
cosa è in corso, cosa aspetta una prova, cosa è rimandato e cosa è già deciso. Quando un lavoro è chiuso e su `main`,
qui resta al massimo una riga.

Aggiornato il 4 dicembre 2026.

## Versioni

- `main` e `staging`: **1.0.89**, uguali (`branch-diff`: nessuna differenza). App vera alla 1.0.89 (`/api/health`),
  controlli a mano di `docs/controlli-prima-del-rilascio.md` fatti dal proprietario: tutto a posto.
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

**Base comune dei collegamenti ai giochi (analisi 5.6, parte del telefono), 4 dicembre, su staging, non in un
commit.** `public/gioco-link.js`: `createGameFrame` (riquadro del gioco, Telegram: Indietro, scorrimento, conferma di
chiusura, vibrazione; margini; messaggi dell'iframe) e `createPoller` (aggiornamento delle partite a turni, «Collegamento
perso / ripreso», partita chiusa). `f1-link.js`, `biliardo-link.js`, `golf-link.js` e `moto-link.js` ci mettono solo le
loro regole; quello che fanno resta uguale. Piccole differenze: il Golf ora mette il fuoco sul gioco quando si apre
e, dopo tre errori di fila, manda al gioco «Collegamento perso» (il gioco per ora non lo mostra); chiudendo Golf e Moto
Trial si toglie anche la conferma di chiusura (che non accendono mai). Prova nuova `tests/gioco-link.test.mjs`; tutti
gli 8 passi passati. Nell'anteprima, con i collegamenti veri e i giochi veri negli iframe: F1, Biliardo e Golf online
(aggiornamento, vibrazione, conferma di chiusura, uscita dal gioco, «lascia»), Biliardo e Moto Trial da soli.
**Da provare in due su staging:** una gara di F1, una partita di Biliardo e una di Golf online, una corsa di Moto
Trial; uscire con Indietro e con «Esci».

**Prova delle pagine nel browser (4 dicembre, su staging, non in un commit; scelta del proprietario: anche su
GitHub).** `npm run test:pagine` (`tests/pagine.test.mjs`): accende il server dell'anteprima e apre in Chrome o Edge
senza finestra 18 pagine (giochi, arcade, cinema, lavagna, app di prova, Lobby 3D con l'impronta); fallisce su un
errore non gestito o un file mancante, e per la Zona aspetta che il gioco finisca l'avvio. Dipendenza nuova
`playwright-core` 1.65.2 (Apache-2.0, solo per le prove; usa il Chrome già installato, nessun browser scaricato).
Provata al contrario: con il guasto della Zona rimesso fallisce sulla Zona online. Nono passo in
`.github/workflows/tests.yml` («Pagine nel browser», con il Chrome della macchina di GitHub): **non ancora girato su
GitHub**, girerà al prossimo push su `main` (oppure a mano: Actions → Test → Run workflow sul ramo staging). Circa
1 minuto, metà per la Lobby 3D.

## Da provare quando capita

Cose arrivate su `main` senza una prova mirata; nessuna è un guasto noto. Il proprietario dice quali togliere.

- **Sul telefono:** Lunapark (6 MB da scaricare: quanto ci mette, scalda?), mappa del deserto della Zona (750.000
  triangoli: scalda, scatta?), F1 «Contro l'IA» con 7 bot (i bot ci mettono troppo a pensare?).
- **Da ascoltare:** fusa e miagolio di Birzebugia (sintetizzati, forse da rifare); suoni del Lunapark.
- **Da guardare:** ingresso del Lunapark dalla città (aiuole e palme: scelte consigliate da Claude, da confermare,
  `docs/lunapark.md`); in Zona le braccia e le altre armi mirando (vista solo la pistola), la lente del Ruggito, il
  mouse libero al bordo della finestra con due monitor; Forza 4 vero sul tavolo 3D visto da un'altra persona.

## Rimandato

- Analisi 5.6, **parte del server**: `f1-server.js`, `biliardo-server.js` e `golf-server.js` hanno lo stesso scheletro
  (Lobby, salvataggio, sveglia, attese). Da fare quando si tocca uno di quei giochi.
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
- F1 on paper!: salvare le mosse a blocchi sul server (analisi 11.8).
- Punti facoltativi dell'analisi ancora aperti: 4.4, 4.8, 4.11, 4.12, 7.6, 7.9, 7.10, 7.11, 7.13.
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
