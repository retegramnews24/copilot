# Menu dei giochi · giro di controllo e piano per uno standard

[← Binottoland](../README.md)

Richiesta del proprietario (14 dicembre 2026): rivedere i menu di tutti i giochi, provarli, confermare che funzionano e
fare un piano per avere **uno standard uguale in tutti i giochi**. Qui il giro fatto, i guasti trovati e il piano con le
domande. Le risposte del proprietario vanno scritte in fondo, in «Scelte del proprietario».

## Come si è provato

`anteprima/_prova-menu.js` dentro `anteprima/_prova-tavolo.html` (l'app con un server finto, gettoni e tasto Indietro di
Telegram finti): preme uno a uno tutti i tasti della pagina Giochi, guarda cosa si apre (foglio della pagina Giochi,
scheda della pagina, gioco nel suo riquadro) e, per ogni tasto del primo menu, controlla che sia in vista e cliccabile
(non coperto da altro, non fuori schermo). Fatto su computer (1024×768), telefono in verticale (375×812) e telefono in
orizzontale (740×360). Le gare online vere non si possono provare col server finto (Binotto GT «Corsa · gratis» non si
apre lì): vanno provate sull'app.

## Cosa si apre oggi, gioco per gioco

| Gioco | Tasti nella pagina Giochi | Dalla Lobby 3D | Primo menu del gioco |
| --- | --- | --- | --- |
| Cinema | Apri una sala | sala del cinema | pagina del cinema (Multisala, Canali) |
| Lavagna | Apri una sala | lavagna | lavagna (gessetti, Pictionary) |
| Giulio Simulator | Singolo | gioco | schermata «Entra in cabina» |
| Binotto Simulator | Scuderia online | gioco | pagina della scuderia |
| Number Connect | Singolo | gioco | si gioca subito («Nuova partita») |
| Acquedotto! | Singolo | gioco | si gioca subito («Ricomincia», «Chiudi») |
| Lunar Lander 3D | Singolo | gioco | menu «Gioca» |
| Ruggine 89 | Singolo · Gara gratis | **gioco da soli** (corretto oggi) | scheda (sparo, Corri) · gara: scelta, Nuova gara, sala, arrivo |
| F1 on paper! | Gioca | gioco | menu (Contro l'IA, Stesso telefono, Multiplayer, ora, Disegna la pista) |
| Biliardo | Gioca | gioco | menu (specialità, giocatori o Online, difficoltà, panno, Gioca) |
| Moto Trial | Singolo · Multiplayer | **foglio vecchio** | «Parti» |
| Binotto GT | Singolo · Corsa gratis | tasti Plancia al cabinato (Singolo, Corsa) | menu «Gioca» |
| Pong | Singolo · 2 giocatori | monitor in sala giochi | televisore (ON/OFF, 2 ONLINE, Avvia) |
| Golf | Singolo · Multiplayer | **foglio vecchio** | scheda «Nuova partita Golf» della pagina |
| 9 giochi da tavolo | Singolo · Multiplayer | **foglio vecchio**, poi la scheda di creazione | scheda «Gioco · Singolo/Multiplayer» della pagina |

In sintesi: ci sono **quattro modi diversi** di cominciare una partita (menu dentro il gioco, foglio della pagina Giochi,
scheda della pagina, tasti Plancia della 3D), con nomi diversi per la stessa cosa («Singolo», «Gioca», «Parti», «Corri»,
«Avvia partita»; «Multiplayer», «Gara», «Corsa», «2 giocatori», «Online»).

## Guasti trovati

- **Corretti oggi (su staging, non ancora su `main`):**
  - Ruggine 89 col telefono in orizzontale: «Corri» e i tasti di «Nuova gara» stavano sotto la scheda e col dito non si
    poteva scorrere. Ora con la scheda aperta spariscono i tasti di guida, la scheda si scorre col dito e in orizzontale
    «Nuova gara», sala d'attesa e arrivo stanno su due colonne coi tasti sempre in vista.
  - Ruggine 89 dal cabinato della 3D: usciva il foglio vecchio «Singolo / Gara». Ora parte subito da soli (scelta del
    proprietario: al cabinato si gioca da soli; per una gara l'avviso in bacheca).
  - Giochi da tavolo dalla 3D: la scheda di creazione finiva sotto la 3D (corretto nella 1.1.13, `club-3d.js`).
- **Ancora da fare:**
  - Dalla 3D il **foglio vecchio** della pagina Giochi esce ancora per Moto Trial, Golf e i 9 giochi da tavolo.
  - Telefono in orizzontale, menu più alti dello schermo (si arriva in fondo solo scorrendo): F1 («Disegna la pista»,
    «Torna a Binottoland»), Biliardo (da «1 giocatore» fino a «Gioca»), Pong («Avvia», «Reset»), Giulio Simulator
    («Entra in cabina»). Lì lo scorrimento col dito funziona, ma il tasto per partire non si vede.
  - Le gare online vere (Binotto GT, Moto Trial, Golf, F1, Biliardo, Pong) sono da provare sull'app.

## Piano: il «menu del gioco», uguale per tutti

1. **Un ingresso solo.** Dalla pagina Giochi, dalla 3D (cabinato, tavolo, biliardo) e dall'avviso in bacheca si arriva
   sempre allo stesso menu del gioco. Il foglio vecchio della pagina Giochi non si usa più per cominciare una partita.
2. **Stessa disposizione ovunque**, in un pezzo comune (`public/menu-gioco.js` e il suo stile, come la Plancia):
   - in alto il nome del gioco ed «✕ Esci» sempre nello stesso angolo;
   - la riga dei modi, sempre con gli stessi nomi: «Da solo» · «Stesso telefono» (dove c'è) · «Online»;
   - sotto le opzioni del gioco (pista, giri, difficoltà, panno, sparo…);
   - in fondo il tasto grande per partire, sempre con lo stesso nome, e «Regole»;
   - col telefono in orizzontale due colonne: a sinistra l'anteprima (pista, tavolo) e a destra le scelte; il tasto
     per partire **sempre in vista**, mai sotto.
3. **Online uguale per tutti** (come Ruggine 89 e F1): gare che aspettano o «Nuova gara» → sala d'attesa coi «Pronto» →
   arrivo con «Rivincita». Stesso avviso in bacheca e in campanella.
4. **Gettone sempre nello stesso momento** (vedi domande).
5. **Prova automatica.** Il giro di `_prova-menu.js` entra in `test:pagine` sulle tre misure di schermo: un tasto
   coperto o fuori schermo fa fallire la prova, così non si torna indietro.
6. **Tappe** (un gioco o un gruppo per volta, ognuno provato su staging): (a) via il foglio vecchio dalla 3D per tutti;
   (b) il pezzo comune del menu, provato su Ruggine 89; (c) giochi da tavolo e Golf; (d) Moto Trial, Pong, Binotto GT;
   (e) F1, Biliardo, Lunar Lander, Giulio Simulator; (f) i giochi che partono subito (Number Connect, Acquedotto!)
   restano così ma con «✕ Esci» nello stesso posto.

## Domande per il proprietario

1. Ingresso: un tasto solo «Gioca» per gioco (i modi si scelgono nel menu del gioco), o due tasti come oggi?
2. Stile del menu: «Scuro e oro» della Plancia uguale per tutti, o stessa disposizione ma coi colori di ogni gioco?
3. Nome del tasto per partire: «Gioca», «Parti» o «Via!»? E i modi: «Da solo / Online» o «Singolo / Multiplayer»?
4. Gettone: quando si preme il tasto per partire da solo (aprire il menu non costa niente; online gratis come Ruggine e
   Binotto GT), o all'apertura come oggi?
5. Ordine: prima la tappa (a) subito, poi le altre una per volta; oppure tutto insieme in un rilascio solo?

## Scelte del proprietario (14 dicembre 2026, notte; non riproporle)

- **Due tasti come oggi**, coi nomi nuovi uguali dappertutto: **«Da solo»** e **«Online»**; il tasto per partire si
  chiama **«Gioca»**; «✕ Esci» sempre nello stesso angolo.
- **Stile «Scuro e oro»** (quello della Plancia) in tutti i menu.
- **Nella Lobby 3D non si passa mai dalla 2D.** Davanti a un gioco (cabinato, tavolo, biliardo…) si preme «Gioca» e
  compare, nella 3D, il menu standard **«Da solo / Online»**, uguale per tutti i giochi; poi parte il gioco, ognuno com'è
  già. La 2D si apre solo in tre posti: davanti al quadro «Tutti i giochi», alla lavagna delle Impostazioni (si apre
  Impostazioni) e alla bacheca (si apre la Lobby).
- **Gettoni.** Tutti i giochi si pagano quando si comincia a giocare (non all'apertura). Online paga solo chi crea la
  partita. Premio uguale per tutti i giochi: **5 gettoni** da soli a chi finisce tutti i livelli o batte il bot, online a
  chi vince la partita.
- **Niente «Rivincita»** (i tasti non funzionano): per un'altra partita online si torna nella Lobby e se ne crea una
  nuova. Ogni partita online manda sempre l'avviso in bacheca (e in campanella).
- **Biliardo all'italiana (5 birilli)**: da ricontrollare tutto, «è tutto sballato» (regole e gioco).

## Tappe (dalle scelte qui sopra)

1. **Menu standard nella 3D**: «Gioca» davanti a ogni gioco → menu «Da solo / Online» scuro e oro nella 3D → parte il
   gioco. Via il foglio vecchio e la scheda di creazione della 2D quando si è nella 3D (i tavoli partono con le scelte
   di base: contro il computer da soli, tavolo per persone online). Prima l'esempio in una pagina di prova.
2. **Nomi** «Da solo», «Online», «Gioca» nella pagina Giochi e nei menu dei giochi.
3. **Gettoni**: si pagano a «Gioca»; online solo chi crea; premio 5 gettoni uguale per tutti (cambia `club-wallet.js`).
4. **Via «Rivincita»** da tutti i giochi online; ogni partita online con l'avviso in bacheca.
5. **Biliardo all'italiana**: controllo di regole e gioco (`docs/biliardo.md`).
6. Menu dei giochi «Scuro e oro» e prova automatica del giro dei menu in `test:pagine`.

**Fermato dal proprietario** (14 dicembre 2026, notte) all'inizio della tappa 1. C'è solo il primo pezzo, che la Lobby
3D non usa ancora: `modiGioco` e `giocaModo` in `public/games-catalog.js` (quali modi ha un gioco, e farlo partire in
un modo senza foglio né scheda della 2D), passati alla 3D in `app.js` come `modi` e `gioca`. Manca il menu nella 3D.