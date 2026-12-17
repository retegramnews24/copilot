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
