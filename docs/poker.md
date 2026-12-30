# Poker della sala segreta (Lobby 3D)

Lavoro in corso: fatti il tavolo in Blender (tappa 2), la stanza arredata (tappa 3) e il gioco, un torneo di Texas
Hold'em (tappa 4, da provare su staging). Manca la chiusura (tappa 5).

## Scelte del proprietario (8 dicembre 2026)

- Tavolo **rotondo**, **6 posti**, **banco automatico** (il computer fa il mazziere), nella **sala segreta**
  (`docs/sala-sicurezza.md`) arredata come sala da poker, colori e stile come la sua foto.
- Comandi delle luci nella sala (colore e intensità): da decidere nella tappa 3.
- Da seduti **vista libera** come al blackjack.
- **Tavolo:** diametro **1,6 m** col bordo, panno a **76 cm**, bordo imbottito nero largo 11 cm, anello nero lucido coi
  portabicchieri (uno per posto, vuoti: ci va solo quello che si ordina al barman), **colonna centrale** nera col piede
  tondo.
- **Panno** rosso con le righe d'oro, con **«BINOTTOLAND» e «TEXAS HOLD'EM»** in oro attorno al cerchio delle carte
  comuni, da parti opposte.
- **Carte e fiches quelle già fatte** (carte del blackjack, fiches della roulette 1 · 5 · 10 · 25).
- **Bottone del mazziere** bianco con la **«B»** di Binottoland.
- **Poltroncine** di velluto rosso trapuntato a rombi su base girevole a stella con le rotelle; metallo (basi,
  portabicchieri, filetti) **ottone dorato**. Davanti, dove ci si siede, i braccioli scendono un po' e finiscono con
  una punta arrotondata (8 dicembre, richiesta del proprietario: prima il guscio finiva con un taglio dritto e piatto).

## Sala da poker (scelte dell'8 dicembre 2026)

- **Chi entra:** come oggi, porta segreta che apre solo l'amministratore; aperta entrano tutti, da dentro chiunque la
  chiude o la riapre.
- **Pareti:** boiserie di legno scuro a riquadri fino a 1,1 m col filetto d'ottone, sopra stoffa antracite.
  Pavimento in parquet scuro, tre vetrate scure col telaio nero sul muro di fondo, tende di velluto rosso scuro,
  tappeto tondo sotto il tavolo.
- **Luci:** lampadario di cristallo sopra il tavolo e 4 applique d'ottone basse; il resto in penombra.
- **Pannello sul muro accanto alla porta**, uguale per tutti quelli nella sala (stato sul server, come radio e porta):
  luci in **due gruppi** (lampadario · applique), ognuno con **8 colori** (bianco caldo, ambra, rosso, viola, blu,
  verde, rosa, bianco freddo) e **intensità**; **musica On/Off** uguale per tutti con **volume personale**, preciso
  soprattutto ai volumi bassi. La musica è **sempre e solo Radio Swiss Jazz**, separata dalla radio del bancone: si
  sente solo dentro la sala.
- **Bar** lungo il muro est, fino al muro della porta, con **6 sgabelli** senza schienale di velluto rosso; piano di
  **marmo nero venato** col bordo d'ottone; specchio fumé con le **mensole illuminate** sotto (luce calda); circa 20
  bottiglie in vista, senza marchi.
- **Barman:** il personaggio del club con camicia bianca, gilet nero e papillon; quando nessuno ordina sta al centro
  del bancone e asciuga un bicchiere col panno. Prepara davanti a tutti.
- **Bevande tutte gratis.** Al bar si preme **«Chiedi al barman»** e si apre il menu con tutto quello che si può
  servire; **ghiaccio a scelta** dove ha senso:
  - cocktail italiani: Negroni, Americano, Spritz, Bellini, Rossini;
  - grandi classici: Martini dry, Manhattan, Old Fashioned, Whisky Sour;
  - freschi: Mojito, Moscow Mule (tazza di rame), Margarita, Daiquiri, Caipirinha;
  - moderni: Espresso Martini, Cosmopolitan, Paloma, Gin Basil Smash; e il gin tonic;
  - bollicine: champagne, champagne rosé, prosecco (in flute; bottiglia nel secchiello del ghiaccio);
  - vini al calice: rosso, bianco, rosato; da dessert: passito, porto;
  - whisky: scotch, bourbon, torbato (liscio o con ghiaccio);
  - amari e digestivi: amaro, limoncello, sambuca, grappa bianca, grappa barricata;
  - distillati bianchi: gin, vodka, rum bianco, tequila; invecchiati: rum scuro, cognac, brandy;
  - analcolici: acqua liscia e gassata, spremuta d'arancia, succo di pomodoro, ginger beer, chinotto, cola (senza
    marchi).
- **Birzebugia non entra** nella sala.
- **Arredi:** credenza nera lucida sul muro ovest coi **tre quadri astratti** (fiches, dadi, semi; oro su nero) e un
  vaso di rose rosse; **mobiletto accanto alla porta col tablet** delle luci e della musica (dal 13 dicembre 2026 su
  staging lampadario, applique e luci della città sono nel pannello delle luci, `pannello-luci.js`, non più nel tablet) (al posto del pannello sul
  muro); vasetto di rose sul bancone; lampadario a tamburo di cristallo; 4 applique d'ottone (due ai lati della
  credenza, due sul muro della porta). Dove stanno oggi porta, camino, mobiletto e applique: «Televisore, stazione,
  camino al centro» più sotto.
- **Porta invisibile anche da dentro:** chiusa, boiserie, riquadri, filetto, stoffa e cornice continuano sopra la
  porta come sul resto del muro (pezzo `porta_boiserie`, attaccato alla lastra che si apre). **Aperta, la lastra
  arretra e scorre verso est**, contro il muro tra la porta e il caminetto (dall'8 dicembre la porta è nell'angolo
  ovest, `security-room.js`). **Stesso colore del muro** (16 dicembre 2026): il pezzo sta sulla lastra, fuori dal
  modello della sala, e non prendeva la foto dei riflessi della sala: rifletteva il cielo chiaro della Lobby e veniva
  più chiaro e grigio del muro, chiusa e aperta. Ora `sala-poker.js` gliela dà (`riflessi(portaB)`). Non ha le luci
  calcolate (non è tra i pezzi `FERMI`): misurata accanto al muro, la differenza è di 1-2 punti su 255.
- **Caminetto classico di marmo nero** (lo stesso marmo del bancone) a destra della porta, da dentro: lesene,
  architrave, mensola col filetto d'ottone, bocca bordata d'ottone, alari e legna, piano di marmo a terra. **Acceso o
  spento dal tablet, uguale per tutti** (stato sul server): fiamme che si muovono, braci, luce calda tremolante e
  scoppiettio leggero.
- **Quadro grande sopra il caminetto:** una mano di poker vista dall'alto (panno rosso, carte, fiches, bottone), a mo'
  di pittura a olio scura e calda, cornice dorata.
- **Fuoco vero nel gioco:** fiamme che tremolano e salgono, braci che pulsano, scintille, luce calda che oscilla.
  **Suono** del caminetto acceso: registrazione vera con licenza libera CC0, «Fireplace Sound loop» di PagDev
  (opengameart.org/content/fireplace-sound-loop; credito non richiesto), ridotta a un giro di 24 s che si ripete
  senza stacco (`public/lobby3d/sounds/caminetto.mp3`, 289 KB, fatto da `blender/suono_caminetto.py`); il volume cala
  allontanandosi. Prova d'ascolto: `/_prova-caminetto.html` nell'anteprima.
- **Fuori dalle vetrate una città di notte in 3D, in stile New York** (palazzi inventati): la sala è a un piano alto,
  davanti c'è un grande parco coi lampioni e oltre i grattacieli con le finestre accese, le corone art déco, le
  antenne con la luce rossa, i serbatoi d'acqua sui tetti, il fiume col ponte. **Riflessi veri** di specchio, vetri e
  lacca (richiesta del proprietario: «cura realisticamente i riflessi»).
  - Nel gioco la città diventa una foto a 360° fatta da Blender (`blender/textures/poker_citta.jpg`) che le vetrate
    mostrano secondo la direzione dello sguardo: camminando nella sala la vista cambia come con palazzi veri
    lontani, senza disegnare la città.
  - Riflessi nel gioco: una foto a 360° della sala (aggiornata quando cambiano le luci) per specchio, vetri e lacca.

## La sala nel gioco (8 dicembre 2026)

- `public/lobby3d/sala-poker.js` (lo crea `porta-segreta.js`, si aggiorna con la porta in `movimento.js`): carica
  `models/sala-poker.glb` e `models/poker.glb`, mette le luci (lampadario, tre luci per le applique e il bar, fuoco),
  gli urti (credenza, mobiletto, caminetto, bar, secchiello, tavolo, poltroncine, sgabelli) e il punto «Tablet della
  sala». La sala si disegna solo da dentro, o da fuori a porta aperta e vicini.
- **Vetrate:** il pannello `notte` diventa una finestra sulla foto a 360° `models/poker-citta.jpg` (punto scelto dalla
  direzione dello sguardo: u = 0,5 + atan2(-x, z) / 2π, v = 0,5 + asin(y) / π).
- **Riflessi:** una foto a 360° della sala da 128 punti (rifatta mezzo secondo dopo ogni cambio di luci) su specchio,
  vetri, lacca nera, marmo, ottone.
- **Fuoco:** le lingue di fuoco ondeggiano e salgono (rumore che scorre nel disegno), le braci pulsano, la luce del
  camino tremola; scoppiettio `sounds/caminetto.mp3` più forte vicino al camino, solo coi suoni accesi.
- **Tablet:** pannello con due righe da 8 colori e un cursore d'intensità (lampadario · applique e bar), caminetto,
  musica, porta, volume della musica (solo per sé, `localStorage` `sala-poker-volume`; il volume vero è il cursore alla
  2,6: preciso ai volumi bassi). Messaggio `{type: 'sala-poker', lampadario, applique, fuoco, musica}`
  (`server/club/messaggi.js`, `server/club/sala-poker.js`): solo da dentro la sala, al più 8 al secondo; stato
  `salaPoker` nell'elenco della Lobby (`lobby-hub.js`), letto da `portafoglio-app.js` (`app.salaPoker()`).
- **Musica:** Radio Swiss Jazz (`https://stream.srg-ssr.ch/m/rsj/mp3_128`, dalla lista delle radio); suona solo dentro
  la sala e dentro la radio del bancone è a zero dappertutto, anche contro i muri e negli angoli (8 dicembre 2026).
  Le due sfumano solo davanti alla porta aperta, nell'ultimo metro e 20 prima della soglia; fuori, lungo i muri, la
  musica della sala non si sente (`suoniDentro` in `sala-poker.js`, `setRoomGain` in `radio.js`). Fuori dalla sala lo
  streaming si chiude.
- Prove: `tests/sala-poker.test.mjs`; nell'anteprima `/_prova-sala-poker.html` (dentro la sala, in silenzio; `?fuori`
  davanti alla porta, `?musica` con la musica accesa).
- **Il poker** (tappa 4): vedi «Il gioco: torneo di Texas Hold'em» e «Il gioco nel codice» più sotto.

## Luci calcolate (12 dicembre 2026, grafica Media e Alta)

Prima prova di «più realismo» (`docs/finiture-lobby.md`, «Grafica»). Con la Bassa la sala resta quella di prima.
- **Come funziona:** Blender, con Cycles, calcola quanta luce arriva su ogni punto dei pezzi fermi della sala (muri,
  pavimento, soffitto, tappeto, bancone, mobili, quadri, sgabelli del bar), con ombre morbide e luce che rimbalza,
  separatamente per i tre gruppi di luci. Tutto in un'immagine sola, `public/lobby3d/models/sala-poker-luci.webp`
  (2048×2048, 3 MB; Blender scrive il `.png`, poi `node scripts/luci-leggere.mjs poker`): rosso lampadario, verde applique e bar, blu caminetto (radice quadrata della luce, il bianco vale
  i «massimi» di `sala-poker-luci.json`), trasparenza = ombra d'ambiente (angoli e fessure). Le luci in Blender sono
  bianche: il gioco moltiplica ogni canale per colore e intensità scelti dal tablet e per il tremolio del fuoco, quindi
  i comandi del tablet e il buio totale funzionano come prima.
- **Nel gioco** (`public/lobby3d/sala-poker-luci.js`): i pezzi fermi prendono una copia dei loro materiali (un pezzo
  con più materiali arriva come gruppo col nome del pezzo e un pezzo per materiale, `bancone_1`…: conta il nome del
  gruppo; fino al 12 dicembre sera prendevano le luci calcolate solo i pezzi con un materiale); la luce
  diretta delle lampade lascia il posto a quella calcolata, la luce generale scende a metà e prende l'ombra d'ambiente;
  il riflesso lucido delle lampade (vernice, ottone, marmo) resta quello del gioco. Forza 1,4 (in Blender la luce cala
  col quadrato della distanza, nel gioco più piano): la sala è luminosa come con la Bassa. Bottiglie, tavolo da poker,
  poltroncine, tende, persone e barman restano con le luci del gioco (il tavolo e le poltroncine fanno ombra sul
  tappeto). L'immagine si scarica solo con Media e Alta.
- **Rifare il calcolo** dopo ogni nuova esportazione di `sala-poker.glb` (che perde la mappa delle luci):
  `blender -b --factory-startup -P blender/sala_poker_luci.py` (circa 4 minuti con la scheda video). Lo script importa
  `sala-poker.glb` e `poker.glb` (il tavolo fa ombra), aggiunge ai pezzi fermi la mappa UV «luci» (sui pezzi senza
  texture è la prima mappa del glb, sugli altri la seconda: il gioco usa quella che c'è), calcola i quattro canali,
  salva immagine e json e riesporta `sala-poker.glb` (nomi, materiali e triangoli uguali a prima). Le posizioni e la
  forza delle luci sono quelle di `sala-poker.js` e `fuoco.js` (`GRUPPI` nello script): se cambiano lì, vanno
  cambiate anche nello script. Dal Blender aperto lavora in una scena a parte, «Luci sala poker».

## Riflessi più veri (12 dicembre 2026, grafica Media e Alta; scelte del proprietario)

Punto due di «più realismo». Con la Bassa i riflessi restano quelli di prima. Codice: `public/lobby3d/sala-poker-riflessi.js`.
- **Riflessi al loro posto (Media e Alta):** la foto a 360° è fatta da un punto solo; prima ogni pezzo lucido la
  leggeva come se la stanza fosse lontanissima e i riflessi «scivolavano». Ora la direzione del riflesso arriva fino
  alle pareti della stanza (la scatola di pavimento e soffitto) e da lì si guarda nella foto: nello specchio dietro il
  bar, sulla lacca e sul marmo le cose stanno al loro posto. Vale per tutti i pezzi della sala e del tavolo.
- **Foto più nitida (Media e Alta):** 256 punti per lato invece di 128. La misura si sceglie quando si crea la foto:
  cambiando grafica vale dalla prossima apertura della Lobby.
- **Specchi veri (solo Alta, solo da dentro la sala): il parquet e lo specchio dietro il barman.** Per ognuno, nei
  fotogrammi in cui si vede, la sala si disegna una seconda volta dalla camera specchiata nel suo piano (come il
  Reflector di three.js, col piano vicino obliquo: dietro lo specchio non si disegna niente), a metà risoluzione, e il
  materiale la usa al posto della foto, sfocata secondo la sua lucidità (il parquet un po' mosso, il vetro netto). Il
  piano dello specchio si ricava dalla scatola del pezzo col materiale `sp_specchio`. Con la Media lo specchio usa la
  foto con i riflessi al loro posto. Nello specchio del pavimento c'è la sala con le persone che ci stanno dentro (i personaggi sono nella
  scena nel punto dove stanno: `soloSala(fai, true)` li tiene); il resto della Lobby no. Non si disegna durante la
  foto a 360°.

## Pezzi tondi più lisci (12 dicembre 2026, richiesta del proprietario: «niente spigoli»)

- Sgabelli del bar, bottiglie, bicchieri, secchiello, lampadario, applique, macchina del caffè e gli altri pezzi tondi
  della sala hanno più lati: con `LISCIO` di `blender/poker_build.py` i solidi di rotazione (`tornio`) e i tubi
  (`cilindro`) hanno almeno un lato ogni 2,5 cm di giro, mai meno di 24 (12 sotto 1 cm di raggio), al massimo 64.
  La seduta degli sgabelli ha il fianco tondo (mezza ellisse) al posto della piega che si vedeva come uno spigolo;
  l'anello poggiapiedi ha 8 lati di sezione invece di 5. La sala passa da 64.000 a 100.000 triangoli (sgabelli da 1.500
  a 4.200 l'uno, bottiglie da 10 a 24 lati); vale per tutte le grafiche. Il tavolo da poker (`poker.glb`) aveva già 64 lati.
- **Ricostruire la sala dagli script** (senza toccare `blender/sala-poker.blend`): un Blender vuoto, `pb.LISCIO = True`,
  poi `sala_poker_build.costruisci()`, `sala_poker_bar.costruisci()`, `sala_poker_arredi.costruisci()`, il materiale
  `sp_vetro_scuro` sui `vetri` (costruendo tutto in un colpo `mat_bar` gli mette quello dei bicchieri), esportazione
  della raccolta «Sala poker» come in `sala_poker_build.esporta()`; poi il calcolo delle luci
  (`blender/sala_poker_luci.py`, sopra). Senza `LISCIO` la ricostruzione è identica pezzo per pezzo alla sala di prima
  (controllato il 12 dicembre). `blender/sala-poker.blend` ha ancora i pezzi con pochi lati.

## Materiali veri, vetri, televisore e città viva (12 dicembre 2026, punto tre; scelte del proprietario)

- **Materiali veri** (`blender/sala_poker_materiali.py`, per tutte le grafiche): texture fotografiche di Poly Haven
  (licenza CC0, gratis, in `blender/textures/polyhaven/` a 1K) portate ai colori di prima: parquet a doghe dritte
  (`wood_floor`, scelta del proprietario), boiserie (`dark_wood`), velluto di sedute degli sgabelli e tende
  (`velour_velvet`, solo rilievo e ruvidità: il rosso resta). Disegnate dal codice: ottone spazzolato, lacca nera con
  aloni leggeri, marmo nero con la ruvidità che segue le venature (il marmo di Poly Haven è a piastrelle chiare, non
  andava). Immagini pronte in `blender/textures/vero_*.jpg`. `sala-poker.glb` passa da 3,7 a 7,8 MB. Le poltroncine
  del tavolo (`poker.glb`) non sono ancora rifatte.
- **Ricostruire la sala:** `blender -b --factory-startup -P blender/sala_poker_ricostruisci.py` (pezzi lisci e materiali
  veri; con `-- semplice` la sala di prima), poi il calcolo delle luci `blender/sala_poker_luci.py`. Il calcolo va
  rifatto solo quando cambia il modello (forma o materiali); vetri, televisore e città sono nel gioco.
- **Vetri veri** (`public/lobby3d/sala-poker-vetri.js`): bottiglie, bicchieri e caraffa diventano vetro fisico di
  three.js. Bassa come prima; Media riflette di più; Alta vetro «transmission» (si vede attraverso con la rifrazione, le
  bottiglie colorate tingono), che costa un disegno in più quando un vetro è inquadrato. Con la Alta il vetro è a una
  faccia (12 dicembre 2026 notte, scelta del proprietario: circa 2 ms in meno a fotogramma inquadrando il bar).
  **Le gocce del lampadario no** (12 dicembre notte, il proprietario: «i vetrini sono neri, non splendono»): sono
  strisce piatte con le gocce disegnate in un'immagine trasparente, col vetro vero diventavano strisce di vetro scure;
  restano come nel modello in ogni grafica, bianche e lucide alla luce del lampadario.
- **Televisore che fa luce:** acceso, una luce davanti allo schermo cambia colore e forza a ogni «cambio di scena» (tra
  0,4 e 2,6 s, quasi sempre azzurra o bianca, ogni tanto calda; diversa per ognuno, è solo un effetto). Sui pezzi con
  le luci calcolate è fatta nel programma grafico (`sala-poker-luci.js`, `luciTvPos`/`luciTvCol`). Una luce in più
  nella Lobby: impronta aggiornata (oggetti 3982, luci 31).
- **Città viva** (`public/lobby3d/citta-viva.js`, per tutte le grafiche): finestre che ogni tanto si spengono e
  riaccendono (12%, ognuna coi suoi tempi), qualcuna col tremolio azzurro di una TV, luci rosse dei tetti che
  lampeggiano. **Cartelloni pubblicitari** veri sui tetti di 10 palazzi tra 400 e 900 m, larghi fino a 60 m, con
  telaio, gambe e lampade, girati verso la sala (`blender/poker_citta_cartelloni.py`, che rifà la città sempre uguale
  e fa la foto `models/poker-citta.jpg` e la mappa `models/poker-citta-cartelloni.png`: rosso e verde il punto dello
  schermo, blu quale cartellone, salvata coi colori dello schermo). Le pubblicità le disegna il gioco: otto, inventate,
  dei giochi del club (Binotto Cola, Binotto GT, Lunapark, Casinò Binottoland, Zona Operativa, Radio del club, F1 on
  paper!, Birzebugia); ogni cartellone cambia ogni 12 secondi circa, la nuova entra dall'alto, ogni tanto un
  riflesso scorre. Prima prova (rettangoli dipinti sulla foto) bocciata dal proprietario: «non hanno senso». Gli
  schermi sulle facciate dei grattacieli vengono troppo piccoli e non ci sono.
- **Specchi:** con la vista dagli occhi la propria testa è nascosta; negli specchi (pavimento e specchio del bar) si
  vede (`soloSala(fai, true)` la mostra per il tempo del riflesso).

## Etichette, testa negli specchi, bordi (12 dicembre 2026, sera)

- **Etichette delle bottiglie** (`public/lobby3d/sala-poker-etichette.js`): il nome della bevanda sulla fascia
  dell'etichetta, verso la sala (carta chiara con l'inchiostro scuro, o nera con l'oro; sotto, piccolo,
  «BINOTTOLAND»). Nomi di bevande, nessun marchio vero (Cachaça, Liquore al caffè, Champagne rosé…). Coordinate «a
  giro» da Blender (`sala_poker_materiali.uv_etichette`); tutte le etichette in una tela sola.
- **Testa negli specchi:** con la vista dagli occhi la testa del proprio personaggio segue lo sguardo vero (girare,
  alzare e abbassare), anche da seduti (`movimento.js`); prima da seduti restava dritta verso il bancone e nello
  specchio «guardava sempre il barman». In terza persona da seduti resta come prima.
- **Niente «scalini» sui bordi:** con la Alta, dopo il bagliore, un passaggio che smussa i bordi (FXAA, `bagliore.js`);
  lo specchio del bar si disegna a risoluzione intera e tutti e due gli specchi coi bordi smussati.
- **Calcolo delle luci:** si fa partendo dalla sala appena ricostruita (`sala_poker_ricostruisci.py`); lo script ora
  toglie comunque una mappa delle luci vecchia. Non si può riusare l'immagine delle luci dopo una ricostruzione: la
  disposizione delle coordinate cambia ogni volta.

## Tappeto, poltroncine, bottiglie piene, livelli, vetro vero, colori da film (12 dicembre 2026, sera)

- **Tappeto** (`sala_poker_materiali.tappeto`): immagine a 2048 coi bordi smussati (prima le righe d'oro erano a
  scalini) e il rilievo della lana.
- **Velluto vero** (sheen, `KHR_materials_sheen` nel glb): lucentezza morbida e rossa (forza 0,55, tinta #b02030; le
  tende #901828) su poltroncine, sgabelli e tende. Poltroncine col velluto di Poly Haven e il cuscino col fianco tondo
  (come gli sgabelli); panno del tavolo col rilievo del feltro; bordo imbottito in pelle vera (`brown_leather` di Poly
  Haven). Il tavolo si ricostruisce con `blender/poker_ricostruisci.py` (senza toccare `poker.blend`; con `--
  semplice` è identico a quello di prima). `poker.glb` passa da 1,2 a 4,3 MB.
- **Bottiglie piene** (`sala_poker_bar.LIQUIDI`): ognuna col liquido del colore della sua bevanda (distillati bianchi
  e acqua trasparenti), a un livello tra il 55 e il 95% del corpo, sempre lo stesso.
- **Livello quando si beve** (`barman.js`, `livelloLiquido`): il liquido del modello è il calco dell'interno del
  bicchiere; si taglia all'altezza giusta con la superficie piatta in cima. Prima si schiacciava (scale.y) e nei
  calici usciva dalle pareti e scendeva nel gambo. Controllato su tutti i 13 bicchieri dal 95 al 3%. Vale per chi
  beve, per gli altri, sul tavolo e mentre il barman versa.
- **Vetro vero:** bicchieri, bottiglie e gocce hanno la trasmissione nel modello (`vetro_vero` in
  `sala_poker_materiali.py`; sul glb già calcolato `node scripts/vetro-vero-glb.mjs`, che cambia solo i materiali):
  in Blender si vede attraverso; nel gioco la Alta lo usa, Bassa e Media restano semitrasparenti. Con Media il vetro
  non ha più la luce «diffusa» (era biancastro) né i riflessi alzati.
- **Bottiglie quadrate:** con `LISCIO` erano diventate tonde; ora fino a 6 lati la forma resta (`poker_build.lati`).
- **Colori da film (punto 4, solo Alta, `bagliore.js`):** dopo il bagliore, contrasto 0,12 con la curva morbida
  delle pellicole, ombre appena fredde e luci appena calde (0,035), saturazione 1,06, vignettatura 0,22 ai bordi;
  poi lo smussamento dei bordi (FXAA). Valori da guardare col proprietario.
- Impronta della Lobby: oggetti 4022, mesh 3062, triangoli 1.790.777.

## Luci, tende, buio e fuoco (8 dicembre 2026)

- **Buio totale** (richiesta del proprietario): luci a zero, caminetto spento e tende chiuse = tutto nero. Per questo:
  lampadine, paralumi e strisce del bar a intensità 0 non brillano più; braci nere a camino spento; nella sala si
  spengono anche le luci dell'atrio (passavano attraverso i muri, `luci.js`); la luce generale della Lobby (cielo e
  riflessi d'ambiente) dentro la sala segue le sue luci e scende a zero; tutto nella sala riflette la foto a 360°
  della sala stessa, non il cielo chiaro della Lobby (il parquet sembrava bianco). Le sole cose che fanno luce da
  sole: città, fuoco, applique e lampadario.
- **La luce del camino è sempre una delle 6 luci della sala** (13 dicembre 2026): spenta vale forza 0 (`fuoco.js`),
  non «invisibile». Prima `applica()` la rendeva visibile o no secondo lo stato, scavalcando `luci.js`: a porta aperta,
  con la sala in vista dalla sala giochi, le luci in scena diventavano una più del tetto del pareggio e ogni materiale
  in vista rifaceva il programma grafico, 10-14 s fermi a cache fredda (il «blocco alla porta segreta»,
  `docs/prove-con-devtools.md`). Il numero di luci va tenuto fisso: 6 dentro, 0 da fuori.
- **Tende** dal tablet (stato comune `tende`): le sei tende `tenda_0…5` (origine sul lato esterno) si allargano fino al
  centro della vetrata in un paio di secondi.
- **Colori più forti:** dentro la sala la luce generale è più bassa e prende il colore scelto per lampadario e
  applique; lampadario e applique più forti.
- **Volume del caminetto uguale per tutti**, come la radio (stato comune `volumeFuoco`, 0-100, di base 70), cursore
  nel tablet.
- **Luci della città (prova):** cursore provvisorio nel tablet, solo per sé (`localStorage` `sala-poker-citta`): si
  sceglie il valore e poi si fissa e si toglie.
- **Fuoco:** in `public/lobby3d/fuoco.js` (`FUOCO`: modo, altezza, larghezza, velocità, turbolenza, luminosità, tre
  colori, braci, luce, tremolio, scintille); pagina di prova coi cursori `/_prova-fuoco.html` («Copia i valori»): i
  valori scelti dal proprietario si scrivono in `FUOCO`.
- **Sedendosi nella sala il mouse si libera** (per ordinare subito al barman).

## Vetro vero che non si compilava (12 dicembre 2026 sera)

Con la Alta bicchieri, caraffa e gocce del lampadario sparivano («useProgram: program not valid» nella console di
Telegram per computer). In `sala-poker-vetri.js` il vetro fisico si faceva con la copia dei materiali normali
(`MeshStandardMaterial.prototype.copy`), che rimette `defines = { STANDARD }` e toglie `PHYSICAL`: il programma del
vetro vero cercava `ior` e non si compilava. Ora dopo la copia si rimettono `STANDARD` e `PHYSICAL`. Provato a parte:
prima il programma non si monta, dopo sì. In più `programmi-rotti.js` (`docs/prestazioni.md`) sostituisce da solo,
con un materiale semplice, qualunque pezzo il cui programma non si monti, e lo scrive nella console.

## Televisore, stazione, camino al centro (8 dicembre 2026)

- **Corretto il 12 dicembre 2026 sera:** con la grafica Media e Alta il canale si vedeva in una striscia stretta e
  di lato invece che su tutto lo schermo. Il televisore prendeva la telecamera dall'ultimo disegno del pavimento, che si
  disegna anche nella foto a 360° dei riflessi e negli specchi: ora prende solo quella di chi guarda
  (`sala-poker.js`; la telecamera degli specchi ha `userData.specchio`). Provato nell'anteprima col canale di prova:
  il cartone riempie lo schermo. Il canale ora continua anche quando il televisore è alle spalle (`parcheggia`,
  `film.js`, come lo schermo del cinema).

- **Televisore** al posto del quadro sopra il camino, più grande del 50% (schermo 16:9 da 1,6 × 0,9 m, pezzi
  `televisore` e `schermo_tv`). Spento mostra il quadro della mano di poker; acceso, il canale scelto dal tablet **tra
  i preferiti del cinema** (`app.cinemaPreferiti()`, dal collegamento al cinema già aperto nella Lobby; YouTube no),
  **uguale per tutti** nella sala (stato comune `tv`: nome e indirizzo https), **volume di ognuno**, separato da
  quello del cinema (`localStorage` `sala-poker-tv-volume`). Codice `public/lobby3d/tv-sala.js`: il lettore della
  pagina del cinema (`cinema/lettore.html`) dietro la scena, in prospettiva sullo schermo, e lo schermo «buca» la scena
  come lo schermo del cinema (chi passa davanti lo copre). Un canale che non parte dopo 3 tentativi in un minuto si
  lascia stare (torna il quadro) finché non si cambia canale o si rientra. Solo dentro la sala. Nell'anteprima i
  preferiti veri non ci sono (niente server): `/_prova-sala-poker.html` ha due flussi di prova pubblici che si aprono
  anche lì (cartone libero di Mux, barre e suono di Apple), più due canali di notizie che dall'anteprima non arrivano.
- **Stazione della musica** dalla stessa lista della radio del bancone (`binottolandClubRadio.choose` con titolo
  «Musica della sala poker»; `stazione(id)` dà nome e indirizzi), **aperta sulla scheda dei preferiti della radio**
  (richiesta del proprietario; i preferiti della radio sono quelli salvati sul telefono, `docs/radio.md`), uguale per
  tutti (stato comune `stazione`, di base Radio Swiss Jazz), separata da quella del bancone.
- **Camino, televisore e mobiletto al centro del muro della porta, la porta nell'angolo** (scelta del proprietario,
  8 dicembre 2026: «la porta scompare»). Camino e TV al centro del tratto tra l'angolo ovest e il bancone (X -0,91);
  il mobiletto col tablet accanto al camino verso il bar (X 1,0). La porta, larga 1 m, è nell'angolo ovest, dietro la
  roulette della sala giochi (`SEC.x` -18,2; dentro X -3,475): da fuori ci si arriva passando tra la roulette e il muro
  ovest (provato camminando nell'anteprima). Aperta scorre **verso est**, fino a 16 cm dal camino. **Applique lontane
  dal televisore**, che se no le riflette: due ai lati della credenza (Y ±1,45), una sul muro della porta tra il
  mobiletto e il bancone (X 1,9), una sul muro del bar nell'angolo verso le vetrate (Y -2,8). (In mezzo, per poco, la
  porta è stata nel varco tra roulette e blackjack: una mia misura sbagliata diceva che dietro la roulette non si
  passava.)
- **Fiamme dritte:** il modello glb arriva con le coordinate della trama girate (0 in alto), e il fuoco le leggeva al
  contrario (fiamme larghe in alto); `fuoco.js` le raddrizza una volta e legge la trama capovolta.
- **Scoppiettio senza stacco:** gira con Web Audio (buffer in giro, `loopStart`/`loopEnd`) invece che con un
  `<audio>` in loop, che a ogni giro si fermava un attimo; se la Lobby 3D smette di disegnare il suono tace da solo.
  La pagina di prova della sala ora ha i suoni accesi (si sente il caminetto; `?silenzio` li spegne).
- **Cornici dei quadri** modanate (bordo, perlina, gola, piano, perlina, listello scuro verso la tela).

## Occhi da seduti (8 dicembre 2026, in tutta la Lobby)

Richiesta del proprietario: dovunque ci si sieda, la visuale è dagli occhi, mai dal petto. Sedendosi, `movimento.js`
(`altezzaSeduta`) misura con un raggio verso il basso l'altezza vera della seduta sotto il personaggio (divani, sedie
della sala tavoli, sgabelli, poltroncine e sgabelli della sala poker, divanetti del cinema): il corpo seduto ci sta
sopra e gli occhi 85 cm più su (su un divano da 44 cm restano a 1,29 m come prima). La stessa altezza va nella posa
(`y`), così gli altri ti vedono seduto sopra la seduta e non dentro. Il blackjack ha la sua visuale: sgabello da 68 cm,
quindi 24 cm sopra un divano (prima 20).

## Bar e barman (8 dicembre 2026)

Scelte del proprietario: **fila, una bevanda alla volta**; preparazione **lenta e scenografica**; il barman **porta il
bicchiere al posto** di chi l'ha ordinato (al tavolo, in piedi, o al bancone da dietro il bancone); si ordina anche dal
tavolo (il tasto «🍸 Chiedi al barman» c'è ovunque nella sala).

- Menu, ricette (tipo, bicchiere, colore, ghiaccio, guarnizioni, bottiglie), tempi e strada del barman in
  `public/bar-menu.js`, uguali per server e telefono. Il tempo di preparazione è quello dei gesti veri (vedi «Mosse
  del barman»): da circa 6 s (champagne) a 33 s (Espresso Martini; prima fino a 1,5 minuti, con la scala); poi cammina a 1 m/s, appoggia o
  porge e torna. Attorno al tavolo gira largo (raggio 1,95 m), esce dal fondo del bancone.
- Server `server/club/club-bar.js` (messaggio `{type: 'bar', action: 'ordina' | 'annulla', k, g}`): solo da dentro la
  sala, una bevanda per volta a testa, al massimo 12 in fila; annullare solo prima che il barman cominci. La fila
  (`bar`: ordini con l'inizio fissato `s`, e l'ora del server) va nell'elenco della Lobby; ogni telefono ne calcola gli
  stessi gesti (`cronologia`).
- Telefono `public/lobby3d/barman.js`: il personaggio del club con camicia bianca, gilet e papillon; per ogni bevanda
  una sequenza di gesti (prende il bicchiere, il ghiaccio, le bottiglie dalle mensole e versa, shaker, mixing glass,
  pestello, filtra, guarnisce), il liquido che sale; quando è libero asciuga un bicchiere col panno. In piedi il
  bicchiere passa in mano (evento `binottoland-bar`, `macchinette.js`) nella sinistra come la cola, si beve a sorsi con
  F, gli altri lo vedono (`drink: bar-<bevanda>[-g]` nella posa, accettato da `heldDrink` in `club-machines.js`).
- **Servizio al posto** (scelta del proprietario, 8 dicembre 2026): **al bancone** il barman, da dietro, appoggia il
  bicchiere sul piano davanti allo sgabello (posto `b0`…`b5`); **al tavolo** entra tra la poltroncina e quella dopo,
  con la sinistra toglie il bicchiere di prima dal portabicchieri (il cocktail di prima, vuoto, se c'è), con la destra
  ci mette il nuovo (posto `t0`…`t5`) e porta via il vecchio fino al banco. I bicchieri restano ai posti, uguali per
  tutti, per mezz'ora o finché ne arriva un altro (`posati` nello stato del bar: chiave `barPosati` del server,
  `posatiDa` e `postoBicchiere` in `bar-menu.js`). Nell'anteprima `ordinaDa('negroni', x, z)` ordina da un punto
  preciso (con `'2'` in fondo come Bruno).
- **Sul tavolo solo quello che si ordina** (scelta del proprietario): i bicchieri di whisky che stavano nei
  portabicchieri non ci sono più (`blender/poker_build.py`, il pezzo `bicchieri` non si fa).
- **Bere da seduti** (scelta del proprietario: tasto «Bevi»): seduto al posto dove il barman ti ha lasciato il
  bicchiere compare «🍸 Bevi · nome (F)» (`barman-menu.js`). Ogni sorso (messaggio `{type: 'bar', action: 'sorso'}`, uno
  al secondo) fa calare il liquido (`r`, sorsi rimasti) e il bicchiere sale alla bocca per 1,2 s e torna giù (`ts`, ora
  del sorso): lo vedono tutti. Vuoto, il barman viene a ritirarlo (vedi «Consegna, ripiego e ritiro dei vuoti»).
- **Posti a sedere:** le 6 poltroncine del tavolo (verso il tavolo) e i 6 sgabelli del bar (verso il bancone), «Siediti».
- Prova `tests/club-bar.test.mjs`; nell'anteprima `/_prova-sala-poker.html` (`ordinaBruno('negroni', x, z)` fa
  ordinare un cliente finto).
- **Da guardare:** da seduti sugli sgabelli alti gli altri ti vedono seduto più in basso (la posa «seduto» è quella
  dei divani).

## Consegna, ripiego e ritiro dei vuoti (scelte del proprietario, 12 dicembre 2026)

Questa parte sostituisce «Servizio al posto» qui sopra dove dice il contrario.

- **Dove portarlo si decide quando la bevanda è pronta**, non quando la si ordina: se nel frattempo ti siedi o ti
  alzi, il barman va dove sei adesso. **Seduto al tavolo** → nel portabicchieri davanti al tuo posto (`t0`…`t5`);
  **seduto al bar** → sul bancone davanti al tuo sgabello (`b0`…`b5`); **in piedi** (anche vicino al tavolo o agli
  sgabelli) → te lo porta in mano. Seduto vuol dire la posa `seat` (il server la legge dalla posa di ognuno).
- **Se te ne sei andato** (non sei più nella sala): al tuo posto al tavolo se sei iscritto al torneo di poker (anche
  assente), se no sul bancone davanti a uno **sgabello libero** (il più vicino al barman senza nessuno seduto e senza
  un bicchiere pieno; scelta del proprietario). Se eri in piedi e te ne vai mentre il barman arriva, aspetta un attimo,
  lo riporta indietro e lo mette lì. Tornando e sedendoti a quello sgabello lo bevi con «Bevi».
- **Ritiro dei bicchieri vuoti:** finito l'ultimo sorso, il barman va a prendere il bicchiere (dal tavolo con la
  sinistra, dal bancone sporgendosi) e lo riporta al banco. I ritiri stanno in fondo alla fila: una bevanda nuova passa
  davanti a quelli non ancora cominciati, e una bevanda in arrivo allo stesso posto si porta via il vuoto da sola.
- **Nel codice:** `public/bar-menu.js` ha tutte le decisioni, uguali per il server e la pagina di prova (`decidi`,
  `ripiego`, `mettiInFila`) e il giro del barman per fasi (`cronologia`: `fasi` con i tempi, `posto` dove resta il
  bicchiere, `preso` per i ritiri). Nella fila un ordine non ha `d` finché non è pronto (`p`: quando parte; `d2`/`p2`:
  il ripiego di chi era in piedi); un ritiro è `{rit: posto, bic, bk, bg}`. Il server decide (`server/club/club-bar.js`,
  `aggiorna`) quando costruisce l'elenco della Lobby e quando un telefono nella sala manda `{type: 'bar', action:
  'tempo'}` (lo manda `barman.js` quando serve, `serveDecidere`). Se nessuno è nella sala la consegna si dà per già
  fatta.
- **Pagina di prova** `/_prova-sala-poker.html`: Bruno si vede nella sala; `brunoTavolo(k)`, `brunoBancone(k)`,
  `brunoInPiedi(x, z)`, `brunoVia()`, `ordinaBruno('negroni', ghiaccio)`, `brunoBeve(true)` (finisce il bicchiere:
  arriva il ritiro), `statoBar()`. Provato il 12 dicembre: al tavolo, al bancone, in piedi che se ne va (al ripiego
  sullo sgabello 2), ritiro dal bancone.

## Mosse del barman (8 dicembre 2026, stile classico elegante: scelta del proprietario)

- **In Blender:** `blender/barman-mosse.blend` (la sala collegata da `sala-poker.blend`, così resta aggiornata; il
  personaggio da `personaggio.blend` con gilet e papillon), script `blender/barman_mosse.py`: per ogni mossa le chiavi
  dicono la posa del corpo e dove stanno i pugni e i pollici delle due mani; braccio e avambraccio li calcola lo
  script (e gira l'avambraccio sul suo asse, così una bottiglia si inclina come versando davvero). Le cose in mano
  stanno lungo il pollice (prese per ognuna). Le mosse sono sulla linea del tempo una dopo l'altra coi marcatori:
  riposo, asciuga, bicchiere (e accanto), prendi shaker / mixing glass, ghiaccio, prendi dalla mensola bassa, prendi
  sotto il piano, versa, dosa col jigger, stappa, shaker, mescola, pesta, filtra, guarnisce (e accanto), pronto (e
  accanto), porta (pose per camminare), porge al bancone, appoggia al tavolo, caffè, raffredda, svuota, taglia,
  taglia_mezzo, spreme, scorza (e accanto). Lo script
  scrive `public/lobby3d/models/barman-mosse.json` (fotogramma per fotogramma, 30 al secondo).
- **Niente scaletta** (scelta del proprietario, 12 dicembre 2026; prima c'era una scaletta d'ottone per le mensole
  alte): **tutte le bottiglie a portata**. Quelle della mensola bassa entro 1,6 m dal posto di lavoro (whisky, amari,
  grappe) le prende girandosi, con pochi passi; tutte le altre stanno **sotto il piano di lavoro** (rastrelliera e
  frigo: mossa `prendi_sotto`, si china e la prende), e quelle sulle mensole restano di bellezza (`sottoBanco` in
  `bar-menu.js`). Nel gioco il pezzo `scala_bar` si nasconde; resta la barra d'ottone. Il modello della sala non è
  stato rifatto: dallo script esce una sala diversa da quella del `.blend` (mancano gli arredi), quindi la scaletta è
  ancora in `sala_poker_bar.py` e nel `.glb`.
- **Passaggi in più** (scelte del proprietario, 12 dicembre 2026), mosse in `barman_mosse.py`:
  - `raffredda` e `svuota`: per i cocktail serviti in coppa senza ghiaccio (Martini, Manhattan, Margarita, Daiquiri,
    Whisky Sour, Cosmopolitan, Espresso Martini) mette il ghiaccio nel bicchiere e lo fa girare, poi prima di filtrare
    lo butta nel pozzetto;
  - `taglia_mezzo` e `spreme`: il lime (le arance per la spremuta, due metà) si taglia sul tagliere col coltellino e si
    spreme sopra il recipiente con lo spremiagrumi a mano, invece del succo in bottiglia (`agrumiDi`);
  - `taglia`: la fetta per la guarnizione (lime, limone, arancia) si taglia sul tagliere prima di guarnire;
  - `scorza` / `scorza_destra`: Negroni, Americano, Old Fashioned e Manhattan: scorza d'arancia spremuta sopra il
    bicchiere e un ultimo giro col cucchiaio.
  - Attrezzi nuovi in `blender/barman_attrezzi.py` → `public/lobby3d/models/barman-attrezzi.glb` (coltellino,
    spremiagrumi a mano, mezzo agrume colorato dal gioco, scorza; 274 facce), nelle coordinate della sala; lo script
    delle mosse li crea nella sua scena se mancano.
  - Tempi: le bevande durano da circa 6 s (champagne) a 33 s (Espresso Martini) invece di fino a 1,5 minuti.
- **Rifare le mosse senza finestra** (non salva nessun `.blend`, 8 secondi):
  `blender -b blender/barman-mosse.blend --python blender/barman_mosse.py`; gli attrezzi:
  `blender -b --factory-startup --python blender/barman_attrezzi.py`.
- **Posto di lavoro:** gli attrezzi che prende in mano sono pezzi a parte attorno a lui (`attrezzo_shaker`, `_mixing`,
  `_jigger`, `_colino`, `_cucchiaio`, `_pestello`, `_paletta`), il pozzetto del ghiaccio alla sua destra.
- **Nel gioco** (`public/lobby3d/barman.js`): la sequenza dei gesti di ogni bevanda (`sequenza` in `bar-menu.js`, uguale
  per server e telefono): bicchiere (e shaker o mixing glass), raffredda, taglia e spreme, pesta, ghiaccio, poi per
  ogni bottiglia la prende (sotto il piano o dalla mensola bassa vicina), dosa o versa, la rimette; shakera o mescola,
  svuota, filtra, scorza, taglia la fetta, guarnisce, prende il bicchiere pronto. Camminando dietro il bancone le gambe vanno e il busto tiene la posa dell'ultima mossa. Il liquido
  sale mentre versa, il ghiaccio e la guarnizione compaiono quando li mette. Quanto dura ogni mossa sta in `MOSSE`
  (`bar-menu.js`, controllato da `tests/club-bar.test.mjs` sul file di Blender); le bottiglie e la loro mensola in
  `BOTTIGLIE`.

## Suoni del bar (8 dicembre 2026)

Scelta del proprietario: registrazioni vere libere. Otto registrazioni CC0 da Freesound (licenza controllata sulla
pagina di ognuna, elenco in `blender/suoni_bar.py`), tagliate e ridotte da quello script in `public/lobby3d/sounds/bar/`
(9 suoni, 200 KB): ghiaccio, versare, shaker (in giro mentre shakera), ghiaccio che gira (mescolando), tappo dello
champagne, bicchiere appoggiato, cin (quando prende il bicchiere pronto), macchina del caffè, sorso. Più forti vicino
a dove succedono, solo dentro la sala e coi suoni accesi (`suoni-bar.js`, `suonoBar` in `sala-poker.js`). Il brusio
della gente in sottofondo c'era e il proprietario l'ha fatto togliere (8 dicembre 2026).

## Smoking nella sala (8 dicembre 2026)

Scelta del proprietario: chi entra nella sala poker si veste da solo in **smoking nero classico** (giacca e pantaloni
neri, revers di raso lucido, camicia bianca coi bottoncini, papillon nero, niente lupo sul petto); uscendo tornano i
colori scelti. Vale per tutti (il mio personaggio e quelli degli altri, ognuno lo vede dalla posizione), non per il
barman. Pezzo `smoking` del modello della sala (pettino, revers, bottone; `smoking` in `sala_poker_build.py`) e il
papillon del barman, attaccati al busto (`public/lobby3d/smoking.js`). `setLook` (personaggio.js) conosce l'«abito»:
colori che coprono quelli scelti finché resta messo.

## Impostazioni salvate e valori base (8 dicembre 2026)

- **Tutto resta salvato sul server** (scelta del proprietario): lo stato comune della sala (luci, caminetto, musica,
  tende, stazione, televisore, volume del caminetto: c'era già, chiave `salaPoker`) e ora anche i valori personali di
  ognuno: volume della musica, volume del televisore, luci della città (messaggio `sala-poker-pref`, chiave
  `salaPokerPref:<id>`; il telefono li chiede entrando e li manda quando cambiano).
- **Chi cambia cosa** (scelta del proprietario, 8 dicembre 2026): **tutti** accendono o spengono la musica, scelgono
  la stazione (preferiti della radio) e il canale del televisore (preferiti del cinema) e regolano i propri volumi di
  musica e TV. **Solo l'amministratore** vede e cambia luci (colori e intensità), caminetto, tende, volume del
  caminetto, luci della città, «⟲ Impostazioni base» e «🛠 Valori base». Lo controlla anche il server (`PER_TUTTI` in
  `server/club/sala-poker.js`, `messaggi.js`): quello che non è permesso si ignora.
- **Pannello dei valori base** (resta, non è provvisorio: l'amministratore li cambia quando vuole; tasto «🛠 Valori
  base» nel tablet, `public/lobby3d/sala-poker-base.js`): cursori numerati con tutti i valori (colori e intensità
  delle luci, caminetto, musica, tende, volumi, luci della città e l'aspetto del fuoco: modo, altezza, larghezza,
  velocità, turbolenza, luminosità, braci, luce, tremolio, scintille), ognuno col suo numero; l'effetto si vede subito.
  «💾 Salva come base» li salva sul server (`salaPokerBase`). L'aspetto del fuoco e le **luci della città** salvati
  valgono per tutti; i **volumi** base sono quelli di partenza di chi non ha ancora scelto i suoi (chi li ha già scelti
  li tiene). Nel codice restano solo i valori di partenza se non c'è niente di salvato.
- **Tasto «⟲ Impostazioni base» nel tablet** (solo l'amministratore): rimette luci, caminetto, musica, tende e volume
  del caminetto ai valori base per tutti nella sala, e a lui anche i suoi volumi e le luci della città. Stazione e
  televisore restano.
- Prova `tests/sala-poker.test.mjs`.

## Porta segreta: chi la vede (8 dicembre 2026)

Scelta del proprietario: da fuori la porta si svela (tasto «Apri porta segreta») e si apre **solo all'amministratore e a
chi ha almeno 150 BTN nel saldo** (`SVELA_BTN` in `public/bar-menu.js`; controllato in `porta-segreta.js` e dal server in
`messaggi.js`). Aperta, la vedono tutti e possono entrare; da dentro chiunque la chiude o la riapre. **Da provare sul telefono:** quanto pesa la sala (circa 96.000 triangoli in più
  con il tavolo), i riflessi, il volume della musica su iPhone (lì il volume di una radio non si può abbassare dalla
  pagina: suona al volume del telefono).

## Il gioco: torneo di Texas Hold'em (scelte dell'8 dicembre 2026, tappa 4)

- **Torneo senza limite** (No-Limit Texas Hold'em) tra **sole persone** (niente bot), da 2 a 6 ai 6 posti del tavolo.
- **Iscrizione in BTN, la sceglie chi si siede per primo:** 1, 5, 10 o 20 BTN; chi arriva dopo paga la stessa cifra.
  Tutti partono con **200 fiches di torneo** (valgono solo nel torneo). **Tutto il premio al vincitore** (la somma
  delle iscrizioni, rientri compresi); il banco non prende niente.
- **Partenza:** quando tutti gli iscritti (almeno 2) hanno premuto **«Pronto»**.
- **Bui che salgono:** partono da 1 e 2 fiches e **raddoppiano ogni 10 minuti**.
- **Rientro una volta:** chi finisce le fiches nei primi 20 minuti può ripagare l'iscrizione e rientrare una volta
  sola, con 200 fiches. Dopo l'inizio nessun nuovo iscritto.
- **45 secondi per decidere**: allo scadere «check» se non c'è niente da pagare, se no lascia.
- **Chi si alza o chiude l'app resta in gioco assente:** le fiches restano al posto, paga i bui e lascia ogni mano da
  solo finché torna a sedersi (riprende) o finisce le fiches; può ancora vincere.
- **Cosa si vede:** tutti vedono carte comuni, fiches, puntate, piatto e il dorso delle carte coperte; le carte coperte
  le vede solo chi le ha (il server non le manda agli altri). Allo showdown si girano da sole le carte di chi è
  rimasto; chi vince perché gli altri hanno lasciato può farle vedere col tasto **«Mostra»**.

Deciso da Claude (da confermare): 5 secondi tra una mano e l'altra; l'iscrizione si paga solo coi BTN del saldo (non
coi gettoni); in due il bottone fa il piccolo buio e parla per primo prima del flop; a pari merito il piatto si divide e
la fiche che avanza va al primo a sinistra del bottone; si rilancia almeno quanto l'ultimo rilancio (un all-in più corto
non riapre il giro a chi ha già parlato); quando resta uno solo con le fiches e qualcuno può ancora rientrare, si
aspetta 45 secondi; finito il torneo il vincitore resta sul tavolo 20 secondi, poi si riaprono le iscrizioni. Tasti dal
computer: X lascia, K check o chiama, R punta o rilancia (la cifra si sceglie col cursore, «½ piatto», «Piatto»),
A all-in.

## Il gioco nel codice (8 dicembre 2026)

- **Regole** in `public/poker-rules.js` (uguali per server e telefono): costanti, bui per livello, valore delle mani
  (`valuta`: la migliore di 5 carte su 7, col nome in italiano: «Coppia di K», «Full di 9 e 2», «Scala reale»…), mazzo,
  piatti laterali (`piatti`: anche la parte non chiamata che torna indietro), mosse possibili (`mosse`). Le carte sono
  numerate come al blackjack.
- **Torneo** in `public/poker-torneo.js`: iscrizioni, «Pronto», mani, giri di puntate, all-in con le carte comuni girate
  una alla volta, showdown, rientro, assenti, fine torneo; senza soldi né collegamenti (lo usano il server e la pagina di
  prova). `pubblico` è quello che vedono tutti (senza mazzo né carte coperte), `mieCarte` le due carte di una persona.
- **Server** `server/club/club-poker.js` (chiamato da `messaggi.js`): stato nella chiave `poker` del club, numeri a caso
  crittografici, quota presa dal saldo prima di iscriversi o rientrare (`takeBtn`), quote rese e premio nel saldo
  (`rouletteCash`), chi non è collegato da 65 s alle iscrizioni perde il posto (e riavrà la quota) e nel torneo è
  assente. Ci si iscrive solo da dentro la sala. A ognuno nel club arriva `{type: 'poker', …stato, mie}` con solo le sue
  carte; `poker-no` dice perché no. Messaggio `{type: 'poker', action}`: `stato`, `siedi` (seat 0-5), `alzati`,
  `iscriviti` (seat, btn), `pronto` (si), `lascia`, `check`, `chiama`, `punta` (a: la puntata totale del giro),
  `allin`, `rientra`, `mostra`, `tempo` (un telefono nella sala qualsiasi, quando un tempo è finito).
- **Lobby 3D** `public/lobby3d/poker.js` (creato da `sala-poker.js` col tavolo): seduti a una poltroncina compaiono la
  riga e i tasti (iscrizione, Pronto, Lascia, Check/Chiama, Punta/Rilancia col cursore, All-in, Rientra, Mostra le
  carte); sedendosi lo sguardo va sul panno (`pitch` del posto, letto da `movimento.js`). Carte del blackjack e fiches
  della roulette (`makeCard` e `ficheBlackjack` da `blackjack.js`) ai vuoti del modello: coperte che volano dal centro,
  le mie scoperte solo per me, le comuni girate verso chi guarda, pila di ognuno, puntate del giro, piatto, bottone del
  mazziere che passa di posto. In piedi nella sala si vede la riga del torneo. `app.js` passa `poker` e `poker-no` con
  l'evento `binottoland-poker`.
- Prove: `tests/club-poker.test.mjs` (valore delle mani, piatti laterali, mosse, iscrizioni e quote rese, carte coperte
  solo a chi le ha, una mano fino allo showdown, tempo scaduto, assente, all-in, rientro, fine col premio, 60 tornei a
  caso da 2 a 6 persone senza fiches perse). Nell'anteprima `/_prova-sala-poker.html`: il torneo dentro la pagina con
  Bruno (`bruno('iscriviti', {seat: 3})`, `bruno('pronto')`, `brunoAuto = true` lo fa chiamare da solo); provato il
  8 dicembre: iscrizione, Pronto, mani giocate fino allo showdown, rilancio col tasto R, all-in, rientro e vittoria del
  torneo col premio.
- **Da provare su staging** in due su due telefoni; da guardare: i tasti sul telefono (sopra il joystick), le carte
  degli altri viste da lontano.

## Modello

`blender/poker_build.py` → `blender/poker.blend` e `public/lobby3d/models/poker.glb` (circa 45.000 triangoli, 1,5 MB;
le poltroncine sono metà dei triangoli). Si rifà tutto senza finestra:

    blender -b --factory-startup --python blender/poker_build.py -- salva

Disegna anche `blender/textures/poker_panno.png` (panno) e `velluto_rombi.png` / `velluto_rombi_rilievo.png` (rombi
del velluto, colore e rilievo: i rombi non sono triangoli). Z in alto, centro del tavolo all'origine; posto 0 verso -Y,
poi in senso antiorario ogni 60 gradi.

- `gambe`, `piano` (anello nero coi buchi, filetto d'ottone, sottopiano), `bordo`, `panno` (UV da 0 a 1 sul quadrato
  ±0,556 m), `portabicchieri`, `bicchieri`: fermi.
- `bottone`: origine al centro del fondo, il gioco lo sposta sui vuoti `bottone_k`.
- `sedia_base_0…5` (ferme) e `sedia_0…5` (girevoli, origine sul perno a 36 cm, il davanti +Y locale verso il tavolo,
  come gli sgabelli del blackjack). Cuscino a 47,5 cm, braccioli a 62, schienale a 80.
- Vuoti per il gioco, per ogni posto k: `carte_k`, `puntata_k`, `pila_k`, `bottone_k` (sul panno, -Y locale verso chi
  siede); `centro_carte` (le 5 carte comuni) e `piatto`.
- Misure stampate dallo script: poltroncine a 1,10 m dal centro, (0; -1,1), (0,953; -0,55), (0,953; 0,55), (0; 1,1),
  (-0,953; 0,55), (-0,953; -0,55).
