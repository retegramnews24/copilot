# Bowling

Sala nuova dietro la sala biliardo, che diventa «biliardo e bowling» (richiesta del proprietario, 18 dicembre 2026).
La sala è fatta in Blender ed è nella Lobby 3D (su staging dal 18 dicembre 2026); il gioco viene dopo.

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
  come in Blender); il gioco.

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

## Il gioco: regole decise dal proprietario (18 dicembre 2026, sera)

Chieste con le domande a scelta; il gioco è ancora da scrivere.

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
- Vale la fisica già provata in Blender (più sotto): i valori vanno portati nel gioco, uguali per telefono e server.

## Da decidere col proprietario

- Come si danno mira, forza ed effetto mentre il personaggio corre (si prova in una pagina dell'anteprima).
- Cosa mostra il muro LED (proiezioni: film del cinema, punti, altro) e i televisori in mezzo agli schermi.
