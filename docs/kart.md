# Sbinno Kart

[← Binottoland](../README.md)

Gioco di kart nostro, su un cabinato nuovo della sala giochi. Riferimento indicato dal proprietario: Karting Superstars
(corse di kart in terza persona, guida a metà tra arcade e simulazione). Come per GT e Rally si prende solo l'idea:
kart, piste, nomi e aspetto sono inventati da noi.

## Richieste del proprietario

24 dicembre 2026:

- «Creare una cosa simile su Binottoland»: **prima Blender (piste, kart), poi il gioco su un nuovo cabinato**, a cui si
  pensa dopo.
- **Nome: Sbinno Kart.**
- **La guida non è quella di Binotto GT** (non gli piace, e più avanti va cambiata anche là): si segue quella di
  Karting Superstars.
- **I kart si guidano molto di traverso.**
- Controller come negli altri giochi di corse.
- La derapata va bene; in uscita di curva e nei cambi di direzione il kart non deve ripartire di traverso dall'altra
  parte mentre si raddrizza.
- **Ci vuole il multiplayer** (tappa 3, dopo che la guida è approvata).
- **Suono realistico, non da «8 bit»**; lo stesso lavoro si farà poi per Binotto GT.

Da chiedere prima del gioco: gettoni e premi, numero di piloti, urti tra kart o kart che si attraversano, quanti
cabinati.

## Tappa 1: Blender (24 dicembre 2026, prima versione da guardare)

| File | Cosa |
| --- | --- |
| `blender/kart.blend` | il kart, il casco e il personaggio del club seduto (solo per le misure) |
| `blender/kart-kartodromo.blend` | **Kartodromo Binotto**, di giorno in campagna, 871 m |
| `blender/kart-porto.blend` | **Porto Vecchio**, tramonto tra container, gru e nave, 841 m, a serpentina |
| `blender/kart-luna-park.blend` | **Notte al Luna Park**, neon, ruota panoramica e tendoni, 783 m, scorrevole |

Si rifanno coi programmi, che riscrivono i `.blend` (le modifiche fatte a mano in Blender si perdono: prima vanno
riportate nel programma):

- `blender/kart_build.py`: il kart. Va lanciato per primo, le piste lo mettono in griglia.
- `blender/kart_piste_build.py -- kartodromo` (o `porto`, `luna-park`): una pista.
- `blender/kart_piste.json`: i punti delle piste, **stesso formato e stessi assi di `public/binotto-gt/pista.js`** (la
  curva è la stessa). La guida invece è un'altra (tappa 2).
- `blender/kart_tracciato.py`: i conti (traiettoria, curve, cordoli, barriere); lanciato da solo controlla raggi e
  distanze. `blender/kart_attrezzi.py`: attrezzi comuni.

### Kart

Misure vere: circa 2 m per 1,4, passo 1,06. 14.800 triangoli, 433 KB in GLB. Pezzi separati per il gioco:
`ruota_ant_sx`, `ruota_ant_dx` (girano e sterzano), `assale` (le due ruote dietro con corona e disco), `volante`,
`pedale_gas`, `pedale_freno`, `posto` (dove si siede il personaggio), `casco`, quattro targhe col numero. I materiali
`carena`, `striscia` e `dettaglio` prendono i colori del personaggio. Oggi sono 43 disegni: nel gioco i pezzi fermi
vanno uniti per materiale e i kart lontani vanno semplificati.

### Piste

- In piano, larghe 8 m, giro in senso orario, raggio minimo 8-9 m, barriere ad almeno 6 m dal bordo.
- Asfalto con la linea gommata nei colori dei vertici (niente immagini), cordoli all'interno e in uscita, vie di fuga,
  gomme all'esterno delle curve, 12 posti in griglia, portale con cinque luci (`luce_via_1`…`luce_via_5`), tribune col
  pubblico, box, cartelloni coi nomi dei giochi del club.
- Raccolte: «Pista», «Impianto», «Paesaggio» (oggetti ripetuti che dividono la stessa forma), «Prova» (kart in
  griglia, da non esportare). `ruota_giro` è la parte della ruota panoramica che gira.
- Peso: 224.000-283.000 triangoli, 29-34 materiali, 8-10 MB in GLB prima della compressione. Per i telefoni si
  alleggerisce quando si fa il gioco (oggetti ripetuti disegnati insieme, Draco).
- Controllato: nessun oggetto sotto i 3,2 m di altezza invade la pista.

## Tappa 2: prova di guida (24 dicembre 2026, **guida approvata dal proprietario** coi valori di base)

`http://localhost:8788/_prova-kart.html`. Tre piste, da solo o in gara in 8 contro il computer, semaforo, classifica,
record salvato sul dispositivo. Sta tutta in `anteprima/`, quindi non va online col sito.

| File | Cosa |
| --- | --- |
| `anteprima/_prova-kart.html`, `_prova-kart.js` | pagina, grafica, comandi, telecamera, gara |
| `anteprima/_prova-kart-fisica.js` | la guida: solo conti, niente pagina, così potrà girare anche sul server |
| `anteprima/_prova-kart-suono.js` | i suoni |
| `anteprima/_prova-kart-*.glb`, `.json` | kart e piste, scritti da `blender/kart_esporta.py` |
| `tests/sbinno-kart.test.mjs` | velocità, derapata, salto sui cordoli, un giro del computer su ogni pista |

Dopo una modifica in Blender: `blender/kart_esporta.py -- kart` (o `kartodromo`, `porto`, `luna-park`), poi
`node node_modules/@gltf-transform/cli/bin/cli.js quantize file.glb file.glb`.

### Guida

- 108 km/h, 113 abbassati. Conta lo slancio: sterzare a fondo costa velocità. Scia, pista che si gomma, gomme sporche
  dopo l'erba, saltelli sui cordoli, urti tra kart e rimbalzo sulle barriere.
- **Di traverso**: il dietro parte se si sterza deciso mentre si frena, si lascia il gas o si tira il freno a mano,
  oppure con un colpo di sterzo da una parte all'altra. Sterzo dentro = più angolo, controsterzo = si raddrizza,
  dritto = si raddrizza da solo in meno di un secondo; il gas lo mantiene. L'angolo ha un tetto (circa 34°, con punte vicine a 40), quindi niente testacoda.
- **In uscita** (corretto dopo la prima prova): lasciare il gas mentre si controsterza veniva preso per l'inizio di una
  derapata opposta (fino a 36°). Ora, in controsterzo e per poco dopo, il gas non conta e il freno conta solo se si
  insiste; col freno a mano, o con una staccata dall'altra parte, il cambio di lato voluto resta. Cursore «Aiuto in
  uscita»: a 0 è come prima.
- Il bottone «Guida» apre i cursori (presa, agilità, scivolata, aiuto in uscita, velocità, ripresa, freno, cordoli); «Copia i valori» li
  mette negli appunti. I valori scelti dal proprietario vanno riportati in `GUIDA`, in `_prova-kart-fisica.js`.
- I piloti del computer fanno la traiettoria pulita, mai di traverso.

### Comandi

Tastiera: frecce o WASD, Spazio freno a mano, Shift abbassati, C vista, R rimetti in pista, Esc menu. Controller:
levetta o croce, RT gas, LT freno, A freno a mano, LB o RB abbassati, Y vista, Indietro rimetti in pista, Start menu;
vibra su cordoli, erba e urti. Sul telefono tasti a schermo. Quattro viste: da dietro, vicina, dal casco, dall'alto.

### Suono

Nessuna onda da sintetizzatore: all'avvio si simula un monocilindrico a due tempi, scoppio per scoppio (sbuffo mai
uguale, marmitta a espansione che risuona, aspirazione, cassa, catena), a otto regimi, col gas aperto e chiuso. Le
sedici registrazioni si sfumano tra loro seguendo i giri. I tre kart più vicini si sentono dal loro lato, col tono che
cambia quando passano. Stesso metodo da riusare per Binotto GT, col suo motore.

## Tappe dopo

3. Il gioco da soli, poi online.
4. Il cabinato nuovo.
