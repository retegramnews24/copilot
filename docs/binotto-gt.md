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
- **Telefono: tasti a schermo** (sterzo a sinistra, gas e freno a destra).
- **In più giocatori le auto si attraversano** (auto fantasma); gli urti tra auto in una tappa dopo.
- **Nella Lobby 3D: 4 cabinati da guida seduti** (sedile, volante e pedali), neri laccati coi neon e lo schermo a tubo
  come gli altri cabinati (`docs/cabinati.md`), collegati per correre insieme.

10 dicembre 2026:

- **Cambio:** automatico o a mano **si sceglie nel menu**; col cambio a mano **E sale di marcia e Q scende** (sul
  joypad i dorsali, sul telefono i tasti ▲ ▼ che compaiono accanto a FRENO e GAS).
- **Vista dall'abitacolo** in più (cruscotto, montanti, volante che gira).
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

## Tappe

1. **Prototipo da soli**: fatto il 9 dicembre 2026.
2. **In più giocatori**, fino a 8: fatta il 10 dicembre 2026 (da provare su staging con più telefoni).
3. **Cabinati nella Lobby 3D**: 4 cabinati da guida seduti e collegati. Fino ad allora la scheda Binotto GT non fa
   nascere un cabinato (`sala-giochi.js`, elenco `known`).
4. **Altre piste e auto**, assetto, danni, giro fantasma. Idea: i 13 circuiti di Binotto Simulator
   (`public/simulator/geometry.js`) trasformati in piste 3D.

## Il gioco

Nella pagina Giochi la scheda Binotto GT ha «Singolo» (1 gettone) e «Corsa · gratis». Anteprima da soli:
http://localhost:8788/binotto-gt/index.html (con `?pilota` guida il pilota automatico, i suoi giri non diventano
record); corsa senza server: http://localhost:8788/_prova-gt-corsa.html (`anteprima/_prova-gt-corsa.html`: io e Bruno
guidato dal pilota automatico; `?spettatore` per entrare a corsa partita).

- **Pista** (`pista.js`): l'Autodromo Binotto, 2,26 km, larga 12 m, in senso orario. Rettilineo dei box lungo con le
  tribune da una parte e i box dall'altra, curva 1 a destra, chicane sinistra-destra, curvone veloce, tornante, esse e
  l'ultima curva che riporta sul rettilineo. Cordoli bianchi e rossi nelle curve, erba ai lati (meno aderenza),
  barriere di gomme dove finisce l'erba. La linea del traguardo è a scacchi. Tre settori. Griglia dietro il traguardo,
  a coppie sfalsate (`postoGriglia`).
- **Auto** (`auto3d.js`): una GT fatta nel codice, coi colori del personaggio, alettone, fari, luci che si accendono
  in frenata; ruote che girano e sterzano, scocca che si piega con le sospensioni. **Consumo:** i pezzi della scocca
  sono uniti in un solo disegno coi colori nei vertici, così un'auto costa 7 disegni per fotogramma (prima 28): 8 auto
  in pista sono 56. Un'auto fatta in Blender, a parità di disegni, avrebbe più triangoli e un file in più da scaricare:
  consumerebbe un po' di più, quindi per ora **niente Blender** (scelta del proprietario: solo se consuma meno).
- **Guida** (`fisica.js`): auto da 1.300 kg a trazione posteriore, circa 330 CV, 6 marce. Gomme dietro più larghe delle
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
- **Viste** (C, 🎥, Y del joypad): da dietro, dal cofano, dall'abitacolo.
- **Comandi sul computer**: frecce o WASD (sterzo, gas, freno), Spazio freno a mano, R rimette in pista, C vista, E/Q
  marce col cambio a mano, Esc o P menu. **Joypad**: levetta sinistra sterzo, grilletto destro gas, grilletto
  sinistro freno, A freno a mano, Y vista, dorsali marce, Back rimette in pista, Start menu.
- **Telefono**: tasti a schermo, a sinistra ◀ ▶, a destra GAS e FRENO (e ▲ ▼ col cambio a mano); in alto 🏁 (stanza
  della corsa), vista, «rimetti in pista» e menu.
- **Suono** (`suoni.js`): motore che sale di giri, gomme che fischiano, rombo sull'erba, colpo sulle barriere.
- **Leggero per il telefono**: niente ombre vere, materiali semplici, alberi e tribune ripetuti con un solo disegno,
  risoluzione al massimo 1,5.

## Corsa in più giocatori (tappa 2)

- **Stanza** come Moto Trial e Golf: si crea con «Corsa · gratis» dalla pagina Giochi, gli altri entrano dalla Lobby
  (fino a 8). Nella stanza d'attesa si vede chi c'è; chi ha creato la corsa sceglie modo, giri o minuti e preme
  «Via!» (se se ne va, può farlo chiunque). Intanto si può girare in pista («Guida intanto»).
- **Partenza:** tutti in griglia, auto ferme, semaforo con cinque luci rosse negli ultimi 5 secondi, poi via.
- **In pista:** ogni telefono manda 10 volte al secondo posizione, direzione, velocità, sterzo e freno; le auto degli
  altri si disegnano un attimo indietro (140 ms) così si muovono morbide, diventano un po' trasparenti da vicino (si
  attraversano) e hanno il nome sopra. A schermo posto e giro («P2/5 · Giro 3/5») o il tempo che manca.
- **Controllo sul server** (`binotto-gt-server.js`): stessa pista e stesso cronometro del telefono; un giro vale solo
  coi settori in ordine, almeno 45 secondi, senza salti più veloci di 100 m/s (un salto senza «rimetti in pista»
  annulla il giro) e con l'orologio del telefono a meno di 5 secondi da quello del server. Il server rimanda a tutti i
  giri contati.
- **Fine:** classifica nella scheda della stanza (gara a giri: tempo di arrivo o giri fatti; miglior giro: tempo del
  giro migliore pulito), 🏆 e 5 gettoni a chi vince. Chi ha creato la corsa può farne partire un'altra.
- **Sala vuota** si chiude dopo un minuto, come le altre.

## Prove

- `tests/binotto-gt.test.mjs`: pista chiusa senza pezzi che si toccano; 0-100 km/h in 4-6 s; velocità massima tra 240
  e 290 km/h; frenata da 100 in 30-42 m; scocca che si piega; senza controllo di trazione si va di traverso; pilota
  automatico che fa tre giri validi (circa 1:12) e uno anche senza aiuti; cambio a mano; giro non pulito.
- `tests/binotto-gt-server.test.mjs`: griglia, una gara a 3 giri tra due piloti automatici col server finto
  (classifica, premio a chi vince), giro col salto e orologio sbagliato che non contano, chi entra tardi guarda, miglior
  giro con chi entra dai box.
- `tests/binotto-gt-runtime.test.mjs` (in `test:multiplayer-runtime`): col Worker vero, corsa creata dalla Lobby,
  colori, «Via!», posizioni agli altri.
- `tests/pagine.test.mjs`: la pagina del gioco e quella della corsa senza server.

## Da confermare dal proprietario

Scelte fatte da Claude: ABS e controllo di trazione accesi di base; auto che rimbalza sulle barriere senza danni;
partenza lanciata da dietro il traguardo da soli; nella gara la partenza da fermi con le auto bloccate fino alla luce
verde; 7 secondi dal «Via!» alla luce verde; tetto di 6 minuti a giro e di 3 minuti dopo la fine del miglior giro;
durante una corsa il menu non ferma l'auto (gli altri continuano a correre).

## Da fare

- **Prova su staging con più telefoni** (anche col telefono vero: fotogrammi, calore, tasti a schermo col dito).
- **Tappa 3:** i 4 cabinati da guida nella sala giochi.
