# Freccette

Richiesta del proprietario (19 dicembre 2026, con una sua foto della sala biliardo segnata a mano): il gioco delle
freccette. Prima si studiano regole, misure, distanza e fisica ufficiali e si fa tutto in Blender; poi, col gioco, il
bersaglio va sul muro della sala biliardo tra l'arco del bowling e il quadro «Carambola», con lo schermo dei punti dove
oggi c'è il quadro, e il quadro si sposta più a destra.

## Il posto nella Lobby 3D

- Muro sud della sala biliardo (z 6, guarda verso -z), tra l'angolo col muro dell'arco (x 19) e il quadro «Carambola»
  (oggi a x 16,2, `poster(...)` in `public/lobby3d/lobby3d.js`).
- Proposta: centro del bersaglio a **x 17,75**; la parete a doghe va da x 18,95 a 15,80 (5 cm dall'angolo), con lo
  schermo a **x 16,55** (dove ora c'è il quadro) e l'insegna al neon in alto nel mezzo; quadro «Carambola» spostato a
  circa **x 14,4**, nel cerchio rosso della foto (sopra la lampada del tavolo all'italiana; il quadro delle corse più
  vicino è a x 10,6).
- Pedana a 2,37 m dalla faccia del bersaglio (che sta a 7,8 cm dal muro): chi tira sta a z 3,55. Il tavolo
  all'italiana (x 13, z 2,7) finisce verso x 14,6 e il passaggio verso l'arco del bowling (x 19, z 0,9-2,3) resta
  libero.
- Dietro la parete a doghe boiserie e cimasa della sala vanno tolte (`trimWall` col buco da x 15,8 a 18,95, come dietro
  la rastrelliera), se no la cimasa passa davanti alle doghe.
- Si rifà la luce calcolata del biliardo (`node scripts/sale-luci.mjs biliardo --luci-codice`) e l'impronta della
  Lobby (`node scripts/impronta-lobby.mjs`).

## Misure ufficiali (WDF e PDC)

| Cosa | Misura |
| --- | --- |
| Altezza del centro del bersaglio da terra | 1,73 m |
| Dalla faccia del bersaglio alla pedana (lato dei piedi) | 2,37 m |
| Dal centro del bersaglio alla pedana, in diagonale | 2,93 m (controllo: √(2,37² + 1,73²)) |
| Pedana (oche) | lunga 61 cm, alta 38 mm; i piedi non la passano, ci si può sporgere |
| Bersaglio intero | 451 mm di diametro, spesso 38 mm, di fibra di sisal |
| Bull (50) | 12,7 mm di diametro interno |
| 25 | 31,8 mm di diametro interno |
| Tripla | dal centro 99-107 mm (larga 8 mm dentro i fili) |
| Doppia | dal centro 162-170 mm (larga 8 mm); 170 mm è il bordo esterno della zona che vale |
| Fili | tondi, al massimo 1,5 mm (nel modello 1,2) |
| Settori | 20 da 18°, il 20 in alto; in senso orario 20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5 |
| Colori | settori del 20 e alterni neri con doppia e tripla rosse; gli altri crema con doppia e tripla verdi; bull rosso, 25 verde |
| Freccetta | al massimo 30,5 cm e 50 g; quella del modello 15,2 cm, circa 22 g |

Fonti: [regole della WDF](https://site.dartswdf.com/rules/approved-by-wdf/) (sezioni sul bersaglio e sulla pedana),
[misure dei bersagli](https://www.reddragondarts.com/pages/dartboard-specifications).

## Regole

Si tirano **3 freccette a turno**. Vale il punto dove la freccia resta piantata: singolo, doppia (×2), tripla (×3),
25 e bull (50). Una freccia che rimbalza, cade o finisce fuori dalla doppia vale 0 e non si ritira. Chi comincia: un
tiro a testa al centro, il più vicino al bull parte per primo.

- **501 (la gara vera).** Si parte da 501 e si scende. Si chiude arrivando **esattamente a 0 con una doppia** (o col
  bull, che conta come doppia del 25). «Sballato» (bust): se si va sotto 0, si resta a 1 o si arriva a 0 senza doppia,
  il turno non conta e si torna al punteggio di inizio turno. Il massimo in un turno è 180 (tre tripla 20); la chiusura
  più alta è 170 (tripla 20, tripla 20, bull). Una partita è una «leg»; più leg fanno un set.
- **301**: uguale, più corta. Nelle regole da pub a volte serve anche una doppia per cominciare.
- **Cricket**: contano solo 15-20 e il bull. Ogni numero si «chiude» con 3 segni (singolo 1, doppia 2, tripla 3); con un
  numero chiuso da te e aperto dall'altro, i colpi in più ti danno punti. Vince chi chiude tutto con almeno gli stessi
  punti.
- **Giro dell'orologio**: dall'1 al 20 in ordine, poi il bull; vince chi finisce prima (buono anche da soli).

## Fisica del tiro

- Studi sui giocatori: la freccia parte a circa **5,2-5,5 m/s** (fino a 6-7 per i più forti), con un angolo di circa
  17° verso l'alto rispetto all'orizzonte (da 17 a 37° secondo lo stile); da una
  [analisi con le telecamere veloci di 225 tiri](https://link.springer.com/article/10.1007/s12283-018-0279-9) la punta
  oscilla in su e in giù e l'oscillazione si smorza in volo (le alette la raddrizzano). Altri dati:
  [studio del 2026](https://arxiv.org/pdf/2604.01130).
- Conto del tiro di esempio (in `blender/freccette_build.py`, la riga gialla nell'anteprima): la mano lascia la
  freccia 45 cm davanti alla pedana a 1,70 m da terra, quindi 1,92 m dal bersaglio; a 5,5 m/s per arrivare alla tripla
  20 serve un **angolo di 24°**, il volo dura **0,38 s**, la freccia sale fino a 1,95 m e **arriva scendendo di 17°**
  (è l'inclinazione delle freccette piantate). In 0,38 s la gravità la fa cadere di circa 70 cm rispetto alla linea di
  mira: per questo si mira «sopra».
- L'aria conta poco: in 2 m una freccia di 22 g perde qualche per cento di velocità. Per il gioco basta la parabola,
  con la freccia che segue la direzione del volo più una piccola oscillazione che si spegne.
- Quanto si sbaglia: nel gioco il punto mirato più uno spostamento a caso che cresce con quanto il tiro è lontano da
  quello giusto (forza e tempo del gesto). Rimbalzo sul filo: raro (qualche tiro su cento quando la punta tocca un
  filo).
- La punta entra nel sisal di circa 1 cm: le fibre si richiudono, il bersaglio non si rovina.

## Come sono fatti davvero gli angoli delle freccette (ricerca del 19 dicembre 2026)

Le cornici dorate da quadro negli angoli veri non ci sono mai: i primi due giri del modello (listello piatto, poi
cornice sagomata con perline e rosette) non sono piaciuti al proprietario («le cornici non mi piacciono, cerca in
internet come sono fatti tabelloni etc»). Si usano tre sistemi:

1. **Mobile da pub**: armadietto di legno con le ante; dentro le ante le lavagnette dei punti, luci LED nella cima,
   posto per le freccette ([esempio](https://sharperimage.com/products/led-dart-board-cabinet)).
2. **Da gara (PDC, Winmau)**: bersaglio nell'anello di gomma nero (o rosso col logo) e **anello di luce LED a 360°**
   attorno (Winmau Plasma, 74 × 74 cm, profondo 6,5, avvitato al muro, con l'anello di gomma dentro; Target Corona, un
   anello di 123-125 LED con piedini magnetici sul bersaglio): luce uguale dappertutto, niente ombre delle freccette
   ([Winmau Plasma](https://winmau.com/products/winmau-plasma-dartboard-light),
   [anelli Winmau](https://winmau.com/products/pdc-dartboard-surround)). I segnapunti elettronici veri sono scatole con
   lo schermo appese accanto al bersaglio ([cosa guardare](https://www.dartscorner.co.uk/blogs/how-to/what-to-know-when-choosing-a-scoreboard)).
3. **Locali moderni (Flight Club)**: ogni «oche» è una nicchia col bersaglio, tre telecamere sopra che contano i punti
   da sole e uno schermo con punti, soprannomi e foto; tavolini e divanetti di pelle ai lati
   ([com'è fatto](https://www.travelweekly.com/North-America-Travel/Darts-emporium-opens-at-Venetian-in-Las-Vegas?ct=usa)).

**Scelta del proprietario (19 dicembre 2026): «Locale moderno».**

## Blender

- File `blender/freccette.blend`, rifatto da `blender/freccette_build.py` (istruzioni in cima allo script). Le
  immagini le disegna lo script: `blender/textures/freccette_bersaglio.jpg` (2048 punti: settori, anelli e grana della
  fibra) e `freccette_noce.jpg`.
- Coordinate: muro sul piano y = 0, stanza verso -y (nel gioco +z), x = 0 al centro del bersaglio, z = 0 il pavimento.
  Chi tira guarda +y e ha lo schermo alla destra (+x).
- Stile: sala biliardo «Circolo anni '60» (`docs/finiture-lobby.md`), quindi legno di noce, ottone e il crema del neon
  «Biliardo» (Segoe Script grassetto, `#ffe1a5`); l'allestimento è quello dei locali veri. Ogni pezzo ha i dettagli di
  un oggetto vero, guardati da vicino prima di farli vedere.
- Collezioni che vanno nel gioco:
  - **Freccette parete**: nicchia larga 3,15 m e alta 3,05 (stoffa nera, 52 doghe verticali di noce da 4,5 cm con
    1,5 cm d'aria, fianchi e cappello di noce, zoccolo nero, striscia LED calda sotto il cappello), insegna al neon
    sulle doghe (scritta «Freccette» crema alta 30 cm e bersaglio di neon verde e rosso con la freccia piantata, su
    mollette nere; larga 1,21 m, centro a 2,66 m), mensola di noce col bordo d'ottone a 1,12 m a sinistra.
  - **Freccette bersaglio**: disco nero, anello di gomma da 72 cm, bersaglio, fili, numeri, **anello di luce** da 78 cm
    (guscio nero opaco, LED nella gola interna, 5 cm davanti al bersaglio; materiale `freccette_luce_anello`) e **tre
    telecamere** sull'anello (in alto, in basso a sinistra e a destra) con l'obiettivo verso il bersaglio e la lucina
    rossa: dicono a chi gioca che i punti li conta la macchina.
  - **Freccette schermo**: televisore da 43 pollici a cornice sottile col marchio «BINOTTOLAND», su una staffa nera;
    **automatico** (scelta del proprietario: «la lavagna è automatica, non a gessetto, digitale»): l'oggetto e il
    materiale `tabellone_schermo` hanno le UV da 0 a 1 e li disegna il gioco.
  - **Freccette pedana**: tappeto di gomma con le righe dorate, pedana di noce col piano d'ottone, quattro viti e
    «2,37 m» inciso; portafreccette di noce col piano d'ottone e nove fori (tre giochi da tre), sulla mensola.
  - **Freccette freccia**: una freccia con l'origine sulla punta: punta d'acciaio, fusto di tungsteno zigrinato, stelo
    nero, alette `freccia_alette` che il gioco colora per giocatore.
  - Circa 55.000 triangoli in tutto (la scritta al neon 20.000).
- **Freccette anteprima** non si esporta: muro rosso con la boiserie solo ai lati della nicchia, pavimento, tre
  freccette piantate (tripla 20, 20 e 1), il portafreccette pieno (alette rosse, blu e verdi), lo schermo come lo
  scriverà il gioco (501, due giocatori, il turno in corso), il tiro di esempio, sole, 24 lampadine dell'anello di
  luce, striscia LED e alone dell'insegna.
- Esportazione (quando si fa il gioco): `esporta(percorso)` nello script, o `ESPORTA = "...glb"` prima di lanciarlo,
  in un Blender in sottofondo. Prova fatta: 2,8 MB (quasi tutto l'immagine del bersaglio): va compressa con
  `node scripts/comprimi-modelli.mjs`.

## Il gioco: scelte del proprietario (19 dicembre 2026)

- **Giochi: 501 e 301** (Cricket e Giro dell'orologio no). Tutti e due con la chiusura sulla doppia (o sul bull) e lo
  «sballato»; il 301 senza la doppia per cominciare (scelta di Claude: partite più semplici, si cambia se serve).
- **Online da 2 a 8, anche a squadre**, come il bowling: «Ognuno per sé» o a squadre, a turni di tre freccette, «Via!»
  di chi apre la partita. A squadre un punteggio solo per squadra e i giocatori della squadra si danno il cambio a ogni
  turno, come nelle gare a coppie vere (scelta di Claude).
- **Gettoni come il bowling**: da solo gratis e senza premi; online gratis e 5 gettoni a chi vince (a squadre a
  ognuno della squadra che vince).
- **Da solo: contro il computer**, con tre bravure (principiante, da pub, campione), più l'allenamento libero.
- **Come si tira: il modo 3, «Un tocco»** (scelta del proprietario dopo la pagina di prova, 19 dicembre 2026): il
  mirino gira da solo a otto attorno al punto scelto trascinando, un tocco su «Tira» (o Spazio) lancia quando passa
  dove si vuole; la forza è sempre giusta. Valori di partenza quelli della pagina (giro di 22 mm, 0,45 giri al
  secondo, tremolio di 5 mm, errore della mano di 4 mm): si ritoccano provando il gioco. Le tre bravure del computer
  si fanno con l'errore della mano (più grande per il principiante).

## Il tiro: pagina di prova (19 dicembre 2026)

`anteprima/_prova-freccette.html` (http://localhost:8788/_prova-freccette.html): l'angolo di Blender esportato e
compresso solo per la prova (`anteprima/_prova-freccette.glb`, 0,75 MB; nel gioco andrà in `public/` col suo nome),
la vista dagli occhi di chi tira dietro la pedana, la fisica vera del volo e il 501 (o 301) da soli. **Il proprietario
prova i tre modi e i cursori e sceglie; poi si scrive il gioco.**

- **Il volo**: la mano lascia la freccia 45 cm oltre la pedana, a 1,56 m da terra; la velocità giusta (5,5 m/s) con
  la parabola bassa porta la freccia esattamente sul punto mirato (passo esatto della parabola, niente errore di
  calcolo). Forza sbagliata = la freccia arriva più alta o più bassa come nel vero: ±10% di velocità sono circa
  ±12 cm sul bersaglio. In volo la freccia segue la direzione e oscilla un po', poi si raddrizza; si pianta di 9 mm.
  Fuori dal bersaglio: si pianta nell'anello di gomma (0 punti), rimbalza sull'anello di luce o sul legno e cade.
  Vicino a un filo (entro 1,2 mm) può rimbalzare fuori (cursore). Ogni tiro ha anche un piccolo errore a caso della
  mano, e il mirino trema.
- **Tre modi** (telefono e computer):
  1. **Scatto col dito**: si trascina piano per mirare (col mouse il mirino segue il mouse), poi uno scatto veloce in
     su e si lascia: la velocità dello scatto è la forza (giusta attorno a 2,2 altezze di schermo al secondo, con la
     tolleranza), lo scatto storto manda la freccia di lato.
  2. **Tieni e lascia**: si mira trascinando (o col mouse, o con le frecce); si tiene premuto «Tira» (o Spazio) e la
     barra della forza sale e scende: lasciando sul verde la forza è giusta.
  3. **Un tocco**: il mirino gira da solo a otto attorno al punto scelto; un tocco su «Tira» (o Spazio) quando passa
     dove si vuole. La forza è sempre giusta.
- **Schermo automatico**: lo schermo del modello scrive i punti che mancano, le tre freccette del turno col totale,
  «SBALLATO» e «CHIUSO IN N FRECCETTE»; una copia piccola sta in alto a destra, perché mirando lo schermo vero è fuori
  vista. Dopo il tiro la vista si avvicina al bersaglio (cursore).
- **Cursori** (⚙): velocità giusta, errore della mano, tremolio, rimbalzi sul filo, quanto si muove la mira col dito,
  quanto si vede, altezza degli occhi, vista vicina, rallentatore, e quelli di ogni modo. «Copia le scelte» mette negli
  appunti modo e valori; restano anche nel browser. «Partita nuova», 501 o 301.
- **Per provare senza dita** (dalla Console): `prova.colpo(x, y)` dice dove arriva e quanto vale un tiro perfetto
  mirato al punto (metri dal centro; `prova.colpo(0, 0.103)` è la tripla 20, 60 punti: è la prova di
  `tests/pagine.test.mjs`); `prova.tira(x, y, { forza, lato })` fa un tiro vero; `prova.stato()`.
- Provato nell'anteprima: punti di bull, 25, triple e doppie; i tre modi con gesti finti (scatto, Spazio tenuto,
  tocco) e il conto del 501 (501 − 60 − 20 − 20 − 20 = 381, turno nuovo dopo tre freccette); sul telefono finto il
  tasto «Tira» col dito. **Non provato con un dito vero**: lo fa il proprietario.

## Giro 2: regole, computer e partita online (19 dicembre 2026)

- **`public/freccette-regole.js`** (telefono e server): punti del bersaglio da un punto in decimi di millimetro interi
  (solo numeri interi e seno e coseno scritti a mano: stesso risultato su ogni telefono e sul server, anche sul filo),
  la freccia nel turno (`freccia`: avanti, fine turno, sballato, chiuso), la partita a turni (`nuovaPartita`,
  `chiTocca`, `segna`, `esce`, `media`), la mira del computer (`miraDelComputer`, `puntoDiMira`, `BRAVURE`).
- **`public/freccette-volo.js`**: misure dell'angolo e parabola dalla mano al bersaglio (`lancio`, `vola`, `inVolo`),
  per disegnare il tiro.
- **Partita a turni** (scelte di Claude, da confermare): i lati tirano uno dopo l'altro perché il bersaglio è uno
  solo; comincia chi ha creato la sala; a squadre il compagno cambia a ogni turno della squadra; chi esce durante il
  suo turno perde il turno a metà; se resta in gioco un lato solo la partita finisce senza vincitori (come al bowling).
  **40 secondi per freccia**: poi vale zero. Fra una freccia e l'altra 1,5 s (il volo), a fine turno 3,5 s (si
  tolgono le freccette).
- **Il computer** (da soli): mira come un giocatore vero (tripla 20 per fare punti, poi i resti che lasciano una
  doppia comoda: 32, 40, 16…; mai uno sballato se tira perfetto, provato su tutti i resti da 2 a 170) e sbaglia
  quanto la sua bravura: errore della mano di **50 mm** il principiante (media circa 33 a turno, 501 in circa 77
  freccette), **22 mm** da pub (circa 48, 501 in circa 37), **8 mm** il campione (circa 102, tripla 20 quasi 4 volte
  su 10, 501 in circa 17: come i più forti delle gare). Misurato con 30.000 tiri simulati.
- **Online**: `public/freccette-partita.js` (la sala d'attesa e la partita, come `bowling-partita.js`) e
  `server/club/freccette-hub.js` (il premio di 5 gettoni a ognuno di chi vince), agganciato in `worker.js` coi
  messaggi `{type: 'freccette'}` (elenco in cima a `freccette-partita.js`). Da soli il server tiene solo il bersaglio
  occupato (uno alla volta; durante una partita online niente allenamento) e manda i tiri a chi guarda. Chi tira manda
  il punto in cui la freccia si è piantata e cosa ha preso (bersaglio, anello di gomma, anello di luce, legno, terra,
  rimbalzo): il server conta i punti. Come al bowling, il tiro lo calcola il telefono di chi tira.
- **Pagina di prova**: in alto «Allenamento», «Principiante», «Da pub», «Campione»; lo schermo mostra i due resti,
  la media e le freccette tirate; le freccette del computer hanno le alette blu. I modi di tirare sono nel pannello ⚙
  (il 3 già scelto). `prova.salta(secondi, tuo)` manda avanti il gioco senza aspettare i fotogrammi (anche a scheda
  nascosta).
- **Prove**: `tests/freccette-regole.test.mjs` (punti di ogni zona e sui fili, sballato e chiusura, turni anche a
  squadre, chi esce, il computer che chiude da ogni resto, il volo che arriva dove si mira) e
  `tests/freccette-hub.test.mjs` (allenamento, sala con 501/301 e squadre, tiro fuori turno, freccia saltata dopo 40
  s, sballato, chiusura col premio, compagni che si danno il cambio, uscite). Nella pagina di prova: partite intere
  contro le tre bravure. Passano anche tutte le prove normali, il worker impacchettato e le 36 pagine.

## Giro 3: le freccette nella Lobby 3D (19 dicembre 2026)

- **L'angolo** (`public/lobby3d/sala-freccette.js`, chiamato da `sala-biliardo.js`): `models/freccette.glb` (0,75 MB,
  compresso) girato verso la stanza col bersaglio a x 17,75 sul muro sud (z 6); la nicchia va da x 15,80 a 18,95. Le
  freccette e i conti del volo stanno dentro il gruppo del modello (`ANGOLO.root`): stesse coordinate della pagina di
  prova. Urti: la nicchia (sporge 13 cm). Lo schermo `tabellone_schermo` è una tela disegnata dal gioco.
- **Intorno**: quadro «Carambola» a x 14,4 (`lobby3d.js`, `poster`); dietro la nicchia tolte boiserie, montanti e
  battisedia (`trimWall` col tratto «coperto» x 15,8-18,95: zoccolo e cornice restano); tolta la cassa acustica
  dell'angolo sud-est del biliardo, che pendeva davanti alle doghe (`sala-giochi.js`); lo sgabello sud a x 17 parte
  da x 16,4, fuori dalla corsia di tiro (`sgabelli.js` e `server/club/club-stools.js`; sull'app vera uno sgabello già
  salvato lì resta dov'è finché qualcuno non lo sposta); tolti due posti del portale sul tappeto (`scivolo-posti.js`).
  Luci calcolate del biliardo rifatte (`node scripts/sale-luci.mjs biliardo 2048 1024 --luci-codice --finale`).
- **Il gioco** (`public/lobby3d/freccette.js`, agganciato in `macchinette.js` come il bowling; i messaggi del server
  arrivano da `app.js`, evento `binottoland-freccette`): alla pedana «Usa · Gioca a freccette» → «Da solo» (Allenamento,
  Principiante, Da pub, Campione; 501 o 301) o «Online» (sala d'attesa: 501/301 e formato li sceglie chi crea, le
  squadre ognuno, «Via!» di chi crea). Si gioca dagli occhi dietro la pedana, con la vista stretta sul bersaglio, il
  mirino che gira (trascinando, o con le frecce), «Tira (Spazio)» e lo schermo piccolo in alto a destra; dopo il tiro
  la vista si avvicina un momento. Le freccette di chi tira le vedono tutti (anche l'allenamento e il computer degli
  altri). Il bersaglio lo usano in tanti (partita online): per le freccette niente «occupato» delle macchinette, decide
  il server. Chi guarda vede lo schermo della nicchia: invito, allenamento di qualcuno, sala d'attesa, partita (da 3 a 8
  una riga per lato), chi vince.
- **Pagina di prova**: `anteprima/_prova-freccette-lobby.html` (server vero nella pagina e «Carla», un'amica finta che
  tira attorno alla tripla 20). `prova.vai()`, `prova.tasto('Online')`, `prova.carla.entra()`, `prova.tiro(x, y)`.
  Nella prova delle pagine (pesante: le parti sono diventate cinque, anche in `.github/workflows/tests.yml`).
- Provato nell'anteprima (telefono finto): menu, allenamento coi tre tiri e la vista vicina, partita online a 301 con
  Carla fino a «Hai vinto! +5 gettoni». Trovato e corretto: col server che risponde subito la mia freccia dopo restava
  bloccata (l'attesa della risposta si scriveva dopo l'invio).

### Prima prova del proprietario sull'app (19 dicembre 2026)

- «Il mirino gira troppo veloce, rallentalo»: giro da 0,45 a **0,22 giri al secondo** (un otto ogni 4,5 s) e tremolio
  da 0,6 a 0,4 volte al secondo, nella Lobby (`TIRO` in `freccette.js`) e nella pagina di prova.
- «Non lo vedo nell'app»: il mirino era un cerchio sopra la pagina, messo con la misura del riquadro della Lobby; nell'app
  di Telegram la tela della scena non coincide col riquadro e il cerchio finiva fuori posto. Ora è **disegnato sul
  bersaglio, dentro la scena** (anello bianco col bordo nero, croce, sempre davanti al bersaglio): si vede in ogni
  schermo. Provato nell'anteprima col telefono finto.
- Seconda prova (foto dall'app): mirino visto, ma «aumenta velocità e movimento»: giro **0,32 al secondo, largo 34 mm**,
  tremolio 7 mm a 0,5 al secondo (Lobby e pagina di prova). Nella foto il **bersaglio era nero** (solo fili e numeri):
  con Media e Alta le luci calcolate lo scurivano (nel calcolo sta dentro l'anello di luce e la sala gli dà pochissima
  luce). Bersaglio, fili, numeri, anello di gomma, anello di luce e telecamere sono ora fuori dal calcolo
  (`userData.mobile` in `sala-freccette.js`) e hanno la luce del gioco; luci calcolate del biliardo rifatte senza di
  loro. Provato con la grafica Alta nell'anteprima: colori del bersaglio a posto.

## Giri dopo

1. Pagina di prova del tiro: fatta (sopra); scelto il modo 3, «Un tocco».
2. Regole, computer e partita online: fatto (sopra).
3. Nella Lobby 3D: fatto (sopra). **Da provare dal proprietario su staging**, meglio in due telefoni.

## Grandezza del tabellone (25 dicembre 2026)

Scelta del proprietario («in multiplayer il tabellone è troppo piccolo»): lo schermo piccolo dei punti in alto a destra è
largo il 100% della pagina col telefono in verticale e il 32% sul computer e col telefono in orizzontale (`.l3d-frec-tv`
in `public/lobby3d/freccette.js`).
