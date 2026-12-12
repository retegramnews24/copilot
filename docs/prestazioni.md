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
