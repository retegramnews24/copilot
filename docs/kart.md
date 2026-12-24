# Gioco dei kart (nome da scegliere)

[← Binottoland](../README.md)

Gioco di kart nostro, su un cabinato nuovo della sala giochi. Riferimento indicato dal proprietario: Karting Superstars
(corse di kart in terza persona, guida a metà tra arcade e simulazione). Come per GT e Rally si prende solo l'idea:
kart, piste, nomi e aspetto sono inventati da noi.

## Richieste del proprietario

24 dicembre 2026:

- «Creare una cosa simile su Binottoland»: **prima Blender (piste, kart), poi il gioco su un nuovo cabinato**, a cui si
  pensa dopo.

Da chiedere prima del gioco: nome, gettoni e premi, numero di piloti, urti tra kart o kart che si attraversano, quanti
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
  curva è la stessa), così il gioco può usare la fisica di GT con gli stessi punti.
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

## Tappe dopo

2. Prova di guida in una pagina di anteprima (fisica di GT coi numeri del kart).
3. Il gioco da soli, poi online.
4. Il cabinato nuovo.
