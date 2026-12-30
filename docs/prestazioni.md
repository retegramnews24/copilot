# Prestazioni: grafica fluida su telefono e computer (analisi del 12 dicembre 2026)

Richiesta del proprietario: «come possiamo stabilizzare di più su tutte le modalità grafiche, come fps, come possiamo
comprimere o precaricare qualcosa, qualsiasi consiglio perché un telefono moderno faccia girare il gioco a dettagli
alti, e anche il computer». Già fatto lo stesso giorno: grafica **Bassa di base** (`docs/finiture-lobby.md`,
«Grafica»), televisore e film sempre accesi (`docs/poker.md`, `docs/cinema.md`).

## Cosa pesa oggi (misurato sui file)

- **Modelli 3D: 59,5 MB in tutto**, nessuno compresso (niente meshopt né Draco) e **nessuna texture compressa per la
  scheda video** (niente KTX2): ogni immagine si decodifica in PNG/JPG sul processore e poi sale intera sulla scheda.
- I più grandi: `sala-poker.glb` 11,2 MB (22 immagini per 6,5 MB, 102.000 triangoli, 108 materiali, 147 pezzi),
  `zona/deserto.glb` 8,0 MB, `lunapark.glb` 7,0 MB (**1,66 milioni di triangoli**), `sala-poker-luci.png` 4,4 MB,
  `poker.glb` 4,1 MB, `roulette.glb` 3,8 MB, `blackjack.glb` 2,3 MB, `personaggio.glb` 1,1 MB.
- Lobby intera (impronta): circa 4.500 oggetti, 3.400 pezzi disegnabili, 1,94 milioni di triangoli caricati.
- Passando da Bassa ad Alta, su questo computer, nell'anteprima: la prima volta pause di 0,8 e 2,4 secondi (programmi
  grafici nuovi, immagine delle luci, foto dei riflessi, bagliore); le volte dopo da 0,07 a 0,16 secondi. Sul telefono
  sarà di più. I fotogrammi al secondo non si possono misurare nell'anteprima (riquadro nascosto): servono le misure
  sul telefono vero (Debug → «Misure della Lobby 3D»).

## Compressione (fatta il 12 dicembre 2026 sera, scelta del proprietario)

Il proprietario ha scelto la proposta 1, con KTX2. Prima prova sulla sala poker, confrontata dal proprietario
nell'anteprima con Alta («uguale, comprimi tutto»), poi tutti i modelli sopra i 500 KB.
- **Immagini in KTX2 (ETC1S, qualità 192)** e **forme in Draco** (non meshopt: la sua quantizzazione mette una scala
  sui nodi e il codice legge le posizioni dei pezzi, come lo schermo del televisore). Tolte solo le immagini doppie;
  materiali, pezzi e nomi restano come sono.
- `scripts/comprimi-modelli.mjs <modello.glb> …`: lo fa sul posto e salta i modelli già compressi. Serve
  `@gltf-transform/cli` (nelle dipendenze di lavoro) e **KTX-Software** installato (`C:\Program Files\KTX-Software`,
  4.4.2, da GitHub). **Ogni modello riesportato da Blender va ricompresso** (l'esportazione lo riscrive normale).
- Nel gioco: `public/caricatore-3d.js` (`nuovoCaricatore()`, al posto di `new GLTFLoader()` in Lobby, personaggio,
  Lunapark e Zona) con i decodificatori di three.js 170 copiati in `public/vendor/three/addons` (`KTX2Loader`,
  `libs/basis`, `ktx-parse`, `zstddec`, `meshopt_decoder`, `utils/WorkerPool.js`, `math/ColorSpaces.js`). Il formato
  per la scheda video si chiede al disegnatore della Lobby o, se un modello arriva prima, a una tela WebGL di passaggio.
- Risultati: sala poker 11,2 → 3,05 MB, poker 4,1 → 1,5, roulette 3,8 → 1,1, blackjack 2,3 → 0,67, ping pong 1,7 →
  0,15, personaggio 1,06 → 0,24, Zona deserto 8,0 → 6,0 e armi 2,5 → 0,2, gli altri della Lobby da 0,6-1,2 MB a
  0,05-0,4. Lunapark 7,0 → 6,2 (le sue immagini sono WebP: restano WebP, cambia solo la forma).
- Le immagini compresse sulla scheda video occupano circa un sesto di prima: è il guadagno più grande sul telefono.
- Non compressi: `sala-poker-luci.png` (4,4 MB, l'immagine delle luci calcolate, caricata a parte) e i modelli sotto
  i 500 KB.

## Cambio di grafica senza pause, fotogrammi stabili, precarico (12 dicembre 2026 sera, scelte del proprietario)

- **Cambio di grafica a tappe:** la risoluzione cambia subito; le luci del livello nuovo si accendono solo quando
  i loro programmi grafici sono pronti, preparati in sottofondo (`luci.js`: `setOnlyRoom` aspetta, `accendiPer`
  prepara con le luci «volute»). Il bagliore della Alta si accende solo dopo aver preparato i programmi di tutte le
  sale **per l'immagine intermedia** su cui disegna (`bagliore.js`, `scalda` → `luci.ripara`, `bersaglio`): prima il
  suo primo disegno li rifaceva tutti di colpo (4,4 s fermi su un computer) e con la Alta **ogni sala si bloccava al
  primo ingresso** (segnalato dal proprietario), perché quelli preparati all'avvio erano per lo schermo.
- **Fotogrammi stabili** (`grafica.js`, `adattaRisoluzione`): ogni 2 s si guarda il ritmo; se non tiene i 60 (30 da
  fermi) la risoluzione scende di un decimo fino a 6 decimi del livello (mai sotto 0,75), dopo 6 s buoni risale.
- **Precarico di Zona e Lunapark** (`club-3d.js`, `SALE_PESANTI` in `giochi-avvio.js`, scritto da
  `scripts/giochi-avvio.mjs`): 52 file, uno alla volta, 15 s dopo che la Lobby è aperta e i file dei giochi sono
  arrivati; niente col «risparmio dati» o in 2G; si ferma con l'app nascosta.
- **Sala poker più leggera** (il proprietario: «dentro la sala poker ancora scatta tanto in alta da pc»): da dentro,
  a porta chiusa, il resto della Lobby non si disegna (`stanza-chiusa.js`, livelli di three.js: da 2.000 a 400 disegni
  per fotogramma); gli specchi veri (pavimento, specchio del bar) si ridisegnano al massimo 30 volte al secondo e solo
  quando i loro programmi sono pronti (prima il primo specchio fermava la pagina per 6 s).
- **Televisore che «scivolava» camminando:** il riquadro del video ora si allinea mentre lo schermo si disegna, con
  la telecamera di quel fotogramma (`tv-sala.js`).
- **Programmi grafici rotti** (il proprietario: «useProgram: program not valid» e «il lampadario è sparito», solo su
  Telegram per computer): `programmi-rotti.js` guarda ogni 3 s i materiali già usati; se il programma non si è montato
  il pezzo prende un materiale semplice e nella console resta «[Lobby 3D] programma grafico non valido…» col nome e
  l'errore della scheda video. Il lampadario (gocce di vetro fisico) è il primo sospettato: da confermare con quella riga.

## Correzioni dopo il cambio a tappe (12 dicembre 2026 sera, misurate su Telegram per computer)

Computer del proprietario: RTX 3080 Ti, schermo 3440×1440 a 144 Hz, grafica Alta, misure coi DevTools di Telegram
(`docs/prove-con-devtools.md`) e con la tabella delle misure (`localStorage` `binottoland-3d-stats` = 1).
- **Vetro vero che non si compilava** (ab79135, `sala-poker-vetri.js`): la copia del materiale perdeva le definizioni
  del vetro fisico; tornano lampadario, bicchieri e caraffa con la Alta.
- **Sala poker leggera anche a porta aperta** (c0ed16a, `stanza-chiusa.js`): si disegnano solo la sala e la sala giochi.
- **Specchi senza vetro vero** (a74f464, `sala-poker-riflessi.js`): prima a ogni fotogramma rifacevano le immagini del
  vetro (224 framebuffer creati in 2 s). Sala poker: da 4.480 disegni per fotogramma e 36 fps a circa 430 disegni.
- **Ritmo dei fotogrammi a 144 Hz** (ca3ab80, `grafica.js`, `toccaDisegnare`): prima 48 al secondo, ora ogni 2 giri
  dello schermo (72); la tabella conta tutti i passaggi del bagliore. f2e27db: niente fotogrammi in più quando girano
  due cicli di disegno (la tabella diceva 100 col tetto a 60).
- **Riquadri dei giochi senza sabbiera** (be9dc4a): niente avvisi nella console.
- Misure dopo f2e27db, atrio: 58 fps (tetto 60/72), 9,3 ms di lavoro, 830 disegni, **908 programmi grafici**,
  risoluzione 0,8; nei primi 20 s dopo l'avvio 26 fps (il bagliore rifaceva tutti i programmi in sottofondo). Barra di
  caricamento 78 → 89 → 99% in circa 20 s.

## Programmi grafici e porte come finestre (12 dicembre 2026 notte)

Misurato nell'anteprima con la Alta (browser di Claude, `/_prova-lobby.html?avvio`), contando i programmi di three.js
(`renderer.info.programs`) e confrontando le immagini punto per punto.
- **Luci segnaposto** (`luci.js`): three.js fa un programma per ogni materiale **e per ogni numero di luci accese**. Le
  sale ne avevano 6, 7, 8, 9, 12 o 13 (più 2 faretti nel biliardo): ogni materiale aveva fino a 6 programmi, 12 con
  quelli per l'immagine del bagliore. Ora con Media e Alta ogni sala ha lo stesso numero di luci per three.js: quelle
  che mancano sono luci spente (forza 0, lontane), messe prima di ogni disegno (`scene.onBeforeRender`) e di ogni
  preparazione. Restano a parte la sala poker (6 luci: è la sala più pesante, niente lavoro in più per ogni punto) e
  la Bassa (sul telefono ogni luce costa). Da 873 a 320 programmi.
- **Con la Alta, programmi solo per il bagliore** (`bagliore.js`, `luci.js`): i pezzi del bagliore si scaricano subito e
  la preparazione sotto la schermata di caricamento li aspetta, così i programmi si fanno solo per l'immagine
  intermedia e non anche per lo schermo (con la Alta non si usa). Il bagliore si accende al primo disegno, senza la
  seconda preparazione che faceva i primi 20 secondi a scatti. Passando dalla Alta alla Media si disegna ancora col
  bagliore finché i programmi per lo schermo non sono pronti (nell'anteprima due pause di 0,13 s); dalla Media alla
  Alta 0,05 s. Da 320 a **164 programmi**; Lobby pronta in 4,3 s invece di 5,7 nell'anteprima.
- **Foto dei riflessi della sala poker** (`sala-poker.js`, `compila`): `compileAsync(root, …, scene)` di three.js conta
  due volte le luci della sala (12 invece di 6) e preparava un centinaio di programmi mai usati. Per quell'attimo la
  sala si stacca dalla scena.
- **Porte come finestre** (`portali.js`): three.js scarta solo quello fuori dall'inquadratura, non quello dietro i
  muri. Dall'atrio verso la sala giochi si disegnavano 1.226 pezzi della sala giochi (1.458 disegni in tutto), dal
  biliardo verso ovest 1.780. Ora un pezzo che sta tutto in un'altra sala si disegna solo se cade nello spicchio che va
  dalla telecamera ai bordi della porta (e da un'altra sala anche della propria porta). Come `stanza-chiusa.js` usa i
  livelli di three.js (i pezzi scartati al livello 3), non `visible`; in sala poker, nei corridoi e sulle soglie è
  spento. Confronto su 312 viste (39 punti × 8 direzioni): in media da 550 a **351 disegni**, nessun punto diverso
  nell'immagine (solo il rumore delle animazioni, che cambia anche tra due disegni uguali). Costa 0,24 ms a
  fotogramma, più circa 1 ms ogni 2 s per rifare l'elenco.
- Per stare sotto il tetto di 65 KB di `lobby3d.js` i suonini dei cabinati in dimostrazione sono passati, uguali, in
  `suoni-demo.js`.

### Misure su Telegram per computer dopo 0400511 (DevTools di Telegram, grafica Alta, 3440×1440 a 144 Hz)

- **Programmi grafici: 170** (prima 908). **Lobby pronta a 6,3 s** dall'avvio della pagina ricaricando (prima la barra
  arrivava in fondo in circa 20 s). Dopo l'avvio niente più 26 fps: 88-98 fps, 7,4-8,4 ms di lavoro.
- Porte come finestre, un disegno 1720×720 dalla console (disegni e tempo con la scheda video, prima → dopo): atrio
  verso la sala giochi 1.623 · 9,0 ms → 1.163 · 6,9 ms; atrio verso il biliardo 609 · 3,5 → 477 · 3,1; biliardo verso
  ovest 2.160 · 11,7 → 1.144 · 6,3; sala giochi verso l'atrio 1.763 · 8,2 → 1.111 · 6,3; sala tavoli verso l'atrio
  1.859 · 9,5 → 600 · 3,5; cinema verso l'atrio 2.302 · 11,3 → 735 · 4,1. Nella Lobby vera, atrio verso la sala
  tavoli: 439 disegni e 6,5 ms invece di 613 e 7,3 (732 pezzi scartati).
- **Soglia delle porte troppo larga** (corretto dopo): nell'app la telecamera parte dietro al personaggio a 38 cm dalla
  porta del cinema e `portali.js` la considerava sulla soglia (fino a 45 cm), dove non scarta niente. Ora la soglia è
  12 cm, 30 cm sopra l'altezza della porta (lì la telecamera entra nel muro sopra la porta e vede di là). Confronto
  punto per punto nell'anteprima vicino a tutte le porte, telecamera a 1,6, 2,4 e 3,2 m: 336 viste, nessuna diversa.
- **Fotogrammi oltre il tetto** (corretto dopo, `grafica.js`, `toccaDisegnare`): a 144 Hz, con 8 ms di lavoro, i giri
  dello schermo arrivavano misti da 6,9 e 13,8 ms (91 al secondo); la media diceva «90 Hz» e si disegnava a ogni giro,
  90-98 volte al secondo a passi diseguali. Ora il giro è il più corto visto (scende subito, risale piano) e si decide
  solo col tempo dall'ultimo disegno: simulato, 144 Hz → 72 a passi uguali, 120 → 60, 90 → 90, 60 → 60, da fermi 36 e 30.
- Rimisurato su Telegram dopo 72da660, appena aperta la Lobby (telecamera di partenza, verso la sala tavoli): 1.173
  pezzi scartati, 672 disegni invece di 830, 7,7-8,3 ms di lavoro, **71,3 fotogrammi al secondo**; metà dei passi tra
  13,6 e 14,1 ms, il 95% sotto 20,3 ms (prima 90-98 al secondo a passi misti).
- **Sala poker** (il proprietario entra, misure dalla console). Verso il muro dei quadri: 72 fps (il tetto), 6,3 ms,
  374 disegni, 1.248 pezzi scartati dalla stanza chiusa (prima delle correzioni di oggi 4.480 disegni e 36 fps).
  Inquadrando bar e lampadario: 46-56 fps, 15-18 ms di lavoro, picchi fino a 58 ms, circa 990 disegni a fotogramma:
  395 per la scena nell'immagine del bagliore, 232 per il vetro vero (three.js ridisegna il resto in un'immagine in
  più, sempre a risoluzione piena), 121 per lo specchio del pavimento (metà risoluzione) e 153 per quello del bar.
- **Vetro vero a una faccia** (`sala-poker-vetri.js`, scelta del proprietario): i 61 vetri (12 materiali) erano a due
  facce; three.js 170 per i vetri a due facce, a ogni fotogramma, gira il lato del materiale e lo segna da rifare
  (`needsUpdate`), e ricalcola il programma di ogni vetro due volte. Prova dal vivo a una faccia: 55-60 fps e
  13,6-15,5 ms invece di 51-54 fps e 15,2-16,3 ms. Si perde solo la parete di dietro del bicchiere vista attraverso
  quella davanti: **da guardare dal proprietario** su staging.
- **Risoluzione che scendeva a cascata** (`grafica.js`, `adattaRisoluzione`): ogni cambio rifà tutte le immagini
  intermedie (bagliore, vetro vero, specchi) e il blocco che ne viene contava come lentezza: 0,9, 0,8, 0,75 di fila.
  Ora dopo un cambio per 1,5 s non si conta.
- **Rimisurata dopo 7240936** (gocce che brillano, vetri a una faccia) inquadrando bar e lampadario, ma con la porta
  segreta aperta: 35-39 fps, 23-25 ms, 3.356 disegni. A porta aperta la stanza chiusa lascia in vista tutta la sala
  giochi e dal fondo della sala, con lo schermo largo, three.js la disegnava quasi tutta (e di nuovo per vetro vero e
  specchi). **Porta segreta come finestra** (`portali.js`): le zone ora sono un albero (le sale sull'atrio, la sala
  poker sulla sala giochi) e un pezzo si vede solo attraverso tutte le porte del percorso; in sala poker le porte non
  sono più spente. Provato dal vivo su Telegram incollando il modulo nuovo dalla console: confronto punto per punto
  su 64 viste dalla sala poker a porta aperta, da 927 a 454 disegni, nessuna vista diversa; nella Lobby vera 55-60 fps,
  13,9-15,1 ms, ~1.290 disegni.
- **Tutte le sale dopo 5997229** (Telegram per computer, Alta, 3440×1440). Fuori schermo dalla console, 1720×720,
  disegni e tempo della scheda video nella vista più pesante di ogni sala, prima → dopo le porte: atrio verso la sala
  giochi 1.595 · 8,8 ms → 1.134 · 6,4; sala giochi verso l'atrio 1.762 · 7,8 → 1.110 · 5,4; biliardo verso ovest
  2.197 · 10,6 → 1.149 · 6,9; sala tavoli verso l'atrio 1.858 · 14,5 → 599 · 3,6; cinema verso l'atrio 2.155 · 13,9 →
  712 · 4,7 (le altre viste 54-557 disegni). Dal vivo, col proprietario che va nelle sale: sala giochi verso l'atrio
  55-60 fps, 14-15 ms, 1.445 disegni (risoluzione ferma a 0,75); biliardo verso l'atrio 53-68 fps (media 63),
  10,6-16 ms, 1.147 disegni; cinema verso l'uscita 67-69 fps, 9 ms, 722 disegni.
- **Pezzi fermi uniti** (`unisci.js`, proposta 5, scelta del proprietario): i pezzi sotto un gruppo che non si
  muovono tra loro diventano un pezzo per materiale. In sala giochi c'erano 1.187 disegni in vista: calcio balilla 311
  (22 omini di 6 pezzi, aste con scanalature e paracolpi), flipper 93 e 84, slot 67 e 67, cabinati 27-42. Fatto dove
  il codice dice cosa si muove: **balilla** (ogni asta con i suoi omini, tranne la manopola che si colora; boccole e
  manicotti dei fianchi) da 311 a 126; **cabinati** (tutto il modello tranne schermo, insegna, riga e «INSERT COIN»),
  per esempio 42 → 19. Sala giochi da 1.187 a 854 disegni. Confronto punto per punto su 7 oggetti nell'anteprima:
  nessuna differenza. Dal vivo su Telegram (sala giochi verso l'atrio): 1.118 → 845 disegni, 10,4-11,6 → 9,6-9,8 ms.
  Poi (scelta del proprietario) **roulette** 38 → 24 (a parte ruota, pallina, panno che si tocca, poltrone girevoli,
  fiches, segnalino, tappeto) e **blackjack** 39 → 30 (a parte panno, sgabelli girevoli, fiches, carte, tappeto):
  nessuna differenza nell'immagine, provati anche dal vivo; sala giochi 831 disegni. Le **slot** quasi niente da
  guadagnare: in quelle con la leva rulli, leva e vetro si muovono o si cliccano e ogni pezzo ha il suo materiale (circa
  un pezzo per macchina); in quelle moderne i 5 tasti si premono e il resto ha materiali tutti diversi. Lasciate così.
  Impronta della Lobby aggiornata (oggetti 4146, pezzi 3062; triangoli uguali).
- **Sala giochi dopo 87278c4** (Telegram per computer, Alta): dal vivo 59-65 fps (media 64), 9,7-12 ms, 588 disegni,
  risoluzione 1 (prima 55-60 fps, 14-15 ms, 1.445 disegni, risoluzione ferma a 0,75). Fuori schermo dal centro verso
  l'atrio 816 disegni (prima 1.110), dal fondo 1.058. Con l'ologramma acceso su un canale la sua immagine si ricarica
  a ogni fotogramma: i tempi fuori schermo dal centro salgono anche con pochi disegni.
- **Tutte le sale dal vivo dopo 87278c4** (Telegram per computer, Alta, 3440×1440; il proprietario nelle sale, misura
  dalla console): atrio verso la sala giochi 66-71 fps, 10 ms, 999 disegni; sala giochi 59-65 fps, 10-12 ms, 588;
  biliardo dal fondo verso l'atrio 63-67 fps, 11,6 ms, 1.202; sala tavoli dal fondo 70-72 fps, 8,5 ms, 678; cinema dal
  fondo 69-72 fps, 9 ms, 798 (tutte a risoluzione 1). **Sala poker** dall'angolo in fondo verso bar e lampadario, porta
  aperta: 43-51 fps, 17-21 ms, ~2.070 disegni, metà dei passi sopra 22 ms. Per fotogramma: scena 485, vetro vero ~280
  (60 vetri in vista), specchio del pavimento 139 e del bar 161 (a turno); e la risoluzione che va su e giù (0,8 ↔ 0,9)
  rifacendo ogni volta le immagini intermedie. Fuori schermo (1720×720, nella vista più pesante): atrio 907 disegni,
  biliardo 995, sala tavoli 582, cinema 687.
- **Risoluzione che scende solo se serve** (`grafica.js`): in sala giochi restava a 0,75 con la scheda video quasi
  ferma (il limite era il processore). Dopo ogni discesa la finestra seguente dice se i fotogrammi sono migliorati
  almeno dell'8%; se no torna com'era e per 30 secondi non si riprova. Simulato: limite della scheda video → scende e
  resta; limite del processore → prova, torna a 1, riprova dopo 30 s.
- **Lampadario «spento»**: il cursore del tablet era al 26% (di base 80%), ma anche al 100% le gocce restavano nere.
  Sono strisce piatte con le gocce disegnate in un'immagine trasparente: col vetro vero three.js non guarda la
  trasparenza, tutta la striscia diventava vetro e rifrangeva il soffitto buio. Ora restano come nel modello in ogni
  grafica (`sala-poker-vetri.js`, `docs/poker.md`): provato dal vivo su Telegram, brillano col bagliore. In più il
  lampadario non fa più scattare il passaggio del vetro vero.

## Sala biliardo col realismo (13 dicembre 2026)

Luci calcolate, riflessi e materiali veri nella sala biliardo con Media e Alta (`docs/finiture-lobby.md`, «Luci
calcolate nelle altre sale»). Misurato dal vivo su Telegram per computer con la Alta: 70-72 fps (il tetto), 5-8 ms di
lavoro, 450-460 disegni guardando i tavoli; programmi grafici da 170 a circa 200 (i materiali della sala hanno un
programma loro). Niente luci nuove per three.js: le luci segnaposto restano uguali. Con Media e Alta si scaricano in
più 6,3 MB (immagine delle luci 4,6, `.bin` 0,6, dettagli dei materiali 1,1); con la Bassa niente. Il calcolo in
Blender: pezzi uniti in uno solo, 35 secondi con la scheda video.

## Misure dell'app vera 1.1.22 (16 e 17 dicembre 2026)

DevTools di Telegram per computer, grafica Alta, schermo 3440×1440, risoluzione 1; script in `prove-devtools/`
(`misura-avvio.js`, `misura-sale.js`, `misura-rete.js`, fuori da git).

| Cosa | Misura |
| --- | --- |
| Avvio coi file già sul telefono | Lobby pronta in meno di 9 s, 0,1 MB scaricati |
| Avvio a freddo (come dopo un rilascio) | Lobby pronta in circa 10 s, 62 MB in 501 file |
| File più grossi | mappe della luce: sala giochi 7,5 + 6 MB, atrio 5 MB, cinema 4 + 3,4 MB, biliardo 3,4 MB |
| Memoria subito dopo l'avvio | 188 MB |
| Fotogrammi | atrio 61-72 · sala tavoli 72 · biliardo 68 (464 disegni) · cinema 45 · sala giochi 47 (1.615 disegni, 1,35 milioni di triangoli) |
| Messaggi della Lobby | circa 42 KB al minuto (soprattutto i movimenti) |
| Video del canale del cinema stando nell'atrio | **20 MB al minuto, circa 1,2 GB l'ora** |

Il consumo più grosso non è la Lobby ma il canale del cinema, che gira anche fuori dalla sala (`docs/stato.md`, «Da
decidere dal proprietario»). Sul computer i fotogrammi vanno bene ovunque tranne sala giochi e cinema, come il 14
dicembre.

## Giro 1 del 19 dicembre 2026: inventario di tutta la Lobby

Richiesta del proprietario: «analizzare tutto Binottoland, ridurre i pezzi che non si muovono unificandoli, più fps,
stabilità, calcolo e bake finale per luci e oggetti su Blender». Giro 1 = solo misure, niente cambiato nel gioco.
Pagina nuova `anteprima/_prova-misure.html` (`/_prova-misure.html?grafica=alta|media|bassa`, `&viste=parola` per
rifare solo alcune viste): apre la Lobby come `_prova-lobby.html`, aspetta che sia pronta, guarda 8 s cosa si muove e
poi fa il giro delle viste; conta ogni disegno agganciandosi al disegnatore, senza toccare il codice del gioco.
Misurato nell'anteprima di Claude, riquadro 452×1006 (come un telefono in verticale); i tempi del processore sono di
questo computer, contano i rapporti. Attenzione: `place()` non guarda i muri, il punto deve stare dentro una sala.

**Viste** (disegni a fotogramma, tutti i passaggi · pezzi diversi · ms del processore per fotogramma):

| Vista | Alta | Bassa |
| --- | --- | --- |
| Atrio verso la sala giochi | 1.248 · 601 · 10,3 | 633 · 597 · 5,1 |
| Atrio verso biliardo / tavoli / cinema | 340 / 204 / 268 | 324 / 188 / 252 |
| Sala giochi dal centro verso l'atrio | 1.257 · 569 · 10,9 | 647 · 566 · 6,2 |
| Sala giochi dal fondo verso l'atrio | 1.346 · 636 · 9,7 | 694 · 633 · 4,8 |
| **Ritorno dal Lunapark, telecamera nel corridoio** | **2.168 · 1.086 · 15,3** | |
| Corridoio della Zona verso la sala giochi | 1.330 · 659 · 9,3 | |
| Biliardo dal fondo verso l'atrio | 1.461 · 679 · 9,2 | 748 · 676 · 4,6 |
| Sala tavoli dal fondo verso l'atrio | 846 · 381 · 7,6 | 442 · 381 · 3,9 |
| Cinema dal fondo verso l'atrio | 472 · 399 · 6,5 | 458 · 397 · 4,5 |
| Sala bowling verso le piste | 122 · 100 · 1,7 | 106 · 96 · 1,6 |
| Sala poker verso la porta / il fondo | 221 / 173 | 147 / 114 |

Lobby pronta: **Alta 4,7 s con 250 programmi grafici, Bassa 10,1 s con 514**.

**Cosa dicono**
1. **Corridoi del Lunapark e della Zona fuori dalle porte come finestre.** Nei corridoi la telecamera non sta in
   nessuna zona di `portali.js` e non si scarta niente: al ritorno dal Lunapark si disegna quasi tutta la sala giochi
   (1.583 disegni solo lei). Probabile parte dello scatto «al ritorno dal Lunapark» (`docs/stato.md`).
2. **Con la Alta il vetro vero raddoppia i disegni.** Quando un vetro vero è in vista (schermi dei cabinati, slot,
   vetrine) three.js ridisegna tutti i pezzi non trasparenti in un'immagine in più: atrio verso la sala giochi 1.248
   disegni per 601 pezzi, biliardo dal fondo 1.461 per 679. Senza vetro in vista i disegni sono quasi uguali ai
   pezzi (biliardo dall'atrio 340 per 302). Il bagliore aggiunge 16 passaggi a schermo intero, ma pochi disegni.
3. **Pezzi fermi da unire** (inventario con la Alta, pezzi in vista che non si muovono in 8 s, unendo per sala e per
   materiale; tra parentesi mettendo insieme anche i materiali che sono copie uguali):

   | Sala | Disegni | Fermi | Uniti | (con le copie) | Triangoli | Materiali (diversi) |
   | --- | --- | --- | --- | --- | --- | --- |
   | Sala giochi | 871 | 848 | 569 | (492) | 635.000 | 537 (413) |
   | Atrio | 532 | 481 | 302 | (292) | 524.000 | 303 (293) |
   | Sala biliardo | 343 | 343 | 173 | (168) | 186.000 | 132 (125) |
   | Sala cinema | 186 | 176 | 67 | (66) | 213.000 | 53 (52) |
   | Sala tavoli | 125 | 125 | 78 | (75) | 92.000 | 66 (63) |
   | Corridoi, Lunapark, Zona | 109 | 109 | 79 | (31) | 6.000 | 79 (31) |
   | Sala bowling | 65 | 65 | 52 | (52) | 83.000 | 51 (51) |

   In tutto da **2.147 a circa 1.320 disegni fermi (−40%)**, 1.180 con le copie dei materiali messe insieme. La sala
   poker si prepara solo da vicino: dentro 138-173 disegni, quasi tutti già pochi. Oggetti ripetuti (candidati a un
   disegno solo con l'«instancing»): atrio tasti ×42, scatole dei prodotti ×21 della stessa forma, cabine ×13; sala
   giochi un pezzo ×71 e «piano» ×51, tasti delle slot ×12 per tre; cinema parti delle poltrone ×20, ×20, ×16, ×8;
   biliardo pezzi ×40 e ×38; corridoi ×52 della stessa forma.
4. **Memoria delle immagini sulla scheda video: circa 375 MB, anche con la Bassa** (stima: larghezza × altezza × 4
   byte, più un terzo per le mipmap; 1 byte a punto per le compresse). **280 immagini disegnate dal codice (tele:
   insegne, schermi, etichette, rulli) fanno 261 MB**; le compresse in KTX2 (40) 58 MB; le altre (18: quadri, foto)
   56 MB. Le tele più grosse: «piano» della sala giochi 1024×2088 due volte (11 MB l'una), un'etichetta di bottiglia
   della sala poker 1024×2048 (11 MB), molte 2048×512 e 1024×1024 (5 MB l'una). Ogni tela tiene in più la sua copia
   nella memoria del telefono. Con Media e Alta si aggiungono le 6 mappe della luce (2048×2048 PNG, circa 22 MB l'una
   sulla scheda, 134 MB) e i dettagli dei materiali (1024×1024, circa 80 MB): non sono nella stima sopra (sono
   «uniform» dei programmi, non mappe dei materiali).
5. **Programmi grafici con la Bassa: 514** (Alta 250) e Lobby pronta in 10 s invece di 5: nella Bassa le sale hanno
   un numero di luci diverso e ogni materiale si prepara per ogni numero (le luci segnaposto ci sono solo con Media e
   Alta, «Programmi grafici e porte come finestre» sopra).
6. **Grafica persa** (contesto WebGL perso, `WEBGL_lose_context` nell'anteprima): three.js la riprende da solo,
   l'immagine torna praticamente uguale, nessun errore. Nel codice dell'app nessuno ascolta l'evento: va bene così.
7. Nessun errore nella console durante i giri.

**Piano dei giri dopo** (deciso da Claude, in quest'ordine; quello che cambia l'aspetto si mostra prima in una pagina):
- **Giro 2, senza cambiare l'aspetto:** corridoi del Lunapark e della Zona come zone di `portali.js` (figli della sala
  giochi); pezzi fermi uniti per sala e materiale in tutta la Lobby (`unisci.js` allargato, dopo le luci calcolate:
  i pezzi uniti tengono la loro seconda mappa UV nella stessa immagine della sala), con le copie uguali dei materiali
  messe insieme; instancing degli oggetti ripetuti dove non hanno la luce calcolata; tele più piccole o senza mipmap
  dove non si vedono da vicino. Controllo punto per punto nell'anteprima come per il balilla e impronta della Lobby.
- **Giro 3, da far scegliere al proprietario in una pagina di prova:** vetro vero solo dove dietro si vede qualcosa
  (gli schermi dei cabinati e delle slot hanno dietro solo lo schermo: un vetro coi riflessi senza rifrazione sembra
  uguale e toglie il passaggio in più); mappe della luce compresse (KTX2) o più piccole; luci segnaposto anche con la
  Bassa (da misurare sul telefono vero: lì ogni luce costa).
- **Giro 4, calcolo finale in Blender** di tutte le sale, sala bowling compresa (le luci del pannello sono definitive,
  il proprietario il 19 dicembre 2026), dopo il giro 2: se cambiano le forme dei pezzi le luci vanno ricalcolate.
- Misura sul telefono vero (Debug → «Misure della Lobby 3D») prima e dopo, se il proprietario può.

## Giro 2 del 19 dicembre 2026: corridoi e pezzi fermi uniti (aspetto identico)

- **Corridoi come zone delle porte come finestre** (`portali.js`): «Vialetto del Lunapark» e «Corridoio della Zona»,
  figli della sala giochi, lunghi fino a 3,5 m oltre il fondo (tornando dal Lunapark la telecamera parte 4,6 m dietro
  il personaggio). Ritorno dal Lunapark da 2.168 a 987 disegni, corridoio della Zona da 1.330 a 640.
- **Pezzi fermi uniti per sala** (`unisci-sale.js`, chiamato da `luci-calcolate.js` per atrio, sala giochi, biliardo,
  tavoli e cinema): si uniscono solo i pezzi che le luci calcolate considerano fermi (`pezziDaCuocere`, con le
  esclusioni di ogni sala), per materiale e a riquadri di 4 m (three.js e le porte scartano ancora quello che non si
  vede). Si aspetta che la sala abbia finito di arrivare (stesso numero di pezzi per due controlli di fila) e, con
  Media e Alta, che i pezzi abbiano preso la luce calcolata. I pezzi uniti escono dalla scena ma restano da parte (dal
  giro 4 restano nella scena, nascosti: vedi sotto):
  ogni mezzo secondo si guarda se qualcuno li ha spostati, nascosti, cambiati di materiale o forma (o se si è mosso o
  nascosto un gruppo sopra di loro); se sì, quell'unione si scioglie, i pezzi tornano al loro posto e quel pezzo non
  si unisce più. Passando dalla Bassa alla Media o Alta si sciolgono tutte, i pezzi prendono la luce calcolata e si
  riuniscono. Provato nell'anteprima: pezzo spostato e pezzo nascosto tornano subito in scena; Bassa → Alta, tutti i
  425 pezzi uniti con la luce calcolata. **Tolti 301 disegni con la Alta** (sala giochi 106, biliardo 89, cinema 69,
  atrio 28, tavoli 9) e 269 con la Bassa.
- Perché non di più (l'inventario del giro 1 diceva circa 800): dei pezzi fermi, molti sono esclusi apposta perché si
  muovono quando si usano (tasti, prodotti e rulli delle macchinette, sgabelli che si spostano, bilie, omini) o sono
  neon e schermi (materiali senza luce calcolata); gli altri hanno quasi tutti un materiale loro. Unire anche quelli
  vorrebbe dire vederli fermi per mezzo secondo quando si muovono: non fatto. Per lo stesso motivo niente «instancing»
  in più (gli oggetti ripetuti col materiale in comune sono già uniti dai riquadri). Tele doppie: solo 30 su 280, 13 MB:
  lasciate.
- **Confronto delle immagini** (`/_prova-misure.html?confronta`): per ogni vista si disegna la scena coi pezzi uniti,
  poi nello stesso istante coi pezzi di prima, e con e senza i pezzi scartati dalle porte. Unione: 0 punti diversi in
  quasi tutte le viste, al massimo 23-31 su 230.400 (biliardo e cinema: facce sovrapposte che cambiano ordine); porte e
  corridoi: solo il «rumore» delle animazioni (le stesse differenze che escono disegnando due volte la stessa cosa).
  Con `?nonunire` la Lobby non unisce niente (per confrontare a mano).
- **Disegni a fotogramma con la Alta, prima → dopo** (stesse viste del giro 1): atrio verso la sala giochi 1.248 →
  1.102; atrio verso biliardo, tavoli, cinema 340/204/268 → 299/197/200; sala giochi dal centro 1.257 → 1.087; dal fondo
  1.346 → 1.140; ritorno dal Lunapark 2.168 → 987; corridoio della Zona 1.330 → 640; biliardo dal fondo 1.461 → 1.223;
  sala tavoli dal fondo 846 → 760; cinema dal fondo 472 → 411. Con la Bassa: atrio verso la sala giochi 633 → 560,
  verso il cinema 252 → 184; sala giochi dal centro 647 → 562, dal fondo 694 → 591; biliardo dal fondo 748 → 629; ritorno
  dal Lunapark 504 (prima del giro, nel corridoio, circa 1.090). Impronta della Lobby: oggetti 4.244 → 3.946, pezzi
  3.158 → 2.860, triangoli uguali.

## Giro 3 del 19 dicembre 2026: vetri e mappe delle luci (da scegliere)

Pagina di prova `anteprima/_prova-giro3.html` (http://localhost:8788/_prova-giro3.html): la Lobby vera con la Alta,
un pannello con le due scelte, «Dove guardare» (cabinati, slot e vetrine da vicino in prima persona, le sale), il tasto
O (o il pulsante) che passa da «oggi» alle scelte e ritorno, i numeri dal vivo e «Copia le scelte». Nel codice
l'aspetto di oggi non cambia finché il proprietario non sceglie: `vetroVero()` in `luci-calcolate.js` (acceso di base)
e, solo per le prove, `luciSale[sala].cambiaMappa()`.

1. **Vetri con la Alta** (cabinati, slot, porta del Lunapark, vetrine dell'atrio; non la sala poker). Il vetro vero fa
   ridisegnare a three.js tutti i pezzi non trasparenti in un'immagine in più ogni volta che un vetro è in vista, anche
   da un'altra sala attraverso una porta. **Finto**: niente rifrazione, niente colore né velo, solo i riflessi della
   sala sommati a quello che sta dietro. Visto da vicino davanti a Pong, a una slot e alla macchinetta del caffè: quasi
   uguale (nelle vetrine i prodotti un filo più nitidi). La prima prova, «come la Media», copriva gli schermi di un velo
   rosato: scartata. Misure alla stessa misura dello schermo (1890×1290, Alta), vero → finto: atrio verso la sala
   giochi 1.412 → 731 disegni e 13,5 → 8,0 ms del processore; sala giochi dal fondo 1.944 → 1.025 e 13,6 → 9,3; biliardo
   dal fondo 1.562 → 823 e 14,7 → 8,2; sala tavoli dal fondo 1.118 → 593 e 10,7 → 6,3; cinema dal fondo 1.138 → 598 e
   9,6 → 6,4; ritorno dal Lunapark 1.218 → 642; da vicino Pong 610 → 330, slot 226 → 125, vetrine 460 → 247. Sala poker
   uguale (ha i suoi vetri).
2. **Mappe delle luci** (atrio, sala giochi, biliardo, tavoli, cinema; 2048×2048 RGBA, dentro tre gruppi di luce e
   l'ombra d'ambiente, non colori). Oggi PNG: 22,5 MB da scaricare, circa 107 MB sulla scheda video. **KTX2 compressa**
   (UASTC con le mipmap, sulla scheda diventa BC7 sul computer e ASTC sui telefoni): 13 MB da scaricare, 27 MB sulla
   scheda. **PNG 1024**: circa 6 MB e 27 MB, più sfocata. Confronto punto per punto nello stesso punto di vista
   (differenza media per punto su 255; il «rumore» è quanto cambia da sola l'immagine per le animazioni nei 0,6 s tra
   una foto e l'altra): KTX2 0,26-0,81, PNG 1024 0,29-1,21, rumore 0,05-0,59; in sala giochi, la più fine, KTX2 0,81 e
   1024 1,21. Le KTX2 di prova sono in `public/_prova-luci-<sala>.ktx2`, solo su questo computer, fatte con
   `toktx --t2 --encode uastc --uastc_quality 2 --zcmp 18 --assign_oetf linear --assign_primaries none --genmipmap`
   (KTX-Software 4.4.2; `--assign_oetf linear` serve: senza, la scheda video le leggerebbe come colori sRGB).
3. **Luci segnaposto con la Bassa** (514 programmi e 10 s di preparazione invece di 250 e 5): non cambia l'aspetto ma su
   un telefono ogni luce costa a ogni punto dello schermo; da decidere con una misura sul telefono vero.

**Scelta del proprietario (19 dicembre 2026): vetro finto e PNG a 1024** («alla fine visivamente non è tutta sta
differenza»; Claude proponeva KTX2). Fatto:
- vetro finto di base con la Alta (`vetroVeroAlta = false` in `luci-calcolate.js`); la sala poker tiene i suoi vetri
  veri;
- mappe delle luci delle cinque sale a 1024 punti per lato (`scripts/luci-1024.mjs`): media esatta di ogni quadratino
  2×2, canale per canale (il filtro di sharp mescolava ai bordi delle isole i punti vuoti, che sono quasi metà
  dell'immagine). Da scaricare 6,8 MB invece di 22,5, sulla scheda video 27 MB invece di 107. Blender continua a
  calcolare a 2048 (più pulito): `scripts/sale-luci.mjs` rimpicciolisce da solo dopo il calcolo; dopo un calcolo fatto
  nel Blender aperto (`--solo-pezzi`, `tutto(...)`) va lanciato `node scripts/luci-1024.mjs <sala>`, poi `node scripts/luci-leggere.mjs <sala>`. La mappa della
  sala poker (`sala-poker-luci.png`, altro modulo) è rimasta a 2048.
- Provato nell'anteprima con la Alta: sala giochi, biliardo, atrio con le mappe a 1024 e il vetro finto; la pagina di
  prova resta per confrontare col vetro vero di prima (tasto O) e con le KTX2.

## Giro 4 del 19 dicembre 2026: calcolo finale delle luci in Blender

Le luci del pannello sono definitive (il proprietario, 19 dicembre 2026). Calcolo finale di tutte le sale fatte nel
codice: `node scripts/sale-luci.mjs <sala> 2048 1024 [--luci-codice] --finale` (Blender in sottofondo con la scheda
video, OptiX; `--finale` passa `finale` a `blender/sale_luci.py`: 8 volte i raggi per faretti e luci della sala, cioè
8.192, il doppio per LED e ombra d'ambiente; poi il pulitore OIDN e l'immagine a 1024, `scripts/luci-1024.mjs`).
- **Stesse forze delle luci del calcolo di prima**, così la tinta delle sale non cambia: confrontate le `forze` dei
  `.json` di prima coi due modi dello script. Sala giochi, biliardo, tavoli e cinema erano calcolati coi valori scritti
  nel codice (`--luci-codice`), l'atrio coi valori base del pannello; la sala bowling (nuova) coi valori base. Il gioco
  poi segue da solo la forza delle lampade vere (`segui` in `luci-calcolate.js`), quindi le combinazioni del pannello
  valgono come prima.
- **Trovato e corretto:** dopo il giro 2 lo script leggeva i pezzi già uniti per materiale (atrio 131 invece di 159,
  biliardo 86 invece di 174): le luci si sarebbero legate ai pezzi uniti e nel gioco non si sarebbero ritrovate. Ora la
  pagina del calcolo si apre con `?nonunire` e i pezzi uniti non sono mai «fermi» per le luci calcolate (`fermo()`).
- **Sala bowling** con le luci calcolate e i riflessi al loro posto (`SALE_CALCOLATE.bowling`, `sala-bowling.js`): dal
  mezzo muro dell'arco (x 19,16) al muro di fondo; birilli e palle restano fuori (a istanze, li muove il gioco), i neon
  lungo le piste fanno luce nel calcolo. Niente materiali veri per ora.
- Tempi con la scheda video (OptiX), 1024 campioni di base: tavoli 1,8 minuti, cinema 1,0, biliardo 1,5, sala giochi
  3,2, atrio 5,5, bowling 1,8. Pezzi uguali al calcolo di prima (atrio 159, sala giochi 356, biliardo 174, tavoli 49,
  cinema 131; bowling 36).
- **Controllo dopo il calcolo** (luce media di ogni gruppo sui punti delle isole, prima → dopo): faretti e luci della
  sala uguali entro l'1% in tutte le sale; LED uguali in atrio, sala giochi e biliardo, ma 2,34 volte più forti nei
  tavoli e 3,26 nel cinema (calcolati il 13 dicembre, prima che le strisce brillassero di più). Le forze dei LED di
  quelle due sale (`forza[2]`) sono state divise per lo stesso numero, così la luce resta quella approvata (tavoli 2,52
  → 1,075; cinema 35,3 → 10,84).
- **Sala bowling:** con le forze del biliardo era tutta magenta e chiara; scelte nell'anteprima con la Alta luci della
  sala al 30% e LED al 50% (`forza: [2.94, 0.76, 1.26]`): scura come nella foto del proprietario, con i rimbalzi morbidi.
- **Unione dei pezzi rifatta (difetto del giro 2 trovato qui):** i pezzi uniti uscivano dalla scena; se il codice poi
  toglieva da sé un suo pezzo provvisorio non lo si vedeva e il pezzo unito restava come un fantasma (al primo
  caricamento lento: sala tavoli e cinema con 85 pezzi e 1.020 triangoli in più). Ora i pezzi uniti restano nella scena
  al loro posto, nascosti: «visible» risponde sempre di no e ricorda quello che il codice ci scrive; toglierli, spostarli
  o scriverci sopra scioglie l'unione. `luci.js` nei suoi giri di preparazione salta i pezzi uniti (`userData.unito`):
  mostrandoli per un attimo scioglieva le unioni a caso. L'impronta della Lobby non conta i pezzi uniti ma quelli di
  prima: non dipende più da quando le sale si uniscono (oggetti 4.245, triangoli 2.175.272; tre giri di fila uguali).
  Un pezzo con altri oggetti attaccati sotto non si unisce. Confronto delle immagini come al giro 2 (al massimo 31
  punti diversi su 230.400).

## Giro 5 del 19 dicembre 2026: l'app vera coi DevTools di Telegram

Il proprietario: «prova tu stesso, ho aperto anche dev tools, ottimizziamo tutto quello che si può». Staging dopo i
giri 2-4 (`6720bfa`), Telegram per computer, schermo 3440×1440 a 144 Hz.
- **Grafica Alta, processore normale** (`prove-devtools/giro-sale.js`, giro automatico): tutte le sale a 70-72 fps (il
  tetto), lavoro del processore 4,7-7,9 ms, 120-399 disegni; nessun errore, 257 programmi fermi. Il 16 dicembre sala
  giochi e cinema erano a 45-47 fps. Sul computer non c'è più niente che limita.
- **Grafica Media, processore rallentato 4 volte** (come un telefono medio; DevTools → Performance → CPU «4×
  slowdown»): 13-29 fps, ogni fotogramma 35-110 ms di processore. Profilo di 7,2 s (Bottom-up): **ricalcolo degli stili
  della pagina 0,95 s (15%)**, aggiornamento delle matrici di tutti i pezzi (`updateMatrixWorld`, `applyMatrix4`,
  `copy`, `multiplyMatrices`) circa 1,3 s (20%), **porte come finestre (`portali.passo`) 0,87 s (13%)**, il resto il
  disegno di three.js. Con un osservatore dei cambi della pagina (3 s): 1.388 cambi di stile alle barrette della radio
  (18 a fotogramma), «hidden» riscritto uguale a ogni fotogramma su joystick, tasto azione, frecce, tasti del poker,
  guida di Binotto GT e barra dello sgabello, «data-mode» della radio.
- **Corretto:** `public/lobby3d/vedi.js` (`vedi`, `scrivi`: si scrive solo se cambia) in `lobby3d.js`, `poker.js`
  (`tastiera` decide prima cosa si vede, poi tocca solo quello che cambia), `gt-cabinato.js`, `sgabelli.js`,
  `sedute.js`; barrette della radio al massimo 30 volte al secondo e solo quelle che cambiano (`radio.js`). Nell'anteprima
  da 1.400 cambi in 3 s a 2. Porte come finestre (`portali.js`): niente pezzi nascosti (anche quelli uniti), la zona di
  un pezzo si ricalcola solo se si è spostato di più di 1 cm, percorsi fra le zone in mappe di oggetti (prima una
  scritta nuova per pezzo a fotogramma); confronto delle immagini come prima. I pezzi uniti (nascosti) non ricalcolano
  più la loro matrice (`matrixAutoUpdate`).
- **Rimisurato sull'app vera dopo `e7d53e9`** (processore rallentato 4 volte, profilo di 6,8 s nell'atrio): la voce
  «Rendering» (stili e impaginazione) da 1.059 ms a 53 ms, il ricalcolo degli stili sparito dalle prime voci; porte
  come finestre dal 13,4% al 4,9% del tempo. In cima ora: `drawImage` 9,8% e `getImageData` 4%, cioè il pannello a
  tessere dell'atrio (`pannello-led.js`), che 30 volte al secondo copiava la tela in piccolo e ne rileggeva i punti (fa
  aspettare la scheda video) per colore dei fianchi e rilievo delle tessere. **Corretto:** la lettura una volta su
  quattro (circa 8 al secondo) e subito a ogni schermata nuova; tessere e colori ci vanno incontro piano su una molla,
  a vederlo uguale (visto nell'anteprima). Restano le matrici di tutti i pezzi a ogni fotogramma (circa 15%): renderle
  ferme vorrebbe dire accorgersi a ogni fotogramma di chi si sposta, che costa uguale; lasciate così.
- `lobby3d.js` è a 66.553 byte, 7 sotto il tetto di 65 KB: le prossime aggiunte vanno in un modulo.
- Attenzione: mai ricaricare la pagina dalla Console, la Mini App perde l'accesso di Telegram
  (`docs/prove-con-devtools.md`).

## Avvio, giro 3 dell'Area 16 (30 dicembre 2026, su `staging`)

- **Luci calcolate più leggere, senza perdita:** forme da 14,29 a 3,02 MB (`.bin` → `.gz`: 16 bit, differenze, gzip;
  `public/lobby3d/luci-file.js`), immagini da 14,30 a 8,85 MB (`.png` → `.webp`). Si scaricano solo con Media e Alta. Lo script
  `scripts/luci-leggere.mjs` rilegge e confronta ogni file prima di togliere l'originale. Confronto prima e dopo nel browser: le
  immagini lette dalla scheda grafica uguali punto per punto, 995 pezzi della Lobby con le stesse mappe e gli stessi triangoli.
- **Giochi all'avvio da 22,94 a 21,46 MB:** `gara/models/auto.glb` compresso in Draco (655 → 71 KB, a vederla uguale), via le icone
  da 512 punti di F1 e biliardo (serve quella da 192) e `simulator/splash.webp`, copia identica di `avatar.webp`.
- **Codice d'avvio da 4,24 a 3,61 MB:** gli schermi dei cabinati disegnano la pianta con `binotto-gt/linea.js`, senza portarsi dietro
  otto piste. Le piste si scaricano lo stesso, ma dopo il codice dell'app. 25 piste su 25 identiche a prima.
- **Richieste doppie:** i file già chiesti da `index.html` non si chiedono di nuovo. Ne restano una trentina, quasi tutte di Binotto GT:
  li chiedono insieme l'elenco dei giochi e `gt-cabinato.js` (16.18, giro 4).
- **Priorità bassa ai giochi: non messa.** La barra li aspetta comunque, quindi arriverebbe in fondo più tardi o uguale.
- **Misura** (senza scheda video, rete a 24 Mbit/s): con la Alta 48,0 MB scaricati invece di 63,4 e modelli arrivati a 15,5 secondi
  invece di 18,9; con la Bassa la durata non cambia. Qui il tempo lo fa la preparazione delle sale sul processore: su un telefono
  vero è da misurare. Le immagini `.webp` su iPhone non sono provate.

- **Piste fuori dalla barra (16.8, sì del proprietario, 30 dicembre 2026):** la barra aspetta 11,0 MB di giochi invece di 21,5; le piste
  (10,4 MB) arrivano dopo (`docs/finiture-lobby.md`). Con una rete da 12 Mbit/s, senza scheda video: schermata chiusa a 95 secondi
  invece di 106, piste tutte arrivate 18 secondi dopo. Aperte subito, senza averle già: Monaco, Austin e il porto dei kart partono.

## Lobby, giro 4 dell'Area 16 (30 dicembre 2026, su `staging`): aspetto identico

- **Film (16.13).** Il film acceso non tiene più sveglia tutta la Lobby: il riposo a 30 fotogrammi si salta solo nel cinema,
  davanti alla sua porta e in sala giochi (ologramma). I colori del film si leggono solo lì (prima 6-7 volte al secondo in ogni
  sala, 2,4 ms al secondo). **Chiudendo la Lobby il film si ferma** (prima continuava a scaricarsi); riaprendola riprende.
- **Jukebox (16.14).** Con il volume a zero e a più di 10 m il video non si scarica; tornando riparte al secondo giusto. Solo a
  brano già partito, perché il primo telefono pronto lo fa partire per tutti. Con il volume acceso non cambia niente.
- **Schermi da fermi (16.15).** `guardato()` in `vedi.js`: slot moderne, tabelloni dei flipper e scritte dei cabinati di guida si
  ridisegnano solo se il pezzo è stato davvero disegnato. Di spalle le quattro slot passano da 26 disegni al secondo a zero.
  Bowling: birilli e palle si rimandano alla scheda video solo quando si muovono (prima a ogni fotogramma, da fermi).
  Bowling, freccette, poker e bar: le scritte si toccano solo quando cambiano.
- **Cabinati di guida (16.18).** Chi guarda vede la pianta della pista coi puntini (scelta del proprietario, `docs/binotto-gt.md`, «Cosa
  vede chi guarda»): via dalla Lobby la pista in 3D, che si costruiva a ogni avvio (circa 0,36 s nel cloud) e restava in memoria.
  Nel Rally, ancora in 3D, le auto degli altri sono le stesse per tutti gli schermi.
- **Nitidezza della Lobby.** Usa la regola di Binotto GT (`public/nitidezza.js`, comune): a 60 Hz provava un decimo solo e si
  arrendeva, ora arriva a tre prima di dire che non serve. Passando da fermo (30) a in giro (60) i tempi non si mescolano.
- **Bagliore (solo Alta).** La scena va sempre nella stessa delle due immagini intermedie, quindi lo smussamento serve a una sola:
  circa 48 byte di memoria video in meno per ogni punto dello schermo. Immagini uguali punto per punto.
- **Porte (`portali.js`).** Stessi conti senza oggetti di mezzo: 400 inquadrature e 4.465 pezzi, zero differenze. Guadagno
  piccolo: da 24 a 22 ms al secondo. Resta il lavoro più lungo della Lobby fuori dal disegno.
- **Lasciati com'erano, coi numeri.** Persone e sala poker (16.17): con 16 persone circa 0,2 ms a fotogramma; saltare la posa farebbe
  fare scatti. Luci (16.16): si toglierebbero al massimo 3 luci su 15, cambiando l'aspetto.
- Misure in un browser senza scheda video: valgono i conti e i confronti, non i fotogrammi al secondo di un telefono.

## Proposte, dalla più utile

1. **Compressione dei modelli (meshopt) e delle texture (KTX2/Basis)** con `gltfpack`, in uno script che li rifà
   tutti. Download 3-5 volte più piccolo (60 MB → circa 15 MB), le immagini salgono sulla scheda già compresse: molta
   meno memoria (sul telefono è il motivo principale di scatti e chiusure) e niente pausa per decodificarle. Serve il
   decodificatore di three.js (`KTX2Loader`, `MeshoptDecoder`, già in `vendor/three/addons`, da controllare). Da
   provare prima su un modello (sala poker), confrontando l'aspetto.
2. **Cambio di grafica a tappe, senza blocchi**: oggi le luci nuove si mettono subito e il primo disegno prepara i
   programmi grafici di colpo. A tappe: prima la risoluzione, poi i programmi preparati in sottofondo
   (`compileAsync`, già usato all'avvio in `luci.js`) mentre si disegna ancora col livello di prima, poi luci e
   riflessi della sala poker, per ultimo il bagliore. Una scritta piccola «Preparo la grafica…» finché non ha finito.
3. **Fotogrammi stabili: un tetto e la risoluzione che si adatta.** Un tetto a 60 al secondo (sui telefoni a 120 Hz
   scalda il doppio senza vantaggio) e, se per qualche secondo il telefono non ce la fa, la risoluzione scende un
   poco da sola e risale quando va meglio (solo dentro il livello scelto: la scelta resta della persona).
4. **Precarico in sottofondo dopo l'avvio**: le sale pesanti (sala poker, Lunapark, Zona) si scaricano e si preparano
   piano dopo che la Lobby è pronta, a pezzi, invece che entrando. Con la 1 il precarico costa molto meno.
5. **Meno pezzi da disegnare**: unire i pezzi con lo stesso materiale (sala poker: 147 pezzi, 108 materiali) e
   disegnare solo la sala dove si è più l'atrio (le sale chiuse dietro le porte non si disegnano). Meno «disegni» per
   fotogramma = meno lavoro del processore, che sui telefoni è il collo di bottiglia.
6. **Lunapark più leggero da lontano**: 1,66 milioni di triangoli nel modello; versioni semplificate dei pezzi grandi
   per quando sono lontani (`lunapark_lontano.glb` c'è già: da allargare).
7. **Personaggi**: con 8-10 persone, i capi nascosti non costano nel disegno ma restano in memoria; si possono
   togliere quelli non scelti da ogni persona (si rimettono se cambia vestito).
8. **Film e televisore sempre accesi**: scelta del proprietario; costano rete e batteria anche quando non si
   guardano. Se il telefono scalda, si può far scendere la qualità del canale quando lo schermo non si vede.

## Giro 6 dell'Area 16 (30 dicembre 2026): telefono e giochi

Punti 16.19, 16.20, 16.27 e 16.35 di `docs/analisi-fable.md`. Non cambia niente di quello che si vede.

- **Non più di 60 disegni al secondo** (16.19). Rally, Kart, Ruggine 89, Moto Trial, Golf, Zona (partita e poligono), Lunapark,
  biliardo, Acquedotto, pista 2D del Simulator e F1 usano `creaRitmo` di Binotto GT (`public/binotto-gt/ritmo.js`): a 120 Hz si
  disegna un giro sì e uno no, a 144 Hz 72 volte, a 60 e 90 Hz come prima. I giri saltati non perdono tempo di gioco: il tempo si
  conta dall'ultimo disegno. Contato con uno schermo finto a 120 Hz: da 1 disegno per giro a circa mezzo in tutti; F1 e
  Simulator, col menu davanti, non disegnavano già prima e non sono stati contati in movimento.
- **Biliardo a riposo** (16.27): 1,5 secondi dopo l'ultima cosa che si muove (dita, tasti, bilie, telecamera, mira dell'altro) 30
  disegni al secondo. Mai fermo: l'insegna respira e le buche da chiamare lampeggiano. Le ombre si rifanno solo quando si sposta una
  bilia, un birillo o la stecca (`ombreFerme` in `scene3d.js`): da fermi zero volte. Un pezzo nuovo che si muove e fa ombra va
  aggiunto lì. Immagini uguali al pixel in menu, mira, colpo e birilli. La barra della forza si riscrive solo quando cambia.
- **Zona Operativa** (16.20): scritte toccate solo quando cambiano (`html` e `mirino` in `comune.js`); i buchi dei colpi in un disegno
  solo (`zona/buchi.js`, prima fino a 100); i soldati fuori dall'inquadratura non si disegnano (fanno ombra lo stesso). Il
  server manda nomi e punteggi, oggetti presi e squadre solo quando cambiano, a chi lo chiede col messaggio «brevi» (`net.js`): un
  gioco aperto prima riceve tutto come prima. Al poligono, con tutti fermi, un messaggio al secondo invece di 20.
- **Uscite pulite** (16.35): `public/vita.js` annota ascoltatori, timer, suoni, stili e finestre della Lobby 3D, anche quelli nati
  quando arrivano i modelli (`caricatore-3d.js`), e li toglie quando la Lobby si spegne per Zona e Lunapark. Prima ogni giro
  lasciava 21 ascoltatori, 1 timer, 4 fogli di stile e 2 finestre in più; ora niente cresce (contato su due giri, prima e
  dopo; `tests/vita.test.mjs`). **Un modulo nuovo della Lobby** che apre un AudioContext o mette qualcosa in `document.body` o
  `document.head` chiama `allaFine(...)`. Un modulo caricato con `import()` non è annotato da solo.
- **Guasto corretto:** col jukebox acceso, entrando nel Lunapark la radio restava muta.
- **Sala poker:** radio, televisore e caminetto si fermano quando la Lobby si chiude, si apre un gioco o l'app va a icona.
- **App ridotta a icona in Telegram:** lo sanno anche i giochi nei riquadri (`public/riquadri.js`), come se la pagina fosse nascosta: chi
  sa mettersi in pausa lo fa. Il Cinema no.
