# Stato dei lavori

Una pagina sola, da leggere all'inizio di ogni sessione e da aggiornare alla fine. Qui non si racconta cosa è stato
fatto (quello è nella storia dei commit): si scrive solo cosa serve per ripartire.

Aggiornato il 4 dicembre 2026.

## Versioni

- `main`: **1.0.89** (4 dicembre): **Zona online di nuovo giocabile** (si fermava su «Carico…» dalla 1.0.74) e il
  resto dell'analisi di Fable (15.6, 15.8, 15.9: `app.js` diviso ancora, suoni brevi e pezzi della Zona in comune,
  timbri dappertutto, prove nuove). Provata dal proprietario su staging. Portata con l'albero intero di staging.
  `staging` alla 1.0.89, uguale a `main`.
- **Pubblicazione della 1.0.88 (4 dicembre):** il primo push su `main` (`a46953c`) non è stato pubblicato: su GitHub
  falliva `tests/imports.test.mjs` e Cloudflare ha annullato. Causa: nella prova la regola per gli indirizzi che
  cominciano con «/» prendeva anche i file di partenza, che su Linux hanno il percorso che comincia con «/» (su
  Windows con «C:\», e passava). Corretta la prova (salta i file di partenza) e ricaricato (`53d0005`): **prove verdi
  su GitHub in tutti i passi e app vera alla 1.0.88** (`/api/health`, 4 dicembre). Da ricordare: le prove nuove non
  girano su GitHub finché non si carica su `main`, perché su staging l'azione «Test» non parte; se un passo fallisce
  solo lì, il nome del file si legge nel log del passo su GitHub (serve l'accesso, lo guarda il proprietario).
- 1.0.88: **pulizia e ordine del codice** (Area 14 di Fable: server in `server/`, Lobby 3D, `app.js`,
  scena di F1 e Simulator divisi in file piccoli, codice morto tolto, moduli precaricati all'avvio), correzioni della
  verifica di Fable (Area 15) e **radio del bancone uguale dappertutto** in Lobby 3D e Lunapark, con un volume solo
  (`docs/radio.md`). Provata in due dal proprietario su staging. Portata con l'albero intero di staging.
- 1.0.87: Birzebugia, resto dell'analisi di Fable: si gira a passi (azione nuova `gira`), rispetta chi è
  seduto e gira attorno a chi è in piedi, mai sui flipper, apre la tenda del cinema, cammina più piano, salti giusti,
  fusa solo quando le piace, modello più leggero (1,18 MB). Provata in due dal proprietario su staging.
- 1.0.86: Birzebugia corretta dall'analisi di Fable (`docs/gatto.md`): girata giusta per tutti, niente
  teletrasporti dopo un salto, strade a piedi pulite (mai dentro i mobili o a mezz'aria), carezze anche da seduti,
  scende da flipper e balilla quando si gioca, mappa anche sugli iPhone vecchi, e **la guida la sceglie il server**
  (resta a chi ce l'ha, passa con l'ultimo stato). Provata in due dal proprietario su staging.
- 1.0.85: **Esc per scendere da giostre e giochi** della Lobby 3D e del Lunapark (`docs/lunapark.md`,
  `docs/balilla.md`): agli autoscontri si scende a piedi e la macchinina resta tua fino a fine giro. Provata in due dal
  proprietario su staging.
- 1.0.84: corretta Birzebugia ferma con la testa che girava su se stessa (guasto della 1.0.83).
- 1.0.83: Birzebugia più gatta (`docs/gatto.md`): compare in un posto a caso, saluta sempre chi si
  collega, gioca e corre; si chiama (tasto 🐈, C), si stufa delle carezze, va accanto o in braccio a chi è seduto,
  guarda ciò che si muove, agguati, unghie, pasta, si lava, sbadiglia, coda e orecchie che parlano. Portata su
  richiesta del proprietario prima delle prove in due nell'app di prova e dei controlli a mano.
- 1.0.82: **Birzebugia, la gatta del club** (`docs/gatto.md`): gira in tutte le sale, salta sui mobili,
  dorme a palla al cinema, saluta chi arriva, ti segue 2 minuti dopo una carezza; un telefono fa da guida. Portata su
  richiesta del proprietario prima delle prove in due nell'app di prova e dei controlli a mano.
- 1.0.81: **suoni del Lunapark rifatti da zero** (tolti i suoni sempre accesi e quelli che si ripetevano
  da soli, passi come la Lobby, motore unico con i volumi tarati dal proprietario, montagne russe solo con qualcuno
  sopra) e **la radio del bancone anche nel parco**, col volume in basso a destra; provati dal proprietario su staging.
- 1.0.80: tutte le correzioni dell'**area 13 dell'analisi Fable** (balilla con un gettone a partita e
  niente premi, premi del parco che arrivano, Pong, flipper, Zona, Moto Trial, movimenti più leggeri), dopo le prove
  del proprietario su staging.
- 1.0.79: tutte le correzioni dell'**area 12 dell'analisi Fable** (soldi e gettoni, premi, porte,
  Lunapark, slot al 95%, balilla, Moto Trial, Zona), dopo le prove in due del proprietario su staging.
- 1.0.78: la **sala della sicurezza** (stanza segreta vuota con la porta invisibile, tasto solo
  all'admin), portata su richiesta del proprietario dopo le sue prove su staging. 1.0.77: niente più vento nel
  Lunapark (tolti il brusio della gente e il vento in faccia sulle montagne russe).
- 1.0.76: tutto quello che era su staging, su richiesta del proprietario prima dei controlli a mano: il
  **Lunapark** (porta col pulsante nella sala giochi, parco di sera con ruota, calcinculo, montagne russe e
  autoscontri usabili, chioschi a 1 BTN, giochi a premio a 1 gettone, suoni e mixer), le **slot machine**, i
  **cabinati nuovi** della sala giochi e i **premi in gettoni** per tutti i giochi. Da provare nell'app vera (anche in
  due) e i controlli a mano di `docs/controlli-prima-del-rilascio.md`.
- 1.0.75: Binottocoin e macchinetta cambia-gettoni sul mobile della radio, 50 BTN a testa, cibo a 1 BTN,
  1 gettone a partita ai giochi della sala giochi, flipper, biliardo, balilla e Zona, 1 BTN a chi vince o batte il
  record, Lega Giochi per la sala tavoli, «INSERT COIN» su cabinati e flipper. Portata su richiesta del proprietario
  prima delle prove nell'app di prova e dei controlli a mano. 1.0.74: macchinetta degli hot dog, carrello dei popcorn,
  uscire mentre le macchinette preparano, Zona Operativa più vera (1.0.73: in Zona Operativa si corre tenendo Maiusc;
  1.0.72: Zona Operativa, F1 on paper! con i bot, Forza 4 vero sul tavolo 3D; 1.0.71: macchinetta caffè e snack).

## In corso

**Resto dell'analisi di Fable (4 dicembre, chiuso: su `main` nella 1.0.89).** Si è fatto quello che Fable aveva lasciato a dopo il rilascio
(`docs/analisi-fable.md`, proposte 15.6, 15.8, 15.9). **Fatti tutti: 15.6, 15.8, 15.9 A, B, C e D**, su staging nel
commit `8a3a0a7`. **Provato su staging dal proprietario («funziona») e portato su `main` come 1.0.89** (commit
`b513608`, albero intero di staging, tutti gli 8 passi, caricato il 4 dicembre); staging alla 1.0.89, `branch-diff`:
nessuna differenza. App vera alla 1.0.89 (`/api/health`). **Controlli a mano di
`docs/controlli-prima-del-rilascio.md` fatti dal proprietario nell'app vera (4 dicembre): tutto a posto.** Lavoro
chiuso, niente in corso.

- **Guasto della Zona online (trovato il 4 dicembre, corretto nella 1.0.89):** dalla 1.0.74 la partita online della
  Zona si fermava nel caricamento («Carico…» per sempre): in `public/zona/online.js` `resetGuns()` leggeva
  `serverSlot1` prima della riga che lo crea. Riga spostata.
- **15.9 D fatta (4 dicembre, sera, con l'ok del proprietario):** `public/suoni-brevi.js` (`blip`) al posto delle
  funzioni `tone` di 13 file (Biliardo, Ruggine 89, Zona, flipper, persone, sala giochi e slot della Lobby 3D, anelli,
  autoscontri, calcinculo, pugno, tiro e passi del Lunapark), ognuna con i suoi parametri: **il suono dovrebbe restare
  uguale**, ma va riascoltato (spari della Zona, flipper, slot, giochi del parco). Acquedotto, F1 e monete restano
  com'erano (inviluppi diversi). `public/zona/comune.js` con i pezzi uguali di `zona.js` e `online.js`. Prova nuova
  `tests/suoni-brevi.test.mjs`. Impronta uguale; anteprima: poligono (sparo con suono, bersaglio colpito), Zona
  online, Lunapark, tutti senza errori. Dettagli in `docs/pulizia-codice.md`.

- **15.9 C fatta (4 dicembre, sera):** da `app.js` sono usciti tre file. `public/sessione.js` (accesso con Telegram,
  token, `request`, `api`, rinnovo del token), `public/club-3d.js` (preparazione della Lobby 3D anche durante lo
  splash, apertura, riapertura da sola, tasto «Lobby 3D», chiave 2D/3D; in `app.js` resta solo `lobby3dOptions`, cosa
  collega la 3D al resto), `public/orologio-server.js` (ora del server per il Lunapark, prima dentro
  `lunapark-ponte.js`). Unica differenza voluta: se la 3D si costruisce due volte insieme ne nasce una sola. Prove
  nuove `tests/sessione.test.mjs` e `tests/orologio-server.test.mjs`; `tests/ui-scopa.test.mjs` lascia fuori dal suo
  pacchetto la Lobby 3D (ora caricata da `club-3d.js`, prima dal corpo di `app.js`). **Impronta uguale**; anteprima
  `/_prova-app.html`: accesso, richieste, Lobby 3D, passaggio alla classica e ritorno, nessun errore, nessun modulo
  doppio o senza timbro. **Passati tutti gli 8 passi** dopo A, B e C (`npm test`: 69 file). Da provare in due su
  staging (accesso, Lobby 3D che si riapre uscendo da un gioco, Zona e Lunapark andata e ritorno).

- **Fatto e provato (prove leggere):**
  - **15.6:** `scripts/stacca-pezzo.mjs` si ferma su `return` e su un altro «kit» nel pezzo e avvisa per le
    `function` restituite; `scripts/metti-in-comune.mjs` confronta per parole (e crea la cartella del file comune,
    difetto trovato dalla prova). Prove nuove `tests/stacca-pezzo.test.mjs`, `tests/metti-in-comune.test.mjs`.
  - **15.8:** prova nuova `tests/risorse.test.mjs` (ogni modello, immagine, suono citato per intero esiste, con le
    maiuscole giuste).
  - **15.9 A, timbri:** i 16 file importati solo senza `?v=` (9 all'avvio: `sound-pref.js`, `touch-device.js`,
    `safe-area.js`, `page-version.js`, Scopa e carte…) ora hanno il timbro in tutti i 50 punti dove sono importati;
    `tests/imports.test.mjs` ora fallisce se un file di `public/` è importato senza timbro. Nell'anteprima
    (`/_prova-app.html`): 142 moduli, nessuno doppio, nessuno senza timbro, Lobby 3D aperta, nessun errore.
  - **15.9 B, urti:** il conto degli urti è in `public/lobby3d/urti.js` (`collideBoxes`); in `lobby3d.js` `collide`
    resta una `function` che lo chiama (i pezzi la ricevono prima di quella riga). Prova nuova
    `tests/lobby3d-urti.test.mjs` con i 95 ostacoli veri dell'impronta (4 porte, 4 muri, 33.000 camminate).
  - Passati dopo A: `format:check`, `npm test` (66 file), `test:ui`, `test:simulator`, `test:access`. Dopo B:
    `release:check`, `format:check` e le prove dei pezzi e degli urti.
- **Fatto:** prova su staging (in due per C, riascoltare i suoni per D, Zona online
  giocando), e solo dopo `main` come 1.0.89. Il diario è in `docs/pulizia-codice.md` (in fondo).
- Strumenti usa e getta di questa sessione (fuori dal repo, possono sparire): quelli che hanno messo i timbri e
  contato i file senza timbro. Non servono per ripartire: la prova degli import dice da sola cosa manca.

**Pulizia e ordine del codice (Area 14 di Fable)** (3 dicembre, su staging, commit da `2c7d128` a `ec263ca`, tutti su
GitHub): tutte le tappe 14.1-14.29 fatte, diario completo in `docs/pulizia-codice.md`. Server in `server/`, worker,
Lobby 3D, `app.js`, scena di F1 e Simulator divisi in file piccoli, codice morto tolto, precaricamento dei moduli.
Guasto trovato dal proprietario e corretto (`ea0467b`): splash fermo al 99% con un film acceso al cinema. Su `main`
nella 1.0.88.

**Verifica di Fable (Area 15) e radio del bancone** (3 dicembre, su staging, commit `a34e10d`, su GitHub): analisi copiata in
`docs/analisi-fable.md` («Area 15»): nessun guasto nuovo, dieci punti piccoli (V1-V10). Scelte del proprietario: il
precaricamento **resta com'è** (15.1 non si fa); pagine di prova **in git** fuori da `public/`; su `main` si porta
**l'albero intero di staging** in un colpo (piano in `docs/pulizia-codice.md`, «Staging e main»). Fatte: 15.3 (prova
nuova `tests/incollatura-pezzi.test.mjs`), 15.4 (piano di rilascio, `branch-diff` trova il git da solo), 15.5 (riga
della bacheca in `lobby3d.js`), 15.7 (cartella `anteprima/` con le due pagine di prova e il confronto dell'impronta).
**Radio del bancone** (richiesta del proprietario): una sola per Lobby 3D e Lunapark, **uguale dappertutto tranne al
cinema**, **un volume solo** (`docs/radio.md`). Impronta uguale, `npm test` (63 file), `release:check` e
`format:check` passati. **Radio provata dal proprietario su staging: funziona.** **Prove in due della pulizia del
codice fatte dal proprietario su staging (3 dicembre): funziona tutto.** Portato su `main` come **1.0.88**, con
l'albero intero di staging e tutti gli 8 passi. **Labyrinth (15.2), scelta del proprietario:** rilasciato **senza**
guardare il backup; se in Archivio compaiono righe «Partita N · Checkmate!» che non si aprono, sono vecchie
spedizioni e si tolgono con una correzione piccola (`server/lobby/lobby-hub.js`). **Da fare:** i controlli a mano di
`docs/controlli-prima-del-rilascio.md` nell'app vera (li fa il proprietario), con un'occhiata all'Archivio. Più
avanti: 15.6, 15.8, 15.9. In `public/` restano, solo su questo computer, le vecchie copie di `_prova-lobby.html` e
`_prova-app.html`: l'anteprima usa quelle di `anteprima/`, le vecchie si possono cancellare.

**Birzebugia, resto dell'analisi di Fable** (3 dicembre, commit `c9ef612` su staging, **provato in due dal
proprietario: funziona tutto**; portato su `main` come 1.0.87). Fatti: G7 (scelte del
proprietario: non sale sui posti occupati e scende se qualcuno ci si siede, gira attorno a chi è in piedi, mai sui
flipper né nel vano della porta del Lunapark, la tenda del cinema si apre per lei), G9 (salti al massimo 90 cm veri,
niente schienali a metà strada, durata secondo la lunghezza), G10 (zampata e stiracchiata intere), G11 (strada in
1,7 ms invece di 5), G14 (saluta di nuovo chi torna dopo 2 minuti; non si sveglia per niente), G15 (fusa solo quando la
carezza le piace), G16 (contatori continui al cambio di guida), G17 (guarda la faccia da sopra i mobili), G18 (azione
nuova `gira` in `blender/birzebugia_blocchi.blend`, salvato), G19 (cammina a 0,32 m/s), G20 (modello 1,55 → 1,18 MB con
`scripts/snellisci-glb.mjs`, niente animazione quando è lontana in un'altra sala), G21 (documento e prove). Prove
leggere passate e anteprima («gira» parte, gatta che salta e cammina, nessun errore). Il `.glb` non ha il timbro
`?v=`: un telefono può tenere quello vecchio per un po' (senza «gira» la gatta gira come prima).

**Da qui riparte la prossima chat (3 dicembre).** Rilasci **1.0.85** (Esc), **1.0.86** (Birzebugia corretta) e **1.0.87** (resto della gatta) su
`main`, 8 passi delle prove passati in locale per tutte; `staging` allo stesso numero. Analisi di Fable sulla
gatta: tutti i 21 punti chiusi (G5 e G13 restano così per scelta del proprietario). Tutto su GitHub;
la Worker vera serve la 1.0.86 (controllato, `/api/health`). Da fare: i controlli a mano di
`docs/controlli-prima-del-rilascio.md` nell'app vera (li fa il proprietario). `blender/birzebugia.blend` e
`blender/textures/birzebugia_dettaglio_pelo.png` (vecchio Birzebugia realistico): **solo copia locale, mai su GitHub**
(scelta del proprietario, 3 dicembre); esclusi con `.git/info/exclude`, che vale solo in questa cartella. Regola: **parlare e pensare sempre in italiano** (in `CLAUDE.md`).

**Birzebugia, il gatto del proprietario in Blender** (1 dicembre, solo Blender, non ancora nell'app): file
`blender/birzebugia.blend`. Base: il modello «Cat named Maggie» di chambersu1996 (Sketchfab, licenza CC Attribution:
va citato l'autore), con scheletro, pelo a 10 strati e la posa scolpita «seduto che si lecca». Il primo gatto fatto a
mano (collezioni `Birzebugia`, `Birzebugia_punti`) è nascosto e superato. Fatto: manto grigio tigrato procedurale
(gruppo di nodi `Manto_Birzebugia`, legge la posizione a riposo `pos_riposo`, scelto guardando le 4 foto del
proprietario: strisce, fascia sulla schiena, «M» sulla fronte, righe sulle guance, mento bianco, naso rosa), occhi
verde-giallo più grandi del 12%, scheletro ricollegato (le ossa importate erano tutte staccate; ossa nuove
`coda_1`-`coda_4`). Azioni: `Birzebugia_camminata` (25 fotogrammi, quella di Maggie), `Birzebugia_si_lecca` (48),
`Birzebugia_seduto` (96: respiro, sguardo, punta della coda, un orecchio; viso a riposo, bocca chiusa). Dopo il
confronto con la foto 4: manto bruno-grigio caldo, muso crema, naso rosa-terracotta, occhi verde oliva, bavaglino
bianco, collana scura su gola e petto, testa più larga del 6% (12% era troppo), pelo 1,8 volte più lungo (circa
4 mm), luce ambiente nella scena. Poi (scelta del proprietario) **la foto 4 proiettata sul muso**: camera
`Camera_foto4` allineata a occhi e naso della foto, coordinate `foto4` e visibilità `foto4_vis` salvate sui vertici
nel fotogramma 1 del seduto (seguono le animazioni), foto usata su muso, naso e iridi; il resto resta procedurale.
Il pelo non copre più il tartufo (uscita `SenzaPelo` del gruppo). La vista «Rendered» è pesante: lavorare in Solid.
**Fermo qui (1 dicembre, scelta del proprietario).** La forma della testa non somiglia ancora alle foto: la
deformazione dei poligoni via codice (TPS dalla camera) l'ha peggiorata ed è stata annullata (il file è tornato alla
copia di prima). Strade rimaste: scultura a mano sopra la foto, oppure un modello generato dalla foto 4 con
Hunyuan3D-2 o TRELLIS su Hugging Face (gratis). Tripo: i crediti del sito non valgono per la chiave API e per
scaricare chiede l'abbonamento, quindi scartato. Il componente MCP for Blender ora è la 2.1, con la chiave Tripo
salvata e «Allow Remote Connections» spento. Strumenti di posa nel testo `posa_tools`
del file. Le texture di Maggie si leggono ancora da `Downloads\cat-named-maggie`: prima di un commit decidere se
metterle dentro il .blend (circa 40 MB, repo pubblico). Lezione: le pose fatte a mano via codice vengono male; si
parte da pose scolpite o animazioni fatte da un animatore. Restano: accucciato, testa e corpo che si piegano, salto,
arrampicata; poi l'esportazione per Binottoland.

**Birzebugia: testa che gira su se stessa** (2 dicembre, segnalata dal proprietario; corretta nella 1.0.84): nella 1.0.83
la funzione del gioco «gioca» si chiamava `play` come quella che fa partire le azioni e la copriva: nessuna azione
partiva, la gatta restava ferma e la rotazione dello sguardo si sommava a ogni fotogramma. Corretta (`gioca()`, e
la testa riparte ogni volta dalla posa dell'animazione). Provata nell'anteprima; su `main` nella 1.0.84, su richiesta del
proprietario senza la prova su staging.

**Birzebugia a blocchi, la gatta del club** (tutto in `docs/gatto.md`; su `main` nella 1.0.82). **In corso (2
dicembre, non in un commit):** dieci cose da gatta scelte dal proprietario. Fatte nel codice e provate
nell'anteprima: chiamarla (tasto «🐈 Chiama» e C), si stufa delle carezze, accanto o in braccio a chi è seduto, guarda
ciò che si muove, agguato; e in Blender le azioni nuove `pasta`, `unghie`, `lava_faccia`, `lava_dietro`,
`acquattata`, `sbadiglia`, `coda_felice`, `infastidita` (38 azioni, GLB 1,5 MB). Da provare in due nell'app di prova.
Prima, su staging (commit 6fff914): compare in un posto a caso (non più sempre al cinema, che resta la sua
preferita), va sempre a trovare chi si collega per farsi accarezzare, giornata più viva (gioca, corre). Provato
nell'anteprima (4 aperture: sala giochi, atrio, atrio, cinema; ogni volta è venuta a trovarmi e poi ha giocato).
Prima, nella 1.0.82: va in tutte le sale (cinema, tavoli, giochi, biliardo, atrio) con una mappa delle altezze misurata sulla
Lobby vera e strade con i salti (sedie, poltrone, tavoli, flipper, calcio balilla); dorme a palla sulle poltrone del
cinema (la sua sala preferita); va a presentarsi a chi arriva; dopo una carezza ti segue per 2 minuti; un telefono fa
da guida e la manda agli altri nella posa (`bbg`, `worker.js`). Provato nell'anteprima da soli (giornata, carezza e
inseguimento dal cinema all'atrio); da provare in due nell'app di prova. Prima (stessa giornata):
nello stile del personaggio, girava da sola nell'atrio, movimenti come azioni in Blender (`blender/birzebugia_blocchi.blend` → `models/birzebugia.glb`), codice in
`public/lobby3d/gatto.js`. Fatto con il proprietario passo passo: corpo in 3 pezzi, camminata col peso che si sposta
e zampe a tempo (non più «carrettino»), passaggi veri tra in piedi, seduto e sdraiato, pancia in su che si muove, mai
sotto il pavimento né dentro gli oggetti (mappa misurata sulla Lobby vera), pisolino sul divano senza toccare
braccioli e schienale, niente sfarfallio, carezze con reazioni diverse (pancia in su, fusa, si strofina, annusa, se
ne va e torna), non si colpisce né si prende, dorme in tanti modi a caso (accucciato, sul fianco disteso, a
mezzaluna, a pallina con la testa piegata). Contatore `cat` nella posa, lasciato passare da `worker.js`. Provato
nell'anteprima locale (300 blocchi di programma senza urti, reazioni, nessun errore). **Da provare** nell'app di prova
in due (stessa scena, carezza vista dall'amico) e da ascoltare fusa e miagolio. Il vecchio Birzebugia realistico
(`blender/birzebugia.blend`, sotto) resta fermo.

**Analisi Fable, area 12** (`docs/analisi-fable.md`: soldi, premi, porte, Lunapark): **tutta fatta e su `main` nella
1.0.79** (dettagli in `docs/gettoni.md`, `docs/lunapark.md`, `docs/slot.md`, `docs/zona-operativa.md`,
`docs/sala-sicurezza.md`). Prove in due nell'app di prova fatte dal proprietario. Controlli della
sezione 7 di `docs/controlli-prima-del-rilascio.md` fatti nell'app vera (1.0.79): tutto a posto. Decisioni del proprietario
(30 novembre): le vincite delle slot, jackpot compreso, **restano nel vassoio della slot**; la porta del Lunapark da
fuori si apre **solo col pulsante**; i gettoni in giro **vanno bene così** (slot al 95%, nessun tetto ai premi, si
guarda più avanti se i saldi salgono troppo). Premi del Simulator che non arrivano alla Lobby: rimandati.

**Analisi Fable, area 13** (verifica dell'area 12, `docs/analisi-fable.md`): **tutta fatta e su `main` nella 1.0.80**
(provata dal proprietario nell'app di prova, sezioni 8 e 9 di `docs/controlli-prima-del-rilascio.md`). Scelte del
proprietario: **balilla** con un gettone solo a partita, messo da chi si siede al tavolo vuoto, un altro gettone a
«di nuovo» per chi lo preme, **niente premi al balilla**; partita creata e mai partita: gettone speso; gettoniera
della Zona con già 3 ingressi: non prende il gettone. Tempi minimi scelti da Claude: Ruggine 89 30 s, Pong col
computer 20 s (da cambiare se il proprietario vuole). Dettagli in `docs/gettoni.md`, `docs/balilla.md`,
`docs/moto-trial.md`, `docs/zona-operativa.md`. **Non fatto:** prova nel server vero della rivincita di Pong e del
collegamento senza gettoni; tempo minimo di Moto Trial in proporzione al circuito (13.7, contro i messaggi finti).
Controlli delle sezioni 8 e 9 di `docs/controlli-prima-del-rilascio.md` fatti nell'app vera (1.0.80): tutto a posto.

**Suoni del Lunapark** (piano in `docs/lunapark.md`, «Piano per sistemare i suoni», tappe 0-6): **tappa 0 fatta**
(misure con lo strumento locale `public/_prova-misura-suoni.js`: il compressore non comprime, il fondo è la musica);
poi, scelta del proprietario, **musica abbassata di 9 dB** (`MUSIC_GAIN` in `suoni.js`); poi **tappa 1 fatta**: motore
unico `public/lunapark/sorgenti.js` con la tabella di tutti i suoni, una legge sola, aria e spegnimento da lontano,
compressore tolto (volume generale tarato uguale a prima), prova `tests/lunapark-sorgenti.test.mjs`; poi **tappa 2
fatta**: volumi del proprietario per tutti i suoni nella tabella e volume generale alzato di 30 dB perché il parco
non diventasse muto (pagina di ascolto locale `public/_prova-ascolto-suoni.js`); poi tutto a metà (−6 dB) e motore
della ruota panoramica tolto. Poi **si riparte da zero** (decisione del proprietario): tolti tutti i suoni sempre
accesi e quelli che si ripetono da soli (mare, musica, gabbiani, musichette, ronzii, acqua, bersagli, cigolii),
montagne russe solo con qualcuno sopra, volume generale come la Lobby (passi e salto uguali), volumi della tabella
azzerati. Poi (1 dicembre) **tarati dal proprietario** tutti i 18 suoni con il pannello di ascolto («▶ suona /
■ ferma», ogni suono dal suo posto), volumi nella tabella; e **la radio del bancone suona anche nel Lunapark**,
diretta, col suo volume 📻 in basso a destra (dettagli in `docs/lunapark.md`). Su staging (commit baab90d),
**provato dal proprietario nell'app di prova: tutto a posto** (radio nel parco e ritorno al bancone, passi come la
Lobby, giostre ferme zitte, montagne russe solo con qualcuno sopra). Su `main` nella 1.0.81. Tutto non in un commit e da
riascoltare nell'app di prova; poi la tappa 3 (musica unica).

**Sala della sicurezza** (`docs/sala-sicurezza.md`): stanza segreta dietro la parete sud della sala giochi, dopo il
muretto di Binotto Simulator. Porta invisibile; il tasto «Apri porta segreta» lo vede solo l'admin (secret
`SECURITY_ADMIN_ID` del Worker, aggiunto su tutti e due i Worker e provato dal proprietario); aperta la vedono tutti e si
entra, da dentro la chiude chiunque. Prima con mobili, monitor e telecamere (commit 830e270), poi **svuotata** su
richiesta del proprietario: restano solo stanza e porta. Provata dal proprietario su staging; su `main` nella 1.0.78.

**Binottocoin e macchinetta cambia-gettoni** (`docs/gettoni.md`), nella 1.0.75: modello (`blender/gettoni.blend` →
`models/gettoni.glb`, cromata e arancio da sala giochi, sul mobile della radio a sinistra della radio; moneta BTN col
pagliaccio in rilievo e la B con tre aste). Saldo sul server (`club-wallet.js`): 50 BTN a testa, cambio 1 · 5 · 10
BTN (5 gettoni per BTN), cibo a 1 BTN (popcorn e cola insieme 2), suoni delle monete, «INSERT COIN» su cabinati e
flipper; 1 gettone a partita (cabinati, flipper, biliardo, balilla, Zona a ogni entrata), 1 BTN a chi vince o batte
il record personale, Lega Giochi a 1 BTN a settimana per la sala tavoli, cinema gratis. Da provare nell'app con due
persone; premi ancora da collegare per Pong online, Moto Trial, Zona, Giulio e Binotto Simulator (elenco in
`docs/gettoni.md`).

**Slot machine della sala giochi** (`docs/slot.md`), caricate su `staging` (commit 9dc69ab): tre Las Vegas classiche
rossa, oro e nera (`blender/slot.blend` → `models/slot.glb`, rulli con ingranaggi in vista) contro la parete
«ARCADE». Puntata 1 · 2 · 3 gettoni, vincite in gettoni, circa 110%, jackpot unico in BTN che cresce (5 BTN + 1 ogni
25 gettoni, 1 su 3.000). Giro sul server (`wallet-slot`, `public/slot-rules.js`), rulli che vanno indietro e
partono sfasati, suoni sintetizzati (CC0 veri non trovati). Anche il **cambio indietro gettoni → BTN** alla
macchinetta (tasto «↔» sulla macchinetta, 5 gettoni = 1 BTN), stessa fessura e stessa bocca per BTN e gettoni, e
**vassoi**: quello che esce e le vincite restano nel vassoio, solo per te, finché non li prendi («Prendi», P). Tasti
della Lobby 3D larghi quanto le parole. Slot ingrandite del 25%. Volumi di radio, balilla e flipper solo quando ci sei
dentro (scegliendo la radio, giocando), non passandoci vicino. Provato nell'anteprima locale; da provare nell'app di
prova.

**Cabinati della sala giochi rifatti in Blender** (`docs/cabinati.md`), caricati su `staging` (commit 9dc69ab): elenco
giochi e posti e scelte del proprietario (un cabinato per gioco, anni '80 laccati neri col bordo luminoso, schermo a
tubo dietro un vetro, 1 posto, Pong a 2 posti grande come il singolo, 4 posti largo 1,5 m per Moto Trial, F1 e Golf,
muretto dei box per Binotto Simulator, niente sgabelli, posti come oggi). Modelli approvati: `blender/cabinati.blend`
→ `models/cabinati.glb`. Messi nella Lobby 3D su richiesta del proprietario: file dall'angolo verso l'atrio, 25 cm tra
uno e l'altro, a sud prima i giochi da 1 poi Pong e il muretto, cabinati, flipper e slot tutti a 10 cm dal muro e, sulla parete dell'ARCADE, 10 cm anche dall'angolo e tra flipper e
slot (ora più verso l'angolo), disegni a tema per ogni gioco (`public/lobby3d/cabinet-art.js`; il codice dei cabinati sta in `cabinets.js`, fuori da `lobby3d.js`), luci più basse, joystick non accesi.
Provato nell'anteprima locale; da provare nell'app (Pong sul monitor, persone alle pulsantiere, telefono). **Premi in gettoni** (scelta del
proprietario): ogni vittoria o record battuto vale 5 gettoni, che cadono nel vassoio della macchinetta del cambio, solo
per chi vince (tutti i giochi, anche tavoli e flipper); in BTN solo il jackpot delle slot. Su staging (commit 711f684), da provare nell'app.
Poi (non in un commit) i premi agli ultimi giochi, scelte del proprietario in `docs/gettoni.md`: Pong online al
vincitore, Zona alla squadra che vince, Moto Trial in multiplayer a chi ha più punti dopo il 10° circuito (punti in
ordine d'arrivo, nuovi anche nel gioco), Binotto Simulator a ogni gara vinta e ai campioni piloti e costruttori,
Giulio Simulator niente. E il riquadro della **Lega Giochi** che compare appena entri nella sala tavoli. Provati
con prove locali e nell'anteprima (riquadro); da provare su staging.

**Lunapark e porta della Zona col gettone** (`docs/lunapark.md`, tutte le scelte e i pezzi): in Blender
(`blender/lunapark.blend`, texture in `blender/textures/`) fatti e approvati passo passo dal proprietario: ruota
panoramica (cabine di vetro fuori dal cerchio, cavalletto ad A, LED), montagne russe con il giro della morte e il
percorso per il treno, autoscontri (macchinine rifatte sulle foto), calcinculo (seggiolini, catene, coda), lungomare
di legno, spiaggia con gli ombrelloni, mare, arco LUNAPARK, viali curvi con la piazza e la fontana, palme, pini,
oleandri ed erba con le texture, bandiere, chioschi del cibo e giochi a premio (pugno forte rifatto sul disegno del
proprietario), città di mare attorno e vialetto dalla Lobby. Gettoniera della Zona in `blender/gettoniera_zona.blend`,
Gettoniera da luna park (rosso e oro, cupola, LED a pixel, `blender/gettoniera_lunapark.blend`) approvata e messa
alle quattro attrazioni del Lunapark. **Non in un commit, nella Lobby 3D:** (1) la **porta della Zona si apre solo col
gettone** nella gettoniera **sulla porta blindata**, uguale alla porta delle monete dei cabinati
(`blender/gettoniera_zona.blend`, correzione del proprietario); gli amici vedono e passano con te, da dentro si apre da
sola; (2) **porta del Lunapark** a destra della Zona: vetri scorrevoli con i LED, insegna LUNAPARK a LED, placca col
pulsante (gratis), dietro un vialetto all'aperto di sera. Su staging (commit e394e94), da provare in due.
**Lunapark, pulizia del modello** (non in un commit, `blender/lunapark.blend`, i due GLB, `ruota.js`): vialetti a
griglia pulita con gli angoli arrotondati, vertici doppi, facce degeneri e normali sistemati in tutti gli oggetti,
ingresso della ruota in linea con la ringhiera; insegne degli hotel rifatte dal testo di Blender, senza copia
«lontana» (`blender/esporta_lunapark.py`), lettere pulite; tolte tutte le superfici doppie a pochi cm che facevano
strisce e macchie (strade e marciapiede della città, fasce del piazzale, pedana dei seggiolini, pista degli
autoscontri, pavimento della stazione, prato sotto vialetti, lungomare e base della ruota, strisce nascoste nel
vialetto), sabbia che scende sotto il mare alla riva, spigoli vivi oltre 30° sulle facce larghe. Ingresso dalla città abbellito (aiuole fiorite con palme al posto delle
siepi, palme agli angoli del piazzale, niente fasce a righe, bordi fino al marciapiede, motivi di GIMP per terra e
bordo; scelte consigliate da Claude, da confermare); lampioni della città tolti dalla strada e messi a terra. Porta del Lunapark nella Lobby: in fondo al vialetto il render
dell'ingresso del parco al posto della siepe, stipite senza grana a puntini (`lunapark-door.js`). Giro dei seggiolini dimezzato: 90 s di corsa invece di 180
(`rides.js`, `calcinculo.js`). Nel parco le regole del personaggio della Lobby (corsa, salto, abbassarsi, vista dagli
occhi, passi; `main.js`, `worker.js`); tolto lo sfarfallio dei marciapiedi visti dall'alto (terra di `scenery.js` era 1 cm
sopra il marciapiede). Lobby, sala giochi: stipiti della Zona e del Lunapark senza puntini (i pezzi di muro finiscono 2 cm prima del vano e i
fianchi dei muri hanno un colore unito, `lobby3d.js`). Parco: il mare si sente pieno su spiaggia e lungomare (entro
30 m dall'acqua) e cala in fretta verso l'interno (`suoni.js`). Luci del parco accese davvero (`luci.js`: pozze di luce, aloni, 6 luci vere vicine) e sole più basso; giochi di luce
sulle giostre (6 programmi a rotazione, aloni sui LED, `rides.js`). Palazzi della
prima fila con facciate vere verso il parco (balconi, persiane, finestre aperte, stanze accese e
spente; `blender/palazzi_facciate.py`), nomi sui tabelloni delle attrazioni (`blender/insegne_attrazioni.py`), mare
più basso; materiali controllati: emettono luce solo le luci vere. **Autoscontri nel gioco** (tappa 5, `public/lunapark/autoscontri.js`, `main.js`, `worker.js`): gettone, cancelletti,
guida con la fisica dello studio un po' più veloce, urti, punti, classifica e premio, suoni ed effetti. Provati
nell'anteprima da soli e con un amico finto; da provare in due nell'app. Studio in `blender/autoscontri_studio.py`. Suoni del parco (CC0 da OpenGameArt, `public/lunapark/suoni/`, `suoni.js`): mare
sulla riva, vento, gabbiani sopra il mare, ognuno alla sua sorgente; la canzoncina tolta, al suo posto tre musiche CC0 a rotazione con pause, basse, dalle giostre
(da ascoltare); mancano catena
delle montagne russe, ruota, autoscontri e gente. Provato
nell'anteprima; da guardare in Blender.
**Lunapark, ritocchi del 29 novembre sera** (non in un commit; `docs/lunapark.md`): aiuole dell'ingresso con texture
CC0 di Poly Haven (pacciame e granito) al posto dei motivi di GIMP; vialetto che finisce sulla linea dell'arco e
vialetti dritti fino ai cancelletti di calcinculo e autoscontri; autoscontri al doppio della velocità, macchinine +30%
tutte sul lato dell'ingresso, volante che gira attorno al piantone, avviso «Giro in corso · si sale tra …»; mare molto
più basso; nel parco anche colpo, parata e testa che segue lo sguardo, vista da fuori che guarda in alto; tolta la
riga dei comandi. Prove leggere passate, parco caricato nell'anteprima senza errori; da provare giocando (guida più
veloce, colpi tra amici, vista in alto). Su staging (commit 0a80dc3). Dopo, non in un commit: **suoni delle montagne
russe** sintetici (rombo, catena, pinze, freni, barre; `montagne.js`), provati con un contesto audio finto e un treno
in corsa; da ascoltare. Tasto «Vista» spostato in basso a destra, sopra i tasti tondi (in alto lo coprivano i tasti
di Telegram). **Giostre vuote** (scelta del proprietario): calcinculo e autoscontri fermi senza nessuno, partono 15 s
dopo che sale il primo (`dep` nella posa); ruota e montagne russe girano sempre (il treno vuoto parte a orario fisso,
30 s in stazione). Provato nell'anteprima: calcinculo seduto da solo (parte dopo 15 s, si ferma al punto di partenza),
autoscontri (corrente dopo 15 s, giro di 3 minuti), treno vuoto che parte da solo; da provare in due.
**Lunapark, tappa 6: chioschi e giochi a premio** (`docs/lunapark.md`, «Nel gioco (tappa 6)»): quattro chioschi a
1 BTN (zucchero filato, gelato, crêpe e waffle, granita e bibita) e quattro giochi a 1 gettone (tiro a segno, pesca
delle paperelle, lancio degli anelli, pugno forte con 3 tiri). Autoscontri: macchinine libere che si muovono negli urti
con la quantità di moto esatta, accelerazione da motore elettrico. Arrivo nel parco tra le aiuole fiorite vicino
all'arco. Provati nell'anteprima uno per uno; da provare nell'app (pagamenti veri in BTN e gettoni, in due al tiro a
segno e agli autoscontri). Su staging (commit 788cd07). Dopo, non in un commit: **suoni della ruota panoramica**
(motore, ingranaggi, gomme, cigolio delle cabine, guide, cancelletti; `ruota.js`), provati con un contesto audio
finto; da ascoltare. Su staging (commit ef92871). Poi i **suoni del calcinculo** (motore, aria, catene, campanello,
freni, colpi; `calcinculo.js`), provati con un contesto audio finto; da ascoltare. Su staging (commit 58bc9e7). Poi
altri **suoni degli autoscontri** (rete, motori degli altri, stridio, urti tra gli altri; `autoscontri.js`), provati
con un contesto audio finto; da ascoltare. Su staging (commit 9213fd3). Poi altri **suoni delle montagne russe**
(campanello di stazione, ruote motrici, piloni, vento per chi è seduto; `montagne.js`), provati con un contesto audio
finto su una corsa intera; da ascoltare. Poi il **mixer del parco** (bus unico con compressore e limitatore, distanza
come nella realtà, livelli regolati su una registrazione vera) e il **brusio della gente**: misurato nell'anteprima, da
ascoltare nell'app. Su staging (commit e7744b1). Poi i **suoni attorno ai giochi a premio** (ambiente delle bancarelle,
musichette da imbonitore, gettone nella gettoniera, campana del premio; `bancarelle.js`), misurati e provati con un
contesto audio finto; da ascoltare. Poi, nella 1.0.77 (richiesta del proprietario: «togli il vento»): tolti il
**brusio della gente** (rumore filtrato che si sentiva come vento) e il **vento in faccia** sulle montagne russe
(`suoni.js`, `montagne.js`); resta il fruscio dell'aria del calcinculo. Da ascoltare nell'app.
**Lunapark, il corpo sulle giostre** (non in un commit, `public/lunapark/corpo.js`, `ruota.js`, `calcinculo.js`):
la vista segue la cabina e il seggiolino quando si inclinano, la testa sente le spinte. Provato nell'anteprima.
**Montagne russe, finale con l'elica** (disegno del proprietario): dopo il cavatappi seconda salita a catena fino a
20 m ed elica di 3 giri e mezzo nell'angolo a sud-est, pinze sull'ultimo tratto, arrivo dolce in stazione. Corsa di
75 s. Provato nell'anteprima.
**Lunapark, recinti, vialetti e panchine** (non in un commit, `blender/lunapark.blend` e i due GLB, `main.js`,
`blender/esporta_lunapark.py`): pavimento dei viali in un pezzo solo a griglia pulita, panchine nelle piazzole,
ringhiere come il lungomare attorno alle giostre (il bordo basso lungo i vialetti è stato tolto: il prato si cammina),
vialetto fino all'ingresso delle montagne russe, ringhiere che non si attraversano,
cancelletti del calcinculo più facili. Provato nell'anteprima; da guardare in Blender e nell'app
(`docs/lunapark.md`, «Recinti, vialetti e panchine»).
**Lunapark, tappa 4: montagne russe usabili** (non in un commit, `public/lunapark/montagne.js` e
`montagne-fisica.js`, `worker.js` per l'ora di partenza `dep`): gettone, banchina, 8 posti, partenza condivisa 15 s
dopo il primo, barre, fisica vera (energia, attrito, aria, catena, freni), testa che sente le forze, treno vuoto fermo
in stazione. Provato nell'anteprima; da provare nell'app in due. **Tracciato rifatto per forze vere**, con un secondo
giro della morte e un cavatappi (scelte del proprietario): massimo 4,1 g, corsa di 66 s (`docs/lunapark.md`,
«Montagne russe»; strumenti in `blender/montagne_*.mjs` e `blender/costruisci_montagne.py`).
**Lunapark, tappa 3: calcinculo usabile** (non in un commit, `public/lunapark/calcinculo.js`, palo della coda rifatto
in `blender/lunapark.blend`): gettone, seggiolino, giro con l'orologio, fisica vera dei seggiolini, slancio e spinta,
coda col premio (in due o più); vista a 360° da seduti, mouse agganciato alla vista (Esc). Provato nell'anteprima;
da provare nell'app (in due: spinte e premio).
**Lunapark, ritocchi** (su staging, commit 1e16845): mare fino all'orizzonte, montagne con i paesi, terra sotto tutto, vetro
delle cabine senza alone, sedili a guscio nelle cabine (`scenery.js`, `blender/lunapark.blend` riesportato).
**Lunapark, tappa 2: ruota panoramica usabile** (su staging, commit 951b9f9, `public/lunapark/ruota.js`): gettone, cancelletti,
pedana, cabina con 8 posti, alzarsi e camminare (la cabina dondola), vista dagli occhi o da fuori, a fine giro si scende
sulla pedana. Provata nell'anteprima; da provare nell'app (gettone vero, in due nella stessa cabina).
**Lunapark nel gioco, tappa 1** (su staging, commit a888dd5, `public/lunapark/`): in fondo al vialetto la Lobby si spegne e si
entra nel parco di sera; si cammina, le giostre girano da sole, luci e brezza, gli amici si vedono; «Esci» riaccende la
Lobby. Scelte del proprietario: tutte e quattro le giostre usabili (tappe 2-5), amici da subito, lontano semplice.
Provato nell'anteprima della pagina da sola; da provare nell'app (entrata e uscita, amici, telefono: 6 MB da
scaricare e quanto scalda). Scelte e tappe in `docs/lunapark.md` («Il Lunapark nel gioco»).
Regola del proprietario per il codice: **fisica accurata** e **brezza marina**. Niente ancora nel gioco: da fare
l'esportazione (alleggerita: oltre un milione di triangoli) e il codice (porte, vialetto, giostre, giochi).
Nel .blend restano il banco della macchinina e le foto di riferimento (fuori dal parco, da non esportare).

**Macchinetta caffè e snack della Lobby 3D** (`docs/macchinetta.md`): nella 1.0.71, nell'atrio a destra della
porta del cinema (grafite con linee arancio, suoni, prodotto in mano visto anche dagli altri). Da guardare nell'app,
anche con due giocatori.

**Macchinetta degli hot dog della Lobby 3D** (`docs/macchinetta.md`, «Macchinetta automatica degli hot dog»):
nella 1.0.74 (`blender/hotdog.blend` → `models/hotdog.glb`): inox street food, vetrina di vetro su tre lati e sopra,
braccio robot per le salse, griglia vegana a parte. Terza macchinetta sulla parete della sala giochi, tra la porta e l'applique; il carrello dei popcorn è
passato nell'angolo (parete della sala giochi, girato verso l'atrio) e la pianta al suo vecchio posto accanto al
divano. Nuove regole per tutte le macchinette: si può uscire mentre preparano (finiscono e tengono il prodotto finché
chi ha ordinato è nel club, chiunque lo può ritirare) e sul computer si mangia e si beve tutto con la F (prima la
mano destra, poi la cola). Tutti i passaggi animati
(circa 20 secondi), hot dog in mano in 4 morsi, una persona alla volta. Provato nell'anteprima locale; da provare in
due nell'app di prova.

**Sala cinema della Lobby 3D**, un passo per volta con l'ok del proprietario. Nella 1.0.70 (staging e main), da
guardare con un film vero nell'app: sala 2 m più lunga (parete dello schermo a z 20,55), tetto a 5,5 m dello stesso colore delle pareti,
ingresso in piano con la Lobby, poi una rampa continua (niente gradini) che scende di 60 cm fino alla prima fila,
tenda d'ingresso com'era (si apre da sola avvicinandosi; la prova di una tenda «viva» che si sposta come stoffa
è stata tolta su richiesta del proprietario), 5 file con due divanetti doppi per parte (4 posti a sinistra e 4 a destra della corsia centrale, 20 divanetti),
schermo 7 × 3,94 m col bordo basso a 1,3 m dal pavimento davanti; visuale che entra come nelle altre porte; luci di
sala basse. Cabina di proiezione incassata sopra l'ingresso (`blender/proiettore.blend` → `models/proiettore.glb`):
finestrella col vetro, proiettore digitale moderno inclinato verso il centro dello schermo; col film in proiezione
obiettivo e lucina accesi, fascio di luce largo quanto lo schermo, luci di sala ancora più basse; il fascio prende
colore e luminosità dal film e nell'obiettivo si vede il film in piccolo, specchiato (con YouTube il fascio tremola
da solo). Tende ai lati dello schermo fatte nel codice: velluto a pieghe dal pavimento al tetto, contro la parete dello
schermo. La sala è buia perché i suoi materiali sono più scuri (`CINEMA_DIM` 0,18, riflessi bassi, pelle opaca), non
perché si abbassa la luce di tutta la scena: è la luce scelta dal proprietario, uguale vista dalla Lobby e da dentro.
Applique del cinema di Blender (`blender/applique_cinema.blend` → `models/applique_cinema.glb`): 5 per parete tra i
pannelli, con un ventaglio di luce sopra e sotto. Locandina nell'atrio accanto alla porta del cinema: titolo di
quello che si proietta e, dopo 10 secondi di film continui sullo stesso canale, un fotogramma del video (con
YouTube la copertina, se si lascia leggere). Girandosi il film non compare più in un riquadro piccolo.
Le pagine di prova solo locali (`public/_prova-*`) restano fuori da git (`.gitignore`). Cinema spento: sullo schermo l'insegna «BINOTTOLAND
PLAYGROUND CINEMA» su sipario rosso con cornice déco dorata, ferma (`public/lobby3d/cinema-sign.js`; scelta del
proprietario tra quattro proposte, anche rispetto a una versione con le lampadine animate).

La sala tavoli della Lobby 3D è finita: ogni gioco ha i suoi pezzi veri sul tavolo (Forza 4, carte, Scarabeo,
Battaglia navale, Scacchi e Dama), come dati nei file `public/lobby3d/table-*.js` e `connectFour` in `lobby3d.js`,
così più avanti il tavolo potrà mostrare la partita vera. Sedie ai lati corti, ogni giocatore ha i suoi pezzi
davanti.

**Partita vera sui tavoli della Lobby 3D** (`docs/finiture-lobby.md`, voce «Partita vera sui tavoli»): fatto
Forza 4, su staging dopo il push. Scelte del proprietario: si vede la tua partita, se no quella con l'ultima mossa;
senza partite i pezzi in posizione iniziale; in diretta solo vicino alla sala; si parte da Forza 4 e si aggiunge un
gioco alla volta, dopo averlo guardato nell'app.

**Zona operativa** (`docs/finiture-lobby.md`, voce «Zona operativa»): porta blindata nella sala giochi accanto al
quadro, tunnel di cemento, in fondo la Lobby 3D si spegne davvero e parte il gioco (per ora un segnaposto). Scelte
del proprietario: porta blindata industriale, tunnel di cemento, insegna «ZONA OPERATIVA», spegnimento vero (al
ritorno la Lobby si ricarica in qualche secondo). Il gioco, **Zona Operativa**, è progettato in
`docs/zona-operativa.md` (scelte del proprietario e 4 tappe: poligono di tiro, uno contro uno online, fino a 8 con
squadre Rossa/Blu e bot, rifiniture). Fatti in Blender, guidati passo passo dal
proprietario: mappa del deserto (`zona_deserto.blend`, con i punti di armi, casse mediche, rinascite e partenze),
soldati Rossi e Blu con 8 animazioni (`zona_soldato.blend`), 5 armi più coltello, braccia in prima persona e cassa
medica (`zona_armi.blend`), poligono di tiro con le sagome (`zona_poligono.blend`). Regole delle armi decise.
Tappa 1 scritta (`public/zona/`, poligono di tiro da soli con le 5 armi e il coltello): provata
nell'anteprima locale (si cammina, si prende un'arma al bancone, il colpo in testa abbatte la sagoma), da provare
nell'app vera. Tappa 2 scritta (commit su staging, non caricato): «Gioca online» nel menù porta alla partita sul deserto,
Tutti contro tutti, una partita sola per il circolo (`zona-server.js`, `public/zona-link.js`, `public/zona/net.js`,
`online.js`; mappa e soldati esportati da Blender, urti generati da `scripts/zona-deserto-urti.py`). Provata con le
prove automatiche (server e previsione contro il server) e nell'anteprima con messaggi finti (mappa, soldato,
classifica, eliminazione); il server vero si prova solo su staging. Dopo il commit, non ancora in un commit: anche
il poligono è condiviso (ci si vede, niente fuoco amico, sagome di ognuno), poi caricato. Poi, caricati su staging il 28 novembre:
sfarfallio corretto nei modelli (deserto e poligono), cielo, ombre e spigoli arrotondati sul deserto, scala della
torre che sale fino alla terrazza. E ancora: tappa 3 (sempre a squadre Rossa
contro Blu, 4 contro 4, bot «medi» nei posti vuoti, squadra scelta all'inizio), mani con le dita, arma dei soldati
lungo le due mani, mira con il tasto destro per tutte le armi camminando. Tutto provato con le prove automatiche e
nell'anteprima con messaggi finti; i bot veri si vedono solo su staging. Tutto portato su `main` nella 1.0.72, su
richiesta del proprietario, prima della prova nell'app.

**F1 on paper! con i bot** (`docs/f1-on-paper.md`, voce «Bot»): in tutti e tre i modi si scelgono «Piloti» e «Bot»,
al massimo 8 auto in tutto: «Contro l'IA» tu più da 1 a 7 bot, «Stesso telefono» piloti a turno più bot che muovono da
soli, online persone più bot (cambiabili in sala d'attesa da chi crea). Scelte del proprietario: posti liberi vuoti al
via, bravi come l'IA di oggi; nomi «Bot 1, Bot 2…». Tutto su staging e su `main` (1.0.72). Ultimo passo: online si parte sempre da 0 bot (prima un
bot salvato poteva prendersi l'unico posto libero, e all'altro non restava posto), e «Gioca» / il cabinet porta nella
gara online aperta (la tua, o una che aspetta piloti) invece di aprire una gara nuova.

## Da provare

- Lobby 3D, carrello dei popcorn e della Binotto Cola (nella 1.0.74; `docs/macchinetta.md`): nell'atrio a
  sinistra della porta del cinema; popcorn che scoppiano, cartoccio in mano (6 manciate), cola in mano o nel
  portabicchiere del divanetto al cinema. Nuova regola per tutte le macchinette: una persona alla volta e gli altri
  vedono quello che fa (`club-machines.js`). Provato nell'anteprima locale con amici finti; da provare in due
  nell'app di prova (anche il telefono: il modello pesa circa 1 MB e i chicchi che scoppiano sono 48 pezzi).

- Lobby 3D tra amici (nella 1.0.74): il salto ora si vede anche dagli altri (contatore `jump` nella posa, come i
  colpi; il server lo lascia passare, `worker.js`; chi guarda fa lo stesso salto, `peerJump`). Abbassarsi, parata e
  colpi arrivavano già: controllati con la prova `test:multiplayer-runtime`. Da provare in due nell'app.
- Zona Operativa (nella 1.0.74): bot un po' più facili e arma principale a rotazione a ogni rinascita
  (Calabrone → Tuono → Ruggito → Falco). Da provare giocando.

- Zona Operativa al computer: ora si cammina e si corre tenendo Maiusc (prima era il contrario). Nella 1.0.73.
  Dopo, nella 1.0.74: camminata alla velocità della corsa di prima (5,2 m/s), corsa più
  veloce (7 m/s), sul telefono si corre con la levetta in fondo, saltando si sale su pietre, casse e ostacoli bassi
  (fino a circa 1,4 m). Da provare nell'app: velocità giuste? il salto sulle pietre riesce bene?
- Zona Operativa, arma in mano (nella 1.0.74): senza mirare la canna punta al mirino, mirando l'arma si
  raddrizza e la tacca sta al centro. Vista nell'anteprima solo con la pistola: guardare anche le altre armi.
- Zona Operativa, mappa e ambiente: scelte del proprietario in `docs/zona-operativa.md` (Tappa 4, «Mappa e ambiente
  più belli»). Mappa in Blender (nella 1.0.74, approvata passo passo dal proprietario): ripari nuovi, vita del
  borgo, trame con rilievo su tutto, case e torri meno da prefabbricato, terremoto (56 case su 84 mezze crollate),
  rocce arrotondate, sabbia ai muri, ai massi e dune al muro di cinta; GLB compresso con Draco (7,8 MB, lettore in
  `public/vendor/three/addons/`), urti rigenerati, prove della mappa passate. Piante e acqua fatte (non in un
  commit): due oasi uguali col pozzo, palme, cespugli, fichi d'India, erba secca; GLB 8,2 MB, circa 750.000
  triangoli. Da fare: provarla sul telefono (scalda? scatta? quanto ci mette a caricare); se scatta, togliere
  l'ombra a erba e cespugli o diradarli. Restano i dettagli sui muri (scritte, manifesti, tende alle porte).
- Zona Operativa, mirare (nella 1.0.74): tacche di mira vere su Baretta (tre puntini), Calabrone (diottra e palo)
  e Tuono (perline), lente ×2 per il Ruggito. Nell'anteprima provata la Baretta mirando (lama al centro della
  tacca); da provare giocando Calabrone, Tuono e la lente del Ruggito, anche sul telefono.
- Zona Operativa, mirare (nella 1.0.74): Ruggito con la lente ×1,5 dentro il mirino (prima lente ×2 a schermo
  nero, scartata); mirando a fondo l'arma sta ferma (il Calabrone «un po' storto»: i numeri dicono che da fermo è
  dritto e centrato, ondeggiava muovendo la vista). Da provare giocando.
- Zona Operativa, richieste del proprietario per il codice (28 novembre, da fare quando si lavora sul codice): **più armi
  a terra** (più punti di raccolta: i punti stanno nella mappa, raccolta `punti`), **si deve capire da dove arriva uno
  sparo** (segno a schermo e/o suono che viene dalla sua direzione), **audio migliore** («fa pena»).

- F1 on paper! con i bot: «Contro l'IA» con 7 bot sul telefono (il telefono regge? i bot ci mettono troppo a
  pensare?); «Stesso telefono» con 2-3 piloti e qualche bot; online su staging la sala d'attesa con i tasti dei bot,
  l'avviso nella campanella e una gara con un bot; in due, uno crea la gara e l'altro entra dal cabinet.

- Zona Operativa, poligono di tiro, nel computer e nel telefono: muoversi, prendere le armi al bancone, sparare,
  ricaricare, mirino del Falco, sfida di 60 secondi, suoni, Esci. Guardare se le braccia e le armi stanno bene in
  vista e se il telefono regge.

- Zona Operativa col mouse libero (l'amico con due monitor): portando il mouse al bordo della finestra la vista
  deve continuare a girare, a 360°.

- Zona Operativa a squadre con i bot, anche da soli: scelta della squadra, i bot che girano e sparano (troppo
  bravi o troppo scarsi?), punteggio delle squadre, mani e mira con il tasto destro.

- Zona Operativa online, in due su staging (meglio telefono contro computer): «Gioca online», ci si vede e ci si
  spara, salute, eliminazioni, rinascita dopo 3 s, armi a terra che spariscono e tornano dopo 20 s, casse mediche,
  classifica con Tab e a fine partita (5 minuti). Guardare se il movimento degli altri è liscio, se i colpi «dove si
  vedeva» contano, se la scala della torre centrale si sale, e come stanno le armi in mano ai soldati. Nel poligono,
  in due: ci si vede, si sentono gli spari dell'altro, i colpi lo attraversano.

- Zona operativa nell'app vera, sul telefono: entrare, arrivare in fondo, uscire con «Esci» e ritrovarsi nel
  corridoio. Guardare che la Lobby torni normale (luci, radio, persone) e che il telefono non scaldi.

- Forza 4 vero sul tavolo 3D, con due persone: una gioca, l'altra guarda il tavolo nella sala tavoli e vede i
  gettoni comparire; a partita chiusa la griglia torna vuota.

Il resto è a posto. Il 26 novembre il proprietario ha visto la Lobby 3D nuova nell'app vera e ha fatto le prove del balilla
(gol contato e fine partita sul server vero, posto tenuto 30 secondi con l'app nascosta): tutto a posto. Il
ripristino di un backup è stato provato sull'app di prova (Impostazioni → Backup). Lo schermo intero funziona su
Telegram Desktop; su Telegram Web il tasto non fa niente, perché Telegram Web non lo permette.

## Rimandato

- Sala tavoli: la partita vera anche sugli altri tavoli (dopo Forza 4): Scacchi, Dama, carte, Scarabeo,
  Battaglia navale.
- Lobby 3D, meno oggetti disegnati (analisi 3.4 e 3.5): da riprendere se il telefono scalda. Prima guardare i
  numeri in Debug → «Misure della Lobby 3D».
- Dividere `public/lobby3d/lobby3d.js` e `public/app.js` in pezzi, uno per volta, con un piano.
- F1 on paper!: salvare le mosse a blocchi sul server (analisi 11.8).
- Punti facoltativi dell'analisi ancora aperti: 4.4, 4.8, 4.11, 4.12, 7.6, 7.9, 7.10, 7.11, 7.13.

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
- Radio del bancone: una sola per Lobby 3D e Lunapark, uguale dappertutto (niente distanza dalle casse), spenta solo al
  cinema, con un volume solo (`docs/radio.md`).
- Precaricamento dei moduli: resta per tutti, anche per chi usa la Lobby classica (Area 15, D1).
- Macchinette (caffè e snack, carrello dei popcorn, hot dog): tutto quello che succede si vede da tutti, e una
  macchinetta la usa una persona alla volta (`docs/macchinetta.md`). Si può uscire mentre prepara: finisce e tiene
  il prodotto finché chi ha ordinato è nel club, e chiunque lo può ritirare. Sul computer si mangia e si beve con la F.

**Altri giochi**

- Acquedotto!: suono dell'acqua rilassante, pochissime bolle, niente fruscio; acqua trasparente e fluida.
- Biliardo: regole ufficiali; fisica sempre uguale su tutti i dispositivi (niente `sin`, `cos`, `exp` in
  `physics.js`).
- Ruggine 89: piste create dal codice; Blender eventualmente solo per i modelli. È un gioco originale.
- Zona Operativa: tutte le scelte (nome, modalità, 8 persone più bot, 5 minuti, armi a terra, 4 armi più coltello,
  deserto, low-poly, comandi, menù) stanno in `docs/zona-operativa.md`. Niente di Counter-Strike, nemmeno la pianta
  delle sue mappe.
