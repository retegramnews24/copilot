# Finiture della Lobby 3D · stile «Circolo italiano anni '60»

[← Binottoland](../README.md)

Scelto il 26/11/2026 tra tre proposte (circolo anni '60, paddock Binotto, grand hotel déco). Noce, ottone, velluto e
pelle: gli stessi materiali di bancone, sgabelli, divani e radio vintage. Ogni stanza ha un colore che segue quello che
ci si fa, con lo stesso legno sotto; la sala giochi è l'eccezione voluta, con i neon.

| Stanza | Parete | Parte bassa (fino al battisedia) | Battisedia | Zoccolo | Cornice sotto il soffitto |
|---|---|---|---|---|---|
| Atrio | crema `#e6d7bc` | boiserie di noce `#5a3a28`, 1 m | ottone `#b8925a` | noce scuro `#2e1d14` | avorio `#f2e8d5` |
| Sala tavoli | verde bottiglia `#2f4a3a` | boiserie di noce `#583828`, 1 m | ottone `#c3a064` | noce scuro | noce |
| Sala biliardo | rosso pompeiano `#6e2a26` | boiserie scura `#3e2519`, 1,2 m (le stecche) | oro brunito `#8a6a3a` | `#22140d` | oro brunito |
| Sala giochi | blu notte `#141634` (con il murale al tramonto) | una riga di neon azzurro a 1 m | — | neon magenta | quasi nero |
| Cinema | antracite blu `#1b1e2a` | pannelli in velluto `#6f2033`, 1 m | `#a5535f` | scuro, con lucine di cortesia | scura |

## Sala cinema (scelte del proprietario, nella 1.0.70)

- Sala 2 m più lunga (parete dello schermo a z 20,55), tetto a 5,5 m dello stesso colore delle pareti; ingresso in
  piano con la Lobby, poi una rampa continua (niente gradini) che scende di 60 cm fino alla prima fila.
- Tenda d'ingresso che si apre da sola avvicinandosi (la tenda «viva» che si muove come stoffa è stata tolta).
- 5 file di divanetti doppi, 4 posti a sinistra e 4 a destra della corsia (20 divanetti); schermo 7 × 3,94 m col
  bordo basso a 1,3 m; tende di velluto ai lati dello schermo, fatte nel codice.
- Cabina di proiezione sopra l'ingresso (`blender/proiettore.blend`): col film acceso obiettivo e lucina accesi,
  fascio di luce largo quanto lo schermo che prende colore e luce dal film.
- La sala è buia perché i suoi materiali sono più scuri (`CINEMA_DIM` 0,18, riflessi bassi, pelle opaca), non perché
  si abbassa la luce della scena: luce scelta dal proprietario, uguale vista dalla Lobby e da dentro.
- Applique di Blender (`blender/applique_cinema.blend`), 5 per parete. Locandina nell'atrio: titolo e, dopo 10 secondi
  di film sullo stesso canale, un fotogramma.
- Cinema spento: insegna «BINOTTOLAND PLAYGROUND CINEMA» su sipario rosso con cornice déco dorata, ferma
  (`public/lobby3d/cinema-sign.js`), scelta tra quattro proposte.

## Dove sta nel codice

- `public/lobby3d/lobby3d.js`, `trimWall`: lungo ogni parete, saltando le porte, zoccoletto (14 cm), parte bassa con un
  montante ogni 0,9 m circa, battisedia e cornice. I pezzi dello stesso materiale si uniscono in un solo oggetto
  (`mergeGeometries`): pochi oggetti da disegnare anche sul telefono. I colori per stanza sono nella tabella `TRIM`.
- `public/lobby3d/textures.js`, `wallFinish`: le pareti lunghe di atrio e biliardo hanno solo il colore; la boiserie non
  è più dipinta sulla texture.

## Primo disegno

Le luci di tutte le sale si preparano durante lo splash («Preparo le luci delle sale», `prepareLights` in
`public/lobby3d/luci.js`, circa 205 programmi grafici). Lo stesso, nell'app vera il primo disegno della Lobby
(`show`) bloccava la pagina per circa mezzo secondo (registrazione delle prestazioni del 5 dicembre 2026). Misurato
nell'anteprima, a splash finito: 240 ms, nessun programma nuovo, ma 15 chiamate a `getProgramInfoLog` per 195 ms.
Al primo uso di ogni programma three.js leggeva il registro degli errori, e quella lettura aspetta che la scheda video
abbia finito di preparare il programma. Con `renderer.debug.checkShaderErrors = false` (in `luci.js`, come consiglia
three.js per l'app pubblicata) il primo disegno scende a circa 40 ms; il resto sono immagini (circa 16 ms) e forme.
La scheda video finisce il suo lavoro per conto suo, senza fermare la pagina. Vale anche per la prima volta che si
entra in un'altra sala. Per vedere gli errori di un programma grafico si apre la Lobby con `?shader` nell'indirizzo.

**Tutto pronto all'avvio (10 dicembre 2026, chiesto dal proprietario: «controlla che tutta la Lobby e la stanza
segreta carichino all'avvio»).** Misurato nell'anteprima: i file (modelli, immagini, sala poker compresa) arrivano già
tutti durante lo splash, ma la prima volta che si entrava in una sala la Lobby si fermava (sala giochi 0,28 s, sala
poker 0,77 s, biliardo 0,45 s; la seconda volta niente). Erano le immagini, che salgono sulla scheda video solo al
primo disegno, e i pezzi nascosti (smoking, porta segreta…), che `compileAsync` salta. Ora `prepareLights` fa vedere
per un attimo anche i pezzi nascosti mentre prepara i programmi di ogni sala (anche quella dove sei) e alla fine manda
tutte le immagini alla scheda video (`initTexture`). Dopo: sala giochi 42 ms, biliardo 14 ms, sala poker 139 ms (è il
calcolo dei suoi riflessi, una foto a 360° della sala fatta al primo ingresso: resta così).

**Anche i giochi all'avvio (10 dicembre 2026, scelte del proprietario: «tutto deve caricare all'inizio tranne Zona e
Lunapark», la schermata di caricamento li aspetta, Binotto Simulator compreso).** `scripts/giochi-avvio.mjs` scrive
`public/giochi-avvio.js`, l'elenco dei file di tutti i giochi (148 file, circa 8,6 MB; non le pagine `.html` né Zona
e Lunapark), con gli stessi indirizzi e timbri che usano i giochi; lo rifà `npm run stamp`, lo controlla
`tests/giochi-avvio.test.mjs`. `club-3d.js` li scarica subito, quattro alla volta, insieme alla Lobby: nella barra la
Lobby vale l'85% e i giochi il 15% («File dei giochi: N di M»), e la Lobby è «pronta» solo quando ci sono anche loro
(la schermata si chiude comunque dopo 25 secondi). Il server manda i file senza tempo di cache, quindi aprendo un
gioco il browser li ricontrolla con una richiesta piccola invece di riscaricarli. Anche la pista di Binotto GT per gli
schermi dal vivo dei cabinati si carica e si disegna una volta all'avvio (`gt-cabinato.js`).

**Piste fuori dalla barra (30 dicembre 2026, scelta del proprietario: cambia in parte la regola qui sopra).** I file che servono
a una pista sola (oggetti e disegni delle piste di Binotto GT, immagini dei circuiti del Simulator, piste di Sbinno Kart: 59 file,
10,4 MB) stanno nell'elenco `PISTE_FILE` e la schermata di caricamento non li aspetta: arrivano dopo che si è chiusa, uno alla
volta, prima di Zona e Lunapark. Se si apre una pista prima, il gioco chiede i suoi file da sé. Restano nell'attesa le auto,
l'Autodromo Binotto (lo disegna la Lobby all'avvio) e i dati di tutte le piste di Binotto GT (il gioco li vuole insieme). Con
«risparmio dati» o rete 2G non si scaricano in anticipo. La regola è `diPista()` in `scripts/giochi-avvio.mjs`.

**Stanza segreta senza fermate (10 dicembre 2026, sera; dall'analisi di Fable, scelte del proprietario «a» e «a»).**
Il proprietario: entrando nella stanza segreta la Lobby si bloccava. Un primo tentativo (3d218af) sul telefono andava
peggio ed è stato annullato (82dca12). Cause trovate da Fable: la foto a 360° dei riflessi della sala poker si
rifaceva a ogni ingresso (e disegnava anche le altre sale); la schermata di caricamento si chiudeva a 25 secondi anche
con la preparazione a metà, e se dei file arrivavano dopo la preparazione non si rifaceva. Ora:
- **Foto dei riflessi** (`sala-poker.js`): si rifà solo quando la sala è cambiata (luci, tende, caminetto, tavolo
  arrivato: `chiaveFoto`), mai per il solo ingresso; da dentro, 2,2 secondi dopo l'ultimo cambio; una faccia per
  fotogramma guardando solo la sala poker (`soloSala`); sfocatura dei riflessi una volta sola, a foto finita.
- **Sotto la schermata di caricamento** (`luci.js`, `prepara`, con `root.userData.prepara` della sala poker): prima i
  programmi per disegnare dentro la foto (`compileAsync` sul bersaglio della foto), poi una prima foto intera, poi la
  preparazione delle sale. La foto va fatta prima perché finché non c'è i materiali della sala non hanno riflessi e,
  arrivata la foto, i loro programmi andavano rifatti (12 programmi e 99 ms entrando, misurati nell'anteprima).
- **Preparazione** (`luci.js`): si rifà quando nella scena è arrivato qualcosa di nuovo (`firma`: pezzi e immagini),
  manda le immagini alla scheda video a gruppi (25 ms di lavoro e una pausa) e dice a che punto è
  (`avanzamento`): la barra lo mostra («Preparo le sale: N di M»).
- **Schermata di caricamento** (`splash/intro.js`): dopo 25 secondi aspetta finché la barra avanza, al massimo 60;
  ferma per 10 secondi, si entra lo stesso. «Vuoi giocare subito?» resta. Avvio scuro fino a 61 secondi
  (`club-3d.js`).
- **All'avvio anche** i suoni di caminetto, bar e balilla (`scripts/giochi-avvio.mjs`, `lobby3d/sounds/`) e il gioco
  del ping pong (`pingpong.js`, voce del `DefaultLoadingManager`); impronta della Lobby salvata di nuovo (89 pezzi
  nascosti del ping pong in più).
Misurato nell'anteprima arrivando a piedi dalla sala giochi, aprendo la porta col tasto E ed entrando
(`/_prova-lobby.html?admin`, che entra come amministratore): nessun programma nuovo e nessun fotogramma oltre 35 ms
(prima 514 ms).
- **Giro di prova** (stessa sera, dopo la prova del proprietario sul telefono: «se lascio la porta aperta, esco e
  rientro funziona; se la porta è chiusa e la devo aprire si blocca per un po'»): sul telefono la scheda video finisce
  di prepararsi solo al primo disegno vero sullo schermo, e con la porta chiusa la sala poker non si disegnava mai
  sotto la schermata di caricamento. Ora `prepara` in `luci.js`, finché la Lobby non si vede, fa un disegno vero da
  dentro ogni sala (`GIRO`: Lobby, biliardo, sala giochi, tavoli, cinema, sala poker; Zona e Lunapark no) in quattro
  direzioni, con le luci della sala e i pezzi nascosti in vista. Nell'anteprima `/_prova-lobby.html?admin&avvio` (la
  Lobby si apre solo quando è pronta, come nell'app; `window.provaLuci.giro` dice quali sale ha fatto): tutte e sei
  le sale prima dell'apertura, entrando nessun programma nuovo. **Da provare sul telefono vero** con la porta chiusa.

## Orologio della sala giochi (10 dicembre 2026)

Richiesta del proprietario con la foto di un orologio vero: quadrante bianco con le 12 palle da biliardo al posto dei
numeri (1-8 piene, 9-12 a righe), il triangolo, lancette d'ottone e quella rossa dei secondi a scatti. Segna l'ora
italiana vera (`Europe/Rome`, uguale per tutti). Sul muro sinistro entrando dall'atrio (z 6, quello di flipper,
blackjack e roulette), a metà, sopra il blackjack, a 2,45 m: davanti al sole del murale. Codice
`public/lobby3d/orologio.js` (`OROLOGIO` per spostarlo), chiamato da `sala-giochi.js`; 6 pezzi, impronta della Lobby
salvata di nuovo.

## Pannello a tessere sopra il divano (12 dicembre 2026)

Al posto del panorama di montagne sopra il divano sinistro dell'atrio (x -4, a 2,12 m, muro sud), richiesta del
proprietario con la foto di un muro LED a tessere. Scelte del proprietario: **tessere a rilievo** che escono e
rientrano, **bordo nero moderno**, e a ciclo **scritte del club, notizie dal vivo, immagini dei giochi e figure
astratte**. Dopo la prima prova: **ogni scritta e immagine ha sotto le sue tessere in rilievo** (un «quadrato» un po'
più largo della cosa), **movimenti fluidi**, **più sporgenti** (fino a 30 cm).

- Schermo 4,04 × 1,43 m, 40 × 14 tessere da 10 cm; ogni tessera è una colonna lunga, così anche tutta fuori non si
  vede il vuoto dietro.
- Seconda richiesta del proprietario: **via la croce bianca**, **lettere pensate sui quadrati** (non devono sbordare),
  **la cifra del jackpot di ogni macchinetta**, **animazioni più carine**.
- Lettere a blocchi: ogni lettera sta su un suo rettangolo di tessere intere (per esempio 3 × 7) e non ne esce; il
  rettangolo è il «quadrato» che esce dal muro. Le lettere escono una dopo l'altra da sinistra e a fine scena
  rientrano; le scritte che scorrono vanno avanti una tessera alla volta.
- Le 8 scene (circa 75 secondi in tutto), con un'onda che passa sulle tessere a ogni cambio: «BINOTTOLAND
  Playground» · «Benvenuti al club» · «Nel club adesso» coi nomi che scorrono · i giochi della Lobby uno ogni 2,5
  secondi (icona e nome, con gradini sotto) · record dei flipper Grand Prix e Binotto GT col punteggio che sale da
  zero · **jackpot di ogni macchinetta** (slot classiche e le tre moderne, 3 secondi l'una: nome e cifra in BTN che sale
  da zero, monete d'oro che cadono, lampadine sui fianchi; se il server non ha ancora mandato la cifra, quella di
  partenza, 50) · le immagini `binottoland.jpg` e `corsa-competizione.jpg` (una per giro) · onde di colore e «Scopri il
  club». Testi e scelte delle scene decisi da Claude: **da confermare**.
- Terza richiesta («puoi fare di meglio»): le tessere sono **cubetti colorati** (i fianchi prendono il colore di quello
  che mostrano, il davanti ha un bordino e un riflesso), lettere col **carattere stretto da insegna** (Impact, se il
  telefono non ce l'ha un altro carattere spesso) con la luce dall'alto e l'ombra, tessere su una **molla** (escono,
  passano di poco il punto e tornano: un piccolo rimbalzo) e a ogni cambio di scena un'**onda circolare** che parte da
  un punto a caso.
- Quarta richiesta, scelte del proprietario: **lettere luminose come neon**, **ogni lettera di un colore diverso**
  (rosa, giallo, azzurro, verde, arancio, lilla), che sfarfallano un attimo accendendosi; **movimento più lento e
  morbido, senza rimbalzo** (molla frenata al punto giusto, onda del cambio scena più lenta). Scene e cubetti restano
  così.
- Quinta richiesta: **le lettere occupano meno quadrati possibili** (ogni lettera largo solo le colonne che le servono,
  la I una, e il disegno stirato fino a toccare i bordi del suo blocco); poi «**troppi colori, troppo veloce**»: un
  colore solo per riga (quello della scena: oro, crema, rosa) al posto di uno per lettera, e tutto il pannello va al
  55% della velocità (`LENTO`: scene, scritte, onde e nomi che scorrono; le scene durano quasi il doppio).
- Sesta richiesta: «leggermente più veloce, fluido» (`LENTO` 0,75, tela ridisegnata 30 volte al secondo, lettere
  disegnate con un passaggio solo, nomi che scorrono in modo continuo); **si alzano solo le tessere che portano
  un'informazione** (lettere, numeri, icone, monete, lampadine, le parti chiare delle foto): lo sfondo resta piatto,
  tolte onde di sfondo, gradini e onda del cambio scena; **le prime due scritte animate con le tessere**:
  BINOTTOLAND con un'onda che alza le lettere una dopo l'altra da sinistra a destra, BENVENUTI AL CLUB con un'onda
  in diagonale che sale dal basso dentro le lettere.
- Schermata per schermata (scelte del proprietario): 1 logo, 2 benvenuti, 3 chi c'è e 7 immagini **vanno bene
  così**; 4 giochi: **tolto «IN LOBBY»**, sotto il nome **la sala dove si trova** (Biliardo in sala biliardo, Cinema
  in sala cinema, Poker nella stanza segreta, tutto il resto in sala giochi: anche Lunapark, che ha la porta lì, e
  Golf e Moto Trial, che sono cabinati); 5 record dei flipper **senza il nome**, solo il punteggio grande; 6 jackpot
  **tutti insieme**: prima «JACKPOT» grande, poi le quattro macchinette una per riga, nome a sinistra e cifra in BTN a
  destra che sale da zero; 8 onde di colore con **l'ora e la data italiane** (Europe/Rome) al posto di «SCOPRI IL
  CLUB».
- Pronto per l'app vera (richieste del proprietario):
  - **nel caricamento iniziale**: le due immagini si scaricano col caricatore di three, quindi la schermata di
    caricamento della Lobby le aspetta; il modulo è già tra quelli precaricati;
  - **tutti vedono la stessa cosa**: il punto del ciclo viene dall'ora vera (`Date.now`), non da quando si apre la
    Lobby, quindi tutti i telefoni mostrano la stessa schermata nello stesso momento (a meno di un attimo, quanto
    differiscono gli orologi dei telefoni); i contenuti (giochi, immagini) dipendono dal giro, uguale per tutti;
  - **immagine di Binottoland ferma sulla testa** del personaggio, al centro del pannello, con un lento avvicinamento
    (l'altra immagine scorre come prima);
  - **orologio con le cifre dei display**: ogni cifra 6 × 11 tessere, segmenti di tessere intere con gli angoli
    pieni, segmenti spenti appena visibili, fascia scura dietro, oro; i due punti lampeggiano col secondo vero.
- Rilievo: nelle scritte escono i blocchi delle lettere (con un'onda che li fa respirare); nelle immagini quello che è
  più chiaro dello sfondo, più una fila attorno un po' meno. Le tessere vanno al loro posto rallentando.
- Costo: un oggetto solo a istanze (2 disegni). Si muove e si ridisegna (tela al massimo 20 volte al secondo) solo
  quando è nell'inquadratura (`onBeforeRender`).
- Codice `public/lobby3d/pannello-led.js` (`PANNELLO` per spostarlo), chiamato da `atrio.js`; impronta della Lobby
  salvata di nuovo.

## Monitor olografico a 360 gradi (12 dicembre 2026, nella sala giochi)

Idea del proprietario: un cilindro di luce appeso al centro della sala giochi che mostra, da ogni lato, il film che
si sta proiettando nella sala cinema. Nella Lobby vera da questa versione (codice `public/lobby3d/ologramma.js`,
modello `public/lobby3d/models/ologramma.glb`).

- **Com'è (scelte del proprietario, dopo molte prove):** solo l'ologramma, senza base, vetro né tavolino (provati e
  tolti), **1,70 m di diametro e 0,675 m di altezza** (16:9 rispetto a 1,20 m; allargato perché visto da sotto la
  sagoma comprende anche il fondo e sembrava 4:3: da circa 5 m ora è 1,71 volte l'altezza, più vicino diventa più
  alta). **Appeso a un filo solo** d'ottone fino a un piccolo rosone sul soffitto (provata e tolta una gabbia a
  lampadario: torna con `CON_GABBIA` nello script).
- **Il film riempie sempre tutta la sagoma del cilindro** (dopo due prove: film avvolto sul vetro con la linea di
  chiusura, poi un'immagine sospesa al centro che lasciava vuoti gli angoli): da qualunque lato e altezza dentro c'è
  solo film, dritto. Come è fatto: un cilindro chiuso; ogni punto della sua sagoma prende il film dalla sua posizione
  sullo schermo, dentro il riquadro della sagoma, ingrandito finché la copre (16:9, si taglia quello che avanza).
  Righe sottili, leggero tremolio, ogni tanto un piccolo strappo, bordo di luce azzurra sui lati. Ognuno lo vede dal
  suo punto di vista. Il pezzo di filo dietro l'ologramma non si vede attraverso il film.
- **Cosa mostra (scelte del proprietario):** il film del cinema; con YouTube, o un film da un sito che non lascia
  leggere le immagini, lampeggia la scritta «NON DISPONIBILE»; cinema senza proiezione: ologramma spento (resta il
  filo). Il film gira su ogni telefono quando il personaggio è al cinema o in sala giochi, nelle altre sale si ferma
  (`docs/cinema.md`, «Quando si scarica il film»). **Muto** (12 dicembre 2026 notte, il proprietario: «spegni il volume
  della tv olografica»; prima sotto l'ologramma il film si sentiva piano, al massimo il 30% del volume del cinema).
- **Posto:** al centro della sala giochi, x -13, z 0 della Lobby, da 2,215 a 2,89 m, filo fino al soffitto (3,40 m).
  In `blender/sala-giochi.blend`, collezione «Da spostare», vuoto «Monitor olografico» (in basso all'ologramma) con i
  figli «Monitor olografico · Ologramma» e «· Filo»: se il proprietario lo sposta, si riporta in `OLOGRAMMA` di
  `ologramma.js`. Una delle strisce di luce del soffitto si vede attraverso l'ologramma.
- **Modello:** `blender/tavolino-olografico.blend`, rifatto da `blender/tavolino_olografico_build.py` (`Schermo` dà le
  misure, `Struttura` è il filo; interruttori `SOLO_OLOGRAMMA`, `CON_TAVOLINO`, `CON_GABBIA`), esportato in
  `public/lobby3d/models/ologramma.glb` e `anteprima/_prova-olografico.glb`.
- **Prove:** `/_prova-olografico-sala.html` è la Lobby vera con Big Buck Bunny (Blender Foundation, CC BY 3.0, da
  Wikimedia Commons) proiettato per finta al cinema; `?film=youtube` e `?film=niente` per gli altri due casi; col
  tasto V la vista dagli occhi. `/_prova-olografico.html` è l'ologramma da solo (`anteprima/_prova-ologramma.js`):
  la vista gira da sola e riparte 4 secondi dopo l'ultimo tocco. Le due pagine non sono in `tests/pagine.test.mjs`
  perché scaricano il film da Wikimedia.
## Grafica Alta · Media · Bassa (7 dicembre 2026, scelte del proprietario)

Nelle Impostazioni, pagina principale sotto «Aspetto», la riga «🧊 Grafica della Lobby 3D» con i tasti Bassa · Media ·
Alta, come la «Grafica» del Biliardo. La scelta si ricorda sul telefono (`localStorage`, `binottoland-lobby3d-grafica`)
e vale appena si torna nella Lobby 3D, senza riaprire l'app. Niente scelta automatica per i telefoni lenti.

| Livello | Risoluzione del disegno (al massimo) | Luci |
| --- | --- | --- |
| Alta | 2 | come Media, più il bagliore (bloom) |
| Media | 1,5 | nell'atrio anche la luce principale di ogni sala; sala poker con le luci calcolate in Blender |
| Bassa | 1 | nell'atrio solo le luci dell'atrio (le porte delle sale si vedono più buie); la Lobby di prima delle luci calcolate |

**Più realismo (12 dicembre 2026, scelta del proprietario):** la Bassa resta la Lobby di prima; da qui in avanti le
novità di luce vanno su Media e Alta, il bagliore solo su Alta. Si comincia dalla sala poker (`docs/poker.md`, «Luci
calcolate»), poi le altre sale se convince.
- **Bagliore (solo Alta):** le cose molto luminose (lampadine, neon, fuoco, riflessi forti sull'ottone) fanno un alone
  morbido. `public/lobby3d/bagliore.js`: disegno in un'immagine a mezzi decimali con lo smussamento, poi
  `UnrealBloomPass` (soglia 2,2, forza 0,14, raggio 0,15: la prima prova a 1 · 0,35 · 0,45 era troppo, «non è
  realistico», scelta del proprietario) e `OutputPass` (resa «da cinema» e colori dello schermo). I
  pezzi di three.js si scaricano la prima volta che serve; con Media e Bassa si disegna come prima.

- **Di base: Bassa per tutti** (scelta del proprietario, 12 dicembre 2026 sera: «di default l'app parte in modalità
  grafica bassa»). Prima era Media sul telefono e Alta sul computer, come il Biliardo. Chi ha già scelto un livello lo
  tiene.
- Non scelti per Bassa (proposti, il proprietario non li ha voluti): 30 fotogrammi al secondo, animazioni solo da
  vicino, niente antialias. La Lobby non ha ombre calcolate dal vivo: le ombre della sala poker sono nell'immagine
  delle luci calcolate.
- Codice: `public/lobby3d/grafica.js` (livelli, scelta, `applicaGrafica`), `luci.js` (`setOnlyRoom`: rifà le luci e
  le prepara di nuovo al ritorno nella Lobby), la riga in `public/index.html`, `settings.js`, `app.css`. In Debug →
  «Misure della Lobby 3D» l'ultima riga dice grafica e risoluzione.
- Misure nell'anteprima (7 dicembre, telefono finto 375×812 con schermo a 2 punti per punto): disegno da 750×1624
  (Alta) a 562×1218 (Media) a 375×812 (Bassa), cioè 1,2 · 0,7 · 0,3 milioni di punti; nell'atrio 10 luci accese con
  Alta e Media, 3 con Bassa; disegni e triangoli uguali (210, 261.000). I fotogrammi al secondo non si sono potuti
  confrontare: il riquadro dell'anteprima era nascosto e il browser rallenta le pagine nascoste. Da guardare sul
  telefono vero.

## Luci calcolate nelle altre sale (13 dicembre 2026; prima la sala biliardo, scelte del proprietario)

Il realismo della sala poker portato nella sala biliardo, una sala alla volta. Con la Bassa la sala resta quella di
prima (stessi pezzi, stessi materiali, stesse luci); tutto il resto vale con Media e Alta. Codice:
`public/lobby3d/luci-calcolate.js` (`SALE_CALCOLATE`: zona, scatola, punto della foto, forza delle luci, materiali).
- **Luci calcolate:** come in sala poker, ma le sale della Lobby sono fatte nel codice. `node scripts/sale-luci.mjs
  biliardo --solo-pezzi` apre la Lobby dell'anteprima senza finestra (grafica Bassa) e scrive in un file di passaggio
  i pezzi fermi della sala (coordinate del mondo, punti e triangoli nell'ordine del gioco), le strisce LED e le luci;
  poi nel Blender aperto, in una scena a parte «Luci sala biliardo», `blender/sale_luci.py` (`tutto(file, sala)`):
  costruisce i pezzi, dà a tutti una mappa UV «luci», li **unisce in un pezzo solo** per il calcolo (Cycles calcola un
  pezzo alla volta: con 169 pezzi ci voleva un quarto d'ora, unito 35 secondi con la scheda video) e scrive
  `models/sala-biliardo-luci.png` (R faretti dei tavoli, G luci della sala, B strisce LED e lumini, A ombra
  d'ambiente), `.json` (massimi e colori) e `.bin`. Senza `--solo-pezzi` lo script lancia un Blender suo in sottofondo.
  Dal 30 dicembre 2026 il gioco usa le versioni leggere, senza perdita: `.webp` e `.gz` (`scripts/luci-leggere.mjs`, lo lancia da
  solo `sale-luci.mjs`; dopo un calcolo nel Blender aperto si lancia a mano).
  Nel `.bin`, pezzo per pezzo, i punti nuovi (da quale punto vecchio vengono), i triangoli nello stesso ordine e la
  mappa: il gioco rifà la forma del pezzo con la seconda mappa. I pezzi si riconoscono dalla chiave (nome, punti,
  scatola al centimetro): **dopo ogni modifica alla forma della sala si rifà il calcolo**, se no i pezzi cambiati
  restano con le luci del gioco. Fermi: tutto tranne bilie e birilli (`userData.luciNo`), sgabelli, tende e persone
  (`userData.mobile`). **`--luci-codice`** (17 dicembre 2026): il calcolo prende le luci con la forza scritta nel
  codice, non con i valori base del pannello delle luci (`luci-base.js`). Il gioco segue già da sé la forza delle luci
  vere, ma il colore della luce calcolata è uno solo per gruppo (la media): una luce resa più forte dopo (l'ambra
  della sala giochi, da 4 a 8,3) sposta la tinta di tutti i muri. Per rifare una sala senza cambiarle l'atmosfera
  (un quadro spostato, un mobile nuovo) si usa questa opzione; senza, la sala prende la tinta delle luci di oggi.
- **Forza scelta dal vivo** (il proprietario: tre volte «più scura»): faretti 2,94, luci della sala 2,52, LED 2,52;
  penombra con la luce piena solo sui tavoli.
- **Riflessi al loro posto:** foto a 360° della sala (256 punti) fatta una faccia per fotogramma dopo l'arrivo delle
  luci, sui pezzi della sala, bilie e birilli; il riflesso arriva fino ai muri (scatola) come in sala poker. Specchi
  veri e vetro vero: nella sala biliardo non ci sono specchi né vetri.
- **Materiali veri** (`blender/sale_materiali.py` → `models/dettaglio-*.jpg`, da foto di Poly Haven già nel repo):
  un'immagine di dettaglio per materiale (R colore, G ruvidità, B altezza per il rilievo) stesa secondo la posizione
  nel mondo, sul piano verso cui guarda il pezzo: niente mappe nuove sui pezzi fatti nel codice. Pavimento a piastrelle
  di pietra da 60 cm con le fughe (al posto del disegno a scacchi), stoffa sui muri rossi, legno vero su boiserie e
  tavoli (il legno disegnato dal codice lascia il posto al suo colore medio), feltro sul panno. Forza scelta dal vivo
  («più marcati», due volte).
- **Tolto il pulviscolo** che galleggiava nelle sale giochi e biliardo (e quello del gioco Biliardo con la Alta): «solo
  fastidioso e inutile», il proprietario.
- **Correzioni trovate col realismo:** negli angoli zoccolo, boiserie, battisedia e cornice delle due pareti entravano
  uno nell'altro e con le luci calcolate tremolavano (`trimWall` in `muri.js`: ora il pezzo della parete lungo z si
  ferma dove comincia l'altro, in tutte le sale); dietro la rastrelliera delle stecche (aperta dietro) niente
  battisedia, montanti e pannelli, solo zoccolo e cornice; il quadro del clown 18 cm più su (toccava il battisedia).
- **Misure dal vivo** (Telegram per computer, Alta, 3440×1440): 70-72 fotogrammi al secondo (il tetto), 5-8 ms di
  lavoro, programmi grafici da 170 a circa 200. Pesi in più con Media e Alta: immagine delle luci 4,6 MB, `.bin`
  0,6 MB, dettagli 1,1 MB.
- Prova dal vivo senza caricare: un server locale con i permessi per un'altra origine e il modulo importato dalla
  console di Telegram (l'immagine si carica con `ImageBitmapLoader`, che non passa da `https`).

**Sala tavoli (13 dicembre 2026, seconda sala).** Luci calcolate con la stessa forza del biliardo («va bene così»,
il proprietario dal vivo): la lampada centrale e le tre plafoniere. Tavoli e sedie sono a istanze (lo stesso modello
nove volte): restano con le luci del gioco ma nel calcolo fanno ombra su moquette e muri (`userData.ombra`, come il
tavolo della sala poker); i pezzi dei giochi sui tavoli (carte, scacchi, Forza 4…) cambiano con le partite e restano
con le luci del gioco (`userData.mobile`). Materiali veri: moquette vera al posto dei riquadri disegnati
(`dettaglio-moquette.jpg`), stoffa sui muri verdi, legno sulla boiserie, feltro sul panno. Richieste del
proprietario nello stesso giro: **tutto stondato**, cioè tavolo e sedia di `models/sala_tavoli.glb` con gli spigoli
smussati in Blender (dal modello di prima: facce piatte unite, smusso a 2 segmenti di 6-8 mm sugli spigoli oltre
35°, di nuovo facce piatte unite; 151 KB, +35.000 triangoli in tutta la Lobby, sedia da 2.472 a 3.744); la parete
della porta, dal lato della sala tavoli, verde come le altre tre (prima crema come l'atrio; `wallX`, `mNord`). Materiali
due volte «più marcati» scelti dal vivo.

**Cinema (13 dicembre 2026, terza sala).** È una sala viva: col film le luci di sala si abbassano e i materiali si
scuriscono (`cinemaShade`). Per questo le copie dei materiali tengono lo stesso colore dell'originale (`c.color =
m.color`) e la luce calcolata segue a ogni fotogramma la forza delle lampade vere (`forze` nel json, `segui`). Nel
calcolo fanno luce anche le cose che brillano in basso (strisce della corsia, lucine dello zoccolo) e le applique a
istanze (`emettitori: 'tutti'`). Forze scelte dal proprietario coi cursori dal vivo: luci di sala ×62, applique e
lucine ×14, schermo ×56 (i materiali sono scuriti apposta, `CINEMA_DIM`). **Luce dello schermo:** il colore medio del
film (`proiezione.js`, `luceSchermo`) illumina poltrone, muri e corsia davanti allo schermo, solo col film acceso.
**Riflessi vivi** (solo Alta, film acceso, da dentro): la foto a 360° si rifà di continuo, una faccia ogni due
fotogrammi, così pelle, metalli e corsia riflettono il film. **Materiali veri**, riconosciuti dall'etichetta
`userData.tipo` messa da `dark()` (il colore cambia col film): velluto, stoffa, moquette e pelle dei divanetti
(`dettaglio-pelle.jpg`). **Correzioni del 13 dicembre sera (il proprietario):** muri di biliardo e sala tavoli a intonaco dipinto liscio
(`dettaglio-intonaco.jpg`; prima la trama del velluto, «le pareti con la moquette dove le hai mai viste?»); moquette
della sala tavoli a tinta unita (prima il disegno di un tappeto con la cornice, che ripetuto faceva le mattonelle); i
file delle luci calcolate si scaricano una volta per pagina, così ricreando la Lobby (ritorno da Lunapark o Zona) la
luce non «ricalcola» davanti agli occhi; sulle poltrone del cinema due pulsanti, «Entra nel cinema» (Q) e «Alzati»
(E), e dal cinema 2D Esc torna alla Lobby 3D (dal video a tutta pagina prima torna alla sala; scrivendo in chat no).
Poi, sempre il 13 sera: i muri della sala tavoli diventano **carta da parati crema** (`#e3d7bc`, anche con la Bassa)
**coi simboli dei giochi marroncini** (semi delle carte, pedone, dado, pedina; `dettaglio-carta-giochi.jpg` fatta da
`scripts/carta-giochi.mjs`, 2048 punti per 1,4 m, simboli più scuri, satinati e appena in rilievo; con la Media e
l'Alta). I **puntini chiari** sui muri («lucciole») erano rumore del calcolo in Blender, tolti alla fonte in
`blender/sale_luci.py`: lampadine di 4 cm invece di punti di 1 cm, materiali del calcolo opachi del tutto (niente
lucido), strisce LED sempre cercate dal calcolo (prima solo quando un raggio ci capitava per caso; e ognuna col suo
colore: prima prendevano tutte quello della prima), 1024 campioni (4096 per i LED). Le **immagini dei materiali** si
vedevano a quadretti: il JPEG di Blender mescolava i tre canali (colore, ruvidità, rilievo); ora `sale_materiali.py`
scrive un PNG senza perdite e `node scripts/dettagli-jpg.mjs` fa il JPEG coi canali separati (4:4:4).

**Atrio** (13 dicembre sera, scelte del proprietario): luci calcolate, muri a righe crema tono su tono
(`scripts/carta-righe.mjs`), parquet dalla foto vera di rovere a doghe (`sale_materiali.py parquet()`), boiserie e
credenza di legno vero, divani di velluto (`bacheca.js`), vetro vero con la Alta sulle vetrine di macchinetta, hot dog
e popcorn (`SALE_CALCOLATE.atrio.vetri`; dal 19 dicembre 2026 finto, solo riflessi, come i vetri di cabinati, slot e
porta del Lunapark: scelta del proprietario, `docs/prestazioni.md`, «Giro 3»), corpo della macchinetta degli hot dog in metallo satinato. Pezzi che si
muovono nelle macchinette fuori dal calcolo (`escludi`). Un pezzo sta in una sala sola, quella del centro della sua
scatola; i muri tra l'atrio e la sala tavoli o il cinema sono due mezzi muri (`wallX2`, `architrave2` in `muri.js`).
Nel calcolo (`sale_luci.py`): i paralumi vicino a una lampadina non fermano la luce né la rimandano (come nel gioco), e
le cose piccole che brillano (lampadine) sono lampadine puntiformi: prima lasciavano la grana sul soffitto.

**Pannello delle luci** (`pannello-luci.js`, tondo «💡»): solo l'amministratore, dalla sera del 13 dicembre 2026 anche
sull'app vera (e le pagine di prova). Per la sala scelta: luce calcolata (faretti, luci della sala, LED e lumini,
schermo), luci del gioco, cose che brillano, immagini piatte, schermi speciali (acceso/spento) e la luce di
riempimento («cielo» di three.js, vale per tutta la Lobby). Cursori 0-100 a passi di 1 (50 = com'è nel codice, la
forza va col quadrato: 100 = quattro volte), «Tutto spento», «Questa sala ai valori base», «Copia i valori». Mentre il
pannello c'è, tutte le luci restano accese passando da una sala all'altra (`luci.js`, `sempreAccese`; **tolto il 17
dicembre 2026**: le luci del gioco passano i muri e l'amministratore vedeva in ogni sala la luce delle altre; senza
cursori non serviva più, ora vede le luci come tutti). Lampadario,
applique e città della sala poker sono passati qui dal tablet. **Valori base** (`luci-base.js`, scelti dal proprietario
la sera del 13 dicembre col pannello): valgono per tutti con Media e Alta (con la Bassa la Lobby resta quella di prima);
l'amministratore vede i cursori già sui valori base, quello che cambia resta sul suo telefono, «Copia i valori» dà
base più cambiamenti come testo. Il calcolo finale in Blender si rifà quando le luci sono decise.

**«Tutto, ma pulito» e «Salva sul server»** (15 dicembre 2026, scelta del proprietario). Le chiavi restano quelle di
prima (i valori scelti non cambiano); cambia solo quello che si vede:
- **Nomi in italiano:** tabella `PER_CHIAVE` (voci senza nome conosciute: «Neon sopra la porta della sala biliardo»,
  «Ombre finte sul pavimento») e `PER_NOME` (nomi interni di Blender e del codice: `tasto_ketchup` → «Macchina degli
  hot dog: tasto ketchup»; `DI_CHI` dice di chi sono i pezzi comuni come «tasti» e «lucine del piano»). Per il resto
  un nome dal tipo (neon, lampadina, immagine, riflesso sul vetro…) e dal colore, e sotto il posto nella sala visto
  entrando dalla porta (`PORTE`: «in alto, in fondo a destra»; nell'atrio «lato sala biliardo»). Nomi uguali nella
  stessa sala si distinguono con posto, colore o numero. Il nome interno resta nel suggerimento (tieni il dito o il
  mouse sul nome).
- **Righe tolte:** colore nero (moltiplicato resta nero), voci rimaste vuote e doppioni: un materiale usato in più sale
  stava in una riga per sala e vinceva l'ultima con un valore nell'ordine dei valori base; ora sta solo in quella
  (stesso aspetto) e la riga compare in tutte le sale dove si vede, con «anche: …». Le cose nascoste adesso (sala
  poker vista da fuori, fascio del proiettore senza film, ologramma spento) stanno in fondo in «Nascoste adesso»,
  chiuse. Con la grafica Bassa la luce calcolata non c'è e non si mostra.
- **Lampeggio:** «👁» accanto al nome, o il primo tocco di un cursore (non mentre lo muovi, così si vede l'effetto),
  fa lampeggiare la cosa per 1,3 secondi (spenta e forte) con un riquadro giallo che si vede anche dietro i muri.
  Vale solo per il disegno sullo schermo: prima di ogni disegno si cambia e dopo si rimette, così il gioco, i cursori e
  le foto dei riflessi (CubeCamera) non lo vedono. «✨ Lampeggio: sì/no» lo spegne per i cursori (resta sul telefono).
- **Salva sul server** (due tocchi, solo l'amministratore vero): messaggio `luci-base` → `server/club/luci-lobby.js`
  (solo chiavi del pannello e numeri 0-1000, al massimo 2.000 voci, uno al secondo), chiave `luciBase` = `{ valori,
  quando }`, arriva a tutti con l'elenco della Lobby (`lobby-hub.js` → `portafoglio-app.js`, `app.luciBase`). I
  cambiamenti del telefono diventano base e si svuotano; le voci assorbite dai doppioni non si salvano. Se il server
  non ha niente valgono quelli di `luci-base.js`. Prova `tests/luci-lobby.test.mjs`.
- Il 💡 ora solo con `app.me().security` (prima `isAdmin`, che vale anche per chi ha i BTN della porta segreta).
  Lunapark e Zona Operativa sono nell'elenco delle sale.
- **Dalla sera del 15 dicembre è la zona «💡 Luci» del pannello di amministrazione** (`pannello-admin.js`, tondo «🛠»;
  le altre zone: Terminale, Persone, Server, in `docs/riga-di-comando.md`). `pannello-luci.js` non ha più tondo né
  finestra: dà la zona (`zona`) e `apri()`.
- **Solo combinazioni (15 dicembre 2026, più tardi; il proprietario: «mi vanno bene se aggiungi altri 3 bei preset
  studiati, puoi togliere tutti i setting per le luci, mi bastano quelli, un generale off e on, salva sul server e
  basta»).** La zona Luci ora ha solo: la sala, «Attuale» e **sei** combinazioni per sala, «⏻ Spegni tutto» /
  «💡 Riaccendi» (tutta la Lobby al buio, solo sul telefono dell'amministratore, niente si scrive) e «☁️ Salva sul
  server» (due tocchi; col buio non salva). Tolti cursori, nomi delle voci, lampeggio, «Copia i valori», «Tutto spento»
  e «Ai valori base» per sala, lampadario e applique della sala poker (restano nel tablet della sala). Le tre nuove:
  atrio Lampadari protagonisti, Vetrine accese, Mattina presto; sala giochi Luna park, Torneo, Ultima partita;
  biliardo Fumo e whisky, Finale del torneo, Neon del bar; sala tavoli Circolo del pomeriggio, Notte di poker, Lampade
  basse; cinema Sala d'epoca, Titoli di coda, Luci al massimo; sala poker Mezzanotte, Lusso, Dopo il torneo. Il tasto
  acceso è quello della combinazione che si vede adesso (se i valori sono misti, nessuno). Quello che resta del
  «Tutto, ma pulito» qui sopra: le chiavi, i doppioni assorbiti, «Salva sul server».
- **Combinazioni per sala** (15 dicembre 2026, sera; il proprietario: «teniamo buono tutto, studia come sono i valori
  adesso e proponimi delle alternative»). In cima alla zona Luci, per atrio, sala giochi, biliardo, sala tavoli,
  cinema e sala poker: «Attuale» e tre variazioni (`COMBINAZIONI` in `pannello-luci.js`). Ognuna moltiplica la forza
  di ogni gruppo della sala (faretti, luci della sala, LED e lumini, schermo, luci del gioco, cose che brillano,
  immagini) partendo dai valori base di adesso: non si sommano tra loro, «Attuale» torna com'era. Restano sul
  telefono dell'amministratore finché non tocca «Salva sul server». Atrio: Accoglienza calda, Giorno pieno, Sera da
  club. Sala giochi: Arcade al neon, Più morbida, Anni Ottanta. Biliardo: Solo il tavolo, Club inglese, Piena luce.
  Sala tavoli: Partita a carte, Salotto caldo, Piena luce. Cinema: Film in corso, Prima del film, Intervallo. Sala
  poker: Serata al tavolo, Fuoco e candele, Luce piena (lampadario e applique della sala poker restano quelli del
  tablet, uguali per tutti). Valori di partenza studiati: atrio vicino al normale, sala giochi la più accesa (sala e
  LED a 100), biliardo coi faretti alti, sala tavoli con la sala bassa e le lampade dei tavoli alte, cinema quasi buio.
- I valori base valgono con tutte le grafiche: il controllo per la Bassa confrontava «Bassa» con «bassa» e non è mai
  scattato; lasciato così (è quello che tutti vedono). Con la Bassa la luce calcolata non c'è e non si mostra.

**Pulitore della luce** (13 dicembre sera): anche con 8 volte i raggi il soffitto dell'atrio restava a grana (un punto
su due saltava del 5%). Ora `sale_luci.py` passa ogni mappa nel pulitore di Blender (OIDN, nodo Denoise del compositor,
scena «Pulitore»), guidato dalla direzione delle superfici (`cuoci(..., "normali")`) così non mescola pezzi vicini
nella mappa; fuori dalle isole i valori dei vicini, per non scurire i bordi. Rifatte atrio, sala tavoli, biliardo e
cinema. `tutto(..., finale=True)` fa anche 8 volte i raggi. I quadri di William, Nike e Milky (e mensole e lumini)
sono fuori dal calcolo: li illuminano i lumini veri del gioco (nel calcolo erano bui). Macchinetta del cambio
(`gettoni.js`): arancio laccato lucido, il pannello non brilla più piatto. Radio: legno vero (`rd_wood`, `rd_dark`,
`rd_knob`, più fine) con la luce del gioco (`soloVero`: piccola e curva, nella mappa della luce veniva a chiazze); la
mesh in `blender/radio.blend` sistemata (i fianchi a D erano due facce da 33 e 35 lati lisciate insieme alla cupola:
ora triangoli regolari e spigoli vivi oltre 35°) e `radio.glb` rifatto. Il dettaglio vero ora sfuma le tre proiezioni
secondo l'inclinazione della faccia: sulle superfici curve la venatura non si stira più.

**Sala giochi** (13 dicembre sera, mentre il proprietario era a cena): luci calcolate (`SALE_CALCOLATE.giochi`, 412
pezzi, neon e luci dei cabinati come cose che brillano), col pulitore. Fuori dal calcolo i pezzi che si muovono
(racchette e palline del ping pong, flipper, omini del calcio balilla, rulli, leve e ruota di slot e roulette, dischi
dell'air hockey, poltrone girevoli, ante delle porte, tasti). Materiali veri e vetro: non ancora (da scegliere col
proprietario). Nel pannello delle luci la sala giochi ha anche la luce calcolata. Il controllo a ogni fotogramma delle
luci calcolate ora lo fa un segnaposto invisibile per sala (`controllo_luci_<sala>`): prima stava su ogni pezzo, e
`unisci.js` non univa più i pezzi fermi che lo avevano (56 pezzi in più da disegnare nella sala giochi). Esc dal cinema 2D torna alla Lobby
3D anche quando la tastiera è rimasta alla pagina sotto (`cinema-lobby.js`).

**Fascio del proiettore come nella realtà** (`proiezione.js`; studiato prima in Blender, scena «Fascio proiettore»:
luce spot con la diapositiva e foschia solo dentro la piramide rettangolare, telecamere `studio_fondo`, `studio_lato`,
`studio_schermo`, `studio_dietro`). Il fascio è la piramide rettangolare dall'obiettivo ai quattro angoli dello
schermo, chiusa ai due capi. Per ogni punto che si vede, lo sguardo attraversa il fascio in 32 passi (con un rumore
regolare sul punto di partenza, niente grana) e somma il colore del fotogramma nel raggio che passa di lì, diviso per
il quadrato della distanza dall'obiettivo: forte vicino all'obiettivo, tenue ma visibile fino allo schermo, raggi
colorati morbidi (film letto sfumato: «non laser», il proprietario). Confrontato coi render di Blender dagli stessi
punti. La forza del fascio segue la luminosità del film con passaggi morbidi, senza il tremolio a caso di prima; col
video non leggibile (YouTube, canali di altri siti) luce calda che cambia piano. Prima di questa versione, provata dal
vivo e bocciata: il fascio di quattro facce con la luce del film steso sopra (righe e spigoli netti). **panno e filo d'ottone con gli
angoli tondi** come il piano del tavolo (raggio 12 cm): prima erano rettangoli e negli angoli sbordavano.

## Personaggi con gli spigoli smussati (12 dicembre 2026, scelta del proprietario)

Tra le proposte per «persone più realistiche» il proprietario ha scelto solo gli spigoli smussati (non le stoffe con
la trama, né pelle/occhi/capelli, né l'ombra a terra). Tutti i blocchi del personaggio (`personaggio.glb`, per tutta
la Lobby, il Lunapark e i giochi che lo usano) hanno gli spigoli arrotondati di 7 mm in due passi, solo dove le facce
fanno angolo (oltre 30°), con le facce piatte che restano piatte: resta a cubetti, ma la luce scorre sui bordi.
- `blender/personaggio_smussa.py`: apre `blender/personaggio.blend` senza salvarlo, mette lo smusso ed esporta
  `public/personaggio/models/personaggio.glb`; con `-- semplice` esporta il personaggio com'è nel file (controllato:
  identico pezzo per pezzo a quello di prima). Il `.blend` non è cambiato.
- Da 7.300 a 20.400 triangoli per personaggio (tre passi erano 29.000: troppi con 8-10 persone). Impronta della
  Lobby: triangoli 1.843.001.

## Guardaroba del personaggio (12 dicembre 2026, scelte del proprietario)

Prima quattro personaggi di prova (barista, sportiva, nonno, rocker), poi la richiesta: venti personaggi a caso e
tutti i capi da scegliere nelle Impostazioni, ognuno si veste come vuole. Scelte del proprietario: tutte e quattro
le zone (testa, viso, collo e busto, gambe e piedi); **un colore in più, «Accessori»**, per cappelli, sciarpe,
papillon, cravatte e montature; i venti solo in Blender; la scelta nelle Impostazioni, sotto i colori.
- Capi (0 = originale o niente; nomi in `public/appearance.js`, `CAPI`):
  cappello Niente, Coppola, Cappellino, Berretto di lana, Cilindro, Fascia · capelli Spettinati (gli originali),
  Pettinati col ciuffo, Coda di cavallo, Lunghi, Cresta, Rasati · occhiali Niente, Da vista, Da sole, Tondi · barba
  Niente, Baffi, Barba, Pizzetto · collo Niente, Sciarpa, Papillon, Cravatta, Collana · maglia Felpa (l'originale),
  Camicia e gilet, Canotta col 7, Giubbotto di pelle, Cardigan · pantaloni Lunghi (gli originali), Corti, Jeans coi
  buchi · scarpe Da ginnastica (le originali), Eleganti, Anfibi, Stivali.
- Colori: maglia = colore Maglietta (gilet, canotta, giubbotto, cardigan; la camicia sotto il gilet è bianca),
  pantaloni = Pantaloncini, Dettagli = righe, polsini, maglietta sotto il giubbotto, camicia sotto il cardigan, fasce
  dei cappelli; barba col colore dei capelli. Fissi: lenti scure, oro (bottoni, collana), argento (zip, borchie),
  scarpe nere e marroni.
- `blender/personaggio_guardaroba.py` (lanciato una volta su `personaggio.blend`, già fatto) divide l'originale in
  capi e aggiunge i nuovi: ogni capo è un figlio del pezzo che lo porta, `<categoria><numero>_<pezzo>`
  (`cappello2_testa`, `maglia3_braccio_L`, `scarpe1_stinco_R`…). I capelli hanno anche `_sopra`, che sparisce sotto
  coppola, cappellino, berretto e cilindro (non sotto la fascia). I pezzi con il perno (testa, busto, braccio, avambraccio, coscia,
  stinco) e i loro nomi non cambiano. Nel `.blend` i capi nuovi sono nascosti: si vede l'originale.
- `personaggio_smussa.py` esporta tutti i capi (li rende visibili prima). `personaggio.glb` da 0,64 a 1,1 MB;
  con tutti i capi a 0 il personaggio è lo stesso di prima (20.402 triangoli disegnati); nel file ci sono 44.702
  triangoli, ma quelli dei capi non scelti non si disegnano. Impronta della Lobby: oggetti 4.502, mesh 3.418,
  triangoli 1.939.961 (prima 4.022 / 3.062 / 1.843.001: sono i capi nascosti dei 4 personaggi della prova, meno la
  scatola dei capelli tolta).
- Gioco: `personaggio.js` mostra solo i capi scelti (`setLook`); lo smoking della sala poker impone felpa, pantaloni
  lunghi, niente al collo e scarpe eleganti. Salvataggio con i colori (`labyrinth-appearance`: `capi` una cifra per
  categoria, `accessori`); passa agli altri nella posa (`server/club/posa.js`, `POSE_LOOK` in `app.js` e
  `lobby-presence.js`) e al Lunapark (`lunapark-ponte.js`, `lunapark/main.js`). Impostazioni: `avatar-figure.js`, una
  fila di tasti col nome per ogni categoria più la fila «Accessori».
- **Pagina «Personaggio e pallina» rifatta** (13 dicembre 2026, il proprietario: «c'è un casino lì dentro» e «se cambi
  le cose che ha addosso devi cambiare l'anteprima»; scelte sue: due colonne, personaggio fermo che si gira col dito).
  A sinistra il personaggio vero della Lobby 3D (`public/anteprima-personaggio.js`: lo stesso `personaggio.glb` con
  capi e colori scelti, di tre quarti, si gira trascinando, si ridisegna solo quando cambia qualcosa; si crea quando la
  figurina si vede, finché il modello non arriva resta il disegno piatto) e sotto la pallina; sul computer resta ferma
  mentre si scorre. A destra tre gruppi che si aprono e chiudono: Vestiti (aperto: una riga per categoria, nome a
  sinistra e tasti piccoli), Colori (Maglia, Pantaloni, Dettagli, Capelli, Pelle, Accessori; la spiegazione nel
  suggerimento sul nome), Pallina. Sul telefono una colonna sola, personaggio e pallina affiancati. Il disegno piatto
  (`avatarSVG`) resta per Lavagna e cinema.
- **Capelli spettinati, macchia chiara sulla nuca (segnalata dal proprietario, 12 dicembre 2026 sera):** la calotta
  dei capelli e il pezzo della nuca avevano la faccia di dietro sullo stesso piano e si «litigavano» il disegno; in più
  il gioco aggiungeva sopra una scatola tonda un po' più alta e più stretta che faceva un gradino. La calotta è rientrata
  di 3 mm (`capelli0_testa` in `personaggio.blend` e nei venti di `personaggio_2.blend`) e la scatola del gioco è tolta.
- `blender/personaggio_venti.py` → `blender/personaggio_2.blend`: venti personaggi a caso coi capi e i colori delle
  Impostazioni (sempre gli stessi), in file da 5 per 4; i quattro di prova non ci sono più (i loro capi sono nel
  guardaroba).

## Fatto in Blender

- Mobile della radio: credenza di noce anni '60, ante a doghe, pomelli e filo d'ottone, gambe affusolate con i puntali (`blender/credenza_radio.blend` → `public/lobby3d/models/credenza_radio.glb`, circa 4.100 triangoli). Stesse misure del bancone di prima: la radio resta alla stessa altezza.
- Cornici dei quadri (`blender/cornici.blend` → `public/lobby3d/models/cornici.glb`, una per misura): cassetta dorata a gradini con la perla per il panorama dell'atrio e il poster del biliardo (alzato a 2,15 m, sopra il battisedia a 1,2 m), ottone sottile per sala tavoli e cinema, neon magenta per la sala giochi. `frameFor` in `lobby3d.js` le mette al posto della cornice semplice quando sono arrivate.
- Stampa «Binottoland» della sala giochi (`framedPrint` in `public/lobby3d/bacheca.js`, 1,3 × 1,3 m con la lampadina
  sopra): dal 17 dicembre 2026 sulla parete del murale (sud), centro a x -15,45 e a 1,95 m, tra la cima grande delle
  montagne e l'orologio (posto segnato dal proprietario su una foto); prima stava sulla parete ovest (z 3,81), dietro i
  cabinati di Binotto GT che la coprivano. Spostare un quadro lascia sul muro di prima l'ombra e l'alone della lampadina
  delle luci calcolate: dopo lo spostamento si rifà il calcolo della sala (`node scripts/sale-luci.mjs giochi
  --luci-codice`, vedi «Luci calcolate nelle altre sale»).
- Quadri delle corse in sala biliardo (17 dicembre 2026, richiesta del proprietario; `public/lobby3d/sala-biliardo.js`): quattro sue foto nei posti che ha segnato lui sullo schermo, attorno alla porta dell'atrio: una sulla parete sud e una sulla nord, subito dopo le applique (x 10,6), e due ai lati della porta (z ±3,35); da sinistra a destra, guardando la porta da dentro, nell'ordine in cui le ha date. Foto di 1,5 × 1 m (`public/lobby3d/models/quadro-corse-1…4.jpg`, 1280 × 854 punti, senza i dati della fotocamera), listello d'oro brunito di 4 cm fatto nel codice, centro a 2 m («abbassale un po'»); sotto ognuna una targhetta d'ottone di 40 × 9 cm con la scritta «Imola '26» (scelta del proprietario; dal 19 dicembre 2026 «Monza ’26» sul primo e sul terzo, e nel secondo la sua foto della Ferrari hypercar da vicino). Foto e targhette si vedono sempre uguali, come i poster; i listelli sono nel calcolo delle luci della sala dal calcolo finale del 19 dicembre 2026 (`docs/prestazioni.md`, «Giro 4»).

- Pannello di boiserie, rastrelliera delle stecche e applique d'ottone (`blender/arredi_lobby.blend` → `public/lobby3d/models/finiture.glb`, 140 KB). I pannelli (cornice e specchiatura in rilievo) sono tutti in un oggetto a istanze, ognuno alla misura del suo riquadro e con il legno della sua stanza; quelli piatti di `trimWall` restano finché il modello non arriva. Rastrelliera sulla parete di fondo del biliardo (8 stecche, mensola a coppette); applique: 4 nell'atrio, 2 nella sala tavoli, 2 nel biliardo.
- Sala tavoli, tavoli e sedie moderni (`blender/sala_tavoli.blend` → `public/lobby3d/models/sala_tavoli.glb`, 80 KB): tavolo con il piano di noce dagli angoli arrotondati su una colonna centrale scura con il disco a terra; sedia girevole a quattro razze con seduta e schienale imbottiti in pelle, lo schienale staccato su un montante di metallo. Stesse misure di prima (piano a 80,5 cm, seduta a 48,5 cm): pedine e posti a sedere non cambiano. A istanze, un oggetto per materiale.
- Applique dell'atrio spostate dove non coprono quadri e lavagna.
- Divani capitonné dell'atrio (`blender/divano_lobby.blend` → `public/lobby3d/models/divano_lobby.glb` petrolio e
  senape, `divano_lobby_bordeaux.glb` bordeaux e crema). **8 dicembre 2026, richiesta del proprietario:** i due
  cuscini dello schienale pendevano in avanti (17° verso chi si siede) e galleggiavano sopra la seduta; ora sono
  girati di 22° all'indietro, appoggiati allo schienale, con la base sulla seduta (cima a 0,96 m invece di 1,10). Nei
  due GLB sono cambiati solo i vertici dei cuscini (il resto identico); stessa forma nella mappa
  `blender/sala-giochi.blend`, mappa della gatta rimisurata sopra i divani. Lo stesso giorno il divano bordeaux è
  andato a x 3,285 per far posto al distributore delle birre (`docs/frigo-birre.md`).
- Carrello dei popcorn e della Binotto Cola (`blender/popcorn.blend` → `public/lobby3d/models/popcorn.glb`, circa
  1 MB): nell'angolo dell'atrio tra cinema e sala giochi, contro la parete della sala giochi. Funzionamento e scelte in
  `docs/macchinetta.md`.
- Macchinetta cambia-gettoni (`blender/gettoni.blend` → `public/lobby3d/models/gettoni.glb`, circa 800 KB): sul
  mobile della radio, a sinistra della radio, codice in `public/lobby3d/gettoni.js`. Scelte e funzionamento in
  `docs/gettoni.md`.
- Macchinetta automatica degli hot dog (`blender/hotdog.blend` → `public/lobby3d/models/hotdog.glb`, circa 740 KB):
  sulla parete della sala giochi tra la porta e l'applique, codice in `public/lobby3d/hotdog.js`. Scelte e
  funzionamento in `docs/macchinetta.md`.
- Zona operativa (`public/lobby3d/corridor.js`): porta blindata industriale sulla parete nord della sala giochi
  (centro x -15,95, vano 1,2 × 2,3 m, insegna rossa «ZONA OPERATIVA»; il quadro «INSERT COIN» è stato spostato a
  x -17,85 per farle posto). Si apre scorrendo avvicinandosi. Dietro, un tunnel di cemento di 12 m (z -6,3…-18,3,
  largo 1,6 m) con tubi, striscia gialla e nera, un neon ogni 2 m e una luce sola che segue il neon acceso davanti
  a te. I neon alle spalle si spengono con un clic, il nero sale verso il fondo; in fondo (z < -17,2) la Lobby 3D
  si spegne davvero (`destroy` in `lobby3d.js`: ascoltatori e intervalli annotati mentre si costruisce, collegamenti,
  film, audio, geometrie, materiali, texture, contesto WebGL) e parte la pagina del gioco (`public/zona/index.html`,
  per ora un segnaposto con «Esci») nell'overlay `#zona-overlay` di `app.js`. Uscendo, `app.js` costruisce una Lobby
  nuova, aspetta che sia pronta e ti rimette in fondo al corridoio rivolto verso la porta; i neon si riaccendono dal
  fondo. Nell'anteprima: 312 geometrie e 28 texture prima, 2 e 1 subito dopo, poi il contesto grafico chiuso.
  Prova locale: `public/_prova-zona.html` (fuori da git).
- Partita vera sui tavoli (per ora solo Forza 4; `public/lobby3d/table-live.js`, prova `tests/table-live.test.mjs`).
  Quale partita: la tua, se ne stai giocando una; se no quella con l'ultima mossa. Le partite degli altri contro
  l'AI o in tutorial non si mostrano; senza partite il gioco è in posizione iniziale (griglia vuota). In diretta,
  ma collegati solo con la 3D visibile e tu nella sala tavoli o davanti alla porta (z < -4,5). Il collegamento è
  `/api/room/<stanza>/ws?look=1`: il server manda la vista da spettatore (niente mani o flotte, nemmeno le tue) e
  non lo conta come giocatore presente, così una partita finita non resta in vita per lui. Prossimi giochi uno per
  volta: Scacchi, Dama, poi carte, Scarabeo e Battaglia navale (sempre con le parti nascoste coperte).
- Carte sui tavoli di UNO, Scopa, Briscola e Briscola in cinque (`blender/carte.blend` → `public/lobby3d/models/carte.glb`, 17 KB): una carta (7,5 × 12 cm, 1,5 mm, angoli arrotondati; faccia e retro con materiali e UV separati) e un mazzo (2,5 cm, bordo a righe come carte impilate). Codice in `public/lobby3d/table-cards.js`: le carte sul tavolo sono dati (`CARD_LAYOUTS`: carta, posizione, rotazione, coperta/scoperta), le facce vengono da `sicilianSVG` (napoletane) e da un disegno nello stile di `.uno-card`; per tavolo un atlante delle facce e tre oggetti (facce, retri, bordi dei mazzi). Retro napoletane bordeaux a rombi, retro UNO scuro con l'ovale rosso.
- Scarabeo sul suo tavolo (`blender/scarabeo.blend` → `public/lobby3d/models/scarabeo.glb`, 27 KB): plancia di 72 cm con cornice bordeaux e griglia 17 × 17 (caselle e premi disegnati con `premium` di `scarabeo-data.js`), tessera di 3,7 cm smussata (lettera e punti da un atlante), leggio di noce con la parete inclinata di 15 gradi e sacchetto di tela col laccio. Codice in `public/lobby3d/table-scarabeo.js`: tessere come dati (`SCARABEO_LAYOUT`: sulla plancia PAROLA e SALE, 8 lettere per leggio), pezzi uguali uniti in un oggetto per materiale.
- Battaglia navale sul suo tavolo (`blender/navale.blend` → `public/lobby3d/models/navale.glb`, 41 KB): due valigette di plastica classica, una blu e una rossa, aperte davanti a ciascun giocatore con i coperchi in piedi schiena contro schiena a fare da paravento. Base 26 × 25 cm, coperchio con maniglia sul dorso, piastra con griglia 10 × 10 da 1,9 cm (fori, lettere A-J e numeri 1-10 disegnati in codice); navi grigie da 2 a 5 caselle (la portaerei col ponte piatto), piolo. Codice in `public/lobby3d/table-navale.js`: partita a metà come dati (`NAVALE_LAYOUT`: flotta e colpi ricevuti per giocatore); sulla base i colpi ricevuti, sul coperchio quelli sparati, rossi se hanno preso una nave. Sei oggetti in tutto, uno per materiale.
- Scacchi e Dama sui loro tavoli (`blender/scacchi.blend` → `public/lobby3d/models/scacchi.glb`, 145 KB): scacchiera di legno intarsiato da 50 cm (caselle da 5,5 cm di acero e noce, cornice scura con filetto dorato; il piano si disegna in codice, con lettere e numeri solo per gli scacchi), pezzi Staunton torniti (re 10 cm con la croce, torre con i merli, cavallo con la testa di profilo) in bosso ed ebano, pedina della dama col bordo a righe, bianca e nera. Il Bianco siede a x positivo. Codice in `public/lobby3d/table-scacchi.js`: due partite a metà come dati (`CHESS_LAYOUT`: Partita Italiana dopo l'arrocco, pezzi mangiati in fila accanto alla scacchiera; `DAMA_LAYOUT`: pedine sulle caselle scure come nell'app, una dama bianca di due pedine impilate, pedine mangiate in pila). Quattro oggetti per tavolo, uno per materiale. I pedoni e i dischetti disegnati in codice di prima non ci sono più.

## Sala tavoli: decimo tavolo (24 dicembre 2026)

Per il tavolo di Risiko (`docs/risiko.md`) le file sono a z -8, -10,8, -13,6 e -16,4 (2,8 m invece di 3,55). Se si
spostano ancora i tavoli vanno rifatte le luci calcolate della sala e la mappa della gatta.
