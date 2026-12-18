# Bowling

Sala nuova dietro la sala biliardo, che diventa «biliardo e bowling» (richiesta del proprietario, 18 dicembre 2026).
La sala è fatta in Blender ed è nella Lobby 3D (su staging dal 18 dicembre 2026). Il gioco: giro 1 fisica e pagina
di prova del tiro («Il tiro: pagina di prova»), giro 2 il gioco vero nella Lobby, da soli e da 2 a 8 anche a squadre
(«Il gioco nella Lobby»).

## Nella Lobby 3D

Il proprietario, 18 dicembre sera: «adesso dobbiamo integrare su staging, avrò chiaramente i controlli luce di questa
sala pure, poi implementiamo il gioco», «includerla ovviamente nel caricamento iniziale».

- **Dove**: dietro il muro di fondo della sala biliardo (x 19-19,3). Si entra dalla porta ad arco a destra della
  rastrelliera (centro z 1,6, larga 1,4 m, alta 2,6), con l'insegna «BOWLING» dai due lati. La sala va da x 19,3 a
  50,5 e da z −7,78 a 7,78. In alto sullo schermo c'è scritto «Sala bowling».
- **Codice**: `public/lobby3d/sala-bowling.js` (muri, pavimento, soffitto, urti, luci, insegna, muro LED, schermi) e
  `bowling-misure.js` (le misure, le stesse di `blender/bowling_build.py`; in Blender (x, y, z), nella Lobby
  (x, z, −y)). Il muro di fondo del biliardo è in `atrio.js` (due mezzi muri da 15 cm, uno per sala: `wallZ2` di
  `muri.js`), la boiserie in `lobby3d.js` (`TRIM.bowling`, uguale al biliardo ma con materiali suoi, così i pezzi
  uniti restano di una sala sola).
- **Modello**: `models/bowling.glb` (220 KB compresso, 85 mila triangoli): piste, divisori coi neon, caricatori,
  divani, tavolini, schermi, faretti, cornici della porta, uniti per materiale e già al loro posto. Lo scrive
  `esporta()` di `blender/bowling_build.py`; **si lancia con un Blender a parte**, non in quello aperto:
  `"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b blender\sala-biliardo-bowling.blend -P
  blender\bowling_esporta.py`, poi `node scripts/comprimi-modelli.mjs public/lobby3d/models/bowling.glb`.
  (Nel Blender aperto la prima versione lo faceva chiudere: scorreva l'elenco degli oggetti mentre ne creava.)
  I divani escono senza la suddivisione (56 mila triangoli in otto, con la suddivisione erano un milione).
- **Birilli e palle** sono un pezzo solo ripetuto (a istanze: 80 birilli, 40 palle coi loro colori): li muoverà il
  gioco. **Schermi e muro LED li disegna il codice** (i pezzi di Blender hanno la mappa da 0 a 1): schermi dei
  punti, tablet, muro LED coi trattini e i numeri delle piste; i televisori in mezzo sono spenti.
- **I disegni fatti coi nodi di Blender non entrano nel modello** (il proprietario, 18 dicembre notte: «non ci sono
  le texture di Blender su palle etc»): il file `.glb` porta colori e immagini, non i nodi (rumore, mattoni). Rifatti
  nel codice della sala: le **palle di marmo a due colori** (lo stesso rumore di `palla_marmo`, calcolato dal
  programma grafico della palla: primo colore dell'istanza, secondo colore e «seme» in più per istanza, così ogni
  palla ha le sue macchie; colori di Blender), la **vena del legno** sulle doghe di piste e rincorsa, il **soffitto a
  pannelli da 60 cm** con la fuga scura. Un disegno nuovo fatto coi nodi in Blender va rifatto così, o cotto in
  un'immagine prima di esportare.
- **Urti**: oltre la linea di fallo non si cammina; divani, tavolini e caricatori fermano.
- **Luci**: tre luci del gioco (rosa sulle piste vicine, arancio sulle lontane, blu-viola su divani e rincorsa),
  forti perché la sala è lunga 31 m; neon, faretti, muro LED e schermi brillano da soli. I muri hanno il rosso del
  biliardo più scuro (`MURO_BOWLING`), perché qui le luci calcolate non ci sono ancora. I materiali di Blender con
  la vernice diventano materiali normali (meno programmi grafici).
- **Pannello Luci** (🛠, zona Luci): c'è «Sala bowling» con «Attuale» e sei combinazioni (Sala al neon, Piena luce,
  Serata disco, Torneo, Neon bassi, Solo il muro LED), che si salvano sul server come per le altre sale.
- **Caricamento iniziale**: il modello passa dal caricatore comune (conta nella barra), il modulo è nell'elenco dei
  precaricati di `index.html` e la sala è nel giro di preparazione sotto la schermata di avvio (`luci.js`, `GIRO`).
- **Porte come finestre** (`portali.js`): la sala si disegna solo se si vede dall'arco. La sua zona è più larga della
  sala, perché i pezzi uniti per materiale sono grandi quanto la sala e devono starci dentro.
- **Fatto insieme**: luci calcolate della sala biliardo rifatte (`node scripts/sale-luci.mjs biliardo
  --luci-codice`: il muro di fondo e la boiserie sono cambiati; stessa tinta di prima, 174 pezzi) e impronta della
  Lobby riscritta (`node scripts/impronta-lobby.mjs`: 75 oggetti, 3 luci, 10 muri e 23 urti in più, 202 mila
  triangoli; i cabinati 3 e 4 erano ancora segnati «Binotto GT» invece di «Binotto Rally»).
- **Da fare**: luci calcolate e riflessi veri per la sala bowling (oggi le piste non riflettono birilli e muro LED
  come in Blender); cosa mostrano muro LED e televisori.

## Blender

- File: `blender/sala-biliardo-bowling.blend`. Dentro c'è **solo la sala bowling col muro d'ingresso e l'arco** (il
  proprietario, 18 dicembre: «rimuovi tutto il resto che non sia l'arco d'ingresso e tutta la sala bowling»). La
  Lobby presa dal gioco (atrio, biliardo, poker) è nella copia `blender/sala-biliardo-bowling-con-lobby.blend`.
  La sala è nella collezione «Sala bowling», fatta da `blender/bowling_build.py` (si rilancia nel Blender aperto e
  rifà da capo la collezione; dopo va rilanciato anche `prepara()` di `blender/bowling_fisica.py`). Dalla Lobby
  restano nel file il parquet (`bowling_parquet`) e il pannello della boiserie (`bowling_pannello_boiserie`).
- Coordinate come la Lobby: Blender (x, y, z) = three (x, −z, y).
- **Telecamera «Camera bowling» = il punto della foto**, misurato con la prospettiva (punto di fuga, larghezza delle
  piste ai birilli e alla linea di fallo, diametro delle palle): a 10,3 m dalla linea di fallo, alta 1,66 m,
  obiettivo 52 mm, 3,2° verso il basso, al centro delle piste 5-6. La mette lo script. Da lì birilli, muro LED,
  caricatore e divani cadono negli stessi punti della foto: è il modo per controllare ogni modifica.
  Le altre: «Camera bowling dietro», «Camera bowling vicino», «Camera bowling birilli», «Camera dalla porta» (l'arco
  da fuori). Il soffitto è nella collezione «Bowling soffitto». EEVEE con «Fast GI» spento.
- **Come lavorare qui** (il proprietario, 18 dicembre): prima forma, disposizione e distanze guardando la foto
  ingrandita, le luci per ultime; una cosa per volta con codici piccoli, lui guarda le modifiche in Blender.
- **Come si vede** (fa tutto lo script, in fondo): la sonda «Sonda luce sala» viene cotta, altrimenti EEVEE mette
  nella sala il grigio del mondo e la schiarisce tutta; nel compositore il gruppo «Bagliore bowling» (alone attorno a
  LED e schermi, si vede anche nella vista 3D); colori «AgX - Punchy». Le potenze delle luci sono in cima allo script
  (`P_SALA`, `P_PISTA`…).

## Come è fatta

Dalla foto del proprietario (sala con il muro LED in fondo) e dalle sue correzioni del 18 dicembre.

- **Porta ad arco** nel muro di fondo della sala biliardo (x 19), subito a destra della rastrelliera guardando
  dall'atrio: centro y −1,6, larga 1,4 m, alta 2,6 m in cima all'arco; insegna «BOWLING» rosa dai due lati. In Blender
  il buco è un taglio non applicato sul muro importato; nel gioco vanno cambiati il muro e le due boiserie davanti.
- **Materiali come le altre sale** (il proprietario: «materiali parquet muri cornici etc come nelle altre stanze»):
  parquet dell'atrio, muro rosso pompeiano, boiserie scura fino a 1,2 m coi pannelli di `finiture.glb`, battisedia
  d'ottone, zoccolo, cornice e striscia di luce calda sotto il soffitto come la sala biliardo (`TRIM.pool`).
- **8 piste di misura vera**: rincorsa 4,57 m, pista 18,29 m dalla linea di fallo al birillo di testa, 1,066 m di
  larghezza (39 doghe di acero laccato), canaline, frecce e pallini. Pista 1 a sinistra guardando i birilli.
  **Dal muro d'ingresso alla rincorsa 6 m** (4 m di passaggio dietro, 2 m di divani): con 4 m il punto della foto
  cadeva fuori dalla sala. Rincorsa da x 25,3; linea di fallo a x 29,87, birillo di testa a x 48,16, muro di fondo a
  x 50,46; muri laterali a y ±7,78. La foto ha 10 piste, noi 8: per questo il muro LED è un po' più stretto.
- **8 divani come la foto** (il proprietario, 18 dicembre sera: «nemmeno i divani disposizione e forma», guardando
  la foto): **dritti, lungo le piste, uno di fronte all'altro**, due per coppia di piste, schiena contro schiena con
  quelli della coppia accanto; lunghi 2 m, finiscono dove comincia la rincorsa. Schienale: lastra imbottita alta
  84 cm, tonda in cima, inclinata di 8°; seduta: cuscino spesso 25 cm, tondo davanti, a 45 cm da terra, profonda
  52 cm; tutto a costine; zoccolo scuro rientrato. Fra i davanti delle due sedute 2,06 m (misurato sulla foto).
  **Tavolino basso** in mezzo (55 cm × 1,2 m, alto 45 cm): restano 75 cm per parte per sedersi e passare; finisce
  mezzo metro prima dei divani. Versioni scartate: panche curve di fronte alle piste; panche attaccate al tavolino.
- **4 caricatori come la foto**, uno per coppia di piste, sulla rincorsa fra le due piste. Il portale ad arco della
  prima versione era un'illusione ottica della foto (il proprietario: «guarda bene la foto, non ha quella forma»).
  È una **rastrelliera lunga**: due file di 5 palle una dietro l'altra sui binari, che salgono di 3,5° verso le
  piste; dietro, a un metro, il **cofano blu** tondo in cima (largo 52 cm, alto 77) con la bocca scura da cui
  escono le palle, che scende fino al canale coperto del ritorno; davanti il **piatto verde** (45 cm) sul gambo
  cromato con due puntoni blu, a 33 cm da terra, dove si fermano le due palle davanti (a 3,7 m dalla linea di
  fallo); ai lati **due colonne blu separate** che in cima si allargano e reggono i **tablet**. Tablet: centro a
  1 m, inclinati all'indietro di 40° e girati di 35° verso il divano della loro pista (gli angoli in alto quasi si
  toccano, sotto si aprono), scuri con le scritte chiare. 10 palle: arancio, rossa, blu, azzurra, verde acqua;
  verde, corallo, viola, azzurra, verde.
- **Schermi sopra la rincorsa come la foto, tre per coppia di piste**, attaccati: punti · televisore · punti.
  Schermi dei punti larghi 1,065 m e alti 61,5 cm (48 pollici), televisore largo 1,10 m (oggi spento, nero); bordo
  basso a 2,57 m, a 1,36 m dalla linea di fallo, inclinati di 10° in giù; fra un gruppo e l'altro 36 cm. Schermo dei
  punti a riposo: a sinistra il riquadro con «PISTA» e il numero grande (un terzo), a destra il campo chiaro con
  «pista libera», sotto la barra blu «tocca il tablet per giocare». Prima erano uno per pista, larghi 1,42 m.
- Soffitto chiaro a pannelli da 60 cm (rosa con le luci, come la foto) coi binari dei faretti.
- **10 birilli per pista** (38,1 cm, baricentro a 14,5 cm), mazzo, fossa, sponde nere, luce bianca sui birilli.
- Altezze in fondo, dalla foto: l'apertura dei birilli è bassa (55 cm), il muro LED va da 55 cm a 2,5 m, sopra è
  nero fino al soffitto.
- **Divisori fra le piste come la foto**: fra due coppie una copertura scura piatta (20 cm), fra le due piste di
  una coppia la copertura di legno rossiccio del ritorno delle palle (32 cm). Lungo il bordo di ogni canalina, 3 cm
  dentro la copertura, una ringhiera bassa: tubo di luce chiara (4,4 cm, a 12,5 cm da terra) su montanti neri ogni
  76 cm, pannellino di legno sotto, tappo blu verso la linea di fallo; va dalla linea di fallo fin quasi ai birilli.
  Le strisce LED rosa e blu a filo della prima versione non ci sono più (nella foto non esistono). La palla in
  canalina non tocca la ringhiera (tiro di prova: arriva alla fossa).
- **Rincorsa chiara** come la foto: quasi bianca a doghe sottili, con la luce viola diventa lilla.
- **Muro LED in fondo** su tutta la larghezza, sopra i birilli, coi numeri delle piste sotto: oggi mostra i trattini
  colorati della foto (celle da 34 × 9,5 cm, accesa circa una su due, lunghezze diverse, alcuni più fiochi, colori a
  zone: arancio, verde, azzurro, blu, rosa, rosso, giallo, verde, blu); sarà lo schermo delle proiezioni.
- **Luci: neon, non lampadine** (il proprietario, 18 dicembre: «le luci, i neon invece che lampadine, come da
  foto»). I tubi lungo le piste sono neon crema-arancio molto accesi, uno blu (fra le piste 1 e 2, dalla parte
  della 2); accanto a ogni tubo una striscia di luce vera girata verso la sua pista; i pannellini sotto si
  accendono d'arancio. Sul soffitto i faretti sono **scatole nere rettangolari** sui binari con la faccia sotto
  appena accesa (prima: coni con un dischetto fortissimo, sembravano file di lampadine).
  **Tarate coi numeri**: resa piccola dalla telecamera della foto e colore medio di sei zone confrontato con la
  foto (foto → noi, dopo il secondo giro «divani più blu, piste vicine più chiare, riflessi come la foto»):
  soffitto 174·79·101 → 153·88·109; pista lontana 181·151·160 → 145·126·145; pista vicina 243·198·233 →
  211·190·202; rincorsa 194·188·250 → 219·213·230; muro 48·10·27 → 62·21·24; divano 24·42·135 → 76·80·153.
  Ancora lontani: divani meno pieni di blu, piste lontane meno arancio, rincorsa meno blu.
  **Piste a specchio** (riflesso al massimo, vernice piena, più chiare): ci si riflettono birilli, muro LED e neon.
  Le luci di servizio che nella sala non si vedono hanno il riflesso spento (facevano strisce bianche sul
  pavimento): i riflessi sono solo quelli delle cose vere. Rincorsa satinata. Una luce lilla sui primi 7 m delle
  piste (nella foto vicino alla linea di fallo sono le più chiare). Divani: colore senza rosso (la luce rosa li
  faceva viola), poco riflesso, luce blu sopra. La palla di prova si toglie dopo i tiri.
  Le luci delle piste, dei neon, lilla e della rincorsa **non toccano muri e divani** (collegamento delle luci,
  collezione «Bowling muri al buio»): altrimenti i muri rossi venivano chiari, e nella foto sono quasi neri.
  Attenzione in EEVEE: l'apertura («spread») delle luci ad area non ha effetto, e dopo ogni cambio di luci va
  ricotta la sonda (la luce rimbalzata resta quella vecchia).
- Le altre luci: rosa verso il soffitto, luce calda sulle piste, viola sulla rincorsa, blu sui divanetti, bianca forte sui birilli, piste lucide
  che riflettono il muro LED.

## Fisica (provata in Blender, `blender/bowling_fisica.py`)

Il proprietario: «applica la fisica giusta a palla, parquet, birilli, collisioni; controlla bene tutto con Blender,
prima fai delle simulazioni». Corpi rigidi di Blender (Bullet), 60 fotogrammi al secondo, 20 passi per fotogramma.

- Palla 6,8 kg (15 libbre), raggio 10,9 cm, sfera. Birillo 1,53 kg, forma convessa, baricentro a 14,5 cm (con
  l'origine alla base non cadevano: strisciavano dritti). Pezzi fermi a forma convessa (la «BOX» di Blender sta
  sull'origine dell'oggetto e la palla ci passava attraverso); canaline a maglia.
- Bullet moltiplica attriti e rimbalzi dei due corpi: i valori sono scelti perché diano palla-legno con l'olio 0,04
  (primi 12,19 m), palla-legno asciutto 0,13, palla-birillo 0,12, birillo-legno 0,40, birillo-birillo 0,36;
  rimbalzo palla-birillo 0,61, birillo-birillo 0,56.
- Il lancio: la palla resta «in mano» per 4 fotogrammi, poi è libera e tiene velocità e giri.
- Tiri di prova sulla pista 5 (birilli giù su 10):

| Tiro | Birilli giù | Velocità (m/s) partenza → ai birilli | Tempo ai birilli |
| --- | --- | --- | --- |
| Dritto nella tasca 1-3, senza giri | 10 (strike) | 7,96 → 6,27 | 2,42 s |
| Dritto nella tasca 1-3, rotola a 5 giri/s | 10 (strike) | 7,96 → 6,67 | |
| In pieno sul birillo 1 | 6 (restano 4, 6, 7, 10: «big four») | 7,96 → 6,27 | |
| Nella tasca 1-2 | 10 | | |
| Lenta (5,5 m/s) nella tasca | 10 | 5,46 → 3,92 | 3,83 s |
| In canalina | 0 (la palla resta nella canalina fino alla fossa) | | |
| Gancio da destrorso (5 giri/s, effetto −0,45), nella tasca | 10 (strike) | 7,97 → 6,47 | |
| Gancio che passa nella tasca 1-2 | 6-8, coi birilli che restano | | |

- L'effetto curva come una palla vera: 5 giri al secondo con l'asse girato a metà fanno circa 55 cm di curva in 18 m.

## Fisica del gioco (`public/bowling-fisica.js`, 18 dicembre 2026, notte)

La stessa fisica, scritta per il gioco: un modulo senza grafica, uguale per telefono e server (prova:
`tests/bowling-fisica.test.mjs`).

- **Un motore nostro, piccolo, niente librerie** (in `public/vendor/` ci sono solo three e hls; una libreria di fisica
  pesa centinaia di KB e non dà lo stesso risultato su ogni dispositivo). La palla è una sfera, il birillo è il suo
  **profilo vero** girato attorno all'asse (quello di `bowling_build.py`, col collo: in Blender era la forma convessa),
  col baricentro a 14,5 cm e le masse girate calcolate dal profilo. Urti a impulsi con attrito e rimbalzo, 960 passi
  al secondo, 6 giri del risolutore a passo. Un tiro intero si calcola in circa 0,15 s.
- **Stesso risultato al bit su telefono e server**: nei passi ci sono solo somme, prodotti, divisioni e radici
  quadrate (niente `sin`, `cos`, `hypot`, numeri a caso); il tiro parte da **numeri interi** (millimetri, mm/s,
  millesimi di radiante al secondo: `rilascio()` e `quantizza()`), che sono quelli da mandare al server; il telefono
  va avanti a passi interi (`avanza`) e il server fa tutto il tiro in un colpo (`simula`). La prova confronta le due
  strade numero per numero. `lancioValido()` è il controllo del server sui numeri che arrivano.
- **Valori**: quelli di Blender (palla-legno 0,04 con l'olio e 0,13 asciutto, palla-birillo 0,12 e rimbalzo 0,61,
  birillo-legno 0,40, birillo-birillo 0,36 e 0,56; sponde, canaline, fossa e tenda coi loro). In più: un birillo
  steso che rotola sul legno si ferma (in Blender rotolava per secondi) e 4,5 s dopo il primo birillo toccato «scende
  la spazzola» e si contano. Giù = inclinato più di 30°, steso, in canalina o nella fossa; un birillo spostato ma in
  piedi resta in piedi. Per il secondo tiro `nuovoTiro({ birilli })` rimette solo quelli rimasti, al loro posto.
- **La pista**: legno, olio sui primi 12,19 m, canaline (la conca vera, larga 23,5 cm e fonda 6,5), copertura fra le
  piste, ringhiera col neon, sponde nere ai lati dei birilli, fine del legno, fossa, tenda, macchina sopra il mazzo.
  Uguale per tutte le piste e a specchio (le sponde stanno a 83,8 cm dal centro da tutte e due le parti; nel modello
  dal lato del ritorno palle sono 6 cm più in là: non si vede e così nessuna pista è più facile).
- **La palla torna con Blender**: stessa velocità ai birilli, stesso tempo, stessa curva. I birilli no, numero per
  numero: è un altro motore, e il bowling amplifica ogni differenza. Tiri sulla pista (birilli giù su 10):

| Tiro | Birilli giù | Velocità (m/s) partenza → ai birilli | Tempo ai birilli |
| --- | --- | --- | --- |
| Dritto nella tasca 1-3, senza giri | 10 (strike) | 8,00 → 6,28 (Blender 6,27) | 2,40 s (2,42) |
| Dritto nella tasca 1-3, rotola a 5 giri/s | 10 (strike) | 8,00 → 6,69 (6,67) | |
| Nella tasca 1-2 | 10 | | |
| Lenta (5,5 m/s) nella tasca | 10 | 5,50 → 3,93 (3,92) | 3,81 s (3,83) |
| In pieno sul birillo 1, perfetto al centro | 10 (caso a specchio) | 8,00 → 6,28 | |
| In pieno, 1 o 2 cm fuori centro | 9 (resta il 7 o il 10) · 7 (restano 2-4-7 o 3-6-10) | | |
| Fuori dalla tasca, 10-15 cm dal centro | 8 o 9 (restano 5 e 8, o uno dei due) | | |
| Di lato, 22 cm dal centro | 7 (restano 1, 2, 4) | | |
| In canalina | 0 (la palla resta nella canalina fino alla fossa) | | |
| Gancio da destrorso (5 giri/s, effetto −0,45), nella tasca | 10 (strike) | 8,00 → 6,49 (6,47) | |
| Gancio che passa dall'altra parte del birillo 1 | 7 (restano 3, 6, 10) | | |

- Effetto: 5 giri al secondo con l'asse girato a metà curvano di **56 cm in 18 m** (Blender: circa 55).
- La tasca è larga: dritta a 8 m/s lo strike viene da 3 a 9 cm dal centro (da tutte e due le parti). Differenza da
  Blender: lì il tiro in pieno sul birillo 1 ne lasciava quattro (4, 6, 7, 10); qui il centro perfetto li abbatte
  tutti e appena fuori centro ne restano da uno a tre. Se il gioco risulta troppo facile, si stringe da qui (attriti e
  rimbalzi dei birilli in cima a `bowling-fisica.js`), rifacendo la prova.

## Il gioco: regole decise dal proprietario (18 dicembre 2026, sera)

Chieste con le domande a scelta; il gioco si scrive a giri (fatto il giro 1: fisica e pagina di prova del tiro).

- **Partita: 10 frame veri**, come il bowling: due tiri a frame, strike e spare che contano coi tiri dopo, tiro in
  più al decimo. Massimo 300 punti.
- **Giocatori: da soli o a turni**, fino a 4 sulla stessa pista, come al bowling vero. Chi è in sala vede la partita.
- **Gettoni: come il flipper.** 1 gettone a partita; 5 gettoni a chi supera il record di tutti, anche di 1 punto
  (`docs/gettoni.md`, «Record di tutti»).
- **Come si tira** (parole sue, al posto delle tre scelte proposte: lancio col dito, fionda, tre tocchi): «il
  personaggio deve poter prendere una palla e deve correre, abbassarsi e tirare». Quindi il tiro lo fa il personaggio
  nella Lobby, non un comando astratto: va al caricatore e prende una palla, fa la rincorsa, si abbassa e la lascia.
  Da decidere facendo (prima in una pagina di prova, come per la fionda del ping pong): come si danno mira, forza ed
  effetto durante la rincorsa, da telefono e da computer.
- Vale la fisica già provata in Blender (più sopra): i valori sono portati nel gioco, uguali per telefono e server
  («Fisica del gioco»).

**Cambiate dal proprietario il 18 dicembre 2026, notte** (al posto di «fino a 4 sulla stessa pista» e del gettone da
soli; parole sue: «multiplayer da 2 a 8 giocatori e fino a 4 nella stessa squadra»):

- **Da 2 a 8 giocatori.** Da soli, ognuno sulla sua pista (fino a 8, le piste sono 8), oppure **a squadre** da 2 a 4:
  4 squadre da 2, 3 squadre da 2 o 3, 2 squadre da 4; al massimo 8 giocatori. Ogni squadra sulla sua pista.
- **Squadre: una partita sola a frame alterni** (formato «Baker»): il frame 1 lo tira il primo della squadra, il 2 il
  secondo e così via, il decimo chi tocca.
- **In più giocatori: gratis, 5 gettoni a chi vince**; a squadre 5 a ognuno della squadra che vince (come le gare
  online di Ruggine 89 e Binotto Rally).
- **Da soli è allenamento: gratis, senza record** né premio.
- Il tablet della pista dice «Benvenuti al bowling di Binottoland».

## Il tiro: pagina di prova (giro 1, 18 dicembre 2026, notte)

`anteprima/_prova-bowling.html` (http://localhost:8788/_prova-bowling.html): la sala vera, la pista 5, il personaggio
di Binottoland che tira, la fisica del gioco. **Il proprietario prova i tre modi e i cursori e sceglie; poi si scrive
il gioco.**

- **Cosa fa il personaggio** (`public/lobby3d/bowling-tiro.js`): «Prendi la palla» → va al caricatore, si china sul
  piatto, prende la prima palla della fila (le altre scorrono avanti) e va al punto di partenza con la palla al
  petto; rincorsa: la palla va avanti, scende, il braccio va dietro; al «lascia» si abbassa scivolando sul piede
  sinistro (gamba destra dietro di traverso) e la palla parte quando il braccio passa in basso, a circa 18 cm da
  terra; poi il braccio sale e resta a guardare. La palla tirata torna dal cofano in fondo alla fila. Si tira con la
  destra; alla partenza sta 25 cm a sinistra del centro, così la mano è sulla tasca 1-3.
- **Fallo**: il piede davanti (32 cm più avanti dei fianchi) non deve passare la linea, né prima né dopo aver
  lasciato. Tiro con fallo: zero, i birilli tornano com'erano. Passare la linea con la palla in mano: tiro perso.
- **Tre modi di dare mira, forza ed effetto** (telefono e computer):
  1. **Tieni e lascia**: la mira si sceglie prima (trascinando sulla pista, o ← →; la riga azzurra sulla pista); si
     tiene premuto il tasto (o Spazio): il personaggio corre e la forza sale con la rincorsa; spostando il dito di
     lato si dà l'effetto; si lascia per tirare. Più tardi si lascia più forte è il tiro, ma oltre il rosso è fallo.
  2. **Lancio col dito**: «Vai» e il personaggio corre da solo; vicino alla linea si striscia il dito in avanti:
     veloce = forte, storto = mira, curvo = effetto. Chi non striscia in tempo passa la linea (fallo).
  3. **Tre tocchi**: mira, forza ed effetto vanno e tornano da soli; un tocco ferma la mira (e parte la rincorsa), uno
     la forza, uno l'effetto; la palla la lascia da solo nel punto giusto (qui il fallo non c'è).
  In tutti: ◀ ▶ (A, D) spostano i piedi prima della rincorsa.
- **Cursori** (⚙): velocità e lunghezza della rincorsa, tempo dal «lascia» alla palla, scivolata, forza minima e
  massima (4,5-9 m/s, cioè 16-32 km/h), giri e asse dell'effetto, quanto si può mirare di lato, sensibilità del dito
  nei modi 1 e 2, velocità delle barre nel modo 3, rallentatore per guardare il movimento. «Copia le scelte» mette
  negli appunti modo e valori; restano anche nel browser. I valori di partenza sono `TIRO` in `bowling-tiro.js`.
- **Telecamera** (solo della prova, nel gioco si decide con la Lobby): sopra la spalla destra, poi stacca dietro la
  palla e si alza sui birilli. Tiri 1 e 2 come in un frame (dopo due tiri, o uno strike, birilli nuovi).
- **Per provare senza dita** (dalla Console): `prova.auto({ mira, forza, effetto, piedi, quando })` fa un tiro intero
  e risponde coi birilli; `prova.salta(quando, secondi)` manda avanti il gioco senza aspettare i fotogrammi;
  `prova.vedi('rilascio', 1)` ferma tutto e mostra una posa di fianco (`prova.fermo = false` riparte);
  `prova.tiroDiProva()` è il tiro che fa `tests/pagine.test.mjs` (dieci birilli); `prova.vista()` dice durante il
  tiro dove sta la palla sullo schermo, se three la disegna, se il personaggio la copre e quanto è grande.
- Provato nell'anteprima (computer e telefono finto): i tre modi con tasti e dita finte, strike dalla tasca, tiro
  piano lasciando presto, secondo tiro sui birilli rimasti, fallo passando la linea (con e senza palla), palle che
  scorrono e tornano, pose viste di fianco. **Non provato con un dito vero**: lo fa il proprietario.

### Modo scelto: il 2, col tocco (18 dicembre 2026, notte)

Il proprietario ha scelto il **modo 2** e chiesto: alla fine basta un clic (niente striscio), l'effetto deve
funzionare, la palla si deve vedere per tutto il tiro, telecamera più vicina alla palla per vedere il colpo sui birilli.

- **Come si tira ora**: ◀ ▶ per i piedi; il pallino dell'effetto sulla barra in basso si sposta col dito (o ← →),
  prima e durante la rincorsa («curva a sinistra / a destra / dritta»); «Vai» e il personaggio corre da solo; **un
  tocco sulla pista** lascia la palla: va verso il punto toccato (la riga dalla mano al punto, allungata fino ai
  birilli, come mirando alle frecce), e la forza è quanto è avanti la rincorsa (più tardi, più forte; oltre il rosso è
  fallo). Col mouse la riga azzurra segue il puntatore; Spazio tira dove punta la riga. Lo striscio di prima resta
  nei cursori («Come si lascia: 1 = striscio»).
- **Telecamera**: stacca dietro la palla appena è 2,6 m oltre la linea, le sta a 2,3 m e bassa (0,85-1,2 m), si
  ferma a 3,2 m dal birillo di testa e segue la palla di traverso anche in canalina.
- **Palla che spariva vicino ai birilli (trovato e corretto):** le 40 palle della sala sono un pezzo solo
  (`sala.palle`, a istanze) e three lo disegna solo se la sfera che le contiene è in vista; la sfera era calcolata una
  volta, intorno ai caricatori. Con la telecamera dietro la palla in fondo alla pista i caricatori sono alle spalle e
  non si disegnava nessuna palla. Ora `disegnaPalle` rifà la sfera a ogni passo. **Nel gioco vero vale lo stesso**:
  chi muove le palle (o i birilli) rifà `computeBoundingSphere()`.
- Provato nell'anteprima con computer (1024×768) e telefono in verticale: tiri dritti e con effetto ±0,5 e ±0,8 (curva
  dalla parte giusta), palla disegnata e nello schermo in ogni passo dal lancio alla fossa; coperta solo per un
  dodicesimo di secondo dalla mano che la lascia. Pallino dell'effetto, «Vai» e tocco sulla pista provati anche con
  clic veri. **Da provare dal proprietario col dito vero.**

## Il gioco nella Lobby (giro 2, 18 dicembre 2026, notte)

Il proprietario, davanti al tablet della pista 5: «ma come lo faccio partire il gioco???». Ora si gioca nella Lobby.

- **Come si parte**: si va sulla rincorsa di una pista, davanti al tablet: «Gioca a bowling · pista N» (E, o il tasto
  d'azione sul telefono). Si apre il menu standard: **«Da solo»** (oro) · **«Online»** · ✕.
  - **Da solo** = allenamento: gratis, senza record, 10 frame col tabellone; la pista diventa tua (gli altri la vedono
    occupata e ti vedono tirare).
  - **Online** apre la **sala d'attesa** (o ci entra, se c'è: «Online · entra (n/8)»). Chi l'ha aperta sceglie
    «Ognuno per sé» o 2, 3, 4 squadre e preme **«Via!»** quando va bene; gli altri scelgono la squadra (si entra in
    quella con meno persone). Il «Via!» si accende solo se le regole tornano: almeno 2 giocatori, a squadre almeno 2
    e al massimo 4 per squadra. Si gioca anche da piste diverse: la partita dà a ognuno (o a ogni squadra) la sua
    pista, da sinistra, prima quelle libere (chi si allena su una pista che serve la lascia).
- **Il tiro** è quello scelto (modo 2): quando tocca a te il personaggio va da solo a prendere la palla e si mette
  alla partenza; ◀ ▶ (A D) i piedi, pallino dell'effetto (← →), «Vai» (Spazio), poi un tocco (o clic) sulla pista.
- **A squadre** (formato «Baker», scelta del proprietario): una partita sola per squadra, frame alterni; i compagni
  aspettano uno di fianco all'altro sulla rincorsa.
- **Chi vince**: punti più alti fra chi è ancora in gioco (pari merito: tutti); **5 gettoni** nel vassoio della
  macchinetta del cambio a chi vince, a squadre a ognuno della squadra. Premio solo se alla fine in gioco sono rimasti
  almeno in due (o due squadre).
- **Tempi**: un minuto per tirare (dopo che il tiro prima ha finito di rotolare), poi il tiro vale zero. Chi va via
  dal tablet esce dalla partita; chi ha il telefono fermo 20 secondi esce (la squadra continua coi compagni; un lato
  senza nessuno è fuori e non vince). Chi ha già finito i suoi 10 frame resta nel tabellone anche se va via.
- **Schermi**: sopra ogni pista il tabellone (chi gioca, i 10 frame coi segni X / - F e i totali, il totale, a chi
  tocca o «partita finita»); il tablet dice «Benvenuti al bowling di Binottoland» e «pista pronta» o «pista
  occupata». Sul telefono il tabellone di tutti i giocatori in alto a sinistra.
- **Gli altri si vedono tirare**: il loro tiro arriva coi numeri interi del lancio; il telefono fa fare al loro
  personaggio presa, rincorsa e rilascio e rifà la palla con la stessa fisica (stesso risultato al bit), quindi i
  birilli cadono uguali su tutti i telefoni. Il server conta i birilli rifacendo il tiro (`simula`).
- **Codice**: regole e punteggio `public/bowling-regole.js` (prova `tests/bowling-regole.test.mjs`); sala, sala
  d'attesa e partita `public/bowling-partita.js` (in `public/` perché la usa anche la pagina di prova), il server vero
  `server/club/bowling-hub.js` (aggiunge il premio; prova `tests/bowling-hub.test.mjs`), messaggio `{type:
  'bowling'}`; il gioco nella Lobby `public/lobby3d/bowling.js` (agganciato in `macchinette.js` come ping pong e air
  hockey, posti «bowling-0» … «bowling-7»), schermi e tablet `public/lobby3d/bowling-schermi.js`. I personaggi del
  bowling sono suoi (`makeCharacter`), come quelli del ping pong: la figura della Lobby di chi gioca si nasconde.
- **Pagina di prova**: `anteprima/_prova-bowling-lobby.html` (http://localhost:8788/_prova-bowling-lobby.html): la
  Lobby vera col server del bowling vero dentro la pagina e «Carla», un'amica finta. Dalla console:
  `prova.vai(0)` (davanti al tablet della pista 1, E), `prova.tiro({ mira, effetto, quando })` (il mio tiro senza dita),
  `prova.carla.entra()`, `prova.carla.allena(2)`, `prova.carla.squadra(1)`.
- Provato nell'anteprima: menu, allenamento (tre strike di fila, frame e tabellone), sala d'attesa con le squadre e
  il «Via!», partita contro Carla col suo tiro visto sulla sua pista, fine con «HAI VINTO!», schermi delle piste e
  tablet, telefono in verticale col tocco vero. Le prove del server coprono squadre a frame alterni, tiro saltato e
  uscite. **Da provare dal proprietario su staging**, meglio in due telefoni.

## Da decidere col proprietario

- **Come si tira**: scelto il modo 2 col tocco (sopra); restano da confermare i valori dei cursori dopo la prova
  col dito.
- Cosa mostra il muro LED (proiezioni: film del cinema, punti, altro) e i televisori in mezzo agli schermi.
