# Roulette della sala giochi (Lobby 3D)

## Scelte del proprietario (5 dicembre 2026)

- **Dove:** nella sala giochi, nel posto vuoto tra il muretto del Binotto Simulator e le slot moderne, sotto il quadro
  di Binottoland (riferimento: una foto della Lobby col posto cerchiato). Va lasciato libero il passaggio davanti alla
  porta segreta della sala della sicurezza.
- **Tavolo come la foto di riferimento** (un tavolo da roulette di design; solo lo stile, senza il marchio del
  produttore): bordo di legno scuro a goccia con le fessure per le fiches e i portabicchieri, panno grigio coi numeri
  e le scritte francesi (PASSE, MANQUE, PAIR, IMPAIR, i rombi rosso e nero, le dozzine P, M, D), ruota di legno con
  la croce cromata in mezzo e il porta-fiches del croupier, poltroncine di velluto bordeaux sul piede bianco.
- **Roulette europea, uno zero:** numeri da 0 a 36. Puntate classiche: numero pieno, cavallo, terzina, carré,
  sestina, dozzine, colonne, rosso/nero, pari/dispari, alto/basso (passe/manque).
- **Pagamenti come la roulette vera:** pieno 35, cavallo 17, terzina 11, carré 8, sestina 5, dozzina e colonna 2,
  semplici 1. Restituisce il 97,3% (per lo zero). Niente jackpot.
- **Si punta in fiches** da 1, 5, 10 e 25, al massimo 100 fiches a giro a testa.
- **Fiches comprate al tavolo** (scelta del 5 dicembre, dopo le prime prove): seduti si comprano con 1 · 5 · 10 ·
  20 BTN (1 BTN = 5 fiches, come il cambio in gettoni: 1 fiche vale 1 gettone) o con tutti i gettoni del saldo
  (1 gettone = 1 fiche). Le vincite tornano nella pila di fiches davanti al posto (niente vassoio). Quando ci si alza,
  o si chiude l'app, le fiches tornano da sole BTN e il resto in gettoni (7 fiches = 1 BTN e 2 gettoni), con un
  avviso.
- **6 posti.** Da soli la pallina parte quando si preme «Lancia»; in due o più parte un conto alla rovescia di 20
  secondi per puntare tutti, poi la pallina gira per tutti.

- Dopo le altre foto (5 dicembre): **panno verde** (non grigio), materiali veri fatti in Blender (moquette, panno,
  velluto, legno), **tappeto** sotto il tavolo, **sedili imbottiti**, **poltrone girevoli**, **fisica vera** della
  pallina e della ruota; prima il modello fatto bene, senza spigoli, poi il codice.

## Modello (5 dicembre 2026)

`blender/roulette.blend` (dentro gli script `roulette_build.py` e `roulette_materiali.py`, copie in `blender/`) →
`public/lobby3d/models/roulette.glb` (circa 72.000 triangoli, 2,5 MB con le trame). Z in alto, la ruota verso +Y,
il fondo verso -Y (nel GLB: la ruota verso -Z); tutto all'origine; misure vere: lungo 2,45 m, largo 1,36, panno a
76 cm. Superfici lisce (ombre morbide, spigoli solo oltre 38 gradi).

- `tavolo`: fermo. Fascia tortora sotto il bordo, piano, due piedi a clessidra (cono, fascia scura coi fili cromati,
  base a sette scalini), ruota ridotta (WS 0,76): conca in noce (labbro, **pista della pallina** a raggio 0,283 e altezza 0,822,
  piano inclinato da 0,274 a 0,23 con 8 rombi cromati), anello nero spesso attorno (raggio 0,357), fondo delle fessure con le
  fiches coricate, portabicchieri cromati.
- `porta_fiches`: fascia nera ad arco attorno al davanti della ruota, estremità tonde, 9 tacche a U con le pile di
  fiches in piedi.
- `bordo`: legno laccato prugna, sezione arrotondata, con le **fessure per le fiches** (6, una per posto) e i **7
  portabicchieri** scavati (taglio booleano, uno alla volta).
- `panno`: UV da 0 a 1 sul rettangolo x da -0,55 a 0,55, y da -0,92 a 1,25 (u da sinistra a destra guardando dal
  fondo, v dal fondo alla ruota). Il tabellone è già disegnato sul panno (`roulette_tavolo.py`).
- `rotore`: gira attorno a Z, origine al centro della ruota all'altezza del panno. Anello dei numeri da raggio 0,192
  a 0,22 (materiale `numeri`, UV piane sul quadrato del piatto: le disegna il gioco), 37 caselle da 0,152 a 0,19 con
  le palette cromate, cono e croce cromata coi bracci torniti.
- `pallina`: avorio, raggio 9 mm.
- `poltrona_base_0…5`: piede fermo (base tonda con l'anello dorato, cono); `poltrona_0…5`: **guscio girevole**
  (origine sull'asse, all'altezza del perno; davanti aperto verso il tavolo), tortora fuori, velluto dentro
  **imbottito a canali**, cuscino bombato coi bottoni.
- `tappeto`: 3,1 × 3,5 m, spesso 1,4 cm col bordo smussato, moquette a disegno da casinò (richiesta del proprietario:
  rosso più acceso e disegno nuovo: graticcio d'oro a rombi, in ogni rombo un medaglione con l'anello nero e la
  rosetta d'oro; cornice nera e oro; pelo). Porta-fiches più corto, con le due estremità tonde lontane dal bordo.
- Trame cotte in `blender/textures/` (panno verde, velluto, legno, noce, moquette).

### Ruota, tabellone, fiches e fisica (5 dicembre 2026, richieste del proprietario)

- **Numeri della ruota** fatti in Blender (`blender/roulette_numeri.py` → `textures/numeri.png`): 37 settori
  nell'ordine europeo, rossi e neri, lo zero verde, numeri bianchi letti da fuori, filetti d'oro. La casella k
  (`WHEEL[k]` in `public/roulette-rules.js`) è centrata all'angolo 2πk/37 del piatto, da +X verso +Y visto
  dall'alto.
- **Tabellone sul panno** in stile francese come le foto (`public/roulette-tavolo.js`: caselle, `betAt(x, y)` dove
  tocchi → che puntata, `betSpot(chiave)` dove si mette la fiche; disegnato da `blender/roulette_tavolo.py` tramite
  `node scripts/roulette-tavolo.mjs` → `textures/panno_tavolo.png`): zero in cima a punta verso la ruota, 3 colonne
  e 12 file, a sinistra PASSE, PAIR e il rombo nero, a destra MANQUE, IMPAIR e il rombo rosso, in fondo le dozzine
  «12» con P, M, D ai due lati e le colonne sotto i numeri.
- **Fiches** disegnate in Blender (`blender/roulette_fiches.py` → `textures/fiches.png`): 1 bianca, 5 rossa, 10 blu,
  25 verde, con sei inserti sul bordo, l'anello, il centro chiaro col valore e BINOTTOLAND; il fianco prende il bordo
  del disegno (strisce). Nel modello: pile nelle tacche del porta-fiches, rotoli coricati nelle fessure, e
  `fiche_1`, `fiche_5`, `fiche_10`, `fiche_25` da sole (nascoste sotto il piano, le copia il gioco).
- **Fisica della pallina e della ruota** (`public/roulette-fisica.js`, la stessa per il gioco e per Blender): la
  pallina corre sulla pista al contrario del piatto e rallenta; sotto 5,2 rad/s scende sul piano inclinato (gravità
  verso il centro, momento angolare che si conserva meno l'attrito), sui rombi salta e perde velocità; sull'anello dei
  numeri il piatto la trascina; fra le palette rimbalza (o le salta se è alta abbastanza) finché la velocità rispetto
  al piatto è finita. Un giro dura 9-10 secondi (5,5 sulla pista). Il numero lo decide il server: il piatto parte
  girato di un numero intero di caselle perché la pallina finisca lì (`giro(seme, casella)`); il giro della pallina
  non cambia. Anteprima in Blender: `node scripts/roulette-giro.mjs [seme] [numero]`, poi `blender/roulette_giro.py`
  (fotogrammi chiave su pallina e piatto, 60 al secondo, Play nella linea del tempo). Provato: seme 5 → 17.
- Ordine per rifare tutto in Blender: `roulette_fiches.py`, `roulette_build.py`, `roulette_materiali.py`,
  `roulette_numeri.py`, `roulette_tavolo.py`, poi (facoltativo) `roulette_giro.py`. Il modello esportato pesa circa
  3,9 MB e 105.000 triangoli (le fiches nelle pile e nelle fessure sono quasi un quarto): da alleggerire se il
  telefono fatica.

## Gioco (5 dicembre 2026)

- **Server** (`server/club/club-roulette.js`, chiamato da `messaggi.js`): un tavolo solo nello spazio della Lobby
  (chiave `roulette`): giro, fase (puntate o gira), conto alla rovescia, seme e numero, posti, fiches, ultimi 12
  numeri, pila di fiches di ognuno (`fiches`, per persona) e la pila prima delle vincite (`prima`). Messaggio
  `{type: 'roulette', action}`: `stato`, `siedi` (seat 0-5), `alzati`, `compra` (btn 1 · 5 · 10 · 20, o gettoni:
  true per tutti i gettoni del saldo; `rouletteBuy` in `club-wallet.js`), `punta` (key, amount 1 · 5 · 10 · 25),
  `togli`, `lancia`, `tempo`. La fiche puntata esce dalla pila; torna nella pila con «togli» o se il posto si libera
  prima del giro. Chi si alza o non è più collegato da 65 s riavrà la pila in BTN e il resto in gettoni
  (`rouletteCash`), a chi si alza arriva `roulette-no` con why `cambio` e quanto ha riavuto. Da soli «lancia» fa
  girare subito; in due o più alla prima fiche partono 20 secondi e poi gira (un telefono qualsiasi manda «tempo»).
  Numero con numeri a caso crittografici (0-36 senza sbilanciamenti) e seme per la fisica; le vincite (puntata
  compresa) tornano nella pila. Dopo 13 secondi dal giro si ricomincia. Il server risponde a tutti nel club con
  `{type: 'roulette', …}` (l'app lo passa alla Lobby con l'evento `binottoland-roulette`); `roulette-no` dice perché no
  (posto occupato, fiches, BTN, gettoni, massimo). Il vassoio `roulette` resta solo per vecchie vincite (prima del
  cambio si vincevano gettoni) e si prende ancora con «Prendi» (P) seduti.
- **Lobby 3D** (`public/lobby3d/roulette.js`, posto in `macchinette.js`): tavolo a x -16,72, z 3,86, con la ruota
  verso il muro di fondo (vedi sotto, «Posto nella sala»); le sei poltrone sono i posti «Roulette (E)» (`roulette-0` … `roulette-5`). Seduti: la visuale
  dagli occhi, sulla poltrona, verso il tabellone (e libera tutto intorno); un tocco sul panno mette la fiche scelta sulla puntata di quel punto
  (`betAt`), tasti «Fiche 1 · 5 · 10 · 25» (1-4), «Togli» (T), «Lancia» (Spazio, solo da soli); sopra la riga
  «Compra fiches: 1 BTN · 5 BTN · 10 BTN · 20 BTN · N gettoni»; la riga dice le fiches, la puntata, il conto alla
  rovescia e gli ultimi numeri. Le fiches puntate di tutti stanno sul panno in pile (le più grosse sotto), un po'
  spostate per posto. **La pila di ogni posto** sta sulla striscia di panno libera accanto al tabellone (ai lati x
  ±0,51, in fondo y -0,86), in colonne da 25, 10, 5 e 1 (al massimo 20 fiches a colonna). Il giro: ruota e pallina seguono la fisica (`giro(seme, casella)`), la visuale va
  sopra la ruota e poi torna; quando la pallina si ferma «Esce il N colore» e il segnalino di cristallo sul numero.
  Tra un giro e l'altro il piatto gira piano con la pallina nella casella dell'ultimo numero. **Poltrone girevoli**:
  ognuna ha la sua inerzia (molla con l'attrito): da occupata guarda il tavolo, quando ci si alza gira e torna piano
  un po' storta.
- **Il numero non si svela prima del tempo**: il server mette la vincita nella pila appena gira, ma finché la
  pallina non è ferma il telefono fa vedere la pila di prima (`prima`), non fa vedere «Prendi» (né il tasto P
  prende) e la riga dei numeri usciti non mostra quello nuovo; il server manda prima lo stato del giro e poi il
  portafoglio. A pallina ferma la riga dice
  «Uscito il N»; dopo 13 secondi le fiches tornano via.
- **Conto alla rovescia**: parte ogni volta che al tavolo ci sono due o più persone e fiches sul panno, anche se il
  secondo si siede dopo la prima fiche; se le fiches vengono tolte tutte si spegne (un tempo già scaduto non fa
  girare subito la fiche dopo).
- Prove: `tests/club-roulette.test.mjs` (regole e 97,3%, tabellone, 25 giri della fisica che finiscono sul numero
  voluto, server: posti, fiches comprate coi BTN e coi gettoni, pila, da soli e in compagnia, conto alla rovescia,
  vincite nella pila, ricambio in BTN e gettoni quando ci si alza o si va via).
  Prove fatte il 5 dicembre 2026: 200.000 mosse a caso di 4 giocatori sul server (i gettoni tornano sempre, nessuno
  seduto due volte, niente fiches senza posto); 2000 giri della fisica (9-11,6 secondi, sempre sul numero voluto,
  tutte le caselle escono in modo uguale); nell'anteprima col server vero dentro la pagina, da soli e in due con un
  giocatore finto (conto alla rovescia, fiches dell'altro, vincita nascosta fino al numero, «Prendi» con P). Dopo le
  fiches comprate al tavolo: 100.000 mosse a caso (il valore in BTN, gettoni, pila e fiches sul panno torna sempre),
  40.000 giri da soli (resa 99,6% contro 97,3%, dentro la variazione del caso; numeri da 1002 a 1167 volte su 1081
  attese); nell'anteprima: comprare con 10 BTN e coi gettoni, pile davanti ai posti, pila ferma durante il giro,
  alzarsi con 255 fiches = 51 BTN.

## Posto nella sala, tappeto, vista da seduti e tabellone più grande (5 dicembre 2026, dopo le prove)

- **Posto scelto dal proprietario in Blender** (`blender/sala-giochi.blend`): copia della sala giochi presa dalla
  Lobby 3D (collezione «Da spostare» con roulette, slot, flipper, cabinati, sgabelli, balilla e quadro; la stanza è
  bloccata; ogni oggetto ha le proprietà `lobby_x`, `lobby_z`, `lobby_giro` con dove stava). Il proprietario sposta,
  salva, e le nuove posizioni si riportano nel codice. La roulette sta a x -16,72, z 3,86 (6 dicembre, arrotondata),
  girata di 180 gradi (la ruota verso il muro di fondo, z +6): `RT` in `macchinette.js` (`rtWorld` vale per ogni giro).
  **7 dicembre:** spostata dal proprietario a x -16,81, z 4,13 e il tappeto a x -16,86, z 3,73 (`TAPPETO`), per far
  posto al blackjack (`docs/blackjack.md`); la ruota resta a 53 cm dal muro di fondo, quindi l'urto della roulette
  arriva fino al muro e dietro non si passa. Spostati anche lo
  sgabello verso il balilla (-13,86; 1,54: `sgabelli.js` e `server/club/club-stools.js`) e il quadro di Binottoland
  (z 3,81: `bacheca.js`). Un separé di legno e velluto è stato provato e poi tolto.
- **Tappeto grande** (`blender/tappeto_roulette_build.py` → `models/tappeto-roulette.glb`, trama
  `blender/textures/moquette_grande.png`): dal 6 dicembre si sposta con la roulette (centro x -16,7, z 3,58: da x -18,7 a -14,7 e da z 1,42 a 5,73, circa 30 cm
  dai muri); stesso
  disegno della moquette con i medaglioni della stessa grandezza. Il tappeto dentro `roulette.glb` la Lobby lo toglie.
- **Vista libera da seduti**: trascinando col dito o col mouse (o con le frecce) ci si gira tutto intorno e si guarda
  su e giù; un tocco breve sul panno mette la fiche, una trascinata no. Gli occhi sono sulla poltrona all'altezza
  della testa del personaggio seduto (1,34 m).
- **Gli altri ti vedono seduto**: da seduti la posa che va agli altri è quella «seduto» del cinema (station `seat`:
  sulla poltrona, girati verso il tavolo, la testa che gira dove guardi): `seatPose` in `roulette.js`, mandata con
  `heldPose` di `macchinette.js`.
- **Tabellone più grande e nitido** (da seduti in fondo i numeri si leggevano male): colonne dei numeri da 14 cm
  (erano 10), file da 8,5 (erano 8), il tabellone da x -0,45 a 0,45 e da y -0,805 a 0,385; cifre in grassetto più
  grandi, righe più spesse, immagine del panno 1520×2880 (era 1081×2048), e nel gioco il filtro anisotropo sul panno.
  `roulette_tavolo.py` va anche con Blender in sottofondo.
- **Occhi da seduti in tutta la Lobby** (sgabelli e cinema, `movimento.js`): la vista era a 1,12 m da terra, sotto
  la testa del personaggio seduto (si guardava dal petto); ora 1,29 m, come in piedi (1,45) meno i 16 cm di cui scende
  il corpo da seduti.

## Rimbalzi e suoni della pallina (6 dicembre 2026, richiesta del proprietario)

- **Più rimbalzi nelle caselle** (prima andava quasi subito nella casella: 0,75 s e una casella attraversata): cade
  dall'anello sulle palette e rimbalza; sulle palette, se è veloce, spesso la prende di striscio, vola e passa oltre
  (perde poco), se no ci sbatte e torna indietro; ricadendo rimbalza ancora (0,42); l'anello e il fondo delle caselle la
  trascinano meno. Su 400 giri: nelle caselle da 1,3 a 2 secondi, 6-9 palette, 2-4 ricadute, in media 9 caselle
  attraversate; si ferma al massimo dopo 10,6 secondi (il giro dura 13); tutte le 37 caselle escono.
- **Suoni** (`lobby3d/roulette-suoni.js`, fatti con l'audio del browser, seduti o a meno di 8 m): la fisica segna i
  momenti in cui la pallina colpisce qualcosa (`suoni` di `simula`: scende dalla pista, rombo, ricaduta, caselle,
  paletta, ferma) e ogni telefono li suona al momento giusto, uguali per tutti; in più il rotolio continuo che segue la
  velocità (chiaro sulla pista, più sordo sul piatto, col battito dei giri), il lancio e il clic della fiche sul panno.
  Chi arriva a giro iniziato non sente i colpi già passati.
- Alla roulette il tasto «Prendi» (vincite vecchie nel vassoio) sta sopra la riga «Compra fiches» e non si accavalla.
## Da fare

- Provare su staging col server vero, in due su due telefoni (collegamenti veri, orologi diversi).
- Modello pesante (3,9 MB, 105.000 triangoli): alleggerire le fiches nelle fessure se il telefono fatica.