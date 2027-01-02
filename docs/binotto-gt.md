# Binotto GT

[← Binottoland](../README.md)

Gioco di corse nostro: auto sportive in 3D con guida realistica, da giocare da soli e con gli amici della Lobby.
Nomi, piste, auto e aspetto sono tutti inventati da noi: non si prende niente da giochi esistenti (né nomi, né piste,
né auto, né grafica, né suoni). Codice in `public/binotto-gt/`, server in `server/games/binotto-gt-server.js`,
collegamento all'app in `public/binotto-gt-link.js`.

## Scelte del proprietario

9 dicembre 2026:

- **Nome:** Binotto GT.
- **Guida realistica**: sospensioni, aderenza delle gomme, peso che si sposta in frenata, in accelerazione e in curva;
  se si esagera col gas in uscita di curva l'auto va di traverso, frenando in curva si perde il dietro.
- **Prima pista inventata:** un **autodromo chiuso** in piano, con tribune, box e cartelloni del circolo.
- **Telefono: due joystick** (sterzo a sinistra, gas e freno a destra; prima erano tasti).
- In più giocatori le auto si attraversavano: **dal 25 dicembre 2026 si urtano** (vedi «Auto uguali per tutti e urti»).
- **Nella Lobby 3D: 4 cabinati da guida seduti** (sedile, volante e pedali), neri laccati coi neon e lo schermo a tubo
  come gli altri cabinati (`docs/cabinati.md`), collegati per correre insieme.

10 dicembre 2026:

- **Cambio:** automatico o a mano **si sceglie nel menu**; col cambio a mano **E sale di marcia e Q scende** (sul
  joypad i dorsali, sul telefono i tasti ▲ ▼ che compaiono accanto al joystick di destra).
- **Vista dall'abitacolo** in più (cruscotto, montanti, volante che gira). Oggi è la «Vista interna».
- **Auto in Blender solo se consuma meno** di quella fatta nel codice; se consuma di più si lascia stare (vedi
  «Auto»).
- **Due modi di corsa, li sceglie chi crea la stanza:** **gara a giri** (3, 5 o 10) o **miglior giro** in 5, 10 o 15
  minuti.
- **Griglia dal più lento al più veloce** (in base al giro migliore; chi non ha tempi parte davanti).
- **Gara a giri:** quando il primo taglia il traguardo **gli altri hanno 30 secondi** per finire; chi non arriva si
  mette dietro in base ai giri e alla strada fatta.
- **Miglior giro:** finito il tempo si chiude il giro in corso, poi la classifica.
- **Chi entra a corsa partita guarda e corre la prossima** (seguendo un'auto, ◀ ▶ per cambiarla); nel miglior giro
  entra subito in pista dai box.
- **Colori come il personaggio:** scocca col colore della maglietta e striscia col colore dei pantaloncini (scelti
  nelle Impostazioni come al Golf); sopra le auto degli altri il nome.
- **Gettoni come gli altri giochi:** da soli 1 gettone all'apertura («Singolo») e 5 gettoni a chi batte il record di
  tutti sul giro; la corsa in più giocatori è gratis e dà 5 gettoni a chi vince (con almeno 2 piloti che hanno fatto
  un giro).
- **Limiti della pista:** con **tutte e quattro le ruote oltre il cordolo** il giro **non vale per il record**; in gara
  si continua e il giro conta. Lo stesso se si rimette l'auto in pista (R).

10 dicembre 2026, cabinati (tappa 3):

- **Forma: sedile da corsa a vista** su un telaio aperto, con davanti un mobile basso con volante, pedali e schermo a
  tubo; nero laccato coi neon come gli altri cabinati.
- **Sedersi:** si sceglie Singolo o Corsa; con Corsa si entra da soli nella corsa di chi è già seduto agli altri
  cabinati Binotto GT (il primo la crea): così i 4 sono collegati.
- **Gettoni come nella pagina Giochi:** Singolo 1 gettone, corsa gratis (5 gettoni a chi vince).
- **Schermo visto da fuori:** mentre si corre la pianta della pista dall'alto coi puntini colorati delle auto e i
  giri; da fermo titolo e INSERT COIN.
- **Modello:** «fallo in Blender bello, poi semplicemente duplichi per 4»; poi «più belli: sedile e telaio, mobile e
  schermo». Corretto lo schienale, che pendeva in avanti: ora è inclinato all'indietro.
- **Posto:** scelto dal proprietario in `blender/sala-giochi.blend`: in fila contro il muro dell'ARCADE, dopo le slot
  moderne (spostate con le slot classiche), girati verso la sala. Nello stesso giro ha spostato anche ping pong (al
  centro), air hockey, calcio balilla, roulette col tappeto, blackjack e quattro sgabelli.

## Tappe

1. **Prototipo da soli**: fatto il 9 dicembre 2026.
2. **In più giocatori**, fino a 8: fatta il 10 dicembre 2026 (da provare su staging con più telefoni).
3. **Cabinati nella Lobby 3D**: fatta il 10 dicembre 2026, provata dal proprietario su staging («va bene»; vedi
   «Cabinati nella sala giochi»).
4. **Altre piste**: fatte il 10 dicembre 2026 (14 piste, campionato, Link; vedi «Piste, gara singola, campionato e
   Link»). Restano da fare: altre auto, assetto, danni, giro fantasma.

## Il gioco

Nella pagina Giochi la scheda Binotto GT ha «Singolo» (gratis dal 10 dicembre 2026) e «Corsa · gratis». Anteprima da soli:
http://localhost:8788/binotto-gt/index.html (con `?pilota` guida il pilota automatico, i suoi giri non diventano
record); corsa senza server: http://localhost:8788/_prova-gt-corsa.html (`anteprima/_prova-gt-corsa.html`: io e Bruno
guidato dal pilota automatico; `?spettatore` per entrare a corsa partita).

- **Pista** (`pista.js`): l'Autodromo Binotto, 2,26 km, larga 12 m, in senso orario. Rettilineo dei box lungo con le
  tribune da una parte e i box dall'altra, curva 1 a destra, chicane sinistra-destra, curvone veloce, tornante, esse e
  l'ultima curva che riporta sul rettilineo. Cordoli bianchi e rossi nelle curve, erba ai lati (meno aderenza),
  guardrail e muretti dove finisce l'erba («Barriere»). La linea del traguardo è a scacchi. Tre settori. Griglia dietro il traguardo,
  a coppie sfalsate (`postoGriglia`).
- **Auto di prima** (`auto3d.js`, ora solo di riserva se un modello non arriva; vedi «Guida nuova»): una GT fatta nel codice, coi colori del personaggio, alettone, fari, luci che si accendono
  in frenata; ruote che girano e sterzano, scocca che si piega con le sospensioni. **Consumo:** i pezzi della scocca
  sono uniti in un solo disegno coi colori nei vertici, così un'auto costa 7 disegni per fotogramma (prima 28): 8 auto
  in pista sono 56. Un'auto fatta in Blender, a parità di disegni, avrebbe più triangoli e un file in più da scaricare:
  consumerebbe un po' di più, quindi per ora **niente Blender** (scelta del proprietario: solo se consuma meno).
- **Guida di prima** (`fisica.js`, ora solo per Binotto Rally; quella di GT è in «Guida nuova»): auto da 1.300 kg a trazione posteriore, circa 330 CV, 6 marce. Gomme dietro più larghe delle
  davanti. Ogni ruota ha il suo carico, che cambia col peso che si sposta (frenata, accelerazione, curva) attraverso
  molle e ammortizzatori; le gomme tengono in base al carico e allo scivolamento (curva della gomma che sale, ha un
  massimo e poi cala), e la forza di spinta o di frenata si mangia la tenuta laterale (cerchio di aderenza). Aria e
  rotolamento frenano l'auto. Il freno a mano blocca le ruote dietro. **Aiuti** come sulle auto vere, accesi di base e
  da spegnere nel menu (ricordati sul dispositivo): **ABS** e **controllo di trazione** (in curva il gas prende solo
  la tenuta che resta). Sterzo meno ampio quando si va forte con tasti e tasti a schermo; col joypad è quello della
  levetta. **Cambio** automatico (sale a 7.000 giri, scala sotto i 4.600 della marcia sotto; retromarcia tenendo il
  freno da fermi) o a mano (E/Q; non scala se il motore andrebbe oltre 7.900 giri; da fermi in prima Q mette la R e
  col gas si va indietro).
- **Tempo** (`giro.js`): il cronometro parte al primo passaggio sul traguardo. Il giro vale solo passando dai tre
  settori nell'ordine; con 4 ruote fuori o l'auto rimessa in pista è «non pulito» (conta, ma non è giro migliore).
  Il passaggio sulla linea si calcola al millesimo anche tra due posizioni lontane (serve al server). A schermo tempo
  del giro, ultimo giro, giro migliore (ricordato sul dispositivo) e differenza col giro migliore a ogni settore.
- **Viste** (C, 🎥, Y del joypad), quattro, come in Assetto Corsa Competizione (scelta del proprietario, 2 gennaio 2027): **esterna**,
  **interna** (dagli occhi di chi guida, col volante), **cruscotto** (da dentro, vicino alla plancia, **senza volante**) e **cofano**
  (da fuori, al centro davanti al parabrezza: dell'auto si vede solo il cofano; il posto è `cofano` in `veicoli.js`, nelle misure del
  modello; sul furgone, col muso quasi dritto, si vede solo la strada). «Gioca» parte dall'interna. Il posto della vista cruscotto è `plancia` in `veicoli.js`, rispetto agli occhi. Le
  hypercar hanno lo schermo sul volante: lì si appoggia fermo sulla plancia, in una cornice (`fermo` e `stacca` in `cruscotto.js`). Quello della
  Ferrari, piccolo anche nella realtà, lì è ingrandito 1,7 volte (`ingrandito`, richiesta del proprietario). Sulla
  GT e sulle hypercar il riquadro coi km/h e la marcia si nasconde, perché coprirebbe lo schermo dell'auto, che li dice già.
  Sulla Toyota il cronometro sta in alto al centro: quando lo specchietto del gioco lo coprirebbe, da dentro gli si mette di fianco,
  sopra lo specchio vero (`postoSpecchio` in `gioco.js`, `cronometroInAlto` in `cruscotto.js`; richiesta del proprietario).
- **Comandi sul computer**: frecce o WASD (sterzo, gas, freno), Spazio freno a mano, R rimette in pista, C vista, E/Q
  marce col cambio a mano, Esc o P menu. **Joypad**: levetta sinistra sterzo, grilletto destro gas, grilletto
  sinistro freno, A freno a mano, Y vista, dorsali marce, Back rimette in pista, Start menu.
- **Telefono**: due joystick graduali (`public/leve-guida.js`, scelta del proprietario, 30 dicembre 2026), a sinistra lo sterzo, a
  destra gas (in su) e freno (in giù), e ▲ ▼ col cambio a mano. Stanno a 28 punti dai bordi, oltre ai margini di Telegram, per non
  toccare i gesti «indietro» e «home» di Android; in alto 🏁 (stanza
  della corsa), vista, «rimetti in pista» e menu.
- **Suono di prima** (`suoni.js`, ora solo per Binotto Rally; GT usa `motori.js`): motore che sale di giri, gomme che fischiano, rombo sull'erba, colpo sulle barriere.
- **Leggero per il telefono**: niente ombre vere, materiali semplici, alberi e tribune ripetuti con un solo disegno,
  risoluzione al massimo 1,5.

## Corsa in più giocatori (tappa 2)

- **Stanza** come Moto Trial e Golf: si crea con «Corsa · gratis» dalla pagina Giochi, gli altri entrano dalla Lobby
  (fino a 8). Nella stanza d'attesa si vede chi c'è; chi ha creato la corsa sceglie modo, giri o minuti e preme
  «Via!» (se se ne va, può farlo chiunque). Intanto si può girare in pista («Guida intanto»).
- **Partenza:** tutti in griglia, auto ferme, semaforo con cinque luci rosse negli ultimi 5 secondi, poi via.
- **In pista:** ogni telefono manda 10 volte al secondo posizione, direzione, velocità, sterzo e freno; le auto degli
  altri si mettono dove sono adesso e hanno il nome sopra; in gara si toccano (vedi «Auto uguali per tutti e urti»).
  A schermo «2° su 5 · giro 3 di 5» (o il tempo che manca) e sotto l'elenco dei piloti in ordine, coi nomi.
- **Controllo sul server** (`binotto-gt-server.js`): stessa pista e stesso cronometro del telefono; un giro vale solo
  coi settori in ordine, almeno 45 secondi, senza salti più veloci di 100 m/s (un salto senza «rimetti in pista»
  annulla il giro) e con l'orologio del telefono a meno di 5 secondi da quello del server. Il server rimanda a tutti i
  giri contati.
- **Fine:** classifica nella scheda della stanza (gara a giri: tempo di arrivo o giri fatti; miglior giro: tempo del
  giro migliore pulito), 🏆 e 5 gettoni a chi vince. Chi ha creato la corsa può farne partire un'altra.
- **Sala vuota** si chiude dopo un minuto, come le altre.

## Cabinati nella sala giochi (tappa 3)

- **Modello** (`blender/cabinato_guida_build.py` → `blender/cabinato-guida.blend` → `public/lobby3d/models/cabinato-guida.glb`,
  circa 11.000 triangoli; lo script si lancia in un Blender senza finestra: `blender -b --factory-startup --python
  blender/cabinato_guida_build.py`). Pedana nera col neon, telaio di tubi cromati, roll-bar rosso dietro il sedile,
  sedile da corsa a guscio inclinato all'indietro con imbottiture, cinture a quattro punti rosse e staffe d'alluminio,
  leva del cambio col pomello rosso, mobile nero arrotondato col neon lungo il profilo, volante sportivo, pedali
  d'alluminio, schermo a tubo dentro un tunnel con le casse ai lati, insegna grande inclinata, fessura del gettone
  accesa. Davanti verso -Y in Blender (+z in three). Nomi che il gioco usa: `schermo`, `insegna`, `fianco_sx`,
  `fianco_dx`, materiali `neon`, `accento`, `fianco`, `vetro`.
- **Posto** (`GT_POSTI` in `public/lobby3d/cabinati-gt.js`): x -17,99 (il dietro a 3 cm dal muro dell'ARCADE),
  z 0,645 · 1,785 · 2,925 · 4,065 (20 cm tra l'uno e l'altro), girati verso la sala. In `blender/sala-giochi.blend`
  sono i vuoti «Cabinato Binotto GT 1-4».
- **Nella Lobby 3D** (`cabinati-gt.js`, chiamato da `sala-giochi.js`): i pezzi dei 4 cabinati sono uniti per
  materiale e messi 4 volte (un disegno per materiale per tutti e 4: circa 16 disegni invece di 108); insegna e fianchi
  disegnati nel codice (BINOTTO GT con la bandiera a scacchi, strisce rossa e gialla col numero GT).
- **Sedersi:** davanti a ogni cabinato c'è il suo tasto («Binotto GT · cabinato N»); ci si siede senza pagare
  (`gratis` nello spot, `lobby3d.js`) e si apre la scelta Singolo (1 gettone) o Corsa (gratis). Con Corsa si entra
  nella corsa di chi è già seduto a un altro cabinato (`openGT` e `gtVicini` in `app.js`, `daCabinato` in
  `binotto-gt-link.js`), se no se ne crea una. Il posto è il cabinato davanti a cui si sta (`posto` in
  `sedute.js`); se c'è già qualcuno il tasto dice «occupato · sta giocando …».
- **Chi passa** vede chi gioca seduto sul sedile con le mani sul volante (`posti` in `persone.js`) e sullo schermo
  la pianta della pista coi puntini delle auto di chi è seduto ai cabinati in quella corsa (quella di chi è seduto lì
  più grande, cerchiata) e il giro; da fermo titolo, pianta e INSERT COIN che lampeggia. Le posizioni arrivano con la
  posa del club: mentre si corre seduti a un cabinato il telefono aggiunge `gt: [x, z, giri]` alla posa al massimo una
  volta al secondo (`conPosa` in `binotto-gt-link.js`, controllato dal server in `server/club/posa.js`).
- **Prova** nell'anteprima: http://localhost:8788/_prova-gt-cabinati.html (`anteprima/_prova-gt-cabinati.html`:
  Anna e Bruno finti seduti ai cabinati 1 e 3 e in corsa col pilota automatico; Anna porta il visore).

## Il gioco dentro la Lobby (10 dicembre 2026, richieste del proprietario)

«Il gioco deve girare nei cabinet in lobby in live visibile a tutti allo stesso modo… uno che passa da fuori vede
qualcuno che sta giocando come nella realtà.» Scelte del proprietario: «Gioca» porta subito nell'abitacolo a
tutto schermo (30 dicembre 2026) e ci si resta: la vista sullo schermo del cabinato è stata tolta dal proprietario perché non la usava
nessuno (30 dicembre 2026, anche in Rally). Entro 5 m tutti gli schermi dove gioca qualcuno sono accesi dal
vivo, sempre (anche mentre giochi tu e girando la testa). Lo schermo è piatto e moderno: l'immagine riempie tutta la
cornice (scelta del proprietario, con la sua foto).

- **Sedersi:** al cabinato ci si siede come su una sedia (spot con `seat` in `cabinati-gt.js`), con la vista libera
  da seduti come sugli sgabelli; «✕ Esci» o Esc per alzarsi. Gli altri ti vedono sul sedile con le mani sul volante
  (la posa da seduti è quella del cabinato, `posa.js`).
- **Giocare:** da seduti «Singolo · gratis» (E) o «🔗 Link» (L, vedi «Link tra cabinati»). Il gioco si apre dietro la Lobby
  (`binotto-gt-link.js`, `gioca`), parte dall'abitacolo, a tutto schermo. La Lobby, che si ferma, libera il mouse agganciato alla visuale
  (`ferma` in `lobby3d.js`): il menu si usa subito col puntatore. «👁» da seduti non c'è, perché non faceva niente.
- **A tutto schermo:** C (o 🎥) passa dalla vista esterna all'interna, al cruscotto e al cofano. Il riquadro del
  gioco sta sempre davanti alla Lobby (classe `davanti`, la Lobby si ferma). A tutto schermo il personaggio porta il visore 3D (nero col filo d'oro e la riga di luce, fascia
  intorno alla testa), che vedono tutti: `vr: 1` nella posa (`conPosa`, controllato in `server/club/posa.js`).
- **Chi guarda:** chi gioca seduto a un cabinato manda 15 volte al secondo la fotografia della corsa (posizione,
  direzione, velocità, sterzo, freno, rollio e beccheggio della sua auto, e le altre auto della corsa) col collegamento
  della Lobby, anche a tutto schermo; il server (`server/club/club-gt-live.js`, come il flipper dal vivo) la gira solo
  a chi guarda quel cabinato. Chi è entro 5 m da cabinati dove giocano altri manda «gt-watch» ogni 3 secondi per
  ognuno; le braccia di chi gioca girano il volante con lo sterzo. Vale anche mentre giochi tu.
- **Cosa vede chi guarda (scelta del proprietario, 30 dicembre 2026: «Pianta coi puntini»):** la pianta della pista dove si corre
  davvero, un puntino per auto (quella di chi gioca più grande, col colore della sua maglia e il bordo bianco), il nome della pista e i
  km/h. Prima c'era la corsa in 3D, ma sempre sull'Autodromo; la pista vera in 3D fermava la Lobby circa 1 secondo. Con la
  fotografia viaggia la pista (`c`, l'id di `PISTE` in `circuiti.js`). Da più di 5 m, nelle corse con altri, la stessa pianta una
  volta al secondo, coi giri (`gt` nella posa: `[x, z, giri, pista]`). Il Rally resta in 3D.
- **Prova** nell'anteprima: http://localhost:8788/_prova-gt-amici.html (`anteprima/_prova-gt-amici.html`): «Tu giochi
  al cabinato 2» (seduto, gioco vero col pilota automatico sullo schermo) e «Un amico ti guarda» (in piedi dietro la
  fila: Tu, Bruno e Anna col visore, la pianta sullo schermo; `?pista=monza` cambia pista). Prova del server `tests/gt-live.test.mjs`.
- **Schermo** (lender/cabinato_guida_build.py, 10 dicembre): piatto, 56 × 48 cm, cornice sottile di 2 cm, fino alle
  casse (prima un tubo curvo di 50 × 37,5 cm). **Da guardare:** da dietro le teste dei piloti coprono una parte degli
  schermi; si vede meglio di lato.
- **Scelte di Claude da confermare:** E per Singolo e L per Link; aspetto del visore.

## Piste, gara singola, campionato e Link (10 dicembre 2026, sera; scelte del proprietario)

- **14 piste** (17 dal 27 dicembre, vedi «Nürburgring» e «Le Mans»; `public/binotto-gt/circuiti.js`): l'Autodromo Binotto e le 13 di Binotto Simulator (Spa, Monza, Imola,
  Suzuka, Canada, Melbourne, Barcellona, Silverstone, Hockenheim, Nürburgring, Interlagos, Red Bull Ring, Monaco) con
  la stessa forma (`public/simulator/geometry.js`, disegno 1000 × 650) portata alla lunghezza vera, un punto di
  controllo ogni 22 m e una media leggera contro il tremolio. Traguardo all'origine e partenza verso +x; il rettilineo
  dei box lo misura `pista.js` (rettilineo «auto»): tribune e box lunghi quanto lui (Monaco e Imola non hanno un
  rettilineo al traguardo: lì solo il portale); prato e alberi grandi quanto la pista (`scena.js`). Suzuka si incrocia
  in piano (niente ponte). Il pilota automatico fa un giro pulito su tutte (da 1:13 all'Autodromo a 3:13 a Spa).
- **Singolo gratis** («single player free»; `binotto-gt` tolto da `coin-games.js`): nel menu si sceglie la pista. Un
  **record di tutti per pista** (chiave `binotto-gt:<pista>` in `recordTutti`, `club-wallet.js`): 5 gettoni a chi lo
  batte, **al massimo un premio al giorno per pista** (senza gettone manca il biglietto che lo limitava: scelta di
  Claude da confermare). Il record dell'Autodromo di prima passa alla pista. Giro minimo: 45 s all'Autodromo, sulle
  altre come una media di 216 km/h (`giroMinimo`). Il giro migliore sul telefono è ricordato pista per pista.
- **Nome del circuito in alto** nel gioco, sotto i tasti (in corsa «Campionato · gara 2/5 · Monza»).
- **Sala d'attesa** (stanza della corsa): chi crea sceglie **gara singola** (pista; gara a giri 3/5/10 o miglior giro
  5/10/15 minuti) o **campionato** (dalla pista scelta, 3, 5 o tutte le gare in ordine di calendario, sempre a giri,
  **punti F1** 25-18-15-12-10-8-6-4-2-1 a chi ha fatto almeno un giro). Nel campionato la griglia va da chi ha meno
  punti; finita una gara si vedono la classifica della gara e quella del campionato e **la gara dopo parte da sola dopo
  20 secondi** sulla pista dopo; **5 gettoni solo a chi vince il campionato** (con almeno due piloti a punti e un primo
  solo), niente premio per le singole gare. Server: `binotto-gt-server.js` (`avviaGara`, `classificaCampionato`).
- **Link tra cabinati** (`gt-cabinato.js`): seduti, quando a un altro cabinato c'è qualcuno compare «🔗 Link» (L). Chi lo
  preme è pronto (`link: 1` nella posa, `server/club/posa.js`); gli altri seduti vedono «🔗 Link con Anna!» che
  lampeggia. Quando sono pronti almeno in due, chi è al cabinato col numero più basso crea la corsa e gli altri pronti
  entrano nella sua sala d'attesa; se ai cabinati c'è già una corsa aperta, Link entra lì. La corsa dalla pagina Giochi
  («Corsa · gratis») resta.
- **Audio** (`suoni.js`, «cura un po' di più l'audio, senza sconvolgere»): motore più pieno (armonica e saturazione
  leggera) con lo scarico che soffia col gas, calo al cambio marcia, scoppiettii rilasciando il gas ai giri alti, vento
  con la velocità, fischio delle gomme che cambia tono, bip del semaforo, suoni del settore, del giro e del giro
  migliore, limitatore in uscita (sul telefono niente suono rotto).
- **Prova visiva**: http://localhost:8788/_prova-gt-link.html (`anteprima/_prova-gt-link.html`): seduto al cabinato 2
  con Anna e Bruno pronti al Link; premi L, scegli nella sala d'attesa e «Via!»; loro corrono col pilota automatico e i
  loro schermi sono dal vivo. Prove: `tests/binotto-gt-campionato.test.mjs` (3 gare su 3 piste, punti, premio finale),
  `tests/binotto-gt-record.test.mjs` (record per pista), `tests/pose.test.mjs` (link).
## Fisica e suono in comune con Binotto Rally (17 dicembre 2026)

`fisica.js` riceve l'auto come parametro (`nuovaAuto(x, z, h, def)`, l'auto se la porta dietro in `auto.def`; di base
`GT`) e sa fare la trazione integrale (`trazioneDavanti`: parte della spinta sulle ruote davanti, per GT 0). `suoni.js`
ha `creaSuoni({ scoppiGiro })` (3 per il sei cilindri di GT, 2 per il quattro cilindri del rally). Per GT non cambia
niente: stessi tempi del pilota automatico (1:11.8) in `tests/binotto-gt.test.mjs`.

## Cabinati 3 e 4 al rally, volume (17 dicembre 2026, notte)

Scelta del proprietario: due cabinati per gioco. I cabinati 1 e 2 restano Binotto GT (Link solo tra loro), i 3 e 4
sono di Binotto Rally (`docs/binotto-rally.md`, tappa 3). `binotto-gt-link.js` serve tutti e due i giochi (tabella
`GIOCHI`). Nel menu di pausa c'è il cursore «Volume» (ricordato sul dispositivo).

## Nome sopra le auto degli altri (17 dicembre 2026, richiesta del proprietario)

«Il nome non deve oscurare la vista dell'altro.» Era un cartello largo 3,2 m a 2,1 m da terra, nascosto solo sotto i
6 m: tra 6 e 15 m copriva buona parte della strada davanti. Ora (`etichetta` in `corsa.js`) ha grandezza fissa sullo
schermo (piccola), sta a 2,6 m e sfuma tra 16 e 10 m; sotto i 10 m non c'è (l'auto vicina è già trasparente). Uguale in
Binotto Rally (`docs/binotto-rally.md`).

## Tempo e settori sotto i tasti di Telegram (10 dicembre 2026)

Foto del proprietario: a schermo intero sul computer ← di Telegram copriva il tempo e ⋮ ✕ il riquadro dei settori.
Il gioco leggeva i margini come numeri, ma arrivano come `{ system, content }` (`safe-area.js`), quindi erano sempre
0; e li ascoltava solo in corsa, non nel Singolo. Ora valgono sempre (`margini` in `gioco.js`, anche ai lati) e, a
schermo intero, se Telegram non dice quanto è alta la sua fascia i riquadri scendono comunque di 46 px (`pieno` in
`binotto-gt-link.js`).

## Auto uguali per tutti e urti (25 dicembre 2026, richieste del proprietario)

La guida, i suoni e i cinque veicoli nuovi sono nel gioco (e nei cabinati 1 e 2). Binotto Rally resta com'è.

- **In corsa ognuno con l'auto che vuole** (il proprietario, 1° gennaio 2027; fino ad allora era una per tutti, scelta da chi creava):
  vedi «Ognuno la sua auto». Da soli la sceglie chi gioca, nel menu (ricordata sul dispositivo).
- **Le auto si toccano e si spingono** (`contatti.js`): rettangoli grandi come i modelli (`sagoma` in `veicoli.js`), spinta
  secondo peso e punto toccato. Come in Sbinno Kart ogni telefono calcola i suoi urti e racconta all'altro la spinta che
  ha preso (messaggio `urto`, solo tra due in gara e vicini, con un tetto); un urto sentito da tutti e due conta una volta.
  Per questo le auto degli altri si disegnano dove sono adesso, con l'orologio della corsa misurato col messaggio `ora`.
- **Si attraversano ancora**, un po' trasparenti: prima della gara, per 2,5 secondi dopo «rimetti in pista», dopo l'arrivo e
  se un telefono smette di mandare la posizione.
- **Posizione coi nomi**: scritta come in Sbinno Kart («2° su 5 · giro 3 di 5») e sotto l'elenco dei piloti in ordine, il
  proprio in giallo; nel miglior giro anche il tempo. Intorno al nome sopra l'auto c'è il colore della maglietta, perché le
  auto sono uguali.
- **Record nuovi da zero, uno per veicolo e per pista** (`binotto-gt:<pista>:<veicolo>`); quelli della guida di prima restano
  salvati ma non si confrontano. Il premio resta uno al giorno per pista. Giri minimi controllati con la GT al massimo su
  tutte le piste: c'è margine ovunque.
- **Specchietto** acceso di base sul computer e spento sul telefono (menu); B guarda dietro.
- **Da provare:** consumo con 8 auto su un telefono vero e gli urti tra telefoni veri.
- Prove: `tests/binotto-gt-contatti.test.mjs` (urti), `-server` (auto uguale, urti, orologio), `-record`.

## Guida nuova, veicoli e suoni nuovi (24 dicembre 2026; nel gioco dal 25 dicembre)

Richiesta del proprietario: rifare Binotto GT in sé (guida, modelli delle auto, suoni e piste), con altri veicoli
ognuno con la sua guida. **Guardie e ladri viene dopo.** Modelli e piste si fanno in Blender e si guardano in Blender.

- **Pagina di prova:** http://localhost:8788/_prova-gt-guida.html: si guida a sinistra, a destra il pannello con
  veicolo, pista, «Guida nuova» / «Com'è oggi», cursori, aiuti e volume. In un file solo, da mandare in chat:
  `node scripts/pagina-sola.mjs _prova-gt-guida.html <uscita.html>`. Il riquadro dell'app taglia i file
  grandi (con 3,4 MB non partiva niente): la pagina viaggia compressa, col solo modello della GT (altri: nomi in fondo).
- **File** (in `public/binotto-gt/`): `guida.js` (la guida), `veicoli.js` (i numeri dei veicoli), `motori.js` (i suoni),
  `modelli.js` (i modelli), `viste.js` (segni delle gomme, sguardo, specchietto), `contatti.js` (urti); la pagina di prova è
  `anteprima/_prova-gt-pagina.js`. **Binotto Rally resta com'è** (usa `fisica.js` e `suoni.js`).
- **Guida:** quattro ruote col loro carico, come prima, ma lo sterzo comanda quanto tirano le gomme davanti e le ruote
  seguono da sole la strada. Dai kart: di traverso ci si va se lo si chiede (freno a mano, frenata o gas lasciato a
  sterzo girato, troppa potenza dietro), l'angolo lo decide chi guida e ha un tetto, e uscendo il dietro non riparte
  dall'altra parte.
- **Sterzo in frenata** (il proprietario, 24 dicembre: «quando freno l'auto non gira»): coi tasti il freno è sempre a
  fondo e si mangiava la presa. Sterzando, l'ABS ne lascia una parte alle gomme: si gira circa una volta e mezza di
  più e ci si ferma più lunghi solo mentre si sterza. Cursore «Sterzo in frenata» (serve l'ABS acceso).
- **GT approvata dal proprietario** (24 dicembre): sterzo in frenata 130%, scivolata 30%, quanto si piega 70%, il resto 100% (`guida` in `veicoli.js`);
  audio della GT approvato («perfetta»).
- **Approvati anche gli altri quattro** (25 dicembre): muscle car e furgone coi valori di base; utilitaria con quanto si
  piega 75%, berlina 70%.
- **Controllo di trazione** (il proprietario: «se lo disattivo slittano le ruote anteriori di tutte le auto»): la
  berlina slittava davvero davanti (ora il differenziale in mezzo passa dietro quello che il davanti non regge); sulle
  altre slittavano le ruote giuste ma a schermo sembrava il contrario, perché i raggi giravano più in fretta dei
  fotogrammi (`vista` di ogni ruota: chi slitta si vede sempre girare di più).
- **Guardarsi intorno e specchietto** (richiesta del proprietario): mouse premuto e trascinato, levetta destra del
  controller (giù = dietro), B per guardare dietro; specchietto in alto al centro (largo quasi due terzi della
  scena, «più grande»), si spegne dal pannello.
- **Modelli veri, tutti e cinque approvati dal proprietario** (25 dicembre 2026), nella pagina di prova al posto della GT
  stirata: `public/binotto-gt/models/<veicolo>.glb`, tra 18.000 e 21.000 triangoli e tra 108 e 232 KB l'uno. Li carica
  `modelli.js`, che verso chi lo usa si comporta come `auto3d.js`. Nomi dei pezzi in tutti i file:
  `carrozzeria`, `parti`, `cromature` (solo muscle), `vetri`, `scritte`, `fari`, `stop`, `volante`, `ruota_AS`,
  `ruota_AD`, `ruota_PS`, `ruota_PD`; volante e ruote hanno l'origine sul perno. Muscle car partita da un modello CC0
  («1968 Mustang GT Fastback» di Tryder, Blend Swap); le altre costruite da zero. Se un file manca torna l'auto fatta nel
  codice.
- **Vista dal posto di guida** in più (C): occhi di ogni veicolo in `occhi` (`veicoli.js`), volante che gira.
- **Furgone, misure nuove** come il modello: assi a 1,22 e 1,48 m, carreggiata 1,62, ruote da 0,36 (prima 1,45, 1,75,
  1,72 e 0,34). La guida approvata resta quella: 0-100 in 10,8 s (prima 10,9), massima 162 (161), frenata da 100 un metro
  e mezzo più lunga, giro uguale.
- **Consumo:** un'auto vera costa 11-12 disegni più l'ombra, contro i 7 di quella nel codice: con 9 auto in vista 141
  disegni e 206.000 triangoli (con una 29 e 44.000). **Da provare su un telefono vero.**
- `blender/gt-auto.blend` e `gt_auto_build.py` sono la vecchia bozza della GT, superata.
- **Suono:** motori simulati scoppio per scoppio come sui kart, a sei regimi, gas aperto e chiuso; turbo, scoppiettii,
  innesto, gomme, vento.

| Veicolo | Trazione | 0-100 | Massima | Giro Autodromo (pilota di prova) | Motore |
| --- | --- | --- | --- | --- | --- |
| GT | dietro | 3,8 s | 288 | 1:08 | sei cilindri |
| Muscle car | dietro | 5,7 s | 273 | 1:16 | V8 |
| Berlina | 60% dietro, 40% davanti | 4,6 s | 266 | 1:14 | quattro cilindri turbo |
| Utilitaria | davanti | 7,7 s | 189 | 1:20 | tre cilindri |
| Furgone | dietro | 10,9 s | 161 | 1:28 | diesel |

Prova: `tests/binotto-gt-guida.test.mjs`.

## Fisica da pista (26-27 dicembre 2026; nel gioco, su `staging`, dal 27 dicembre)

**Nel gioco (27 dicembre, «Porta la fisica» del proprietario):**

- Solo la **GT**; muscle car, berlina, utilitaria, furgone e Binotto Rally restano con `guida.js` e `contatti.js`. Sceglie
  `fisiche.js` (`eNuova`, `creaAuto`, `fisicaDi`, `defDi`). Il modello della GT è quello di prima.
- **Tutti i file sono in `public/binotto-gt/`:** `fisica-pista.js`, `urti-pista.js`, `scia.js`, `sporco.js`, `velocita.js`,
  `botti.js`, `cordolo-suono.js`, `registrazioni.js` (24 suoni CC0 in `suoni/`), `pad.js`, `impostazioni.js`.
- **Menu di pausa:** controllo di trazione a tre voci (di base leggero), aiuti alla guida, visuale, effetti, suoni,
  vibrazione del DualSense, «Valori di base», «Rimetti in pista». Si usa anche con croce e A del pad; Options lo apre e lo chiude.
  Effetti, visuale e suoni nuovi di cordoli valgono per tutte le auto; gli aiuti solo per la GT («solo GT»). Sul telefono
  sfocatura e scie nell'aria partono spente.
- **In corsa:** ogni telefono sposta la sua auto; chi vede l'urto manda la spinta e chi la riceve ricalcola quanta presa
  perde (`riceviUrto`): il messaggio non è cambiato, il server accetta rotazioni fino a 7 rad/s (prima 4). Il muretto dei
  box si urta anche con la fisica nuova. La scia vale solo in corsa, dietro le auto vere.
- **Record della GT da zero** (scelta del proprietario, 27 dicembre): chiave nuova, `:pista` in fondo per quello di tutti e
  `-pista` per il giro sul dispositivo. Quelli vecchi restano salvati ma non si vedono; le altre auto non cambiano.
- Provata col pilota automatico su tutte le 18 piste, Le Mans e Lusail comprese: un giro intero, mai contro un muro.

**Dalla pagina di prova** (ramo `claude/relaxed-hypatia-gfqckf`: rivali, pilota che impara, tasti e pannelli citati qui sotto
sono rimasti là, con la GT rifatta sulle foto, bocciata; le luci sono nel gioco, «GT più bella»):


Richiesta del proprietario: cambiare radicalmente la fisica, **senza partire da quella di oggi**; riferimento per la
sensazione: **GRID Legends** (i suoi numeri non sono pubblici: si imita la sensazione). **Si gioca soprattutto col pad.** Tutto
si prova nella pagina di prova; nel gioco entra solo dopo il suo ok, e allora si chiede anche dei record.

- **File:** `public/binotto-gt/fisica-pista.js`. Per ora solo la GT (`PISTA`).
- **Com'è fatta:** ruote davanti con un angolo vero; ogni ruota ha i suoi giri (si blocca, slitta); la gomma divide la
  presa tra spingere e girare; il peso si sposta con le molle; differenziale dietro. Il traverso nasce da qui, e chi
  esagera si gira. A levetta piena le ruote arrivano al punto in cui la gomma tiene di più, a ogni velocità.
- **Aiuti, ognuno a zero se si vuole:** un po' di controsterzo, freno alla rotazione quando il traverso è già largo, ABS,
  controllo di trazione a tre livelli (di base leggero: col gas si scoda piano).
- **Pendenze:** le stesse di `guida.js` («Salite e discese»): la salita frena, la discesa spinge, il dosso alleggerisce
  l'auto e l'avvallamento la schiaccia. Provata a Spa.
- **Pagina di prova:** X sul pad (o F) passa dalla fisica nuova a quella del gioco restando nello stesso punto; il pad
  vibra al limite delle gomme, sui cordoli e sull'erba.
- **Il proprietario (26 dicembre): «la fisica mi piace».** Sospensioni troppo morbide per una GT vera: cursore
  «Sospensioni», si parte da 200% (100% = la prima versione); il valore giusto lo dà lui. **Rumore del vento tolto** da
  `motori.js` (dava fastidio): vale anche per il gioco quando questo lavoro ci arriva.
- **Folle e limitatore (27 dicembre 2026, chiesti dal proprietario: «il più identico possibile» alla 911 GT3 R):** la folle
  (`marcia` 0, scritta N) sta tra retro e prima, si mette e si toglie con E/Q o LB/RB anche col cambio automatico; dalla
  prima solo sotto gli 11 km/h. In folle i giri salgono in circa mezzo secondo e l'auto non spinge.
  **Giri massimi 9.250** (dato Porsche; prima 8.000): il finale è più corto nella stessa misura, quindi spinta, velocità di
  ogni marcia e pilota automatico sono identici (controllato: 0-100 in 3,90 e 0-200 in 12,28, come prima). In cima
  l'accensione si taglia di colpo per 0,04 secondi e riprende: i giri rimbalzano di circa 200 e il suono batte una ventina di
  volte al secondo con gli scoppi nello scarico (`batte` in `motori.js`), barra dei giri rossa. **Ritmo del taglio e giri in
  folle sono una stima:** Porsche non li pubblica. Numeri in cima a `fisica-pista.js` (`MASSIMO`, `TAGLIA`). **Approvati:** «è perfetto il limitatore e suono»: non toccarli.
- **Valori scelti dal proprietario (26 dicembre, terzo giro: più realistica ma più semplice, «per alcuni può essere
  complicato»):** presa 128%, quanto scoda 100% (era 120, abbassato da lui il 27 dicembre coi cordoli), severità oltre il limite 140%, potenza 100% (era 105, abbassata da lui il 27 dicembre: in fondo al Kemmel ora «combacia perfettamente» con una GT vera), severità fuori pista 60%,
  trail braking 120%, sospensioni 200%, **controsterzo e aiuto contro il testacoda a 0**, il resto 100%; effetti:
  sfocatura 60, telecamera bassa 50, il mondo si allarga 100, vibrazione 10, scie 30 (`PRONTI.Tuo`), schizzi
  sullo schermo 100. Sono quelli di partenza (`VALORI`).
- **Trail braking** (sua richiesta): il freno portato in curva dà presa, soprattutto davanti, e segue il peso della
  scocca (circa 1,6 g contro 1,43); col freno oltre metà a sterzo quasi pieno si perde il dietro, e mollando in tempo si
  riprende. Cursore «Trail braking» e scritta a schermo, verde o rossa. **Approvato («perfetto»): non
  toccarlo**; `node tests/binotto-gt-fisica-pista.test.mjs` lo controlla.
- **Staccate:** l'auto girava sempre a destra anche a sterzo dritto, per un errore nel conto del differenziale (una ruota
  usava i giri già nuovi dell'altra). Ora è simmetrica, e nelle frenate forti il freno passa davanti insieme al peso, così il
  dietro si muove ma meno.
- **Severità oltre il limite:** al 100% una scodata col gas si salvava anche a 60-75 gradi; più sale, prima ci si gira.
- **Una ruota sola fuori** (sua richiesta; cursore «Una ruota fuori: quanto tira», 100%: **«tira giusto»**): con una ruota davanti
  sull'erba l'auto va da quella parte (circa 2 m in 1,5 secondi, sulla ghiaia di più) e va tenuta con lo sterzo; con quella
  dietro all'esterno, in curva, si perde il dietro.
- **Fuori pista** (cursore; 0 = com'era): erba con poca presa e buche; **ghiaia** che frena l'auto, quella vera delle
  piste (`fughe.js`; `_prova-gt-ghiaia.js` la mette solo all'Autodromo), e vie di fuga d'asfalto che tengono quasi come la strada. **Da fermi si riparte** (era troppo penalizzante, proprietario): col gas
  e sotto i 60 km/h le ruote affondano meno e trovano appiglio; 0-40 in circa 3 secondi (erano oltre 5), sull'asfalto 1,6.
- **Gomme sporche** (regola del proprietario): tornando in pista nei primi 100 m resta quasi tutto, tra 100 e 200 se ne va
  il grosso, tra 200 e 400 il resto, piano piano. Presa e pezzetti visibili sulle gomme seguono lo stesso numero
  (`ruote[].sporca`; `.sassi` = quanto è ghiaia). **I metri sono quelli della gomma**, non dell'auto: alla strada fatta si
  somma quella strisciata (`ruote[].striscia`). Slittando davvero ogni metro ne vale 9 (`SFREGA`): dietro sono pulite in circa
  2 secondi; anche spingere o frenare forte pulisce un po' prima. **Provato, va bene.**
- **Burnout** (sua richiesta; parte da qualunque marcia, mette da solo la prima): da fermo, freno e gas insieme bloccano le ruote davanti e fanno slittare quelle dietro;
  lasciando il freno si parte. Solo sotto i 9 km/h: in corsa freno e gas insieme restano quelli del trail braking.
  Fumo bianco delle gomme in `sporco.js` (nel gioco c'è ancora quello di `viste.js`). **Provato, va bene.**
- **Terra e ghiaia da vedere** (`sporco.js`): pezzetti e velo di polvere sulle ruote, sassi e zolle che volano,
  polvere, e schizzi leggeri sullo schermo (cursore). **Approvati («perfetto»).**
- **Suoni** in `motori.js`: stridolio delle gomme (una nota davanti, una dietro), erba, ghiaia. Registrati nel codice come i
  motori. Secondo giro: gomme più piene e cupe e un po' più basse di volume; ghiaia ed erba rifatte (coi colpi intonati
  sembravano «acqua in 8 bit»: ora è solo rumore a colpetti). Volume del fuori pista scelto dal proprietario (il suo 150%
  ora è il 100%). **Approvati («perfetto»): non toccarli.**
- **Menu di pausa** (`impostazioni.js`, sua richiesta): Options sul pad, Esc o P, in qualsiasi momento. Campo visivo da
  dietro e da dentro, sedile in alto e in basso, avanti e indietro (**corse approvate**); effetti e volumi, gli effetti anche
  oltre il 100%. Si vede subito l'effetto e i valori restano salvati.
  - **Aiuti alla guida** nella pausa (sua richiesta, 27 dicembre): «Aiuto controsterzo» e «Aiuto contro il testacoda», per chi
    è meno esperto. **Di base a 0**, come li usa lui; chi li alza li ritrova. Solo sulla GT. 
- **Quando entra nel gioco:** il controllo di trazione (spento, leggero, pieno) resta scelta di chi gioca, nel menu.
- **Sensazione di velocità** (`velocita.js`): **la telecamera non si allontana con la velocità**, dava
  fastidio (proprietario). Cinque effetti, ognuno col suo cursore, e quattro scelte pronte: sfocatura di movimento (l'auto
  resta nitida), telecamera bassa, il mondo che si allarga con l'auto grande uguale, vibrazione, scie nell'aria. I
  paletti a bordo pista sono stati **tolti** (proprietario: con edifici e il resto attorno non servono più). B sul pad o V: effetti sì o no.
- **Urti** (sua richiesta, 27 dicembre: «realistico, soprattutto in base a dove colpisci o vieni colpito»).
  - `urti-pista.js`: l'auto è un rettangolo grande come il modello e il colpo si dà nel punto toccato, col peso, la
    distanza dal centro e l'attrito. Barriere di gomme (cedono e trattengono) e muri (Monaco, gallerie) sono diversi. Di
    striscio si continua, di spigolo ci si gira, di muso pieno ci si ferma dritti. Vale anche tra due auto.
  - **Il tocco in curva:** la spinta di fianco toglie presa per meno di un secondo all'asse che si è mosso
    (`ruote[].scossa`; cursore «Quanto scompone un urto»). A 120 km/h, colpiti dietro dall'interno: 6 km/h di botta = circa
    16 gradi e torna da sola; 12 = si salva col controsterzo, se no si perde; 20 = ci si gira. In dritto, tamponati, dalla
    parte esterna o in mezzo alla fiancata conta molto meno.
  - `_prova-gt-rivali.js`: fino a 4 auto che guidano da sole; con la croce del pad (o 1-4) una viene a toccare chi gioca
    dietro a sinistra, dietro a destra, in coda o di fianco; cursore per la forza.
  - **Contro le barriere: «perfetta»** (proprietario): non toccarla. Forza delle toccate a comando: ora parte da **200%** (sua scelta,
    27 dicembre; prima 300%, poi 250%); il resto «più o meno va bene».
  - **Chi tampona era più penalizzato di chi sta davanti** (proprietario, 27 dicembre): il colpo è uguale e contrario, ma le
    altre auto hanno un aiuto contro il testacoda che chi gioca non ha. Ora, appena toccate, lo perdono per un secondo e lo
    ritrovano nel mezzo dopo (`toccata` in `_prova-gt-rivali.js`). Colpite sulla fiancata posteriore nelle curve di Spa si
    girano dal 20 al 51% delle volte secondo la botta (prima 2-7%); una persona simulata dal 14 al 54%.
  - `botti.js`: il primo suono, fatto coi conti, non bastava («li vorrei più realistici, il volume va bene»). Ora
    sono **registrazioni vere** (`registrazioni.js`, CC0: due scontri d'auto da OpenGameArt e «Impact Sounds» di
    Kenney, dal pacchetto npm `game-sound-effects`), sommate secondo la forza (`strati`); il raschio è cucito coi pezzetti di
    lamiera degli stessi scontri. Volume pareggiato a prima. Tasti «Ascolta» nel pannello. Contraccolpo su telecamera e
    pad. Il proprietario: «vanno bene dai», ma ancora «poco sensati per
    l'auto»: suonati più lenti e cupi, con meno rottame e più scocca. Nel gioco vanno in file `.mp3`, non dentro il codice.
  - Di GRID Legends non si trovano numeri pubblici sugli urti: si è seguita la fisica e la sua descrizione.
- **Scia** (sua richiesta; `scia.js`). Riferimento suo: in fondo al Kemmel si stacca a 250-255 da soli e **circa
  280 in scia**, secondo come si fa l'Eau Rouge. «Prende da troppa distanza»: ora comincia appena a 45 m e cresce piano fino
  a 5 m (a 25 m è metà). Le prove vere trovate: massimo a circa 5 m e ancora qualcosa a 31 m dietro un'auto normale, fino a
  4 lunghezze sulle stock car in galleria del vento. Attaccati toglie l'85% della resistenza dell'aria (`SCIA`, molto più del
  vero, per arrivare al suo numero). Si misura rispetto alla linea di chi è passato, così in curva non sparisce. Col pilota
  di prova: 255 da solo (potenza 100%; a 105 erano 259), 276 restando in scia (misurato con la potenza a 105). Tasti «Kemmel in scia» e «Kemmel da soli»: si parte a 180 dal rettilineo
  prima dell'Eau Rouge. Cursore «Forza della scia» nel pannello e in pausa. La spinta verso il basso in scia non cala.
- **Pilota delle altre auto** (`_prova-gt-pilota.js`; il proprietario: «sono molto più veloce, l'Eau Rouge si fa quasi in
  pieno»). Usa tutta la pista, cordoli compresi, e per ogni pista ha **imparato girando** quanto osare ogni 25 m
  (`_prova-gt-giri.js`, scritto da `node scripts/impara-piste-gt.mjs`, circa un minuto e mezzo: **da rifare se cambiano la
  fisica della GT o una pista**). Coi cordoli nuovi: Eau Rouge a circa 201, giro lanciato di Spa 2:29,4 (tutte le piste reimparate con la potenza a 100%). Cursore «Bravura delle altre auto»:
  100% è il limite imparato. In gruppo può ancora mettere qualche ruota fuori.
- **Piste lunghe del Nürburgring** con la fisica nuova: la strada è larga quanto dice `mezza` punto per punto e nelle curve
  inclinate (`banca`) spinge verso l'interno e schiaccia l'auto. Karussell a circa 76 km/h; in piano, alla stessa velocità,
  si finirebbe nel guardrail. Il pilota ha imparato anche queste due.
- **Cordoli in rilievo** (27 dicembre, sua richiesta: «vediamo come si comporta l'auto»): `fondo` in `pista.js` dà anche
  `alto`, quanto il cordolo sta sopra o sotto la strada. La ruota che ci sale si carica di colpo, quella che ci scende si
  scarica, finché la scocca non la segue (circa un decimo di secondo); il pad dà un colpo. Presa del cordolo 92% come prima.
  Cursore «Quanto si sentono i cordoli» (0 = piatti): **150%, scelto da lui** («vanno bene»). Nel pannello «Cordoli», tasti
  «Prima», «Questo» e «Dopo» (o [ e ]) per partire lanciati 90 m prima di ognuno. La pagina ora parte senza altre auto.
- **Suono dei cordoli** (27 dicembre, sua richiesta: «un suono reale, in base alla velocità»): `cordolo-suono.js`, un
  colpo per ogni dente (ogni 40 cm), quindi più fitti più si va forte; si sente dalla parte delle ruote che ci sono sopra.
  Cursore «Rumore dei cordoli», di partenza **150%, scelto da lui**. I colpi sono registrazioni vere di urti (Kenney,
  CC0), non di un cordolo: sentito così, **«va benissimo»: non toccarlo**, la registrazione di un cordolo non serve più.
- **Vibrazione del DualSense** (`pad.js`): non è mai andata perché Chrome su Windows non la dà a questi pad. Ora si
  parla direttamente col pad (WebHID): un tasto all'inizio, nella pausa e nel pannello, e si sceglie il pad nella finestra
  del browser. Provata con un pad finto, via cavo e via Bluetooth. Il proprietario: il pad vibra premendo il tasto. Gli altri pad come prima.
- Prove: `tests/binotto-gt-fisica-pista.test.mjs`, `tests/binotto-gt-urti.test.mjs`.

## GT più bella (27 dicembre 2026, richieste del proprietario)

Luci e fluidità ad Alto **approvate dal proprietario** nella pagina di prova, poi portate nel gioco in `luci.js`. Il modello
allora era quello di sempre (dal 28 dicembre c'è la «GT nuova», qui sotto); una prima GT rifatta sulle foto, bocciata, è nel
ramo `claude/relaxed-hypatia-gfqckf`.

- **Dettaglio grafico** (menu, «Grafica e luci»; `aspetto()` in `modelli.js`): Basso è il disegno di prima; Medio ha vernice
  lucida, ombra vera dell'auto e riflessi fermi del cielo; Alto ha anche il trasparente sulla vernice, l'ombra più fine e i
  riflessi della pista che scorre. La vernice riguarda solo la GT. Al computer si parte da Alto, col dito da Basso; la scelta
  resta salvata.
- **Ora del giorno:** Giorno, Tramonto, Notte. Col buio i fari si accendono da soli. Non resta salvata, e in corsa ognuno ha la
  sua. Di giorno la luce che sale da terra resta quella della pista (Lusail è nel deserto).
- **Fari:** L o levetta sinistra premuta: spenti, anabbaglianti, abbaglianti. Illumina la strada solo l'auto di chi gioca; le
  altre, col buio, hanno le luci accese.
- **Lampeggio:** Quadrato (X) o F, sei colpi in 1,3 secondi (`COLPO`). **Velocità approvata.** In corsa gli altri non lo vedono:
  servirebbe un messaggio nuovo al server.
- **Stop con l'ABS:** pulsano 4,5 volte al secondo mentre l'ABS lavora (`absAttacca`, `PULSA`). **Velocità approvata.** In curva
  conta l'ABS vero, in rettilineo la staccata forte sopra i 60 km/h. Solo sulla GT di chi gioca; con l'ABS spento restano fissi.
- Gli aloni si mettono da soli in mezzo ai pezzi `fari` e `stop` del modello: la GT nuova deve avere gli stessi nomi.

## GT nuova (28 dicembre 2026, richiesta del proprietario)

La GT costruita con lui in Blender ha preso il posto di quella di prima. **Velocità e guida non cambiano**: cambiano
l'aspetto, la vista da dentro e la sagoma per gli urti (`sagoma` in `veicoli.js`: 2,40 m davanti, 2,38 dietro, larga 2,02).

- **File Blender:** `blender/gt-nuova.blend`, costruita da `gt_nuova_build.py` e vestita da `gt_livree.py` (livrea «menta»).
  L'originale ha 1.778.000 triangoli e non si tocca.
- **Copia per il gioco:** `blender/gt_nuova_esporta.py` (il comando è in cima al file) scrive `gt.glb`, con due versioni:
  da vicino circa 150.000 triangoli, da lontano circa 23.000 (nomi con `_lontana`). `modelli.js` passa dall'una all'altra a
  14, 22 o 30 metri secondo il dettaglio grafico (`METRI`), per ogni telecamera.
- **Livree** (30 dicembre 2026; squadre vere del 2026 dalla notte del 2 gennaio 2027): trentaquattro, un disegno l'una con le stesse misure, la forma non cambia. Si scelgono da soli, nel menu, dalla
  fila di foto sotto l'auto (solo con la GT; anche in pausa, dove l'auto si vede da fuori; col pad e le frecce destra e sinistra). La
  scelta resta sul dispositivo (`binotto-gt-livrea`).
  - **Nomi delle squadre, non dei colori** (il proprietario, 2 gennaio 2027: «Manthey, AF Corse, non il nome del colore»): nel menu, nella stanza e
    in classifica (`squadra` in `livree.js`). Menta = Lionspeed GP (Spa 2026), Azzurra = Manthey 1st Phorm e Binottodames = Iron Dames (WEC
    2025), Argento = Manthey DK Engineering col 91 e The Bend Manthey col 92 (Le Mans 2026), Gialla = Manthey DK Engineering e Nera = The Bend Manthey (WEC
    2026), Arancio = Manthey (Petit Le Mans 2026), Viola = Team Project 1 (WEC 2020), Pennellate = Team Project 1 (Le Mans 2019), Quattro elementi =
    Prospeed Competition (Le Mans 2014), Rossa col drago = Absolute Racing (Macao 2024). La Seb (5 e 6) è la **nostra, personalizzata:
    Scuderia Binotto** (deciso dal proprietario, 2 gennaio 2027), senza gara né anno. Riscontri e scarti in `docs/squadre-gt-world.md`. Hypercar: Ferrari AF Corse (51, 50), AF Corse (83), Aston Martin THOR Team, Toyota Racing. Nel codice e qui
    sotto le livree si chiamano ancora col nome vecchio; sulle auto resta scritto BINOTTO, niente marchi veri.
  - **Squadra, poi le sue livree con l'anno** (il proprietario, 2 gennaio 2027: «se sono degli anni passati crea sotto menù nel relativo team»): nel
    GT World, nel WEC e nell'IMSA prima si tocca la squadra, sotto compaiono le sue livree con gara e anno («Macao 2024»), poi il numero. Tornando su una squadra si ritrova
    l'ultima livrea scelta lì. Con più di sette squadre (GT World) i bottoni stanno in tre file che scorrono di lato, due col telefono di traverso. Una livrea nuova di una squadra che c'è già: basta `squadra`, `gara` (ed eventualmente `gruppo`) in `livree.js`.
  - **Due numeri per livrea** (il proprietario, 2 gennaio 2027): sotto la fila delle livree si tocca il numero. Menta 46 e 47, Azzurra 93 e 94,
    Binottodames 85 e 86, Argento 91 e 92, Nera 39 e 41, Arancio 11 e 14, Gialla 16 e 18, Viola 57 e 58, Rossa col drago 25 e 26, Quattro elementi
    75 e 76, Pennellate 38 e 37, Seb 5 e 6: queste dodici tutte diverse tra loro e dalle hypercar. Le squadre vere del 2026 (sotto) hanno il **numero vero** e
    un secondo numero per l'amico; lo stesso numero può tornare in un'altra categoria, mai nella stessa (il proprietario, 2 gennaio 2027). L'Azzurra aveva il 92: è diventata 93 perché il 92 è
    la compagna vera dell'Argento nel WEC. La Gialla aveva il 19: è diventata 16 all'arrivo della Genesis (17 e 19).
    La seconda auto ha codice `<livrea>-<numero>` (`menta-47`) e disegni suoi in `livree/`; cambiano solo i punti attorno ai numeri (`NUMERI` e
    `colora_numero` in `gt_livree.py`), il resto è identico al disegno approvato.
  - **Squadre vere del 2026** (il proprietario, 2 gennaio 2027: «controlla quali livree e in quali campionati mancano e li creiamo tutte»), disegnate
    guardando le foto delle gare; tra parentesi il secondo numero. Sulle auto resta scritto BINOTTO, BINOTTOLAND e SBINNO.
    - **IMSA:** AO Racing 77 «Rexy» il dinosauro verde (78) e 177 «Roxy» rosa (178), Manthey 911 «Grello» (910), Manthey 1st Phorm 912 (913), Wright
      Motorsports 120 (121), Mühlner 123 (124: la stessa della GT Europe, coi cartelli verdi americani), RS1 28 (29) e la Aston Martin Valkyrie 23 (24).
    - **GT World, GT Europe 2026:** Boutsen VDS 2 (3) e 10 (12), Car Collection 8 (88), Pure Rxcing 9 (99), Schumacher CLRT 22 (23), Razoon 914 e 41, Dinamic
      GT 54 e 55 (coppie vere, uguali), Tsunami RT 79 (80), High Class Racing 86 (87) e 269 (268), Lionspeed GP 89 (90), Herberth 91 (92), Ziggo Sport –
      Tempesta 93 (95), Mühlner 123 (124), Rutronik 97 (98).
    - La **RS1 28** viene da una foto sola, di lato, mandata dal proprietario: cofano, tetto e coda sono completati da Claude con gli stessi motivi.
    - **Blender:** stanno in `blender/gt_livree_gare.py`, che `gt_livree.py` carica da solo. I disegni grandi (8192) **non sono nel repo**: si rifanno con
      `disegna_livrea('<nome>')` prima di `gt_livree_gioco.py`. La Valkyrie 23: `blender/valkyrie_imsa_livrea.py` (python, senza Blender), che
      ricolora il disegno della 007.
  - **Nelle corse** la fila sta nella stanza: ognuno la sua, si cambia fino al via (e tra una gara e l'altra), **la stessa al
    massimo a due piloti** (il proprietario, 30 dicembre 2026), uno per numero. Decide il server: chi entra dice la preferita (`l` nel
    collegamento) e, se quel numero è già preso, ha l'altro numero della stessa livrea, poi la prima libera dell'elenco; numeri e livree presi si vedono spenti, «già presa». Chi cade in
    gara ritrova la sua. App vecchia: vede tutti con la menta, gli altri lo vedono con quella che gli ha dato il server.
    Le auto degli altri usano sempre i disegni piccoli (otto grandi sarebbero 700 MB di memoria della scheda video).
  - Elenco del gioco: `livree.js` (nome, numero, colore dei fari, cerchi bianchi dell'Arancio); si mettono con `livrea(id)` di
    `modelli.js`. Se un disegno non arriva si richiede ancora (e così le foto
    del menu), poi l'auto tiene quello che ha; quelli non più usati si liberano.
  - Peso: all'avvio solo la menta (`models/gt-livrea-menta.webp`); le altre in `livree/`, fuori da `giochi-avvio.js`: 0,3-1,5 MB sul
    computer, `-piccola` 0,1-0,5 MB sul telefono, `-foto` 10 KB per il menu.
  - Una livrea nuova: una riga nell'elenco in fondo a `blender/gt_livree_gare.py` (le prime dodici: `LIVREE` e `NUMERI` di `gt_livree.py`), disegno grande in `blender/textures/`, poi
    `blender/gt_livree_gioco.py` fa i file per il gioco, infine la voce in `livree.js`. Controlla `tests/binotto-gt-livree.test.mjs`.
- **Pezzi in più** rispetto agli altri veicoli: `carbonio`, `cromature`, `spie` (schermo e tasti, accesi anche di notte),
  `cerchio_…` attaccato alla gomma, `pinza_…` che sterza ma non gira.
- **Pagina di prova:** `anteprima/_prova-gt-auto.html`, l'auto ferma da girare col mouse (anche `?dentro`, `?lontana`, `?luci=1`).
- **Da provare su un telefono vero**: pesa più di quella di prima, soprattutto da vicino.

## Hypercar (31 dicembre 2026, richiesta del proprietario)

Nel menu stanno nella categoria «WEC», con la Porsche GT3 argento. La prima è la **Ferrari 499P** del 2026 (codice `f499`): una forma, tre livree, 51 e 50 rosse e 83 gialla.
Niente pilota, come nella Porsche. Come è nata in Blender: `docs/stato.md`.

- **Copia per il gioco:** `blender/ferrari_499p_esporta.py` scrive `f499.glb` (da vicino circa 138.000 triangoli, da lontano 23.000, su
  672.000 dell'originale), poi si comprime (0,95 MB). `blender/ferrari_499p_disegni_gioco.py` fa le livree e `f499-abitacolo.webp`.
  Le ruote escono dritte e il gioco le inclina (`campanatura` in `veicoli.js`): inclinate nel modello, girando ballerebbero.
- **Dati veri usati:** 500 kW in tutto e 1.030 kg (regolamento; nel gioco 1.150 con pilota e benzina), V6 biturbo di 2.992 cc,
  motore elettrico davanti. Il carico dell'aria è circa 3,6 volte la resistenza (regolamento: circa 4). L'aderenza delle gomme non è un dato
  pubblico: è quella della GT. Elettrico davanti solo sopra i 190 km/h e fino a 200 kW: a memoria, da confermare con una fonte.
- **Tempi, controllati con le qualifiche vere del 2025** (nel gioco: giro ideale calcolato, corretto di quanto la GT del gioco è più lenta di
  quella vera; non sono giri guidati):

  | Pista | Hypercar vera | GT3 vera | 499P nel gioco |
  | --- | --- | --- | --- |
  | Spa | 1:59,6 | 2:17,7 | 1:59,0 |
  | Bahrain | 1:46,8 | 2:01,7 | 1:46,7 |
  | Fuji | 1:28,2 | 1:40,0 | 1:28,2 |
  | Le Mans | 3:23,2 | 3:52 circa | 3:18,0 |

  Velocità massima 332 km/h senza scia (a Le Mans le vere circa 334 in qualifica nel 2025). 0-200 km/h in 6,8 s, la GT 12,3.
- **Fisica, tutto come la GT ma coi suoi numeri** (richiesta del proprietario): erba, ghiaia, gomme sporche che si puliscono per strada, terra e
  sassi sulle gomme, cordoli, scia, muretti e urti sono lo stesso codice e contano peso, carico, ruote e ingombri suoi. Misurato
  contro la GT: da 200 km/h l'erba la ferma in 185 m (GT 216) e la ghiaia in 165 (194), gomme sporche 6% di presa in meno (7%), pulite
  in circa 330 m come la GT. Di suo ha freni più forti (fino a 2,6 g da 300 km/h, dove l'aria la schiaccia; piano come una GT),
  prima lunga e un controllo di trazione che toglie coppia quanto basta (`controllo`): quello della GT, qui, faceva ondeggiare i giri.
- **Ogni auto a un pilota solo** (il proprietario, 31 dicembre 2026): sono tre auto vere, 51 e 50 della Ferrari e la gialla 83
  che corre da sola, con la sua carta nel menu (`schedeDi`). In corsa quindi le Ferrari sono al massimo tre: decide il server, chi le
  trova prese («già presa») sceglie un'altra auto, e chi entra volendone una finita ha la GT. Chi cade in gara ritrova la sua.
  Ognuno ha una livrea preferita per la GT e una per la Ferrari (`binotto-gt-livrea-f499`).
- **Cruscotto:** schermo e 14 lucine sul volante, che girano con lui, e Racelogic coi valori veri (`CRUSCOTTI` in `cruscotto.js`).
- **Suono** (`v6t` in `motori.js`): la voce calcolata, anche tarata sul vero, al proprietario suonava finta (tre versioni, 31 dicembre 2026).
  Ora è una **registrazione vera**: un V6 di 3,2 litri col microfono sopra lo scarico, «Sports Car Accelerating/Speeding Up Fast - Exhaust» di
  EvanBoyerman, freesound.org/s/754775, **CC BY 4.0: l'autore va citato** (nel menu, «Crediti»). Usato un'ottava sotto, le sue note forti cadono
  su quelle della Ferrari; tagliato in anelli a giri costanti e cicli interi (`registrato`, 12 da fuori `suoni/v6-*.mp3`, 12 a bordo
  `suoni/bordo-*.mp3`, 670 KB in tutto, scaricati solo scegliendo la Ferrari). La voce calcolata resta di riserva, se non si scaricano.
  - **Timbro e note misurati su due audio dell'auto vera** mandati dal proprietario, usati solo come metro: **non stanno nel repo né nel
    gioco**. Quello di bordo suona come una ripresa ufficiale e la provenienza non è chiarita: senza una fonte con licenza non va pubblicato.
  - Da fuori: note sui multipli di mezzo giro, la più forte quella di una bancata (1,5 a giro), poi gli scoppi (3), in mezzo 1, 2, 2,5, 3,5;
    sopra i 1.300 Hz solo soffio.
  - A bordo: una nota fissa sui 185 Hz a 7.400 giri e un pettine fitto fino a 3 kHz. Fischio elettrico di 14,6 Hz per ogni km/h con la
    metà, il doppio e il triplo: netto (20-35 dB sopra il resto), forte in frenata e in rilascio, più sottile a gas aperto. Va misurato
    **pesato come l'orecchio** (curva A): senza, sembrava forte ed era quasi muto.
  - **Il suono da fuori è approvato («è perfetto», 31 dicembre 2026): non toccarlo.** A bordo «migliorabile, ma ci siamo quasi»: rifatto
    separando note e soffio (c'erano 6 dB di soffio in più e le note alte 6-10 dB sotto; ora entro 1-2 dB a gas aperto) e le cambiate, che nel
    vero calano di 4 dB per 4 centesimi e da noi aprivano un buco di 10-14 dB (il gas a bordo non si stacca più cambiando).
  - A bordo dai 5.500 giri in su è approvato («agli altri regimi è perfetto»): non toccarlo. Sotto era cupo, perché il timbro seguiva solo i
    giri: nell'abitacolo vero ci sono risonanze **ferme** (circa 190, 530 e 890 Hz) che ai bassi tengono chiaro il suono. Rifatti i pezzi fino
    a 4.500 giri, con uno nuovo a 1.700 per il minimo.
  - Scoppiettii nello scarico a ogni cambiata e, più lunghi, in scalata (`crepita`): chiesti dal proprietario.
  Prova: `tests/binotto-gt-suoni.test.mjs`.
- **Seconda: Aston Martin Valkyrie** (codice `valkyrie`, 1 gennaio 2027), 007 e 009, una a testa. V12 di 6.499 cc aspirato, 500 kW, senza ibrido, 7 marce.
  - **Copia per il gioco:** `blender/valkyrie_esporta.py` e `valkyrie_disegni_gioco.py`; 1,17 MB. Nel file del gioco l'auto è 0,248 m più avanti:
    l'origine è il baricentro. Licenza CC BY-NC-SA 4.0 (`blender/valkyrie_LICENZA.md`): l'autore resta nei Crediti.
  - **Tempi** (calcolati come sopra; veri: la Valkyrie in qualifica): Spa 1:59,6 (2:01,0 nel 2026), Bahrain 1:47,0 (1:47,3), Fuji 1:28,5 (1:28,7),
    Le Mans 3:18,9 (3:23,8 nel 2026). È 0,3-0,45% più lenta della Ferrari, come nel vero (0,24-0,53%). Punta 330 km/h, 0-200 in 7 s.
  - **Suono** (`v12` in `motori.js`, serie `aston` e `aston-bordo`), **approvato dal proprietario (1 gennaio 2027): non toccarlo.** Parte da un V12 a
    65° registrato davvero, come quello della Valkyrie: «Ferrari F456.wav» di djbono, freesound.org/s/18771, **Sampling+ 1.0: l'autore va citato**
    (nei Crediti). Pezzi portati a giri costanti; a bordo prendono note, soffio e saturazione misurati su un giro dell'auto vera a Daytona (podcast di
    Marshall Pruett, MP 1569), usato **solo come metro**: non sta nel repo né nel gioco. Scarto circa 2 dB. Da fuori il timbro è una stima.
    Lo rifà `blender/valkyrie_voce.py` coi numeri di `valkyrie_voce.json` (32 anelli). Nel vero si cambia a circa 8.400 giri: è il limitatore del gioco.
    La prima versione, costruita solo dai numeri, era uscita pulita come un organo: **bocciata** («non c'entra nulla con il suono originale»).
- **Terza: Toyota TR010 Hybrid** (codice `toyota`, 2 gennaio 2027), 7 e 8, una a testa. V6 biturbo di 3,5 litri a 90°, 500 kW in tutto, motore
  elettrico davanti, 7 marce.
  - **Copia per il gioco:** `blender/toyota_esporta.py` e `toyota_disegni_gioco.py`; 1,24 MB. Origine nel baricentro. Il tetto argento è metallo
    vero: `models/toyota-metallo.webp` dice dove (`metallo` in `DISEGNI`, `modelli.js`). Quote dalla guida di LMP12, CC BY 4.0
    (`blender/toyota_LICENZA.md`): l'autore resta nei Crediti.
  - **Tempi** (calcolati come sopra; veri: la migliore Toyota in qualifica, da Wikipedia): Spa 1:58,9 (2:01,6 nel 2026), Bahrain 1:46,7 (1:46,7 nel
    2024 e 1:46,8 nel 2025, in pole), Fuji 1:28,1 (1:28,9 nel 2024), Le Mans 3:18,5 (3:23,5 nel 2025). Nel vero sta fra lo 0,85% meglio della
    Ferrari (Bahrain 2025) e l'1,5% peggio (Spa 2025, senza Hyperpole); in media sono pari. Qui è pari nelle piste con tante curve e lo 0,3% più lenta
    a Le Mans: più carico e più resistenza. Punta circa 325 km/h, 0-200 in 6,9 s.
  - **Suono** (`v6t90` in `motori.js`, serie `toyota` e `toyota-bordo`), **approvato dal proprietario (2 gennaio 2027): non toccarlo.** Parte da un V6 a 90° registrato davvero: «DeLorean DMC-12
    (V6 PRV engine)» di SkyernAklea, freesound.org/s/623436, **CC BY 4.0: l'autore va citato** (nei Crediti). Ha gli scoppi irregolari (90 e 150
    gradi): forti le note 1,5, 3, 4,5 e 7,5 volte i giri, quasi assente la 6. Per questo è più roca della Ferrari, che è a 120°. Il timbro dal
    grave all'acuto è una **stima**: una registrazione libera della Toyota vera non si è trovata. Cercata su Freesound, Wikimedia, Internet Archive, siti
    Toyota e nel podcast di Marshall Pruett dal WEC 2016 (lì si riconoscono Ford e V8, nessun passaggio è di sicuro la Toyota: scartato).
    Lo rifà `blender/toyota_voce.py` coi numeri di `toyota_voce.json` (28 anelli, 10 secondi).
  - **Giri:** limitatore a 7.800 (Wikipedia, motore H8909). Soglia di 190 km/h dell'elettrico: come per la Ferrari, da confermare.
  - **Cruscotto:** schermo e 15 lucine sul volante, con in più i giri e il motore elettrico (SPINGE, RICARICA), Racelogic e **radar posteriore vero**:
    mostra le altre auto dietro fino a 60 m, coi secondi che mancano (`radar` in `strumenti.js`). Da soli dice LIBERO.
- **Quarta: Genesis GMR-001** (codice `genesis`, 2 gennaio 2027), 17 e 19, una a testa. V8 biturbo di 3,2 litri (due quattro cilindri da rally), 637 Nm,
  500 kW in tutto, 7 marce. Motore elettrico di 50 kW **nel cambio**: spinge dietro col V8, a ogni velocità, e davanti non arriva niente (`quota: 0`).
  - **Copia per il gioco:** `blender/genesis_esporta.py` e `genesis_disegni_gioco.py`; 1,66 MB. Nel file del gioco l'auto è 0,1937 m più avanti:
    l'origine è il baricentro. Quote dalla guida di abuhossain844, CC BY 4.0 (`blender/genesis_LICENZA.md`): l'autore resta nei Crediti.
  - **Tempi** (calcolati come sopra): Spa 1:59,2 (vero 2:01,8 nel 2026), Bahrain 1:46,8, Fuji 1:28,3, Le Mans 3:18,3 (vero 3:23,1 nel 2026). Nel vero,
    dalle qualifiche 2026 su Wikipedia, la migliore Genesis contro la migliore Ferrari: Imola +1,3% (debutto), Spa +0,6%, Le Mans -0,1%, Austin +0,4%,
    Barcellona -0,7% (in pole). Dopo il debutto in media sono pari: qui è lo 0,12-0,17% più lenta. Punta 331 km/h, 0-200 in 6,9 s. Fuji 2026 senza
    qualifica (maltempo); per il Bahrain 2026 tempi non trovati.
  - **Limitatore** a 8.100 giri e settima a quasi 8.000 in fondo al rettilineo: letti sul suono del filmato ufficiale «First Le Mans, first
    finish» (newsroom.genesis.com), ripresa da bordo a Le Mans. La squadra non dice il numero.
  - **Suono** (`v8t` in `motori.js`, file `suoni/genesis-*.mp3` e `genesis-bordo-*.mp3`, fatti da `blender/genesis_voce.py`): da un V8 ad albero
    piatto registrato davvero sotto sforzo, «ferrari355underhood4.mp3» di enginemusic (freesound.org/s/43484, CC BY 3.0, autore nei
    Crediti). Giri, note e timbro a bordo sono misurati sullo stesso filmato, a 7.900 giri: comanda la nota di una bancata (2 volte i giri), il resto
    sta 8-20 dB sotto; da lì si capisce l'albero piatto. **Stimati:** il suono da fuori, i giri bassi e il rilascio, che nel filmato non si sentono puliti.
    Il filmato è solo un metro: non sta nel repo né nel gioco. La voce calcolata resta di riserva.
  - **Cruscotto:** schermo e 10 lucine sul volante, Racelogic e radar posteriore, come la Toyota.
- **Record:** suoi, per ogni pista; il giro minimo accettato è un quinto più basso.
- **Peso:** modello e schermi si scaricano dopo la schermata di caricamento, le livree quando servono.
- **Una hypercar nuova:** voce in `VEICOLI` e in `HYPERCAR` (in fondo), in `PISTA` (`fisica-pista.js`), `LIVREE_DI`, `DISEGNI` (`modelli.js`),
  `CRUSCOTTI`, la chiave in `binotto-gt-link.js` e le foto con `anteprima/_prova-gt-foto.html?livrea=<id>` (anche con `&piccola`).
  Prova in corsa: `anteprima/_prova-gt-corsa.html?auto=f499`.

## Cruscotto vivo (30 dicembre 2026, richiesta del proprietario)

Dall'abitacolo della GT lo schermo mostra i valori veri: prima erano numeri finti del modello.

- **Cosa si legge:** barra dei giri, marcia, velocità, gas e freno, giro, tempo, ultimo, migliore, distacco dal giro migliore
  all'ultimo settore passato («non vale per il record» se si è usciti), TC e ABS (pieni quando lavorano), freni davanti in
  percento, scia, luci.
- **Lucine sopra lo schermo:** si accendono dal 72% al 97% del limitatore; tutte accese lampeggiano e la marcia diventa rossa.
- **Olio, acqua, benzina e batteria:** il gioco non li calcola ancora, quindi c'è un trattino. Scelta del proprietario: il posto
  resta, si faranno in futuro. Basta che la fisica metta `olio`, `acqua`, `benzina` e `batteria` sull'auto.
- **Codice:** `strumenti.js` (valori, prova `tests/binotto-gt-strumenti.test.mjs`) e `cruscotto.js` (disegno). C'è solo sull'auto
  di chi guida e si ridisegna, 20 volte al secondo, solo dall'abitacolo. Le auto degli altri tengono i numeri del modello.
- **Racelogic** (schermino a destra sulla plancia; richiesta del proprietario, 30 dicembre 2026: non è la telecamera dietro): in
  grande il distacco dal giro migliore in quel punto della pista, verde se si è avanti e rosso se si è indietro, poi giro, tempo e
  migliore. Il confronto metro per metro (`creaConfronto` in `strumenti.js`) c'è dal secondo giro fatto da quando si è aperto il gioco:
  il record salvato ha solo i settori, quindi prima si vede il distacco all'ultimo settore o, se manca, il tempo del giro.
- **Ancora finti:** manopole e tasti del volante.

## Asfalto (27 dicembre 2026)

Chiesto dal proprietario («più definito», non per forza da foto). Fatto nel codice, niente da scaricare; vale per tutte le piste.

- **Quando si vede:** dettaglio grafico Medio e Alto. Con Basso, e sugli schermi dei cabinati visti dalla Lobby, resta quello
  di prima (`mettiAsfalto` in `asfalto.js`, chiamato da `luci.js`).
- **Disegno** (`asfalto.js`): grana coi sassolini (1024 punti ogni 2,4 m, prima 256 ogni 10-12 m) col rilievo, macchie grandi,
  giunture, rattoppi, polvere ai bordi, righe bianche nitide e un po' consumate. La grana segue il terreno e non la pista:
  niente giunte e niente stiramenti in curva. Il riflesso ha un tetto, se no i fari farebbero una macchia bianca.
- **Gomma dove si passa davvero** (`traiettoria.js`, solo conti): linea che taglia le curve, più scura in curva e in
  frenata, coi segni delle inchiodate. È solo disegno: guida, tempi e record non cambiano.
- **Vie di fuga e corsia dei box:** stessa grana, rilievo e macchie sul colore che avevano già, vernici comprese; niente gomma,
  giunture e rattoppi. Sono i pezzi con `userData.fuga` (`particolari.js`, `fuori-3d.js`). Sulle piste copiate dalla foto il
  materiale riconosce erba e ghiaia dal colore e le lascia com'erano: un disegno nuovo deve usare verdi e sabbia simili.
- **Confronto:** `http://localhost:8788/_prova-gt-asfalto.html` (pista, punto, vista, «Com'era prima»; `&ora=notte`).
  Prova: `tests/binotto-gt-asfalto.test.mjs`. Il peso su una scheda grafica vera non è ancora misurato.

## Ognuno la sua auto (1° gennaio 2027, richiesta del proprietario)

Dopo il Link uno dei due non vedeva il menu dell'auto e poteva avere solo la GT: in corsa il menu era spento per tutti e l'auto la
sceglieva chi creava, da una tendina. Ora **categorie, auto e livree del menu stanno nella stanza, per tutti** (creatore o no).

- **Si cambia** fino al via, tra una gara e l'altra (anche nel campionato) e mentre si guarda. In gara no: il menu non c'è.
  L'auto scelta resta sul dispositivo, la stessa del gioco da soli, e con quella si entra nella corsa dopo.
- **Accanto a ogni nome** nella stanza c'è la sua auto; nella classifica quella con cui ha corso.
- **Server:** messaggio `{ type: 'auto', id, livree }` e `a` nel collegamento; `auto` e `livrea` di ogni pilota nello stato. Giri migliori per la
  griglia e giro minimo valgono per l'auto di ognuno. Le pagine aperte da prima (senza `a`) hanno ancora l'auto scelta da chi crea.
- **Urti tra auto diverse:** contano peso e ingombro di tutte e due; ogni telefono usa la fisica della sua.
- **Non c'è equilibrio tra le auto:** una Ferrari batte una Porsche, che batte un furgone. Dall'arrivo del primo gli altri hanno sempre 30 secondi.
- **Prova:** `anteprima/_prova-gt-due.html`, due giochi affiancati col server vero (`?a=f499&b=berlina`, `?pilota=ab`, `?via=monza`);
  `anteprima/_prova-gt-corsa.html?ospite&pieno`, chi entra e trova le tre Ferrari prese. Sta anche in `tests/pagine.test.mjs`.

## Movimento regolare (27 dicembre 2026)

Il proprietario: «ora Binotto GT scatta e non è più fluido», «sembra il motion blur il problema maggiore, ma vedi se il resto è
tutto ok». Misurato nell'anteprima col tempo finto a 144 Hz (il suo schermo) e senza scheda video vera: i confronti tra
prima e dopo valgono, i fotogrammi al secondo sul suo computer no.

- **Passi uguali** (`ritmo.js`, `creaMezzo`): la fisica va a 240 passi al secondo e si disegnava l'ultimo fatto, quindi a 144 Hz
  la telecamera avanzava di 1,2 · 1,2 · 0,6 volte il giusto. Ora l'auto si disegna tra gli ultimi due passi: sempre 1. La
  fisica e la posizione mandata agli altri non cambiano.
- **Tetto ai fotogrammi** (`creaRitmo`): come nella Lobby, 144 Hz → 72, 120 → 60, 90 → 90, 60 → 60.
- **Sfocatura** (`velocita.js`): da 4 a 10 letture secondo quanto si muove quel punto (prima sempre 14), nessuna dov'è fermo:
  costa circa il 40% in meno e si vede uguale. Si passa di lì anche da fermi: prima, a circa 10 km/h, si preparavano tutti
  i materiali in quel momento e il gioco si bloccava un attimo.
- **Fotogrammi che pesano uguale:** quando si disegna lo specchietto i riflessi rifanno una direzione, se no due. A Spa da
  112-180 disegni a 126-138. Specchietto e nomi non rifanno più le ombre.
- Prova: `tests/binotto-gt-ritmo.test.mjs`.
- **Dall'abitacolo (30 dicembre 2026, «scatta un po'» sul portatile del proprietario):** l'auto si disegna prima della pista, così
  l'asfalto dietro cruscotto e montanti non si calcola (era il peso maggiore, circa il 18%); i vetri da dentro non si disegnano;
  i riflessi rifanno metà direzioni e mai insieme allo specchietto; la tela del cruscotto è più piccola. A Spa, fermi in
  griglia, dettaglio Alto, senza scheda video: da circa 500 a 380 ms a fotogramma, immagine uguale. Sul portatile vero non è
  misurato. **Se scatta ancora:** dettaglio Medio, sfocatura a 0, specchietto spento; poi una nitidezza che si abbassa da sola.

## Menu con le categorie (30 dicembre 2026, simulazione approvata dal proprietario)

- **Cinque categorie in alto** (il proprietario, 2 gennaio 2027, IMSA e Personale per ultime; prima erano GT3, Prototipi e Auto di serie), ognuna con le sue auto e le sue livree:
  - **WEC:** Ferrari 499P, la gialla, Aston Martin Valkyrie, Toyota TR010, Genesis GMR-001 e la Porsche GT3 con le otto livree che hanno corso
    nel mondiale o a Le Mans, negli anni (Manthey, Iron Dames, Team Project 1, Prospeed).
  - **GT World:** la Porsche GT3 con quattordici squadre e sedici livree («Squadre vere del 2026», sopra), niente prototipi. Le auto che mancano: `docs/squadre-gt-world.md`.
  - **IMSA** (campionato americano): la Aston Martin Valkyrie 23 e la Porsche GT3 con Manthey, AO Racing, Wright, Mühlner e RS1.
    La Valkyrie sta quindi in due categorie, ognuna con la sua livrea.
  - **Auto di serie:** Muscle car, Berlina, Utilitaria, Furgone.
  - **Personale:** la Porsche GT3 della Scuderia Binotto, 5 e 6.

  Poi l'auto, la livrea, il **numero** (due per livrea; solo la Ferrari gialla 83 è da sola, come nel vero), la pista e «Gioca». L'auto scelta si vede in
  grande con peso, trazione e marce. Ogni categoria ricorda la sua ultima auto e livrea. Dove la livrea è una sola la fila non c'è.
- **Nome:** la «GT» ora si chiama **Porsche GT3** dappertutto (menu, stanza della corsa, record). Il codice resta `gt`: i record non cambiano.
- **In pausa** le stesse scelte stanno nel riquadro stretto: le categorie si sfogliano soltanto, l'auto cambia (e il giro riparte)
  toccando la sua carta. In corsa il menu sta nella stanza, per tutti («Ognuno la sua auto»).
- **Comandi** e **Crediti** sono voci da aprire, in fondo al menu. I crediti devono restare.
- **Codice:** `menu-auto.js`; categorie (`CLASSI`) in `veicoli.js`, e per la Porsche e la Valkyrie `classe` di ogni livrea in `livree.js`. Foto delle auto di serie in `public/binotto-gt/foto/`, quelle grandi delle
  livree in `livree/<id>-grande.webp` (si scaricano quando servono): si fanno con `anteprima/_prova-gt-foto.html`.
- **Livree:** la fila («Livree», qui sopra) ha una foto per livrea e sta sotto l'auto; toccandone una cambia l'auto in grande. **Una livrea nuova** vuole
  anche le foto grandi dei suoi due numeri. **Un'auto nuova:** in fondo a `VEICOLI`, in una categoria di
  `CLASSI` (lo controlla `tests/binotto-gt-contatti.test.mjs`) e con la sua foto.

## Menu e pausa a riposo (30 dicembre 2026, Area 16)

- **Prima** il menu iniziale e la pausa disegnavano come in corsa. **Ora** (`ritmo.js`, `creaRiposo`) si disegna 30 volte al secondo
  finché si tocca qualcosa (mouse, tasti, pad, cursori) e 4 volte da fermi; ripartendo si torna subito al ritmo pieno e il
  tempo della pausa non diventa strada.
- **Restano 30 al secondo** nella sala d'attesa delle corse e dove gira una ruota panoramica (Suzuka, Nürburgring), se no si
  vedrebbe andare a scatti. In corsa il menu aperto non rallenta niente: gli altri continuano a correre.
- **Memoria:** cambiando pista restano calcolate solo quella nuova e quella di prima (`tieniPiste`); si libera anche il filtro dei
  riflessi a ogni cambio di pista, ora o dettaglio. Dopo otto piste 20 MB invece di 35.
- Immagine uguale a prima, da fuori, dall'abitacolo e dopo i cambi di dettaglio. Prova: `tests/binotto-gt-ritmo.test.mjs`.

## Nitidezza automatica (30 dicembre 2026, sì del proprietario; Area 16, 16.1)

- **Cosa fa** (`public/nitidezza.js`, `creaNitidezza`, comune con la Lobby 3D): mentre si guida, se il computer non tiene i 60 fotogrammi al secondo (media oltre 20,8 ms
  per due secondi) si disegnano meno punti, un decimo alla volta, fino a 6 decimi del dettaglio scelto e mai sotto 0,75. Dopo 6
  secondi buoni risale. Chi tiene il ritmo vede tutto come prima. Il dettaglio scelto nel menu non cambia.
- **Come nella Lobby 3D** (`lobby3d/grafica.js`), con due differenze: prima di dire che scendere non serve prova fino a tre decimi (a
  60 Hz col primo può non cambiare ancora niente), e se risalendo si torna a faticare aspetta ogni volta il doppio, fino a quasi
  cinque minuti, così l'immagine non va su e giù.
- **Se scendere non serve** (telefono in risparmio energia fermo a 30, o il processore che non ce la fa) dopo due prove a vuoto smette:
  prima 20 cambi in dieci minuti, ora 8 nel primo minuto e poi basta. Riprova se i fotogrammi si allungano ancora.
- Non lavora nel menu e in pausa. I riquadri con tempi e tasti restano nitidi; lo schermo del cruscotto
  nell'abitacolo no, è dentro la scena.
- Misurato senza scheda video, Basso, 1000×620: 263 ms a nitidezza piena, 186 a 0,75. **Da provare sul portatile del proprietario.**
- Prova: `tests/binotto-gt-ritmo.test.mjs`.

## Salite e discese (26 dicembre 2026, richiesta del proprietario)

«L'esatta elevazione di ognuna, con le pendenze su tutto il circuito». **Spa approvata** dal proprietario; **le altre 12
finite e guardate da Claude una per una, aspettano la sua prova** (pagina unica qui sotto). L'Autodromo è inventato: le sue
salite, scelte da Claude, sono del 27 dicembre 2026 (sezione «Autodromo Binotto»).

- **Quote:** `public/binotto-gt/quote.js`, un numero ogni 10 m (centimetri sul livello del mare). Le scrive
  `node scripts/quote-piste.mjs <pista>` (`--prova`: dice soltanto) dalla posizione vera delle auto di Formula 1 in pista
  (TracingInsights su GitHub, licenza MIT): 40 giri sovrapposti alla forma del gioco. Pista nuova: aggiungere la gara in
  `GARE` e il dislivello vero in `tests/binotto-gt-salite.test.mjs`. Dietro un proxy: `NODE_USE_ENV_PROXY=1`.
- **Spa controllata con due fonti:** 102,4 m tra il punto più basso (365) e il più alto (468), contro i 102,2 di
  Formula1.com; satellite Copernicus uguale (media 36 cm di differenza). Raidillon 15%, discesa più ripida 9%.
- **Pista** (`pista.js`): ogni punto ha `y` (dal traguardo), `pend` e `dosso`; `terreno()` dà quota e pendenza sotto un
  punto. Di traverso la pista è in piano (le curve inclinate non ci sono). Posizioni, giri e server restano in pianta.
- **Guida** (`guida.js`): il peso tira verso valle, negli avvallamenti c'è più carico e presa, sui dossi meno; non si vola.
  Le auto restano com'erano: in piano non cambia niente.
- **Scena** (`rilievo.js`): prato alla quota della pista fino a oltre le barriere, scarpata, colline (inventate, non quelle
  vere); tribune e box seguono il rettilineo. Le barriere si stringono dentro i tornanti.
- **Giro del pilota di prova a Spa, prima e dopo:** GT 184,1 → 184,5 s, muscle 201,0 → 201,8, berlina 199,1 → 199,4,
  utilitaria 219,8 → 223,1, furgone 245,5 → 249,3.
- **Quote delle altre 12** (dislivello; somiglianza col profilo del satellite, 1 = uguale): Monza 12,4 m (0,79), Imola 34,5
  (0,99), Suzuka 40,3 (0,99), Canada 5,2 (0,73), Melbourne 2,5 (0,56), Barcellona 29,9 (0,98), Silverstone 11,3 (0,99),
  Hockenheim 4,2 (0,86), Nürburgring 56,3 (1,00), Interlagos 43,1 (1,00), Red Bull Ring 63,5 (1,00), Monaco 41,8 (0,91).
  Dove è basso la pista è quasi piatta, o ha alberi e palazzi che il satellite conta come terreno.
- **Pilota di prova:** tutte e 14 le piste con le cinque auto, giri interi con zero urti e mai fuori.
- **Il ponte di Suzuka:** `pista.js` trova da solo dove la pista passa sopra sé stessa (`ponti`: punto di sotto, 2293 m, e
  di sopra, 4640 m, sei metri più in alto). `rilievo.js` fa campata, spalle e muri in cemento; lì le barriere stanno a
  3 m. Ognuno resta alla quota del suo ramo perché `terreno()` cerca vicino all'indice dell'auto: passare sempre
  l'indice. Un'auto sopra e una sotto non si toccano (`contatti.js`).
- **Monaco, il tornante:** i due rami stanno a 15 m, il secondo fino a 9 m più in basso, e la punta è più stretta della
  strada. Prima si poteva tagliare da un ramo all'altro; ora in mezzo c'è un muro (`stretto` in `pista.js`: barriere a
  1 m dall'asfalto, e sulla punta il muro entra nella strada, dove resta larga almeno 9 m).
- **Muri in cemento** al posto dell'erba solo dove c'è un altro pezzo di pista vicino e molto più in alto o in basso
  (`accanto` in `rilievo.js`): oggi Monaco e il ponte di Suzuka.
- **Imola e Monaco** non hanno tribune: tolto lo scalino delle barriere al traguardo, che serviva solo a quelle.
- **Controllo della scena:** niente prato, muri o alberi sopra l'asfalto su tutte e 13; al massimo 40 cm di prato più alto
  del previsto dentro la prima curva di Interlagos, nell'erba lontana dalla strada.
  Le quote sono già al posto giusto; spostarlo o no è una sua scelta.
- **Record delle 13 piste con le salite: da zero** (scelta del proprietario, 26 dicembre 2026, «Azzera i record»), di
  tutti (chiave `binotto-gt:<pista>:<veicolo>:salite`) e sul dispositivo (`…-salite`). Succede da solo quando le salite
  arrivano online; i tempi della pista piana restano salvati ma non si confrontano più. L'Autodromo li ha azzerati
  il 27 dicembre 2026, quando ha preso le salite.
  Pista nuova in `quote.js`: record da zero anche lì, senza fare altro.
- Prova: `_prova-gt-guida.html` parte da Spa; a destra «Pista dopo», i tasti dei punti da guardare e il profilo (un clic
  porta in quel punto). In un file solo sotto 1 MB: `node scripts/pagina-sola.mjs _prova-gt-guida.html uscita.html`.

## Nürburgring: tre configurazioni (27 dicembre 2026, richiesta del proprietario)

«Facciamo GP, GP più Nord sarebbe intero, e solo Nordschleife», con salite e discese vere anche sulla Nordschleife.

- **Tre piste:** Nürburgring GP (quella di prima, id `nurburgring`, non cambia), **Nürburgring intero** (Grand Prix e
  Nordschleife come alla 24 Ore, `nurburgring-intero`, 25,4 km) e **Nordschleife** (`nordschleife`, 20,8 km, dalla T13).
- **Misurate:** `public/binotto-gt/nordschleife.js`, scritto da `scripts/nordschleife.py`: linea, larghezza vera (8-9 m la
  Nordschleife, 15 il rettilineo dei box) dalle foto aeree, quote dal rilievo laser a un metro (©GeoBasis-DE / LVermGeoRP,
  dl-de/by-2-0: la riga dei crediti nel menu è obbligatoria), guardrail di OpenStreetMap. Lunghezza: 25.371 m contro
  25.378 ufficiali; 20.770 contro 20.832. Dislivello 293 m, 521 m di salita per giro sulla Nordschleife, fino al 15%.
- **Come sono fatte:** tre pezzi (`gp`, `t13`, `nord`), la parte in comune una volta sola; coordinate comuni, girate col
  traguardo all'origine da `definizioneLunga` (`circuiti.js`). In `pista.js` ogni punto ha `mezza` (mezza strada), non più
  sempre 6 m: usare quella, non `LARGHEZZA / 2`. Le prove di Binotto Rally fanno i loro punti senza `mezza`: vale 6 m.
- **Luoghi:** un elenco solo, `LUOGHI.nordschleife`, per tutte e due. Solo queste due hanno il terreno vero tutto attorno
  (una quota ogni 100 m). La scena è spezzata in pezzi da 500 m (`aPezzi`, `scena.js`): si disegna solo quello che si vede.
- **In corsa** (confermato dal proprietario): gara da 1, 2 o 3 giri, si parte da 1, perché un giro sono 8-12 minuti. Il
  miglior giro lascia finire l'ultimo giro. Record di tutti e premio come le altre piste.
- **Pilota di prova:** Nordschleife GT 9:57, berlina 10:43, muscle 10:53, utilitaria 11:42, furgone 12:57; intero GT 12:19.
  Zero urti, mai fuori. Niente terreno sopra l'asfalto (controllato ogni 2 m).
- **Campionato** (richiesta del proprietario, 27 dicembre 2026): chi lo crea sceglie quali configurazioni metterci (caselle GP,
  Intero, Nordschleife: da nessuna a tutte e tre). Quelle scelte ci sono sempre: se dalla pista di partenza non ci si
  arriva, prendono il posto delle ultime gare (`calendario`, `circuiti.js`). Senza scelta c'è il GP, se capita. Sotto le
  scelte si legge il calendario che viene fuori. I giri sono 3, 5 o 10; sulle due lunghe diventano 1, 2 o 3 (`giriSu`).
- **Karussell e piccolo Karussell:** inclinati con le misure del laser (`BANCHE` in `circuiti.js`: asfalto 13-14%, lastre 36%
  e 28%), larghi e lunghi come sulle foto aeree, lastre di cemento di 4 m con le fughe e cunetta all'interno; il Karussell
  senza cordoli. `alzata(p, lat, avanti)` in `pista.js` è la quota di traverso: chi mette qualcosa accanto alla strada la usa. In
  guida (`guida.js`) la pendenza tira verso l'interno e schiaccia l'auto: la GT a 72 km/h resta sulle lastre, in piano si
  allargherebbe di 6 m. Il fondo si chiama `cemento` (tiene come l'asfalto, la scocca trema, un colpo ogni fuga). La
  pendenza di traverso delle altre curve non c'è.
- **Scritte per terra** (`karussell.js`): 11 zone fitte dove le mostrano le foto aeree (`SCRITTE` in `circuiti.js`), più una
  ogni tanto. Parole del circolo o generiche, cuore, faccina, gatta, pollice, sagoma della pista, righe a scacchi: niente
  nomi di persone, marchi o volgarità, che nella realtà ci sono (il repo è pubblico). Lettere a tratti, senza caratteri.
- **Non c'è:** i nomi delle curve.
- **Rifarle:** `luoghi-piste.py scarica`, `nordschleife.py scarica` (2,5 GB) e `scrivi`, `luoghi-piste.py scrivi <cartella>
  nordschleife`, `npm run stamp`.

## Le Mans (27 dicembre 2026, richiesta del proprietario)

La prima delle piste del mondiale endurance (WEC) che mancavano. Le altre, una per volta: Lusail, Austin, Fuji, Bahrain.

- **Il circuito della 24 Ore**, 13,626 km (il nostro 13,608): `public/binotto-gt/lemans.js`, scritto da `scripts/lemans.py`
  come quello della Nordschleife. Linea e larghezza dalle foto aeree IGN a 20 cm, quote dal rilievo laser IGN (38 m di
  dislivello), guardrail e muri dalla mappa per l'85% del giro, ghiaia e asfalto di fuga dalle foto, terreno vero attorno.
- I bordi trovati sulle foto tremolano di qualche decimetro e sui rettilinei facevano curve finte: lo script li stira
  (`DRITTI`, `stira`). Tre curve sono lette a mano (`FERME`): prima chicane, uscita della Dunlop, punta di Mulsanne.
- **Giri**: 1, 2 o 3 come le altre piste lunghe (da confermare). Il pilota automatico con la GT fa 5:16 da fermo e tocca
  280 km/h sull'Hunaudières; il furgone 7:22.
- **Luoghi**: edifici, 25 tribune, boschi e passerella delle curve Porsche dalla mappa. In Blender (`docs/oggetti-piste.md`):
  ponte a forma di gomma e palazzo dei box con la torre; la ruota è quella della Nordschleife, messa a occhio.
- **Letti a occhio sulla foto** (20 cm, un paio di metri d'errore): 40 cordoli azzurri, bianchi e gialli; corsia dei box, da 682 m
  prima del traguardo a 390 m dopo; muretto; fasce dipinte e portali (`lemans-tinte.js`). Altezza dei cordoli: norme FIA.
- **Mancano**: il muretto dei box prima del traguardo, i dossi gialli a denti, i cordoli lontani dalla strada a Mulsanne.
- Prova: `_prova-gt-guida.html?pista=lemans`, coi tasti dei punti famosi.

## Lusail (27 dicembre 2026, richiesta del proprietario)

La seconda pista del mondiale endurance (Qatar). **Foto aeree libere del Qatar non ce ne sono** (`docs/piste-da-fare.md`): scelta
del proprietario, «Lusail come Melbourne». È una pista normale, 5,419 km, giri 3, 5 o 10; la forma sta in `lusail.js`.

| Che cosa | Da dove viene |
| --- | --- |
| Forma del giro | mappa f1-circuits, controllata con 97 giri di qualifica 2024 e 2025: le auto passano entro 6 m dalla linea |
| Salite (4,2 m di dislivello) e traguardo | posizioni delle Formula 1 (TracingInsights) |
| Corsia dei box, a destra | posizioni delle auto ai box: di lato è misurata, entrata (-470 m) e uscita (330 m) a una ventina di metri |
| Vie di fuga dipinte: blu, arancio, viola, verde, rosso | colori del satellite Sentinel-2, 10 m a punto (`deserto` in `fughe-piste.py`) |
| Edifici, tribuna da 418 m, palme | mappa |
| Ghiaia: uscita delle curve 6, 14 e 16, esterno della 10 | curve dalle notizie sulla gara del 2025; **metri e larghezza a occhio** (`STRISCE`) |
| Cordoli | **a regola, non misurati**; bordeaux e bianchi come nelle immagini della pista |
| Larghezza della strada (12 m), barriere | **a regola, non misurate** |

- **Attorno è sabbia**, non prato (`deserto` in `STILE`, `particolari.js`): solo il colore, si guida come sull'erba.
- **In Blender** il palazzo degli ospiti con la tettoia rotonda, dentro la curva 1 (`docs/oggetti-piste.md`).
- **Pilota automatico:** GT 2:37,7 lanciato, 249 km/h; furgone 3:29,3; cinque veicoli, zero urti e mai fuori, nessuna frenata sui dritti.
- **Mancano:** il muretto dei box, il disegno vero dell'edificio dei box, i motivi disegnati dentro le zone dipinte, le luci di notte.
- Prova: `_prova-gt-guida.html?pista=lusail`, coi tasti dei punti famosi.

## Austin (27 dicembre 2026, richiesta del proprietario)

La terza pista del mondiale endurance (Texas). Pista normale, 5,513 km, giri 3, 5 o 10. La forma e tutto il resto stanno in
`austin.js` e `models/austin-fuori.png`, scritti da `scripts/austin.py` (`scarica`, `linea`, `lati`, poi `npm run stamp`).
**Le foto ci sono:** TxGIO (Texas), 15 cm a punto, 3-4 gennaio 2021, pubblico dominio; rilievo laser del 2021, un punto ogni 30 cm.
È la prima pista col disegno per terra di **tutto il giro** copiato dalla foto (come l'Eau Rouge: `fuori-3d.js`); per questo non è in
`fughe.js`.

| Che cosa | Da dove viene |
| --- | --- |
| Linea e larghezza (da 12,5 a 29,5 m, di solito 14) | **misurate** sulla foto; 5.491 m contro i 5.513 ufficiali, il gioco la porta a quelli |
| Salite (31 m; +12,9% prima della curva 1) | **misurate** col laser; controllate con le Formula 1 del 2024: 30,3 m e +14,5% nello stesso punto |
| Strisce, stelle, bandiera, prato, ghiaia | **misurati**: colori della foto, 35 cm a punto; via le macchie sotto i 5 m² |
| Cordoli (45) | larghezza misurata; inizio e fine **letti a occhio sulla foto** (2 m d'errore); altezza e forma dalle norme FIA |
| Muri e guardrail | posizione **letta a occhio sulla foto** (1 m d'errore); materiale a regola |
| Corsia e muretto dei box, boschi | **letti a occhio sulla foto** |
| Edifici, tribune, laghi, passerelle | mappa |

- **La foto è del 2021:** non ci sono le modifiche venute dopo (nel 2024, tra le altre, ghiaia fissata con la resina alla curva 11 e prato sintetico
  all'interno di alcune curve).
- **In Blender** la torre panoramica rossa, dentro la curva 17 (`docs/oggetti-piste.md`).
- **Pilota automatico:** GT con la fisica nuova 2:41,6 lanciato, 245 km/h; berlina 3:05,4; muscle car 3:09,4; utilitaria 3:22,9; furgone
  3:47,1. Due giri per veicolo, zero urti e mai fuori.
- **Mancano:** le scritte per terra, il disegno vero dell'edificio dei box, il luna park e le luci.
- Prova: `_prova-gt-guida.html?pista=austin`, coi tasti dei punti famosi.

## Fuji (27 dicembre 2026, richiesta del proprietario)

La quarta pista del mondiale endurance (Giappone). Pista normale, 4,563 km, giri 3, 5 o 10. La forma e tutto il resto stanno in
`fuji.js` e `models/fuji-fuori.png`, scritti da `scripts/fuji.py` (`scarica`, `linea`, `lati`, poi `npm run stamp`), che usa le
funzioni di `scripts/austin.py`. **Le foto ci sono:** VIRTUAL SHIZUOKA, prefettura di Shizuoka, 2019, CC BY 4.0: 20 cm a punto,
terreno ogni 50 cm e punti laser coi tetti. Il disegno per terra è copiato per tutto il giro, come ad Austin.

| Che cosa | Da dove viene |
| --- | --- |
| Linea e larghezza (da 13,7 a 23,3 m, di solito 14,7) | **misurate** sulla foto; 4.553 m contro i 4.563 ufficiali, il gioco la porta a quelli |
| Rettilineo d'arrivo | **misurato**: due righe bianche parallele a 14,7 m per 1.160 m; nel gioco gira di meno di 0,1° |
| Salite (37 m; da -10,1% a +8,6%) | **misurate** col laser; controllate con le quote da satellite Copernicus: 39,4 m, scarto tipico 0,4 m |
| Strisce, colori, ghiaia | **misurati**: colori della foto; i contorni della ghiaia **a occhio** |
| Cordoli (27) | larghezza misurata; inizio e fine **letti a occhio sulla foto**; altezza e forma dalle norme FIA |
| Muri e guardrail | posizione **letta a occhio sulla foto** (1 m d'errore); materiale a regola |
| Corsia e muretto dei box | **letti a occhio sulla foto** |
| Edifici, laghi, boschi | mappa |
| Profilo dei monti | **misurato** dalle quote giapponesi (GSI); neve, boschi e foschia **a occhio** |

- **La foto è del 2019:** quello che è cambiato dopo non c'è. Le quote GSI vengono dallo stesso volo laser, quindi non valgono come
  seconda fonte.
- **In Blender** la tribuna centrale e il Monte Fuji (`docs/oggetti-piste.md`). I monti seguono la visuale: restano sempre lontani.
- **Non copiato:** le scritte pubblicitarie dipinte sulle vie di fuga.
- **Pilota automatico:** GT con la fisica nuova 2:03,1 lanciato, 264 km/h; berlina 2:21,7; muscle car 2:23,5; utilitaria 2:36,6; furgone
  2:54,0. Due giri per veicolo, zero urti e mai fuori.
- **Mancano:** il disegno vero dell'edificio dei box, le altre tribune e le luci.
- Prova: `_prova-gt-guida.html?pista=fuji`, coi tasti dei punti famosi.

## Bahrain (27 dicembre 2026, richiesta del proprietario)

L'ultima pista del mondiale endurance (Sakhir). Il WEC corre sul **tracciato Grand Prix**, 5,412 km e 15 curve (quello corto e quello lungo da
24 curve non c'entrano). Pista normale, giri 3, 5 o 10. La forma e tutto il resto stanno in `bahrain.js` e `models/bahrain-fuori.png`,
scritti da `scripts/bahrain.py` (`scarica`, `linea`, `lati`, poi `npm run stamp`), che usa le funzioni di `scripts/austin.py`.
**La foto c'è, ma è a 1 m a punto:** Satellogic EarthView, 30 novembre 2022, CC BY 4.0, dal satellite. Quindi è meno precisa di Austin
(15 cm) e Fuji (20 cm).

| Che cosa | Da dove viene |
| --- | --- |
| Linea e larghezza (da 11,1 a 29,3 m, di solito 13,3) | **misurate** sulla foto; 5.376 m contro i 5.412 ufficiali, il gioco la porta a quelli |
| Rettilineo d'arrivo | **misurato**: due righe parallele a 14,1 m; nel gioco 0,0° ogni 50 m |
| Salite (16,7 m; da -5,5% a +3,8%) | **misurate** con le posizioni delle Formula 1 del 2024 (40 giri); controllate con le quote da satellite Copernicus: 16,8 m, scarto tipico 0,3 m |
| Strisce, murali, colori | **misurati**: colori della foto, 1 m a punto (le scritte piccole restano sfocate) |
| Cordoli (31) | inizio e fine **letti a occhio sulla foto**; larghezza **a occhio** (1,5 m: a 1 m a punto non si misura); altezza e forma dalle norme FIA |
| Muri e guardrail | posizione **letta a occhio sulla foto** (circa 1-2 m d'errore); materiale a regola |
| Corsia e muretto dei box | **letti a occhio sulla foto** |
| Ghiaia: solo all'uscita della curva 4 | la curva viene dalle note FIA; contorno **a occhio** |
| Edifici, altre tribune, palme | mappa |

- **Larghezza, da sapere:** il circuito dichiara 14-15 m; fuori dal rettilineo la foto ne dà di solito 12-13,5. Nel gioco c'è la misura.
- **La foto è del 2022:** quello che è cambiato dopo non c'è (nel 2025, per esempio, la ghiaia della curva 4 è stata allungata).
- **Color sabbia:** le fasce chiare con sopra i murali sono trattate come fondo duro dipinto, non come ghiaia: scelta a occhio.
- **Attorno è sabbia** (`deserto` in `particolari.js`), come a Lusail.
- **In Blender** la tribuna centrale con le tende bianche e la torre rotonda (`docs/oggetti-piste.md`).
- **Pilota automatico:** GT con la fisica nuova 2:22,9 lanciato, 246 km/h; berlina 2:44,8; muscle car 2:47,3; utilitaria 3:03,0; furgone
  3:26,0. Due giri per veicolo, zero urti e mai fuori.
- **Mancano:** il disegno vero dell'edificio dei box, le altre tribune e i fari alti attorno alla pista (di notte è buio come altrove).
- Prova: `_prova-gt-guida.html?pista=bahrain`, coi tasti dei punti famosi.

## Paul Ricard (27 dicembre 2026, richiesta del proprietario)

La prima pista del GT World Challenge Europe (Le Castellet, Francia). Il campionato corre sul tracciato da **5,771 km, senza la chicane
sul Mistral** (variante «1aV2» nel briefing ufficiale ai team del 2024; la Formula 1 usava la chicane, 5,842 km). Pista normale, giri 3, 5 o 10. La
forma e tutto il resto stanno in `paulricard.js` e `models/paulricard-fuori.png`, scritti da `scripts/paulricard.py` (`scarica`, `linea`,
`lati`, `strisce`, poi `npm run stamp`), che usa le funzioni di `scripts/austin.py`. **Fonte:** IGN, Licence Ouverte 2.0: foto aeree
BD ORTHO a 20 cm (27 giugno e 13 luglio 2023) e rilievo laser LiDAR HD ogni 50 cm.

| Che cosa | Da dove viene |
| --- | --- |
| Linea e larghezza (da 11,0 a 20,3 m, di solito 11,7) | **misurate** sulla foto; 5.763,8 m contro i 5.771 ufficiali, il gioco la porta a quelli |
| Rettilinei | **misurati**: arrivo largo 12,0 m; il Mistral non piega mai più di 0,14° ogni 50 m |
| Salite (29,7 m; da -4,7% a +3,8%) | **misurate** col laser; controllate con le posizioni delle Formula 1 del 2018: 30,2 m, scarto tipico 0,2 m (massimo 2,2) |
| Traguardo | quello delle GT, **letto sulla foto**: la riga 111 m prima della linea di partenza, come dice il briefing; le Formula 1 ne usano un'altra 176 m più avanti |
| Strisce blu e rosse, colori | **misurati**: colori della foto, ritoccati a occhio perché non si impastino |
| Cordoli (52) | inizio e fine **letti a occhio sulla foto**; larghezza (1,6 m) **misurata**; altezza e forma dalle norme FIA |
| Muri e guardrail | posizione **letta a occhio sulla foto** (circa 1 m d'errore: il laser non vede i guardrail bassi); materiale a regola |
| Corsia e muretto dei box | **letti a occhio sulla foto** |
| Ghiaia | dove la foto mostra i segni del rastrello; contorno **a occhio** |
| Edifici, tribune, alberi, terza passerella | mappa |

- **Verso orario.** La traccia della mappa da cui si parte va al contrario: girata. Lo confermano il briefing ufficiale del GT World Challenge
  Europe 2024 (mappa con le curve numerate da 1 a 15), i giri delle Formula 1 e i segni della griglia.
- **Strisce:** sono asfalto dipinto, quindi si comportano da asfalto di fuga. Quelle rosse vere frenano di più; quanto non è pubblicato,
  e nel gioco non cambia niente.
- **Area bianca prima della curva 1:** liscia e con le sgommate sopra, trattata come cemento (a occhio).
- **Muri a scalino:** dove il muro cambia di colpo `paulricard.py` lo fa obliquo, sempre dalla parte della pista, o ci si sbatte di muso.
- **In Blender** il palazzo dei box e la passerella (`docs/oggetti-piste.md`).
- **Pilota automatico:** GT con la fisica nuova 2:21,4 lanciato, 271 km/h; berlina 2:43,6; muscle car 2:44,6; utilitaria 3:02,7; furgone
  3:24,8. Due giri per veicolo, zero urti e mai fuori.
- **Mancano:** il disegno vero delle tribune e i fari di notte. Sui tasti di prova i numeri delle curve sono quelli del briefing.
- Prova: `_prova-gt-guida.html?pista=paulricard`, coi tasti dei punti famosi.

## Brands Hatch (27 dicembre 2026, richiesta del proprietario)

La seconda pista del GT World Challenge Europe (Kent, Inghilterra): il tracciato lungo, **Grand Prix, 3,916 km e 9 curve in senso orario**,
come nel briefing ufficiale ai team del 2024. Pista normale, giri 3, 5 o 10. La forma e tutto il resto stanno in `brandshatch.js` e
`models/brandshatch-fuori.png`, scritti da `scripts/brandshatch.py` (`scarica`, `linea`, `lati`, `strisce`, `muri`, poi `npm run stamp`;
`controlla` per la seconda fonte), che usa le funzioni di `scripts/austin.py`. **Fonte:** © Environment Agency, National LIDAR Programme,
Open Government Licence 3.0, volo del 29 gennaio - 7 febbraio 2018. **Foto dall'alto libere non ce ne sono:** al loro posto si usa la forza
con cui torna indietro il raggio laser, che distingue asfalto, ghiaia, erba e vernice.

| Che cosa | Da dove viene |
| --- | --- |
| Linea e larghezza (da 7,7 a 12 m, di solito 9,2) | **misurate** sul laser; 3.898 m contro i 3.916 ufficiali, il gioco la porta a quelli |
| Rettilinei | **misurati**: quello nel bosco non piega mai più di 0,1° ogni 50 m; quello dei box curva davvero, circa 1° |
| Salite (35 m; da -16,7% in fondo a Paddock Hill a +11,7% verso Druids) | **misurate** col laser del 2018; controllate col volo del marzo 2015 sul 91% del giro: scarto tipico 1 cm, 5 cm al 95%, massimo 3,5 m |
| Traguardo | quello delle GT: la riga **vista dal laser** dove finisce il muretto dei box, come nelle foto del briefing. La linea di partenza è 19,5 m prima (il briefing scrive 30) |
| Ghiaia, erba, asfalto | **misurati** sul laser, coi bordi puliti a mano |
| Muri e guardrail | **misurati** sui punti laser dove si vedono, a occhio negli altri tratti; materiale (guardrail) a regola |
| Corsia e muretto dei box | **misurati** sul laser |
| Cordoli (20) | posto, lunghezza, larghezza (1,2 m) e colori **a occhio**, scelto dal proprietario: il laser non li distingue |
| Strisce verdi dietro ai cordoli | **a occhio**, dove si vedono nelle foto |
| Edifici, tribune, alberi, ponti (514, 1.714 e 3.314 m) | mappa; i ponti combaciano col laser |

- **Avvallamento in fondo a Paddock Hill:** è il più secco di tutte le piste, ma è vero. Il gioco prendeva la discesa per due strade una
  sopra l'altra: corretto in `pista.js`, le barriere delle altre piste non si sono mosse.
- **Corsia dei box:** nel gioco è alta come la pista; dal vero sta fino a 2 m più in basso, quindi il palazzo dei box è alzato di 1,9 m.
- **In Blender** il palazzo bianco coi balconi e i box con la torre rotonda (`docs/oggetti-piste.md`).
- **Pilota automatico:** GT con la fisica nuova 1:46,0 lanciato, 221 km/h; berlina 2:02,9; muscle car 2:04,4; utilitaria 2:14,4; furgone
  2:29,1. Due giri per veicolo, zero urti e mai fuori.
- **Mancano:** il disegno vero delle tribune.
- Prova: `_prova-gt-guida.html?pista=brandshatch`, coi tasti dei punti famosi.

## Misano (27 dicembre 2026, richiesta del proprietario)

La terza pista del GT World Challenge Europe (Misano Adriatico, Rimini): **4,226 km e 16 curve in senso orario**, box a sinistra, come nei
briefing ufficiali ai team del 2024 e del 2026. Pista normale, giri 3, 5 o 10. La forma e tutto il resto stanno in `misano.js` e
`models/misano-fuori.png`, scritti da `scripts/misano.py` (`scarica`, `linea`, `lati`, `strisce`, poi `npm run stamp`; `controlla` per la
seconda fonte), che usa le funzioni di `scripts/austin.py`. **Fonte:** © Regione Emilia-Romagna, foto aerea a 20 cm (28 marzo 2023) e rilievo
laser ogni 50 cm (28 marzo e 28 aprile 2023), CC BY 4.0. La licenza è letta sulle schede gemelle dello stesso volo: quella della foto a colori
non si apriva.

| Che cosa | Da dove viene |
| --- | --- |
| Linea e larghezza (da 10,5 a 11,9 m, di solito 11,1) | **misurate** sulla foto; 4.217 m contro i 4.226 ufficiali, il gioco la porta a quelli |
| Rettilinei | **misurati**: quello d'arrivo non piega mai più di 0,04° ogni 50 m, gli altri 0,1°. La curva 7 curva davvero piano, 1-2° |
| Salite (8,3 m; da -1,5% a +1,9%) | **misurate** col laser; controllate col satellite Copernicus: scarto tipico 0,4 m, 1,1 m al 95%, massimo 3 m |
| Traguardo | quello delle GT: la riga vista sulla foto, 49 m dopo la linea di partenza come nel briefing (misurati 49,4) |
| Ghiaia, erba, asfalto, vernici e murales | colori **letti dalla foto** dal computer; il contorno delle vasche di ghiaia è a occhio |
| Cordoli (34) | inizio e fine **letti sulla foto** (1 m), larghezza misurata, 1,3 m |
| Muri e guardrail | posto **a occhio** sulla foto (1 m); materiale (guardrail) a regola |
| Corsia e muretto dei box | posto **letto sulla foto**; altezza del muretto a regola |
| Edifici, tribune, alberi | mappa; altezze in gran parte a regola. Le due tribune verdi davanti ai box mancavano: posto e misure **dalla foto**, altezza dalle ombre |

- **Uscita dei box:** quella vera gira fuori dalla ghiaia e rientra alla curva 3, a più di 60 m dalla pista. Nel gioco rientra prima, sulla
  piazzola d'asfalto della curva 1.
- **Colori:** quelli della foto, verde acqua; dal 2026 una parte delle vie di fuga è blu.
- **In Blender** i box con la palazzina a punta e il ponte pedonale bianco (`docs/oggetti-piste.md`).
- **Pilota automatico:** GT con la fisica nuova 2:04,1 lanciato, 209 km/h; berlina 2:23,2; muscle car 2:25,2; utilitaria 2:37,0; furgone
  2:54,9. Due giri per veicolo, zero urti e mai fuori.
- **Mancano:** il disegno vero delle tribune.
- Prova: `_prova-gt-guida.html?pista=misano`, coi tasti dei punti famosi.

## Autodromo Binotto (27 dicembre 2026, richiesta del proprietario)

«Lavora su Binotto autodromo, come per gli altri, inventati tutto con senso, anche pezzi in Blender», poi «metti qualche
elevazione, sempre con senso». È l'unica pista inventata: non c'è niente da misurare, quindi **tutto è scelto da Claude**, pensato
come un autodromo vero sulle colline. **Il tracciato non è cambiato** (2.258 m). Dati in `public/binotto-gt/autodromo.js`.

- **Salite:** 41,3 m di dislivello, traguardo a 246 m sul mare. Rettilineo quasi in piano (ci sono i box); la prima curva sale fino
  al 10% verso il paese e scollina a 600 m; conca nelle esse; dosso e discesa fino al 13% sotto la passerella; tornante nel punto
  più basso (1.220 m); risalita a gradini lungo il lago; il curvone scollina a 1.730 m e l'ultima curva scende al traguardo. Dossi
  tutti sotto 0,0025 1/m: nessuno fa volare le auto.
- **Vie di fuga:** asfalto dove si arriva dritti e forte (prima curva, tornante, ultima curva), ghiaia all'esterno delle altre curve.
- **Cordoli** oro e nero, i colori del circolo. **Corsia dei box** a destra, muretto a sinistra sul rettilineo.
- **Attorno:** paese col campanile in cima alla prima curva, vigne e cantina, lago col pontile nel mezzo, piazzale coi camion.
- **Oggetti in Blender** (`blender/autodromo_build.py`, `docs/oggetti-piste.md` 30-33): box con la torre dell'orologio, tribuna centrale,
  passerella ad arco, statua di Birzebugia che si vede scendendo al tornante.
- **Giro del pilota di prova** (primo giro, partendo da fermi): GT 1:05,3, berlina 1:15,6, muscle 1:17,5,
  utilitaria 1:22,2, furgone 1:31,3. Nessun urto, mai fuori pista.
- **Record da zero**, come per le altre piste quando hanno preso le salite (chiave `…:salite`); quelli di prima restano salvati.

## Magny-Cours (27 dicembre 2026, richiesta del proprietario)

La quarta pista del GT World Challenge Europe (Nevers, Francia): **4,411 km e 17 curve in senso orario**, box a sinistra, come nei briefing
ufficiali ai team del 2024 e del 2026. Pista normale, giri 3, 5 o 10. La forma e tutto il resto stanno in `magnycours.js` e
`models/magnycours-fuori.png`, scritti da `scripts/magnycours.py` (`scarica`, `linea`, `lati`, `strisce`, poi `npm run stamp`; `controlla` per
la seconda fonte, `altezze` per edifici e alberi), che usa le funzioni di `scripts/austin.py`. **Fonte:** © IGN, foto BD ORTHO a 20 cm
(10 settembre 2023) e rilievo laser LiDAR HD ogni 50 cm (8 febbraio 2023), Licence Ouverte 2.0.

| Che cosa | Da dove viene |
| --- | --- |
| Linea e larghezza (da 8,9 a 17,3 m, di solito 10,1; al via 11,7) | **misurate** sulla foto; 4.444 m contro i 4.411 ufficiali, il gioco la porta a quelli |
| Rettilinei | **misurati**: quello d'arrivo non piega mai più di 0,02° ogni 50 m (0,09 vicino alla curva 1), quelli dell'Adelaide 0,1-0,2° |
| Salite (30,5 m; da -4,5% a +5,0%) | **misurate** col laser; controllate col satellite Copernicus: scarto tipico 0,35 m, 1,2 m al 95%, massimo 6 m |
| Traguardo | quello delle GT: la riga a scacchi vista sulla foto. La linea di partenza è 188 m dopo (186 nel briefing) |
| Ghiaia, erba, asfalto, vernici azzurre e verdi | colori **letti dalla foto** dal computer; il contorno delle vasche di ghiaia è a occhio |
| Cordoli (31) | inizio e fine **letti sulla foto** (1 m), larghezza misurata, 1,2-1,6 m |
| Muri e guardrail | dove il laser li vede il posto è **misurato**, il resto **a occhio** sulla foto (1 m); materiale (guardrail) a regola |
| Corsia e muretto dei box | posto **letto sulla foto**; altezza del muretto a regola |
| Edifici, tribune, alberi | posto degli edifici e delle tribune dalla mappa; altezza degli edifici e posto degli alberi **dal laser** |

- **Strettoie:** all'Adelaide, al 180° e nella chicane finale due tratti di pista sono vicini: lì i muri si fermano a metà dello spazio che
  c'è (`STRETTE` nello script), quindi un po' prima di quelli veri.
- **Interno dell'Adelaide:** è quasi uno spigolo, come nella foto; lì il cordolo è largo 1,2 m (`NOTE` in `cordoli.js`).
- **In Blender** i box col tetto curvo e la passerella sulla linea di partenza (`docs/oggetti-piste.md`), approvati.
- **Pilota automatico:** GT con la fisica nuova 2:03,9 lanciato, 212 km/h; berlina 2:22,9; muscle car 2:26,3; utilitaria 2:35,3; furgone
  2:54,8. Due giri per veicolo, zero urti e mai fuori.
- **Mancano:** il portale sottile a 1.186 m, le tettoie coi pannelli solari (solo in parte sulla mappa), il disegno vero delle tribune.
- Prova: `_prova-gt-guida.html?pista=magnycours`, coi tasti dei punti famosi.

## Traguardo e forma delle curve (26 dicembre 2026)

- **Traguardo dov'è davvero** (`VIA` in `circuiti.js`), chiesto dal proprietario. Prima era l'inizio della linea della
  mappa: sbagliato di 878 m a Monaco, di quasi mezzo giro a Silverstone (rettilineo vecchio), 250 m al Nürburgring, 190
  in Canada, 67 a Suzuka, 10-40 a Melbourne, Spa e Interlagos; giusto (entro 10 m) sulle altre cinque.
- **Come è misurato:** posizioni delle Formula 1 in griglia al via e all'inizio dei giri di qualifica (TracingInsights),
  confrontate con le linee dell'Università Tecnica di Monaco (TUMFTM/racetrack-database, solo per controllo: non è
  copiato niente) e con la differenza ufficiale tra le due linee.
- **Partenza e arrivo:** su molte piste sono due linee diverse (Monza 309 m, Suzuka 300, Nürburgring 263). Nel gioco ce n'è
  una sola, per griglia e tempi: quella di **partenza**.
- **Curve:** la forma si ammorbidiva troppo e tagliava le curve strette fino a 10 m (la S dopo il tunnel di Monaco quasi
  spariva; il giro di Monaco era 123 m più corto). Ora si sta entro circa 3 m dalla mappa e il giro è lungo il giusto;
  le curve larghe si ammorbidiscono di più, le strette no (`definizione()`).
- **Tutto è in metri dal traguardo:** se si sposta `VIA` o cambia la forma vanno rifatti, in quest'ordine, `quote.js`,
  `fughe.js`, `luoghi.js`, e riviste a mano `BOX`, `MURI`, `GALLERIE`, i simboli di `particolari.js`, `MANO` e `A_MANO` negli
  script e i tasti della pagina di prova.

## Cartelli che si vedono (26 dicembre 2026)

Chiesto dal proprietario: niente cartelloni dentro palazzi, tribune o scarpate. I numeri delle frenate e i cartelloni del
circolo stanno in `public/binotto-gt/cartelli.js`: ognuno prende il primo posto dove chi guida lo vede.

- **Numeri 200, 150, 100, 50:** dietro la barriera all'esterno della curva; se lì sono coperti, sopra il guardrail, poi
  dall'altra parte. Se tra il numero e la frenata c'è un'altra curva stretta (tornante di Monaco) il numero non si mette.
- **Cartelloni del circolo:** se un posto è coperto o in una scarpata si passa al successivo (fino a 10 per pista).
- **Alberi:** non crescono tra gli occhi di chi guida e un cartello.
- **Silverstone:** una passerella vera sta 7 m prima della linea e copriva il portale: fa lei da portale.
- **Controllo:** raggi dagli occhi del pilota a 80, 60, 40 e 25 m verso 9 punti di ogni cartello, nella scena vera delle 13
  piste: visti tutti (almeno 7 punti su 9 da due distanze).

## Nome del circuito al traguardo e sulla tribuna centrale (27 dicembre 2026)

Chiesto dal proprietario: «scrivi il nome del circuito e non binotto gt su tutte le linee di start e nella tribuna centrale
dei circuiti». I nomi sono quelli di `PISTE` (`circuiti.js`), in maiuscolo: una pista nuova li ha da sola.

- **Traguardo:** «MONZA · TRAGUARDO» sull'arco, davanti e dietro (`portale` in `scena.js`); a Silverstone sulla passerella che fa
  da arco (`ponte` in `particolari.js`). Le altre passerelle, i cartelloni e i muretti restano «BINOTTO GT» e «BINOTTOLAND».
- **Tribuna centrale:** quella rivolta al rettilineo più vicina al traguardo, entro 100 m (`tribunaCentrale` in
  `particolari.js`). L'insegna è sul bordo del tetto o, se non c'è, in cima alle gradinate; gli alberi non la coprono.
  All'Autodromo il nome sta su tre targhe della tribuna in Blender.
- **Fuji e Bahrain:** la tribuna è fatta in Blender con scritto «BINOTTOLAND». Il modello approvato non cambia: il gioco
  ci mette sopra tre targhe col nome (`targhe` in `oggetti-posti.js`), approvate dal proprietario.
- **Monaco e Nordschleife** non hanno tribune vicino al traguardo: lì il nome è solo sull'arco.
- Gli altri palazzi fatti in Blender (box e torri) tengono le loro scritte. Binotto Rally ha una scena sua e non cambia.

## Erba, ghiaia, vie di fuga, box e cartelli (26 dicembre 2026)

- **Da dove vengono:** `scripts/fughe-piste.py` guarda le foto dal satellite Sentinel-2 del 2026 (dove è verde tutto
  l'anno è erba, dove è grigio è asfalto) e prende la ghiaia dalle mappe OpenStreetMap; scrive `fughe.js`, a fasce di
  metri dal bordo della strada, per lato. Un punto della foto è 10 m: il bordo può sbagliare di qualche metro. A
  Melbourne la ghiaia (curve 3, 6, 10, 11 e 12) è messa a mano, perché le mappe non ce l'hanno. Montréal e Interlagos
  non ne hanno. Monaco: asfalto dalla strada ai muri.
- **Come si guida** (`fondo()` in `pista.js`): la via di fuga d'asfalto tiene quasi come la strada, l'erba scivola, la
  ghiaia scivola e frena il triplo dell'asfalto, senza bloccare l'auto. **Il giro non vale** se tutte le ruote sono fuori da
  strada e cordoli, anche sull'asfalto di fuga e nella corsia dei box.
- **Barriere:** 24 m, fino a 42 all'esterno delle curve dove la via di fuga vera è più profonda; si avvicinano piano,
  senza scalini, anche dove comincia il rettilineo dei box.
- **Corsia dei box** (`BOX` in `circuiti.js`): entrata, uscita e lato misurati sulle foto. **Spa è quella delle gare
  GT**: 1602 m, gira dentro la Source (lì si stringe), scende, passa a destra dell'Eau Rouge staccata dalla pista e
  rientra dopo il Raidillon, verso 1400 m; da 750 m il percorso è letto sulla foto (`BOX.spa`; prima finiva a 822 m). Per ora si vede e ci si può
  passare: niente soste né limite di velocità. Monaco non ce l'ha: starebbe dietro il muro.
- **Muretto dei box di Spa** (27 dicembre 2026, richiesta del proprietario; `MURETTI` in `circuiti.js`): letto sulla foto,
  da 375 m (uscita della Source, cuscino rosso) a 906 m (cuscino giallo), a 30 cm dal bordo della strada, spesso 1 m e fino
  a 2,6 davanti ai box. Si urta dalle due parti (`urtaBarriere`); nella corsia si entra prima della Source o subito dopo.
  Le altre piste non ce l'hanno. Disegno: `muretto3d` in `fuori-3d.js`. La rete sopra il muretto non c'è.
- **Cartelli 200, 150, 100, 50** (`pista.frenate`): dove una GT deve togliere almeno 45 km/h, contati dal punto in cui
  comincia la curva, all'esterno, dietro la barriera. Due frenate a meno di 210 m: solo la prima.
- **Suono nel tunnel** (`galleria()` in `motori.js`): echi di soffitto e muri, coda lunga sempre più cupa, bassi più
  forti, meno vento; cresce in 20 m entrando e all'uscita il motore torna asciutto mentre la coda si spegne.
- Prova: `tests/binotto-gt-fughe.test.mjs`.

## Cordoli (27 dicembre 2026, richiesta del proprietario)

«Devono avere lunghezza, larghezza, inclinazione e altezza precise, prendi riferimenti online.» Prima erano una striscia
piatta uguale dappertutto. Ora ogni cordolo ha inizio, fine, lato, larghezza e forma sua (`public/binotto-gt/cordoli.js`), si
vede in rilievo (`cordoli-3d.js`) e l'auto con le ruote sopra sale o scende e si inclina (`appoggio` in `pista.js`: al
massimo 1,7°). Presa e scorrimento delle gomme sul cordolo non sono cambiati: la guida approvata resta quella.

**Che cosa è misurato e che cosa no** (da dire sempre così, non «tutto preciso»):

| Piste | Posizione, lunghezza, larghezza | Altezza e inclinazione |
| --- | --- | --- |
| Nürburgring GP, intero, Nordschleife | misurate sulle foto aeree (20 cm a punto); a regola dove gli alberi coprono | norme FIA |
| Hockenheim (20 cm), Red Bull Ring (30 cm) | misurate sulle foto, con pochi ritocchi a occhio | norme FIA; tre larghezze del Red Bull Ring sono quelle pubblicate |
| Spa (2025), Barcellona (25 cm, 2025), Suzuka (circa 50 cm) | inizio e fine letti a occhio sulla foto col righello, larghezza tipica della pista (1,5 m, 1,5 m, 1,1 e 2 m); all'Eau Rouge larghezze misurate | norme FIA, più i dati pubblicati (`NOTE`) |
| Austin (15 cm, 2021) | inizio e fine letti a occhio sulla foto col righello, larghezza misurata cordolo per cordolo (0,9-1,6 m) | norme FIA |
| Fuji (20 cm, 2019) | inizio e fine letti a occhio sulla foto col righello, larghezza misurata cordolo per cordolo (1,2-1,6 m) | norme FIA |
| Bahrain (1 m, dal satellite, 2022) | inizio e fine letti a occhio sulla foto; larghezza a occhio (1,5 m) | norme FIA |
| Paul Ricard (20 cm, 2023) | inizio e fine letti a occhio sulla foto; larghezza misurata (1,6 m) | norme FIA |
| Brands Hatch | tutto a occhio (1,2 m): nessuna foto libera, il laser non li distingue | norme FIA |
| Misano | posto e lunghezza letti sulla foto a 20 cm, larghezza misurata (1,3 m) | norme FIA |
| Magny-Cours | posto e lunghezza letti sulla foto a 20 cm, larghezza misurata (1,2-1,6 m) | norme FIA |
| Monza (2021), Imola (2023), Interlagos, Montréal (20-30 cm) | inizio e fine letti a occhio sulla foto col righello; larghezza tipica della pista (1,2 m, 1,2 m, 1,3 m, 1,1 m), a parte i cordoli più larghi | norme FIA, più i dati pubblicati (`NOTE`) |
| Monaco, Silverstone, Melbourne, Lusail | a regola: nessuna foto adatta e libera (sotto) | norme FIA; a Melbourne anche `NOTE` |
| Autodromo Binotto | a regola: la pista è inventata, non c'è un originale | norme FIA |

L'altezza non si legge da una foto dall'alto: è sempre quella delle norme.

- **Forme** (`TIPI`, dalle norme FIA per i disegni dei circuiti): *Vallelunga* sale piano a +5 cm (interno); *smussato* sale
  dritto e finisce in piano a +5 cm (interno, Monza); *Melbourne* o negativo scende a -5 cm (uscita); *doppio negativo*
  scende a -2,5 e poi -5 cm (interno dell'Eau Rouge, uscita della Variante Alta); *basso*, -2,5 cm (interni di Barcellona).
  In testa e in coda nascono e muoiono in 2 m.
- **Regole dove manca la misura** (`daRegole`): interno attorno alla punta della curva, uscita da poco dopo la punta fino a
  12-50 m sul rettilineo (di più se si esce forte), entrata solo nelle curve strette dopo un rettilineo. Larghi 1,2 m
  dentro e in entrata, 2 m in uscita (la misura usuale delle piste di Formula 1); Monaco 0,8 e 1 m, stretta tra i muri.
- **Misura sulle foto:** `python scripts/cordoli-piste.py <cartella> <pista>…` raddrizza la foto lungo la pista e cerca i
  blocchi colorati (`cordoli-misure.js`). Le letture a occhio sono nello script (`TUTTI`, `TOGLI`, `METTI`), controllate col
  passo dei blocchi. Un bordo può sbagliare di 20-40 cm di traverso (di più a Suzuka) e di un paio di metri in lunghezza.
  Il Karussell resta senza cordoli.
- **Colori e blocchi veri:** Spa rossi e gialli da 2,4 m, Hockenheim azzurri e bianchi da 2,5 m, Suzuka fitti da 0,85 m,
  Barcellona da 1,75 m, Red Bull Ring da 2,5 m, Nürburgring GP da 2,9 m, Nordschleife da 2 m. Le file verdi e bianche dietro
  alcuni cordoli non ci sono.
- **Altri colori veri:** Monza rosso, bianco, verde, bianco da 2,1 m; Imola a strisce per
  il lungo dentro e in entrata (bianca verso la strada, rossa dietro, teste tutte bianche: `A_STRISCE` in `cordoli.js`), a
  denti verdi e bianchi da 0,8 m i cordoli larghi, quasi tutti in uscita; Interlagos verdi e bianco crema
  da 1,25 m; Montréal rossi e bianchi da 1,3 m. A Monza e Montréal gli alberi coprono dei tratti: lì può mancare un cordolo.
  I dossi gialli e arancioni messi dietro ad alcuni cordoli non ci sono.
- **Foto:** servizi delle regioni e degli stati, aperti nella rete dell'ambiente col sì del proprietario; i crediti sono nel
  menu del gioco. **Dove non si può:** Monaco, la foto dell'IGN mostra le strade di tutti i giorni, senza i cordoli della
  gara; Silverstone, l'Environment Agency lì ha solo rilievi laser, nessuna foto; Melbourne, Vicmap è a pagamento e le foto
  libere del Comune (2018 e 2020) sono di prima dei lavori alla pista del 2021-22.
- **Fonti:** [FIA, disegni dei circuiti](https://www.fia.com/sites/default/files/regulation/file/List%20of%20Requirements%20for%20the%20Circuit%20Drawing%20-%20published%20on%2018.12.2012_0.pdf),
  [doppio cordolo](https://www.autosport.com/f1/news/f1-track-limits-solutions-being-explored-by-the-fia-4998515/4998515/),
  [Red Bull Ring](https://www.autosport.com/f1/news/why-new-perfect-red-bull-ring-kerb-solution-could-banish-f1s-track-limits-problem/10627868/),
  [Barcellona](https://new.pitpass.com/59016/Changes-at-Barcelona), [Spa](https://speedcafe.com/changes-and-track-limits-for-spa-francorchamps/),
  [Monza](https://www.motorsport.com/f1/news/how-the-controversial-kerb-changes-have-really-altered-monza/10649313/),
  [Imola](https://www.autosport.com/f1/news/imola-brings-back-gravel-traps-to-help-drive-away-f1s-track-limits-problem/10611372/),
  [Melbourne](https://the-race.com/formula-1/two-big-track-changes-melbourne-f1-crashes); molte lette solo nel riassunto della ricerca,
  perché la rete della sessione non apriva i siti.
- **Eau Rouge e Raidillon** (27 dicembre 2026, richiesta del proprietario: «i cordoli e gli spazi fuori pista devono essere
  identici»): da 780 a 1480 m i lati sono copiati dalla foto aerea (SPW, primavera 2025, 20 cm a punto).
  - *Cordoli:* larghezza che cambia lungo il cordolo (`larghi` in `NOTE`): il primo a sinistra va da 40 cm a 4,7 m; blocchi
    misurati uno per uno (da 4,2 a 5 m un rosso più un giallo, il rosso un po' più corto); striscia verde dietro due di loro.
  - *Per terra:* `models/spa-fuori.png`, la foto ridotta a dieci colori: onde rosse, gialle, bianche e nere, fascia verde,
    uscita dei box, prato. Dove è dipinto si guida come sull'asfalto di fuga, sul prato si scivola (`fuori-pista.js`).
  - *Muri:* alla distanza vera (prima fino a 20 m fuori posto): blocchi rossi e gialli, muro verde (`fuori-3d.js`); i guardrail
    sono quelli di tutte le piste («Barriere»).
  - *Diverso dal vero:* la strada resta larga 12 m come nel resto del gioco (le righe bianche vere distano circa 10 m); a
    destra, tra 826 e 938 m, dove la foto mostra muretto e box, c'è asfalto; le altezze del terreno accanto sono quelle
    della strada.
  - Si rifà con `python scripts/fuori-pista.py <cartella delle foto>` e `npm run stamp`; per un'altra curva si aggiunge una
    zona in `ZONE` (e il nome del suo disegno in `fuori-3d.js`).
- **Se si sposta `VIA` o la forma di una pista** vanno rifatte anche le misure dei cordoli e i metri di `NOTE`.
- **Guardarli:** `/_prova-gt-cordoli.html?pista=spa&n=4` (◀ ▶ per passare al successivo, «dall'alto»), con le misure scritte.
  Prova: `tests/binotto-gt-cordoli.test.mjs`.

## Barriere (27 dicembre 2026, richiesta del proprietario)

«Sostituire le barriere dei circuiti, non a pallini come sono ora ma con muretti e guardrail come nella realtà, studia i
circuiti prima.» Prima erano un nastro con le gomme disegnate a cerchi, uguale su tutte le piste. **Cambia solo quello che
si vede:** posizione, urti, guida e tempi sono quelli di prima.

- **Guardrail:** tre lame d'acciaio ondulate, alto circa 1,1 m, paletti dietro ogni 4 m. **Muretto:** blocchi di cemento da
  4 m col piede largo, alto 1,1 m, coi cartelli del circolo. **Rete:** maglia e pali fino a 3,6 m, davanti alle tribune.
- **Dove c'è cosa** (`barriere.js`), in quest'ordine (all'Eau Rouge prima di tutto i muri colorati copiati dalla foto,
  `fuori-3d.js`: lì non c'è altro davanti):
  1. quello che dice la mappa (`barriere-misure.js`, da OpenStreetMap: solo i tratti con scritto guardrail, new jersey o
     cemento, perché «muro» da solo non dice il materiale);
  2. parapetto di cemento sul ponte di Suzuka, muretto sul rettilineo dei box;
  3. la regola della pista (`REGOLE`): guardrail quasi dappertutto; Melbourne tutta muretti; Montréal, Silverstone e
     Interlagos muretti sui dritti e guardrail nelle curve; Monaco tutta guardrail, anche al traguardo.
- **Che cosa è misurato e che cosa no** (da dire sempre così):

| Piste | Materiale |
| --- | --- |
| Nordschleife (97% del giro), Nürburgring intero (79%), Montréal (54%) | dalla mappa, il resto a regola |
| Spa (6%), Monza (6%), Silverstone (3%) | quei tratti dalla mappa, il resto a regola |
| le altre | tutto a regola: la mappa non dice il materiale |

  Le regole vengono da quello che si sa dei circuiti, non da una misura. Le misure dei pezzi sono quelle usuali, non
  prese pista per pista. Le reti seguono le tribune vere di `luoghi.js`.
- **Non ci sono** le protezioni di gomme o di plastica davanti alle barriere, che nella realtà stanno in fondo alle vie di
  fuga: il proprietario ha chiesto muretti e guardrail.
- **Disegno** (`barriere-3d.js`): dentro le curve strette la linea non fa più nodi e le punte sono arrotondate (scarto dal
  limite degli urti: circa un metro). In pezzi da 500 m (`aPezzi`). In più rispetto a prima: 9-18 disegni e 11-55 mila
  facce a fotogramma in media. **Da provare:** la fluidità su un computer vero.
- **Rifare il materiale:** `python scripts/luoghi-piste.py scarica <cartella> infrastructure`, `python
  scripts/barriere-piste.py <cartella>`, `npm run stamp`. Va rifatto se cambia `VIA` o la forma di una pista.
- **Guardarle:** `/_prova-gt-barriere.html?pista=monaco&s=200` (metri dal traguardo; da chi guida, di lato, dall'alto).
  Prova: `tests/binotto-gt-barriere.test.mjs`.

## Luoghi veri (26 dicembre 2026, richiesta del proprietario)

«Aggiungi eventuali tunnel tipo a Monaco e trova particolari per ogni pista, popola un po' di più la mappa con dettagli
reali presenti nei vari circuiti, cerca online.»

- **Da dove vengono:** edifici, tribune, laghi e mare, boschi, alberi, ghiaia e ponti sono quelli delle mappe
  (OpenStreetMap, distribuite da Overture Maps, licenza ODbL: il nome della fonte sta in testa a `luoghi.js` e nel menu
  del gioco), messi al loro posto con circa 5 metri di errore. `scripts/luoghi-piste.py` li scarica e scrive
  `public/binotto-gt/luoghi.js` (200 KB, 80 compressi): **va rilanciato se cambia la forma di una pista o una
  barriera**, perché tutto quello che cade dentro le barriere è già stato tolto o spostato fuori.
- **Codice:** `particolari.js` costruisce la scena da `luoghi.js` e i simboli fatti a mano; `disegni.js` le immagini su
  canvas; monti e letti dei laghi in `rilievo.js`. Solo da vedere: guida e urti non cambiano, tranne le barriere del
  tunnel e di Monaco. L'Autodromo Binotto ha i suoi, inventati, in `autodromo.js`.
- **L'unico tunnel vero** dentro una pista è quello di Monaco (`GALLERIE` in `circuiti.js`, da 1526 a 1882 m dal nostro
  traguardo): lì le barriere stanno a 3 m dalla strada, parete verso la montagna, pilastri e porto dall'altra parte,
  luci sul soffitto e l'albergo sopra.
- **Monaco coi muri vicini** (26 dicembre 2026, scelta del proprietario: «Stringi Monaco»): barriere a 4 m dalla strada
  su tutto il giro invece di 24, più larghe solo nelle tre vie di fuga (Mirabeau 11 m, chicane del porto e Sainte-Dévote
  14 m): `MURI` in `circuiti.js`. La strada resta larga 12 m. Così i palazzi veri stanno accanto alla pista. Una corsa col
  pilota di prova: zero urti con tutti e cinque i veicoli.
- **Ponti sopra la pista:** Spa, Monza (due passerelle e la sopraelevata), Imola, Montréal, Barcellona, Silverstone,
  Hockenheim, Nürburgring (quello coperto sul traguardo), Interlagos, Monaco. Suzuka ha il suo incrocio.
- **Simboli fatti a mano:** Monza l'anello di alta velocità con le curve sopraelevate (raggio e posto ricavati dai suoi
  tre ponti) e il podio sui box; Imola le statue di Senna e Villeneuve; Suzuka ruota panoramica e montagne russe;
  Montréal la Biosfera, le boe del bacino e la città in fondo; Melbourne vele sul lago e grattacieli; Barcellona la torre
  segnapunti; Silverstone il tetto della Wing; Nürburgring il castello e le montagne russe; Interlagos torri dell'acqua e
  città; Red Bull Ring il toro nell'arco e le montagne; Monaco barche, Casinò, piscina, monti.
- **Dal 27 dicembre 2026 i simboli famosi sono i modelli di Blender** (`oggetti-posti.js`, `oggetti.js`; elenco, posti e prove in
  `docs/oggetti-piste.md`). Nel codice restano Villeneuve, montagne russe, boe, piscina, monti e città lontane.
- **Fatti a occhio, non misurati:** il punto preciso delle due statue di Imola e della torre di Barcellona, le tribune
  provvisorie di Suzuka, Montréal, Melbourne, Monaco e Interlagos (la mappa non le ha), le sagome delle città lontane,
  l'altezza degli edifici che sulla mappa non ce l'hanno.

## Prove

- `tests/binotto-gt.test.mjs`: pista chiusa senza pezzi che si toccano; 0-100 km/h in 4-6 s; velocità massima tra 240
  e 290 km/h; frenata da 100 in 30-42 m; scocca che si piega; senza controllo di trazione si va di traverso; pilota
  automatico che fa tre giri validi (circa 1:12) e uno anche senza aiuti; cambio a mano; giro non pulito.
- `tests/binotto-gt-fisica-pista.test.mjs`, `binotto-gt-urti.test.mjs`, `binotto-gt-impostazioni.test.mjs`: la fisica della GT,
  gli urti (anche raccontati da un altro telefono e contro il muretto), suoni, scia, pad e regolazioni del menu.
- `tests/binotto-gt-server.test.mjs`: griglia, una gara a 3 giri tra due piloti automatici col server finto
  (classifica, premio a chi vince), giro col salto e orologio sbagliato che non contano, chi entra tardi guarda, miglior
  giro con chi entra dai box.
- `tests/binotto-gt-runtime.test.mjs` (in `test:multiplayer-runtime`): col Worker vero, corsa creata dalla Lobby,
  colori, «Via!», posizioni agli altri.
- `tests/pagine.test.mjs`: la pagina del gioco, quella della corsa senza server e quella dei cabinati.
- `tests/pose.test.mjs`: il campo `gt` della posa (solo seduti a un cabinato, arrotondato, scartato se sbagliato).

## Da confermare dal proprietario

Scelte fatte da Claude: ABS e controllo di trazione accesi di base; auto che rimbalza sulle barriere senza danni;
partenza lanciata da dietro il traguardo da soli; nella gara la partenza da fermi con le auto bloccate fino alla luce
verde; 7 secondi dal «Via!» alla luce verde; tetto di 6 minuti a giro e di 3 minuti dopo la fine del miglior giro;
durante una corsa il menu non ferma l'auto (gli altri continuano a correre).

## Da fare

- **Prova su staging con più telefoni** (anche col telefono vero: fotogrammi, calore, tasti a schermo col dito).
- **Da guardare:** chi gioca a ping pong dal lato ovest sta vicino ai posti dei cabinati (posto del ping pong verso
  x -16,2, cabinati verso x -16,7).
