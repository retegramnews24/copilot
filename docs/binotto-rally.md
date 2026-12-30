# Binotto Rally

[← Binottoland](../README.md)

Gioco di rally nostro, da affiancare a Binotto GT nei 4 cabinati da guida della sala giochi: prove speciali su
sterrato nel bosco, auto da rally anni '70, grafica leggera low-poly in stile cartone (alberi a punta, staccionate,
polvere, contorni neri), pensata per i telefoni. Nomi, auto, livree, prove e aspetto sono tutti inventati da noi:
non si prende niente da giochi esistenti (la foto del proprietario era solo un esempio di stile leggero).

## Richieste del proprietario

17 dicembre 2026 (tutte le domande di gioco hanno risposta; resta l'aspetto, da scegliere coi cursori):

- **Nome:** Binotto Rally.
- Dai cabinati da guida si deve poter **scegliere tra Binotto GT e il rally**.
- **Grafica leggera low-poly in stile cartone**, adatta ai telefoni.
- **Multiplayer** («multiplayer ricorda»): il rally deve avere anche l'online, come Binotto GT. **Tutti partono
  insieme e le auto si attraversano** (fantasmi, come in Binotto GT e come Bruno nella pagina di prova).
- **Modi:** la prova speciale singola a tempo e **anche il campionato**: più prove speciali di fila, vince chi ha il
  tempo totale più basso (come i rally veri). Scelte di Claude da confermare: il campionato si gioca da soli e online
  (lo sceglie chi crea la stanza, come in Binotto GT); 3 o 5 prove; chi esce di strada e si fa rimettere in strada
  perde 10 secondi.
- **Gettoni e premi come Binotto GT:** da soli gratis; **5 gettoni a chi batte il record di tutti su una prova
  speciale**, al massimo un premio al giorno per prova (chiave `binotto-rally:<prova>` nel record di tutti,
  `club-wallet.js`); online gratis, **5 gettoni a chi vince** (con almeno 2 piloti arrivati); nel campionato online
  5 gettoni solo a chi vince il campionato, niente per le singole prove. Scelta di Claude da confermare: il campionato
  da soli non dà premi a parte (valgono i record delle singole prove).
- **Il nome sopra le auto degli altri non deve coprire la vista**, sia in Binotto GT sia nel rally (vedi «Nomi sopra
  le auto»).

## Tappa 3: online e cabinati 3 e 4 (17 dicembre 2026, notte)

Richieste del proprietario: online come Binotto GT, **due cabinati per gioco** (1 e 2 GT, 3 e 4 Rally), «anche il link
deve essere per 3 e 4», «stesso tipo di visuali», **volume regolabile** in tutti e due i giochi.

- **Collegamento comune** (`public/binotto-gt-link.js`): lo stesso di GT, con una tabella per gioco (pagina, stanza sul
  server, tasti della pagina Giochi, cabinati 0-1 o 2-3, record da soli con pista o prova). In `app.js` ci sono `gt` e
  `rally` (riquadro `#binotto-rally-overlay`); il gioco parla con messaggi «binotto-rally:<nome>» come GT. Il rally da
  soli dalla pagina Giochi si apre ora nel suo riquadro (prima in quello dei giochi della sala).
- **Pagina Giochi:** scheda con «Singolo» e «Online · gratis»; le stanze aperte stanno nella Lobby come quelle di GT
  («Binotto Rally · corsa N · prova», Entra/Riprendi), nella campanella e nell'avviso in bacheca.
- **Server** (`server/games/binotto-rally-server.js`, sulla base delle sale dal vivo come GT; prova
  `tests/binotto-rally-server.test.mjs`): fino a 8 piloti; chi ha creato la stanza sceglie **prova speciale** o
  **campionato** (3 prove o tutte e 5, in ordine dalla prova scelta) e preme «Via!»; **tutti partono insieme** (due per
  fila, 7 m tra le file), semaforo di 5 luci, le auto si attraversano. Il server segue ogni pilota sulla strada: il
  tempo vale se è passato dall'intermedio, non è sotto il tempo minimo e l'orologio del telefono è giusto; un salto più
  veloce di 60 m/s senza «rimetti in strada» annulla la prova; ogni rimessa +10 s. Quando arriva il primo gli altri
  hanno **60 s**; al massimo 8 minuti. Classifica: arrivati per tempo, poi per strada fatta. **5 gettoni a chi vince**
  con almeno 2 arrivati; nel campionato i tempi si sommano (chi non arriva prende il tempo dell'ultimo arrivato più
  30 s, anche chi entra a campionato iniziato), la prova dopo parte da sola dopo 20 s e i 5 gettoni vanno solo a chi
  vince il campionato (a pari totale nessuno). Chi entra a prova partita guarda (la telecamera segue un'altra auto) e
  corre la prossima.
- **Nel gioco** (`public/binotto-rally/corsa.js`): sala d'attesa (piloti, scelte di chi crea, «Via!», poi classifica
  della prova e del campionato e «Nuova corsa»), 🏁 o Esc per riaprirla, auto degli altri coi colori del personaggio
  (scocca come la maglietta, striscia come i pantaloncini), un attimo indietro, trasparenti da vicino e col nome
  piccolo sopra che sparisce sotto i 10 m; la mia posizione 10 volte al secondo.
- **Cabinati 3 e 4** (`lobby3d/cabinati-gt.js`, `gt-cabinato.js`): insegna «BINOTTO RALLY» con pino e polvere,
  fianchi rosso e oro col 21, neon ocra; schermo da fermi col titolo del rally e «AL VOLANTE: nome» o INSERT COIN.
  Seduti: «Singolo · gratis» (E) e «🔗 Link» (L) come a GT, ma il Link unisce solo i cabinati 3 e 4 (quello di GT solo
  1 e 2). **Stesse viste di GT:** il gioco gira dietro la Lobby e si guida guardando lo schermo del cabinato; C passa a
  tutto schermo (da dietro, dal cofano, alta) col visore sul personaggio e poi torna al cabinato.
- **Corsa dal vivo per chi guarda** (18 dicembre 2026, come GT): chi gioca seduto al 3 o al 4 manda 15 volte al
  secondo la fotografia della corsa (sua auto e quelle degli altri in corsa) col numero della prova (`p`, che
  `server/club/club-gt-live.js` fa passare); chi è entro 5 m ridisegna quella prova sullo schermo del cabinato
  (`gt-cabinato.js`: una scena sola col paesaggio **leggero**, 500 alberi e 40 sassi, rifatto quando cambia la prova;
  auto coi colori del personaggio; telecamera da dietro), a turno con gli altri schermi accesi. Da fermi o senza
  fotografia: titolo e «AL VOLANTE: nome». Prova: http://localhost:8788/_prova-rally-amici.html
  (`anteprima/_prova-rally-amici.html`: Carla corre su Colle Rosso al cabinato 3; «Tu giochi al cabinato 4» col gioco
  vero sullo schermo, «Un amico ti guarda»). Da dietro la testa di chi gioca copre lo schermo come per GT: si vede
  meglio di lato.
- **Volume** (`suoni.js`, `regolaVolume`): cursore «Volume» nel menu del rally e nel menu di pausa di GT, ricordato
  sul dispositivo.
- **Prova senza server:** http://localhost:8788/_prova-rally-corsa.html (`anteprima/_prova-rally-corsa.html`: io e
  Bruno col pilota automatico, «Via!», semaforo, classifica; `?spettatore` per entrare a corsa partita).

## Tappa 2: il gioco vero, da soli (17 dicembre 2026)

Anteprima: http://localhost:8788/binotto-rally/index.html (`?pilota` guida il pilota automatico, `?prova=<id>` parte da
quella prova). Nell'app: pagina Giochi, scheda **Binotto Rally** («Singolo», gratis), che si apre nel riquadro dei
giochi come Lunar Lander e Ruggine 89 (`arcade-link.js`).

- **Codice** (`public/binotto-rally/`): `prove.js` (le 5 prove, solo conti: li usa anche il server), `auto-rally.js`
  (numeri dell'auto, aiuto alla derapata e al controsterzo, pilota automatico), `mondo.js` (paesaggio della prova),
  `auto3d.js` (auto), `effetti.js` (polvere e segni), `grafica.js` (materiali a cartone e contorni), `gioco.js` (guida,
  telecamera, tasti, joypad, menu, campionato, record), `index.html`, `stile.css`. Fisica e suono sono quelli di
  Binotto GT (`fisica.js` con l'auto come parametro, `suoni.js` col motore a quattro cilindri).
- **5 prove speciali**, ognuna col suo paesaggio: **Bosco dei Pini** (estate, 1,6 km), **Colle Rosso** (autunno,
  1,4 km), **Lago Scuro** (sera, 1,2 km, la più guidata), **Passo Bianco** (inverno, 1,1 km di tornanti, neve battuta
  con meno presa: 0,6 invece di 0,72), **Valle dei Sassi** (secca, 1,5 km veloce). Curve da 27 a 45 m di raggio al
  minimo, due tratti della stessa prova mai a meno di 66 m. Il pilota automatico le fa tra 1:07 e 1:25.
- **Menu** («Scuro e oro»): «Prova speciale» (si sceglie la prova, col proprio tempo migliore accanto) o
  «Campionato» (3 prove o tutte e 5, in ordine); ABS, controllo di trazione, suono; «Gioca»; «✕ Esci» nell'app. Dietro
  il menu la prova scelta, con la telecamera che gira piano attorno all'auto. Esc, P, ❚❚ o Start del joypad: pausa
  con «Riprendi» e «Ricomincia».
- **Prova:** 3-2-1-VIA coi bip, tempo, intermedio a metà (verde o rosso rispetto al proprio migliore), arrivo. ↺ o R
  rimette in strada con **10 secondi in più** (scritti sotto il tempo e nella scheda d'arrivo).
- **Campionato:** dopo ogni prova la scheda coi tempi delle prove fatte e il totale, «Prossima prova»; alla fine il
  totale e il migliore campionato (3 o 5 prove) ricordato sul dispositivo.
- **Record di tutti per prova** (come le piste di Binotto GT): a ogni prova finita il gioco manda il tempo
  (`rally:record` → `/api/record` con `game: 'binotto-rally'`, `prova`, millesimi); il server lo prende solo se la prova
  esiste e il tempo non è sotto il minimo (150 km/h di media, `tempoMinimo`) né sopra i 15 minuti; chiave
  `binotto-rally:<prova>`, 5 gettoni a chi lo batte, al massimo un premio al giorno per prova (`rallyPremi` nel
  portafoglio, `club-wallet.js`). Vale anche per le prove fatte nel campionato.
- **Telefono:** due joystick come Binotto GT (`public/leve-guida.js`), sterzo a sinistra, gas e freno a destra, più il tasto MANO; in alto ↺, 🎥 e ❚❚, sotto i margini di Telegram.
- **Lobby 3D:** nessun cabinato suo (andrà nei cabinati da guida 3 e 4, tappa 3); è tra i giochi conosciuti di
  `sala-giochi.js`, se no nascerebbe un cabinato «sconosciuto» (`tests/game-keys.test.mjs`).
- **Prove:** `tests/binotto-rally.test.mjs` (5 prove, partenza e frenata, pilota automatico in fondo a tutte senza
  toccare niente, record per prova); `tests/pagine.test.mjs` apre il gioco.
- **Aspetto:** i valori di base della pagina di prova (contorni neri 2,5 pixel, luce a 3 gradini, 1.600 alberi, nebbia a
  360 m, livrea rosso Binotto e oro col 21). Le scelte del proprietario coi cursori si portano qui quando arrivano.

## Tappa 1: pagina di prova coi cursori (17 dicembre 2026)

http://localhost:8788/_prova-rally.html (`anteprima/_prova-rally.html` e `anteprima/_prova-rally.js`, solo
nell'anteprima, mai online). Con `?pilota` guida il pilota automatico (serve a misurare i fotogrammi).

- **Prova speciale 1 «Bosco dei Pini»:** sterrato largo 7 m, 1,7 km dal via all'arrivo (curve da 75 m a tornanti da
  33 m), portale del via e dell'arrivo con la linea a scacchi, intermedio a metà. Tempo dal «VIA!» (conto alla rovescia
  3-2-1), migliore e intermedio ricordati sul dispositivo, differenza all'intermedio in verde o rosso.
- **Aspetto:** materiali toon a gradini, contorni neri (scafo rovesciato, sottile in pixel fissi e più fine lontano),
  terreno a chiazze con colline basse lontano dalla strada, pini a tre coni e latifoglie a palla (InstancedMesh, con
  l'ombra tonda sotto), sassi, staccionate di legno all'esterno delle curve strette, balle di fieno nei tornanti,
  montagne lontane, nebbia del colore del cielo.
- **Auto** (nel codice, come quella di Binotto GT): due volumi squadrata anni '70, parafanghi allargati neri,
  paraspruzzi, paraurti cromati, barra coi quattro fari, doppia striscia sul cofano, strisce sui fianchi, presa d'aria
  sul tetto, numero 21 sulle porte e sul tetto, fascia BINOTTO sul parabrezza. Livree: rosso Binotto e oro, bianca
  rosso e oro, nera e oro, azzurra e oro. Scocca che rolla e beccheggia più del vero (cartone).
- **Polvere** (nuvolette istanziate che crescono e svaniscono, più forte quando le gomme scivolano; vicino alla
  telecamera si rimpiccioliscono) e **segni delle gomme** (forti quando si scivola, solchi leggeri sullo sterrato).
- **Avversario fantasma** (come sarà l'online): Bruno, numero 7, guidato dal pilota automatico, parte insieme a te e si
  attraversa; da vicino diventa trasparente e sotto i 3 m sparisce, col nome sopra (vedi sotto).
- **Suono** (quello di Binotto GT, `public/binotto-gt/suoni.js`, fatto al volo senza file): motore che segue giri e
  gas, calo al cambio marcia, scoppiettii lasciando il gas, rombo del fondo, fischio delle gomme più piano (sulla ghiaia
  si sente più il fondo), colpo contro alberi e staccionate, bip del 3-2-1 e del via, segnale all'intermedio e
  all'arrivo (tre note salendo col nuovo migliore). Si spegne col cursore «Suono». Per il gioco vero: motore a quattro
  cilindri invece del sei di GT, crepitio della ghiaia, sassolini contro la scocca.
- **Comandi:** frecce o WASD, Spazio freno a mano, R rimette in strada, C vista (dietro, cofano, alta), Invio riparte,
  H cursori. Telefono: ◀ ▶ a sinistra; MANO, FRENO e GAS a destra (come Binotto GT, più il freno a mano).
- **Cursori** (⚙, scelte ricordate sul dispositivo; «Copia le scelte» le mette negli appunti da incollare a Claude):
  spessore e colore dei contorni, gradini della luce (2, 3, 4 o liscia), luce del sole, tavolozza (Estate, Autunno,
  Sera, Inverno) e colori di sterrato, prato, alberi e cielo, livrea, numero di alberi (0-5.000) e sassi,
  staccionate, nebbia, polvere, segni delle gomme, suono, avversario fantasma, presa sullo sterrato, aiuto al controsterzo,
  aiuto alla derapata, controllo di trazione, ABS, risoluzione massima; «Misura 10 s».

### Guida

Fisica di Binotto GT (`public/binotto-gt/fisica.js`, quattro ruote con carichi, molle e curva della gomma) coi numeri
di un'auto da rally anni '70: 1.000 kg, circa 190 CV, 5 marce corte, sospensioni morbide.

**Trazione integrale 75% dietro e 25% davanti** (scelta del proprietario, 17 dicembre 2026: «deve scodare bene»;
`trazioneDavanti: 0.25`), presa dietro uguale a quella davanti, **controllo di trazione spento di base**. Misurato con
un giocatore coi tasti simulato (sterzo, gas e freno solo pieni o spenti) su tutte e 5 le prove: di traverso oltre 15°
tra il 16 e il 31% del tempo, oltre 30° qua e là, al massimo 2 volte rimesso in strada per prova; con la sola
trazione dietro usciva 3-7 volte per prova e restava di traverso fino a 110°. Regolazioni più spinte (peso a metà,
meno aiuto alla derapata, motore più forte) facevano girare l'auto su sé stessa.

(La pagina di prova `anteprima/_prova-rally.html` ha ancora la sola trazione dietro e il controllo di trazione acceso:
serve per l'aspetto, la guida vera è nel gioco.)

- **Sterrato:** presa 0,72 di quella dell'asfalto (cursore), bordo di ghiaia un po' meno, erba 0,6 e più freno di
  rotolamento. Oltre 8,5 m dal mezzo (alberi e staccionate) si rimbalza come sulle barriere di GT.
- **Aiuto alla derapata** (gioco, non fisica; cursore 0-1, 0 = fisica pura): l'auto si raddrizza da sola quando non la
  si tiene di traverso, e oltre 40° (60° col freno a mano) non gira di più: niente testacoda. Senza, coi tasti
  l'auto restava di traverso a 35-90° e andava contro gli alberi.
- **Aiuto al controsterzo:** coi tasti lo sterzo gira un po' da solo verso dove va l'auto.
- **Controllo di trazione acceso di base:** un «giocatore coi tasti» simulato (sterzo, gas e freno solo pieni o
  spenti) fa tutta la prova in 1:38,9 senza uscire; senza controllo di trazione esce 7 volte. Spento si deriva anche
  col gas. Il pilota automatico (sterzo e gas dosati) fa la prova in 1:35,9.

### Misure (17 dicembre 2026)

Nell'anteprima sul computer (scheda video RTX 3080 Ti, riquadro del browser dell'app in vista): **144 fotogrammi al
secondo fissi** (il massimo dello schermo; peggiore 7 ms), 23-37 disegni, 190.000 triangoli coi 1.600 alberi di base,
409.000 con 4.000. Anche con la vista da telefono simulata (375×812 in verticale e 740×360 in orizzontale, schermo
doppio, risoluzione 1,5): 144 fissi. La simulazione usa però la scheda del computer: **sul telefono vero è da
misurare** («Misura 10 s» nei cursori). Il tempo della pagina per fotogramma è sotto 1 ms (guida e polvere); il
resto è il disegno. Attenzione: col riquadro del browser nascosto la pagina gira in sottofondo a 3-7 fotogrammi al
secondo, e le misure non valgono.

## Nomi sopra le auto (17 dicembre 2026)

In Binotto GT (`public/binotto-gt/corsa.js`, `etichetta`) il nome era un cartello largo 3,2 m nel mondo, a 2,1 m da
terra, nascosto solo sotto i 6 m: tra 6 e 15 m, con la telecamera alla stessa altezza, copriva buona parte della
strada davanti (a 8 m circa un terzo dello schermo). Ora, in GT e nel rally: **grandezza fissa sullo schermo**
(piccola, non cresce da vicino), a 2,6 m sopra l'auto, **sfuma tra 16 e 10 m e sotto i 10 m sparisce** (l'auto da
vicino si vede già, ed è trasparente). Provato in `_prova-gt-corsa.html`: Bruno in griglia a 8 m senza nome, lontano
col nome piccolo. Sugli schermi dei cabinati nella Lobby il nome non c'è.

## Scegliere GT o Rally al cabinato

**Scelta del proprietario (17 dicembre 2026): due cabinati per gioco.** Scelte di Claude per farlo: cabinati 1 e 2
restano Binotto GT, 3 e 4 diventano Binotto Rally (insegna e fianchi col nome e i colori del rally, schermo da fermi
col titolo del rally); il Link unisce solo i due cabinati dello stesso gioco; seduti, gli stessi tasti di oggi
(«Da solo» e «🔗 Link»). Si fa quando c'è il gioco vero (tappa 2), non prima: un cabinato senza gioco non serve.

Le tre proposte di prima, per ricordo. Oggi, seduti al cabinato: «Singolo · gratis» (E) e «🔗 Link» (L)
(`public/lobby3d/gt-cabinato.js`); nella pagina Giochi la scheda Binotto GT. Tre modi possibili:

1. **(consigliato) Una riga in più nel menu del cabinato:** seduti, in alto due tasti «Binotto GT» e «Binotto Rally»
   (stile «Scuro e oro», quello scelto resta acceso e il cabinato se lo ricorda), sotto «Da solo» e «Online / Link»
   come oggi. Lo schermo del cabinato e l'insegna mostrano il gioco scelto; il Link unisce solo chi ha scelto lo
   stesso gioco. Un solo cabinato fa tutti e due i giochi.
2. **Due cabinati GT e due Rally**, con l'insegna diversa: più semplice da capire, ma il Link si fa in due e non in
   quattro.
3. **Scelta dentro il gioco:** il cabinato apre sempre lo stesso gioco e nel suo menu si sceglie «Pista» o «Rally».

Nella pagina Giochi Binotto Rally avrebbe la sua scheda («Da solo» e «Online»).

## Domande per il proprietario

1. ~~Nome~~: deciso, **Binotto Rally** (17 dicembre 2026).
2. ~~Online~~: deciso, **tutti partono insieme e si attraversano** (fantasmi, come Binotto GT).
3. ~~Modi in più~~: deciso, **anche il campionato** (più prove speciali di fila, tempi sommati), oltre alla prova
   singola a tempo.
4. ~~Gettoni e premi~~: deciso, **come Binotto GT** (sopra).
5. ~~Cabinati~~: deciso, due cabinati per gioco (sopra).
6. **Aspetto:** scegliere coi cursori e mandare «Copia le scelte».

## Scelte di Claude da confermare

Controllo di trazione acceso di base; aiuto alla derapata 0,6 e al controsterzo 0,7; ABS acceso; livrea rosso
Binotto e oro col numero 21 (l'avversario azzurro col 7); prova di 1,7 km; tavolozza Estate; contorni neri di 2,5 pixel
e luce a 3 gradini.

## Tappe

1. **Pagina di prova coi cursori**: fatta il 17 dicembre 2026 (sopra); da guardare dal proprietario.
2. **Gioco vero da soli**: fatto il 17 dicembre 2026 (sopra), su staging; da provare dal proprietario (anche sul
   telefono vero: fotogrammi e tasti col dito). Restano: crepitio della ghiaia e sassolini nel suono.
3. **Online e cabinati 3 e 4**: fatti il 17 dicembre 2026, notte (sopra); da provare su staging con due telefoni e ai
   cabinati. Corsa dal vivo sugli schermi del 3 e del 4: fatta il 18 dicembre 2026. Restano: prova del Worker vero
   (`test:multiplayer-runtime`), crepitio della ghiaia nel suono.
