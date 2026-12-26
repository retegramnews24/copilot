# Calcio balilla (Lobby 3D) — decisioni prima del rifacimento

Si gioca **solo nella Lobby 3D**, al tavolo della sala giochi. Stato: pubblicato in Binottoland Playground (1.0.41).

## Gettoni (scelta del proprietario, 30 novembre 2026)
Come un calcio balilla vero: **la partita la paga uno solo**, chi si siede al tavolo vuoto; chi arriva dopo gioca
gratis. A fine partita «di nuovo» costa un gettone a chi lo preme. **Niente premi** al balilla. Il gettone lo scala il
server (`charge` in `balilla-hub.js`); senza gettoni il telefono mostra INSERT COIN (al tavolo vuoto non ci si siede,
a fine partita non riparte). Dettagli in `docs/gettoni.md`.

## File
| File | Cosa fa |
|---|---|
| `public/lobby3d/balilla-rules.js` | Regole e fisica (stesso codice su server e telefono): rimessa dal foro, piede che tira, ferma e trascina la palla, rialzi ai lati delle porte, gol e formati, palla morta |
| `public/lobby3d/balilla-ai.js` | Il computer: segue la traiettoria, alza le figure davanti ai tiri dei compagni, ferma e tira; livello salvato sul telefono che si adatta |
| `public/lobby3d/balilla.js` | Tavolo 3D, menu, comandi (dito, mouse, tastiera), viste, partite sul telefono |
| `balilla-hub.js` | Partite online sul server della Lobby (1 contro 1, 2 contro 2, cambio campo, rimessa); palla e aste nel messaggio in numeri interi, chi guarda vede il tavolo 80 ms indietro mosso tra due messaggi (`docs/partite-dal-vivo.md`) |
| `tests/balilla-*.test.mjs` | Regole, fisica e server |

## Regolamento
- Base: **ITSF** ([regole ufficiali](https://tablesoccer.org/rules), [sintesi ITSF](https://s3.tablesoccer.org/organization/ITSF/education/ITSF_RULES_short_version_A3_en.pdf)).
- **Rullata impossibile**: il gioco limita la rotazione dell'asta (niente giro oltre 360° prima o dopo il tiro), quindi non serve una penalità.
- **Niente tempi di possesso** (ITSF ne ha di 10 e 15 secondi: qui no).
- **Rimessa all'italiana**: la palla entra dal foro laterale a centrocampo (prima battuta a sorteggio, dopo un gol rimette chi l'ha subito, palla ferma fuori portata: si rimette dal foro).
- **Formati** scelti da chi apre il tavolo: 5, 8 o 10 gol; partita secca o al meglio di 3. Nel 2 contro 2 si cambia campo tra una partita e l'altra.

## Tavolo
- **Posto (6 dicembre 2026, di nuovo il 7):** spostato dal proprietario in `blender/sala-giochi.blend`, ora a x -11,16,
  z -1,67, girato di -90 gradi: `BALILLA_AT` in `balilla.js` (e il suo urto in `sala-giochi.js`, il riquadro della
  gatta in `gatta-lobby.js`); telecamera, mani sulle manopole e tocchi passano dalle coordinate del tavolo (`toWorld`).
- **Italiano a portiere singolo** (tipo Garlando): per squadra 1-2-5-3, aste telescopiche (non escono dall'altro lato).
- **Misure** (tavoli omologati ITSF): campo 120 × 70 cm, porta 20 cm, pallina 34 mm, aste da 16 mm ogni 15 cm
  (portiere a 7,5 cm dal fondo), asse delle aste a 8,5 cm dal campo, piede a 7,8 cm dall'asse.
  Figure: difesa a 23,5 cm, attacco a 20,5 cm, centrocampo a 12 cm. Corsa delle aste fino ai paracolpi (la spalla
  dell'omino si ferma a mezzo centimetro dalla sponda): difesa 20 cm, attacco 11,3 cm, centrocampo 7,8 cm, portiere 12,5 cm.
- **Aste**: passano sempre dentro le due boccole in ottone; dal lato opposto alla manopola rientrano in un manicotto
  telescopico fisso lungo quanto la corsa; i paracolpi in gomma sull'asta toccano la sponda a fine corsa.
- **Velocità** da tavolo vero: polso al massimo 55 rad/s (piede a circa 4 m/s), aste a 3,5 m/s, tiro forte 6,5 m/s,
  la palla rallenta sul panno.
- **Rialzi ai lati delle porte** (analisi 4.4, scelta del proprietario, 4 dicembre): da 13 cm dal centro della porta
  fino alla sponda e dal fondo fino a 16 cm, alti 2,5 cm nell'angolo. Due piani per lato: verso la porta la palla
  scende davanti al portiere, verso il centro scende fino alla difesa. Prima c'era solo un rialzo di 12 cm nell'angolo
  e ai lati delle porte restava una zona dove non arrivava nessuno (palla rimessa dal foro): con la palla ferma in un
  punto a caso lontano dalle sponde, le rimesse passano da 967 a 24 punti su 7.839. Restano le palle ferme contro la
  sponda e nella striscia di mezzo centimetro tra due aste. I rialzi sono disegnati dal codice (`balilla.js`) sopra il
  tavolo di Blender, che ha ancora i rialzi d'angolo vecchi sotto: da rifare in `blender/tavolo-balilla.blend` quando
  si apre Blender.
- **Suoni** con l'intensità del colpo: piede in plastica, sponde in legno, palo in metallo, gol con la palla che scende nel canale.
- **Omino** modellato in Blender (`blender/omino.blend` → `public/lobby3d/models/omino.glb`), alto 12,4 cm; maglia e calzettoni
  si colorano per squadra (rossi con pantaloncini bianchi, blu con pantaloncini blu scuro).
- **Fisica realistica**: pallina che rotola e rallenta, rimbalzi su sponde e omini, tiri fino a circa 10 m/s, palla che si può fermare sotto il piede e passare tra le aste, rialzi ai lati delle porte che la riportano in gioco.

## Modalità
- **Contro il computer**: un livello che si adatta (più bravo se vinci, più facile se perdi).
- **1 contro 1 online** e **2 contro 2 online** (difesa = portiere + difesa, attacco = centrocampo + attacco).
- **Stesso telefono**: in orizzontale, rosso a sinistra e blu a destra, vista dall'alto.

## Comandi e vista
- **Comando diretto** (richiesta del proprietario, 26 dicembre 2026): tanti pixel di mouse, tanto movimento, a qualunque
  velocità; la stecca gira e scorre alla velocità della mano (`comanda` in `balilla-rules.js`) e il colpo è forte
  quanto la mano. Prima i tetti erano 21,5 rad/s e 0,9 m/s: col mouse veloce la stecca restava indietro. Il mouse si
  aggancia senza l'accelerazione del sistema, se il browser lo permette.
- **Sensibilità** di rotazione e spostamento separate, salvate sul dispositivo: «🎚» in basso a destra, oppure + e -
  (rotazione) e frecce su e giù (spostamento) mentre si gioca. Sul telefono in cima a «⚙ Sensibilità e vista», nel «?».
- **Tiro subito anche con la rete lenta**: `anticipo.js`, come all'air hockey (`docs/air-hockey.md`). Stessi effetti:
  scia, «GOL!», coriandoli; panno a fasce e pallina a toppe che si vede rotolare.
- **Punteggio solo nel tavolo** (scelta del proprietario, 26 dicembre 2026; `segnapunti-tavolo.js`): display a LED sul
  bordo lungo di fronte a chi gioca, c'è solo mentre si gioca; restano le palline segnapunti. Sullo schermo resta solo la
  riga che dice cosa fare, in basso. Sul computer la telecamera sta quanto serve perché il display si veda intero.
- **Dito o mouse**: su e giù sposta l'asta, uno scatto in avanti tira (più veloce = tiro più forte). PC: mouse e clic, o tastiera.
- **1 contro 1**: si muovono sempre le due aste più vicine alla palla, cambiano da sole.
- **Vista** dal proprio lato del tavolo, inclinata, con il personaggio alle manopole (stesso telefono: dall'alto).
- **Lasciare il tavolo**: E, la ✕ sul telefono, oppure **Esc a mouse libero** (scelta del proprietario, 2 dicembre
  2026). Col mouse agganciato il primo Esc lo libera e basta, così non si perde il posto per sbaglio (analisi 8.4).
