# Piste di Binotto GT: fatte e da fare

Elenco da aprire quando si comincia una pista nuova (richiesta del proprietario, 27 dicembre 2026). Una pista per sessione;
quando è finita si sposta tra le fatte. Come si fa: `docs/binotto-gt.md`, «Le Mans», e `scripts/lemans.py`; oggetti famosi in
`docs/oggetti-piste.md`.

## Mondiale endurance (WEC): finito

1. [x] Le Mans (nel gioco; oggetti in Blender approvati)
2. [x] Lusail (nel gioco; pista e palazzo in Blender approvati). Foto aeree libere non risultano: OpenAerialMap non ha
   niente lì, il servizio pubblico del Qatar (services.gisqatar.org.qa) ha la cartella delle immagini vuota e il sito dice
   «tutti i diritti riservati». Cordoli e larghezza sono a regola
3. [x] COTA, Austin (nel gioco; pista e torre in Blender approvate). Foto aeree e rilievo laser liberi: TxGIO, archivio
   `tnris-data-warehouse` (`scripts/austin.py`)
4. [x] Fuji (nel gioco; tribuna e Monte Fuji in Blender approvati). Foto aeree, terreno e punti laser liberi: VIRTUAL SHIZUOKA,
   archivio `virtual-shizuoka` (`scripts/fuji.py`)
5. [x] Bahrain (nel gioco; tribuna e torre in Blender approvate). Foto dal satellite a 1 m, libera: Satellogic EarthView, archivio
   `satellogic-earthview` (`scripts/bahrain.py`). Con Bahrain il mondiale endurance è finito

## Come si fa: note da Austin (27 dicembre 2026)

- **Con foto da 15-30 cm** si parte da `scripts/austin.py`: linea, larghezza, quote, cordoli, muri e disegno per terra di tutto il
  giro, in un file solo (`austin.js`) più un'immagine. Una pista così va in `MISURATE` di `circuiti.js`, non in `QUOTE` né in
  `FUGHE`. Con foto da 50 cm il disegno per terra e la larghezza dei cordoli possono non bastare: guardarle prima di decidere.
- **Che cosa il computer legge male:** inizio e fine dei cordoli (li spezza) e i muri: meglio a occhio sulla foto raddrizzata, col
  righello. Attenzione anche a corsie di servizio e uscita dei box, che allargano la strada e fanno curve finte.
- **Rettilinei larghi:** accanto ai box l'asfalto continua oltre la riga bianca. A Fuji il computer leggeva 18 m e la linea ondeggiava
  di 1°: raddrizzata la foto lungo il rettilineo, le due righe sono parallele a 14,7 m. Guardare sempre l'angolo ogni 50 m.
- **Script comune:** `scripts/fuji.py` usa le funzioni di `scripts/austin.py` e ne cambia solo i valori. Per una pista nuova fare così.
- **Foto a 1 m dal satellite (Bahrain):** bastano per linea, larghezza e colori, non per la larghezza dei cordoli né per le scritte piccole.
  Le altezze di torri e tetti si ricavano dall'ombra: altezza del sole e inclinazione della vista sono nei dati della foto.
- **Edifici tagliati dentro le barriere:** `luoghi-piste.py` ora conta la larghezza vera della strada, non 6 m fissi.
- **Oggetti in Blender:** guardarli sempre anche dentro il gioco (i monti di Fuji, giusti in Blender, nel gioco erano neri).
- **Color sabbia:** può essere ghiaia o cemento. Ingrandire: la ghiaia ha i segni del rastrello e i solchi delle gomme.
- **Giri automatici:** la GT ha la fisica nuova (`fisiche.js`, `urtaMuri`) e vuole gli aiuti `{ contro: 1, stabile: 1, limite: 1 }`,
  come nel gioco: senza, va in testacoda. Le altre quattro usano `guida.js`.
- **Import di un file nuovo in `public/`:** scriverlo con `?v=0` e poi `npm run stamp`. Senza `?v=` cade `tests/imports.test.mjs`,
  che si ferma al primo errore: rilanciarlo finché passa.
- **Verso di marcia (Paul Ricard):** la traccia libera della mappa può andare al contrario: `scripts/quote-piste.mjs --prova` lo dice dai
  giri veri.
- **Traguardo delle GT:** può non essere quello della Formula 1. Il briefing ai team (`www.gt-world-challenge-europe.com`, documenti di gara)
  dà variante, lunghezza, distanza tra partenza e traguardo e curve numerate: aprirlo per primo.
- **Guardrail bassi:** il laser non li vede, si leggono sulla foto. **Palazzi storti rispetto alla pista:** contorno con `spigoli`.
- **Variante giusta:** `A.SALTA` tira dritto agli imbocchi delle altre; `A.GHIAIA_TUTTA` e `A.VERDE_FUORI` in `austin.py`.
- **Prove da aggiornare:** salite, oggetti, campionato, fughe, grandezza dei file. Alla fine lanciare anche `tests/imports.test.mjs`.
- **Pagina per il proprietario:** `node scripts/pagina-sola.mjs _prova-gt-guida.html <uscita.html> gt --oggetti <nome> --pista <id>`. Usa la
  guida di prima, non la fisica nuova.
- **Senza foto libere (Brands Hatch):** basta un rilievo laser che abbia anche la forza del raggio di ritorno (`intensity` nei file `.laz`):
  distingue asfalto, ghiaia, erba e vernice (soglie in `A.TINTE`, da rifare per ogni volo; `A.GHIAIA_LETTA` legge la ghiaia). Non vede i
  cordoli: quelli a occhio, dopo averlo chiesto al proprietario. Due voli di anni diversi sono la seconda fonte per le quote (`controlla`).
- **Zip dei rilievi:** possono arrivare tagliati: controllarli prima di usarli e riscaricare solo quelli che servono.
- **Immagini di Google Earth o di agenzie:** solo come riferimento a occhio, mai misurate né salvate nel repo.
- **Discese ripide:** oltre il 15% il gioco le scambiava per due strade una sopra l'altra: corretto in `pista.js`.
- **Palazzi in Blender:** pianta e altezze dai punti laser lungo il rettilineo (metri dal traguardo, metri dalla mezzeria), poi una foto per
  i particolari. In `oggetti-posti.js` gli `spigoli` seguono la facciata, circa un metro dietro il muro; la quota `y` si dà a mano se il
  terreno del gioco non è quello vero. Modelli leggeri: `gltf-transform draco` a 16 bit (`docs/oggetti-piste.md`, «Rifarle»).
- **Foto di giorno, al tramonto e di notte:** `_prova-gt-oggetti.html` più `creaLuci` di `luci.js` (`metti({ ora })`, poi `monta(scena)`).
- **Prove più svelte:** `npm test` in fila supera i due minuti; lanciando i file di `tests/` quattro alla volta basta circa un minuto.
- **Altezze e alberi dal laser (Magny-Cours):** `magnycours.py altezze` scrive `<pista>-alto.npz`; messo nella cartella `dati` di
  `luoghi-piste.py` dà le altezze vere degli edifici e gli alberi che la mappa non ha.
- **Tratti vicini:** se `binotto-gt-fughe` dice «scalino», i muri vanno stretti a mano dove il gioco li taglia (`STRETTE` in `magnycours.py`).
- Prima del push guardare se su `staging` è arrivato altro: i conflitti sono quasi tutti timbri, si risolvono e si rifà `npm run stamp`.

## In corso: GT World Challenge Europe

Scelto dal proprietario dopo il WEC (27 dicembre 2026).

1. [x] Paul Ricard (nel gioco; palazzo dei box e passerella in Blender approvati). Foto a 20 cm e laser liberi: IGN, `data.geopf.fr`
   (`scripts/paulricard.py`); usati anche per Magny-Cours
2. [x] Brands Hatch (nel gioco; box con la torre e palazzo bianco in Blender approvati). Niente foto libere: laser dell'Environment Agency
   (`scripts/brandshatch.py`)
3. [x] Misano (nel gioco; box e ponte pedonale in Blender approvati). Foto a 20 cm e laser liberi: Regione Emilia-Romagna,
   `servizigis.regione.emilia-romagna.it` (`scripts/misano.py`)
4. [x] Magny-Cours (nel gioco; box e passerella in Blender approvati). Foto a 20 cm e laser liberi: IGN, `data.geopf.fr`
   (`scripts/magnycours.py`)
5. [ ] Zandvoort (**la prossima**, note qui sotto)
6. [ ] Hungaroring

### Note per Zandvoort (scritte il 27 dicembre 2026, a fine Magny-Cours)

Le prime due voci sono da verificare: non sono ancora state aperte.

- **Fonti da provare per prime:** foto aeree e rilievo laser olandesi (AHN), pubblicati da PDOK, `service.pdok.nl`. Controllare licenza, data
  del volo e che la pista sia quella rifatta nel 2020. Se la rete blocca l'indirizzo, chiedere di permettere solo quello.
- **Curve sopraelevate:** la 3 (Hugenholtz) e l'ultima (Arie Luyendyk) sono molto inclinate di lato. Nel gioco c'è `banca` in `pista.js`
  (Karussell): guardare subito se basta. L'inclinazione si misura sul laser, bordo dentro e bordo fuori.
- **Punto di partenza:** copiare `scripts/magnycours.py`, il più completo (linea, lati, cordoli, `altezze`, `STRETTE`).
- **Ordine:** briefing GT, foto e laser, `linea`, `lati`, `strisce`, `controlla`, luoghi, box e muretti, giri automatici, oggetti in Blender,
  foto di giorno, tramonto e notte, documenti, pagina singola.
- **Errori di Magny-Cours da non rifare:** muri con pendenza al massimo 1,3 m ogni metro; muro davanti ai box dritto fino a oltre lo spigolo del
  palazzo; tribune e passerelle che il laser scambia per alberi (`luoghi-piste.py` ora le toglie); `npm run precarica` dopo il file nuovo.
- **Regole che restano:** oggetti approvati dal proprietario con le immagini in chat; caricare la pista su `staging` solo dopo il suo sì.

## Poi

L'ordine tra questi campionati lo decide il proprietario.

- **IMSA (11):** Daytona, Sebring, Long Beach, Laguna Seca, Detroit, Watkins Glen \*, Mosport, Road America \*, VIR,
  Indianapolis \*, Road Atlanta \*
- **GT World Challenge America (2, più le piste con \*):** Sonoma, Barber
- **GT World Challenge Asia (4):** Sepang, Buriram, Pechino (cittadino), Shanghai
- **GT World Challenge Australia (6):** Phillip Island, The Bend, Sydney, Queensland Raceway, Bathurst (anche
  Intercontinental GT), Adelaide (cittadino)

In tutto ne mancano 26; il WEC è finito.

## Già nel gioco (25)

| Pista | km | Nel 2027 la usano |
| --- | ---: | --- |
| Autodromo Binotto | 2,260 | inventata; salite, vie di fuga e oggetti dal 27 dicembre 2026 |
| Spa-Francorchamps | 7,004 | WEC, GT Europe, Intercontinental |
| Monza | 5,793 | |
| Imola | 4,909 | WEC, GT Europe |
| Suzuka | 5,807 | GT Asia, Intercontinental |
| Canada (Montréal) | 4,361 | |
| Melbourne | 5,278 | |
| Barcellona | 4,657 | GT Europe |
| Silverstone | 5,891 | WEC |
| Hockenheim | 4,574 | |
| Nürburgring GP | 5,148 | GT Europe |
| Nürburgring intero | 25,378 | Intercontinental (24 Ore) |
| Nordschleife | 20,832 | |
| Interlagos | 4,309 | WEC |
| Red Bull Ring | 4,318 | |
| Monaco | 3,337 | |
| Le Mans | 13,626 | WEC |
| Lusail | 5,419 | WEC |
| Austin (COTA) | 5,513 | WEC, GT America, Intercontinental |
| Fuji | 4,563 | WEC, GT Asia |
| Bahrain | 5,412 | WEC |
| Paul Ricard | 5,771 | GT Europe |
| Brands Hatch | 3,916 | GT Europe |
| Misano | 4,226 | GT Europe |
| Magny-Cours | 4,411 | GT Europe |

I calendari 2027 vengono dai riassunti della ricerca del 27 dicembre 2026, alcuni ancora provvisori: ricontrollarli prima di
cominciare una serie nuova. «World GT» è inteso come GT World Challenge più Intercontinental GT Challenge.
