# Birzebugia, la gatta del club

La gatta del proprietario, a blocchi nello stile del personaggio, che gira per tutto il club della Lobby 3D.

## Scelte del proprietario

- Si chiama **Birzebugia** (il nome resta così).
- Colori: manto bruno-grigio tigrato, «M» sulla fronte, muso e pancia crema, bavaglino bianco, occhi verde oliva,
  naso rosa.
- Va **in tutte le sale**: atrio, sala cinema, sala tavoli, sala giochi, sala biliardo (non in Zona, Lunapark e
  sala segreta). **Salta** e va su sedie, tavoli, poltrone, divani e calcio balilla; sui flipper no (c'è il vetro: scelta del
  3 dicembre).
- Il **cinema è la sua sala preferita**: ama dormire profondamente, chiusa a palla, sulle poltrone del cinema. Ma
  **non sta sempre e solo lì** (2 dicembre): compare in un posto a caso e dorme anche su tavoli, divani, calcio balilla.
- Quando **si collega qualcuno va sempre a trovarlo** per farsi accarezzare (anche se dorme), poi continua con la sua
  routine: va in giro, si siede, gioca, corre.
- Se la si accarezza, **per 2 minuti sta con te e ti segue**.
- Accarezzata non fa sempre la stessa cosa: pancia in su, fusa, si strofina, annusa la mano, a volte se ne va.
- **Non si può colpire né prendere**: si può solo accarezzare.
- **Un telefono fa da guida, scelto dal server** (3 dicembre, scelta del proprietario): decide cosa fa la gatta e lo
  manda agli altri. Resta guida finché è nella Lobby 3D (anche al flipper o al balilla); se esce o nasconde l'app la
  guida passa al più piccolo tra chi ha la mappa pronta, che riparte dall'ultimo stato tenuto dal server.
- Movimenti come **azioni in Blender**, corpo **in tre pezzi**, movimento fluido (non «da carrettino»), mai sotto il
  pavimento né dentro gli oggetti, niente sfarfallio, dorme in tanti modi (accucciata, sul fianco distesa, a
  mezzaluna, a pallina).

- **Altre cose da gatta** (scelte del proprietario, 2 dicembre): fa la pasta, si fa le unghie, si lava tutta (faccia
  e zampa di dietro), sbadiglia, agguato, guarda le cose che si muovono, si stufa delle carezze (da 4 a 6 di fila in un
  minuto, a caso), coda e orecchie che parlano (contenta, infastidita), si può chiamare (tasto tondo «🐈 Chiama» sul
  telefono, tasto C sul computer: a volte arriva, a volte ti guarda e ti ignora), va accanto o in braccio a chi è
  seduto e ci dorme.
- **Scelte sull'analisi di Fable** (2 dicembre, sera): lo stato della gatta lo tiene **il server** (G3, fatto);
  il tasto E vicino alla gatta resta «Accarezza» anche sopra i mobili (G5); durante una partita **non va** su flipper e
  calcio balilla e, se c'è già, **scende** quando comincia (G8, fatto); i pisolini al cinema restano come sono (G13).
- **Scelte del 3 dicembre** (resto dell'analisi): non sale sui posti dove è seduto qualcuno e scende se qualcuno si siede
  dove sta lei; gira attorno a chi è in piedi; mai sui vetri (flipper) né nel vano della porta del Lunapark; la tenda
  del cinema si apre quando ci passa (G7). Girandosi da ferma fa i passi sul posto, azione nuova «gira» (G18).
  Cammina più piano, 0,32 m/s, con le zampe a tempo (G19).

## Modello e animazioni

`blender/birzebugia_blocchi.blend` → `public/lobby3d/models/birzebugia.glb` (1,2 MB: 0,75 MB la forma, il resto
animazioni). Dopo l'esportazione da Blender (GLB, `export_yup`, `export_animation_mode='ACTIONS'`) si passa da
`node scripts/snellisci-glb.mjs entrata.glb uscita.glb`: toglie i canali che non cambiano mai e i fotogrammi in più
(3.042 canali → 809, stesse pose: differenza massima 0,0002). Lontana e in un'altra sala la gatta non si anima.

- Un pezzo solo con 26 ossa rigide: `radice`, `fianchi`, `schiena`, `petto`, `testa`, `mascella`, orecchie,
  palpebre, zampe in tre pezzi, coda in quattro. Tutte le ossa guardano verso +Y senza rotazione (rotazioni sugli assi
  del mondo); il davanti guarda verso -Y (in three.js +z).
- Niente animazioni che allungano i pezzi: le palpebre stanno dentro la testa e scendono davanti all'occhio.
- Le pose stanno nel testo `azioni_birzebugia` del file: `bake_all()` rifà tutte le azioni; a ogni fotogramma il
  corpo resta a terra dove deve e testa, zampe e coda non passano sotto il pavimento.
- 39 azioni (24 fps). Nuova del 3 dicembre: `gira` (passi piccoli sul posto, in giro di 20 fotogrammi; la rotazione
  la fa il gioco, quando da ferma si deve girare di più di 20°). Nuove del 2 dicembre: `pasta`, `unghie`, `lava_faccia`, `lava_dietro` (gamba alzata 32 cm,
  bocca a 10 cm dalla gamba: posa calcolata, parametri `LAVA`), `acquattata`; da sommare `sbadiglia`,
  `coda_felice`, `infastidita` (in three si sommano partendo dalla posa di riposo del modello). Le altre: `fermo`, `cammina` (piede a terra 0,29 m/s), `corre` (1,43 m/s), `salto` (stacco al fotogramma
  10, arrivo al 21), `seduto`, `si_lecca`, `zampata`, `fusa`, `sdraiato`, `dorme`, `dorme_fianco`,
  `dorme_mezzaluna`, `dorme_luna` (a pallina), `pancia_su`, `stiracchia`, `strofina`; da sommare sopra un'altra:
  `miagola`, `annusa`; passaggi tra le pose: `da_stand_a_sit`, `da_stand_a_lie`, `da_sit_a_stand`, `da_sit_a_lie`,
  `da_lie_a_stand`, `da_lie_a_sit`, e da sdraiata al fianco e ritorno (`da_lie_a_luna`, `da_luna_a_lie`, e così
  per `fianco` e `mezzaluna`).

## Nel gioco

- `public/lobby3d/gatto-mappa.js`: **mappa delle altezze** di tutto il club, misurata sulla Lobby vera (celle di
  10 cm, x da -19 a 19, z da -16 a 20,6; per ogni cella l'altezza della superficie o «non ci si sta»). 7 KB.
- `public/lobby3d/gatto-strada.js`: **strade** sulla mappa. Si cammina tra celle alla stessa altezza (al massimo
  5 cm: la rampa del cinema), si salta tra livelli (su fino a 1,1 m, giù fino a 1,3 m, lungo fino a 90 cm di
  distanza vera anche in diagonale, sopra un bordo alto al massimo 25 cm più di partenza o arrivo, come la sponda del
  calcio balilla, ma solo subito prima dell'arrivo: uno schienale a metà strada ferma il salto; il salto dura secondo
  la lunghezza, da 1 a 1,5 s). Ci si ferma solo dove la superficie è piana per 15 cm attorno; camminando si sta lontani dai muri. Curve lisce (Catmull-Rom centripeta:
  niente cappi); un tratto di curva che uscirebbe da dove ci si può fermare, andrebbe vicino a un muro o a un'altra
  quota resta dritto. La prova `tests/gatto-strade.test.mjs` controlla 300 strade a caso. Sui telefoni senza
  `DecompressionStream` (iPhone prima di iOS 16.4) la mappa si scompatta a mano (`gunzip` in `gatto-mappa.js`).
  Zone chiuse (`CLOSED`): sopra i flipper e il vano della porta del Lunapark. Ricerca della strada con tabelle fisse e
  salti calcolati una volta per cella (circa 1,7 ms per strada sul computer, prima 5); le persone in piedi (`avoid`)
  costano di più: ci si passa vicino solo se non c'è altra strada.
- `public/lobby3d/gatto.js`: la gatta.
  - **Dove compare** quando nessun telefono la stava già guidando: a caso. Cinema 25% (su una poltrona), su un mobile
    di un'altra sala 40% (tavoli, divani, sedie, calcio balilla…), a terra 35%; dorme (55%), è sdraiata o
    seduta.
  - **La sua giornata** (sul telefono guida): 20% al cinema a dormire profondamente a palla su una poltrona (2,5-7
    minuti); 30% su un mobile di una sala (atrio 30%, tavoli 20%, giochi 20%, biliardo 15%, cinema 15%); 15% gioca
    (da 2 a 4 scatti di corsa di 1-3 m, zampate, poi si siede); il resto a terra in una sala (corre una volta su tre
    se è lontano). Sul posto: seduta, si lecca, sdraiata, dorme (fino a tre posizioni a caso; sul fianco solo dove c'è
    spazio), pancia in su, zampata. Se c'è qualcuno, ogni 1,5-4 minuti a volte torna a trovarlo.
  - **Chi si collega**: va **sempre** a trovarlo, anche se dorme (se sta seguendo qualcuno, appena ha finito): va da
    lui, si strofina, annusa, miagola, poi resta seduta 8-14 s ad aspettare la carezza e torna alle sue cose. Anche tu,
    quando apri il club e la guida il tuo telefono. Chi è stato via più di 2 minuti viene salutato di nuovo; se fino a
    lui non c'è strada non la si sveglia: si riprova tra 30 s, al massimo 3 volte. Se mentre va (o mentre aspetta la
    carezza) quella persona si sposta di più di 80 cm e lei la vede (entro 15 m, niente muri o mobili alti in mezzo),
    cambia strada subito e va dove è adesso, per al massimo 40 secondi (richiesta del proprietario, 4 dicembre 2026:
    prima andava fino al punto dove la persona era comparsa; `greeting` e `sees` in `gatto.js`).
  - **Carezza** («Accarezza Birzebugia (E)» quando è tranquilla, entro 70 cm; sopra un mobile entro 1,3 m, perché il
    mobile tiene lontani; se è a portata il suo tasto vince sugli altri, per esempio su «Siediti» al cinema): reazione (sdraiata: pancia in su 35%, annusa 30%,
    fusa 25%, se ne va 10%; seduta: fusa 40%, annusa 30%, si strofina 20%, se ne va 10%; in piedi: si strofina 50%,
    annusa 40%, se ne va 10%), poi **ti segue per 2 minuti** (sta a 60-120 cm, corre se sei lontano, si siede quando ti
    fermi e dopo 10 s si sdraia). Chi non è la guida manda il contatore delle carezze `cat` nella posa e la guida
    reagisce per lui. Le fusa solo quando la carezza le piace (pancia in su, fusa, si strofina, in braccio) e con la
    pasta; non quando annusa, se ne va o si stufa. Zampata e stiracchiata durano anche il passaggio dalla posa di prima.
  - **Guida e chi guarda**: la guida manda nella posa `bbg` (posizione, direzione, azione, velocità, contatori di
    miagolii e annusate, fusa), lasciato passare da `worker.js` (`catState`); gli altri la mostrano andando verso
    l'ultimo stato. La posa parte anche quando si muove solo la gatta. Nel salto `v` porta la velocità dell'azione. La
    guida nuova continua i contatori di quella di prima (niente miagolii o sbadigli finti al cambio).
  - Prima di camminare si alza sul posto; cambiando posa passa per il movimento vero; in curva si inclina; la testa
    guarda la faccia di chi le sta vicino (anche da sopra un mobile). Suoni sintetizzati: fusa e miagolio.

  - **Chiamarla** (tasto «🐈 Chiama» o C): chi guida decide (gli altri mandano il contatore `chiama` nella posa,
    lasciato passare da `worker.js`). Viene il 70% delle volte (35% se dorme, 25% se sta seguendo un altro, 10% se è
    infastidita): arriva (di corsa se lontana), miagola, si strofina e aspetta. Altrimenti gira la testa a guardarti
    per 2,5 secondi e resta dov'è.
  - **Si stufa**: alla 4ª-6ª carezza in un minuto (numero nuovo ogni volta) zampata, miagolio, scappa di corsa a 2,5 m
    e si siede infastidita; per un minuto niente carezze.
  - **Accanto o in braccio** a chi è seduto (divani, poltrone del cinema, sedie): nella giornata il 25% delle volte se
    qualcuno è seduto, e sempre se chi sta seguendo si siede. Accanto (45%): il posto vicino sul divano, si sdraia e
    dorme. In braccio: salta sulle gambe (34 cm davanti al posto, 55 cm sopra il pavimento), si sdraia, fa la pasta e
    dorme 1,5-5 minuti; se la persona si alza salta giù. Accarezzata in braccio fa le fusa e resta lì.
  - **Giochi in uso** (flipper, calcio balilla: qualcuno ci gioca o ci è seduto, o la pallina è in campo): non ci
    sale e, se c'è sopra, entro un secondo scende a terra e si siede lì accanto a guardare (`busy` passato da
    `lobby3d.js`). Le carezze arrivano anche da chi è seduto (contatore `cat` in ogni posa).
  - **Guarda ciò che si muove**: lo schermo del cinema quando c'è un film, il flipper quando qualcuno gioca, la
    pallina del calcio balilla (`ballAt` in `balilla.js`). La testa la segue (anche su e giù); nella giornata il 25%
    delle volte, se c'è qualcosa, va a sedersi a guardarlo (al cinema su una poltrona).
  - **Agguato**: giocando a volte si acquatta prima di scattare; se uno le passa vicino (1-2,5 m), ogni tanto gli fa
    un agguato ai piedi (acquattata, scatto, zampata).
  - **Unghie**: l'8% delle volte va davanti a un divano, una poltrona o una sedia e ci si fa le unghie (3-6 s).
    **Pasta**: prima di dormire una volta su due, e in braccio, con le fusa. **Lavarsi**: quando si lava sceglie tra
    zampa, faccia e zampa di dietro alzata. **Sbadiglio**: svegliandosi, e a volte da seduta. **Coda e orecchie**:
    contenta (coda alta a punto di domanda, orecchie avanti) mentre saluta e durante le carezze; infastidita (coda
    che sbatte, orecchie indietro, occhi stretti) quando si è stufata. Nella posa: `b` sbadigli, `u` umore
    (1 contenta, 2 infastidita).

## La guida la sceglie il server (G3)

Prima ogni telefono si sceglieva la guida da solo (id più piccolo tra chi vedeva): chi rientrava con l'id più piccolo
se la riprendeva e la gatta saltava in un altro posto; chi era al flipper o al balilla si credeva guida mentre gli
altri ne sceglievano un'altra. Ora:

- `lobby-hub.js`, `catPick`: tiene **chi guida** e **l'ultimo stato** `bbg`. Resta guida chi lo è finché è nella
  Lobby 3D con la mappa pronta (`gm: 1` nella posa, da `cat.ready()`); se no il più piccolo (come testo) tra chi ha
  `gm`. Nessuno con la mappa: nessuna guida e la gatta non si vede.
- `worker.js` lascia passare `bbg` solo dalla guida. Dopo una pausa del server (memoria vuota) la guida è chi ha
  ancora `bbg` nella sua posa.
- Il server manda `cat: { g, s }` (chi guida, ultimo stato) nell'elenco completo e nei messaggi `users`; nei `moves`
  solo `g`. `app.js` lo tiene in `catInfo`; `lobby3d.js` guida solo se `g` è lui e la mappa è pronta. Senza `cat`
  (server vecchio) vale ancora l'id più piccolo.
- Chi diventa guida riparte dall'ultimo stato del server, senza risalutare chi c'è già. La memoria del server si
  perde quando il club resta vuoto a lungo: allora la gatta ricompare a caso, come da scelta.
- Prova `tests/gatto-guida-runtime.test.mjs` (in `test:multiplayer-runtime`): guida che resta, chi arriva dopo con
  l'id più piccolo non la prende, stato di chi non guida scartato, passaggio con l'ultimo stato, chi non ha la mappa
  non guida.

## Rifare la mappa

Se si spostano mobili: nell'anteprima, pagina `_prova-lobby.html`, modulo locale `public/_prova-mappa-gatto.js`
(fuori da git): `prepare(scena, [radice della gatta])`, poi `rows(da, a)` a pezzi (il cinema è lento: 30 righe per
volta), poi le righe della porta del cinema rimisurate con il personaggio sulla porta (tenda aperta), poi
`fillGaps`, poi gzip e base64 in `MAPPA` di `gatto-mappa.js`.

Se cambia una sala sola basta rimisurare quella: il 6 dicembre 2026 (sala giochi riordinata in
`blender/sala-giochi.blend`) si sono rimisurate solo le celle da x -19 a -6,7 e da z -6,4 a 6,4 con `cell` di
`_prova-mappa-gatto.js` in un browser senza finestra, poi `fillGaps` solo lì. Cambia anche la zona chiusa dei flipper
in `gatto-strada.js` (`CLOSED`), che segue `GT_AT` e `FLIPPER_AT`.

Il 7 dicembre 2026 rimisurata di nuovo la sala giochi (stesse celle) col tavolo da ping pong, e poi ancora quando il
proprietario ha spostato ping pong (x -14,84, z -3,28), air hockey (x -14,86, z -0,42) e calcio balilla (x -11,16,
z -1,67): 1614 celle cambiate, 41 buchi riempiti; controllato che nei posti vecchi ci sia pavimento. Mentre qualcuno gioca a ping pong (anche io: la mia
posa «use» è `pingpong-0`) la gatta non sale sul tavolo (`PINGPONG_BOX` in `gatta-lobby.js`), come per l'air hockey.

Il 9 dicembre 2026 rimisurato l'atrio (celle da x -7 a 7 e da z -6,4 a 6,4) dopo gli spostamenti del proprietario in
`blender/sala-giochi.blend` (mobile della radio, radio e gettoni sulla parete della sala tavoli, cartellone, pianta,
quadri di William e Nike coi lumini): 540 celle cambiate più 4 riempite; dove stava il mobile ora c'è pavimento, sul
mobile nuovo il piano a 99 cm. Fatto con Chrome senza finestra su `public/_prova-mappa.html`, che scrive da sé la mappa
in `gatto-mappa.js` (copiarla a mano la rovina: è lunga 8 KB).

Il 10 dicembre 2026, col quadro di Milky e i tre quadri rimessi in fila, rimisurata solo la striscia lungo la parete
del biliardo (x da 5,5 a 7, z da -5,2 a -1,6) con `cell` di `_prova-mappa-gatto.js` in Chrome senza finestra: 7 celle,
le mensoline vecchie tornate pavimento e quelle nuove. La cella davanti alla porta del biliardo (z -1,25) lasciata
com'era: cambia con la tenda, non coi quadri.

Sempre il 10 dicembre 2026 rimisurata tutta la sala giochi (x da -19 a -6,7, z da -6,4 a 6,4), dopo che il proprietario
in `blender/sala-giochi.blend` ha messo i 4 cabinati di Binotto GT contro il muro dell'ARCADE e spostato ping pong (al
centro), air hockey, calcio balilla, roulette col tappeto, blackjack, slot classiche e moderne e quattro sgabelli:
4870 celle cambiate, 40 buchi riempiti (`public/_prova-mappa.html` e `cell` di `_prova-mappa-gatto.js` in Chrome senza
finestra). Controllato: dove stavano balilla, roulette e sgabelli ora c'è pavimento, i sedili dei cabinati sono a
46 cm, i tavoli nei posti nuovi. Box della gatta spostati coi giochi in `gatta-lobby.js`.

Il 7 dicembre 2026, di nuovo la sala giochi (stesse celle) col tavolo da blackjack (x -12,8, z 4,82) e con roulette,
tappeto della roulette e flipper spostati dal proprietario: 1844 celle cambiate, 40 buchi riempiti; dove stava il
bordo del Binotto GT ora c'è pavimento, il panno del blackjack è a 86 cm. `CLOSED` dei flipper spostata con loro
(x da -10,96 a -8,92). Fatta con una pagina solo di questo computer (`public/_prova-mappa.html`: la Lobby senza server,
con la scena presa da `Object3D.add`) e Chrome senza finestra.

## Da provare

- Provata in due nell'app vera con la 1.0.84 (2 dicembre): tutto a posto secondo il proprietario (gatta uguale sui
  due schermi, chiamata, carezze fino a farla stufare, in braccio, guida che passa all'altro).
- Correzioni dell'analisi di Fable (G1, G2, G4, G6, G8, G12, G3 con la guida scelta dal server) provate in due
  nell'app di prova il 3 dicembre: tutto a posto secondo il proprietario.
- Resto dell'analisi (G7, G9-G11, G14-G21, azione `gira`, modello snellito) provato in due nell'app di prova il
  3 dicembre: tutto a posto secondo il proprietario.
- Ascoltare fusa e miagolio (sintetizzati: forse da rifare).
- Sul telefono: la mappa e le strade sono leggere (strada in pochi millesimi di secondo), ma da guardare.

## Il vecchio Birzebugia realistico (fermo, solo in Blender)

Prima della gatta a blocchi c'era un Birzebugia realistico, mai entrato nell'app: `blender/birzebugia.blend` e
`blender/textures/birzebugia_dettaglio_pelo.png`. **Solo copia locale, mai su GitHub** (scelta del proprietario, 3
dicembre), esclusi con `.git/info/exclude`, che vale solo in quella cartella.

- Base: il modello «Cat named Maggie» di chambersu1996 (Sketchfab, licenza CC Attribution: **va citato l'autore**),
  con scheletro, pelo a 10 strati e la posa «seduto che si lecca». Le sue texture si leggono ancora da
  `Downloads\cat-named-maggie`: prima di un commit decidere se metterle dentro il .blend (circa 40 MB, repo pubblico).
- Fatto: manto tigrato procedurale (gruppo `Manto_Birzebugia`), occhi, scheletro ricollegato, azioni
  `Birzebugia_camminata`, `Birzebugia_si_lecca`, `Birzebugia_seduto`, la foto 4 del proprietario proiettata sul muso
  (camera `Camera_foto4`). La vista «Rendered» è pesante: lavorare in Solid. Strumenti di posa nel testo `posa_tools`.
- **Fermo dal 1 dicembre (scelta del proprietario):** la forma della testa non somiglia alle foto. Strade rimaste:
  scultura a mano sopra la foto, oppure un modello generato dalla foto 4 con Hunyuan3D-2 o TRELLIS su Hugging Face
  (gratis). Tripo scartato (per scaricare chiede l'abbonamento). Lezione: le pose fatte a mano via codice vengono
  male; si parte da pose scolpite o da animazioni fatte da un animatore.

## Mappa della sala tavoli (24 dicembre 2026)

Con il decimo tavolo (Risiko) le file si sono avvicinate: i tavoli nella mappa delle altezze (`gatto-mappa.js`) sono stati
spostati per calcolo, non rimisurati.
