# Cinema Streamer

[← Binottoland](../README.md)

Apri una sala da **Giochi e Applicazioni → Cinema Streamer**. In **Lobby → Sale Cinema** trovi le sale aperte e puoi entrarci direttamente. L’elenco mostra il canale corrente e chi è collegato. Da dentro il cinema, **Multisala** mostra le anteprime video delle sale aperte in un mosaico con audio disattivato all’avvio e permette di cambiare sala. Il tasto audio accende un’anteprima alla volta. Il primo riquadro YouTube idoneo può partire automaticamente. Gli altri si avviano dal lettore. Chi ha aperto la sala può chiuderla e riportare tutti alla lobby. Ogni spettatore può cambiare il canale per la propria sala. I preferiti e il loro ordine sono salvati sul server e condivisi in tempo reale fra tutte le sale. I preferiti sono sopra la ricerca e ogni griglia mostra quattro canali per riga. Trascina la maniglia di un preferito o usa le frecce quando la maniglia è a fuoco. I divanetti mostrano il personaggio Binottoland con i colori del singolo spettatore.

Il volume, il monitor e le dimensioni dei riquadri si salvano sul dispositivo. Trascina i separatori per regolare il layout. Su schermi stretti il pannello destro si apre con **Canali**. **Cinema Mode** allarga lo schermo e lascia visibili i divanetti, mentre **⛶** isola lo schermo del video. Se il browser blocca la riproduzione automatica, premi **Riproduci qui**.

La ricerca combina playlist M3U e il catalogo JSON IPTV-org con fonti FAST, tra cui Tubi, Pluto TV, Samsung TV Plus, Plex e Roku. Puoi filtrare per paese, categoria e fonte o aggiungere una playlist M3U pubblica via HTTPS per la sessione. La ricerca unisce i duplicati per URL e conserva gli stream alternativi. I flussi HTTPS sono riprodotti direttamente dal dispositivo. La disponibilità dipende dalla fonte e dal dispositivo.

Con **Guarda insieme** puoi aprire un link HTTPS diretto a uno stream o un video YouTube incorporabile. Il link cambia il contenuto della sala. Per YouTube, riproduzione, pausa e posizione sono condivise anche con chi entra dopo. I canali e i link possono essere salvati nei preferiti globali.

Nella sezione **Ricerca → YouTube**, incolla un link video per riprodurlo in sala o un link con ID del canale (`/channel/UC…`) per vedere i video recenti e aggiungere il canale ai preferiti condivisi. Quando il Worker ha il secret `YOUTUBE_API_KEY` per un progetto con YouTube Data API v3 attiva, si può cercare anche per nome, ottenere fino a 30 risultati e filtrare video, canali e dirette e aprire un canale con il suo `@handle`. Il lettore incorporato usa i controlli YouTube per le opzioni personali, mentre i pulsanti sotto lo schermo controllano la riproduzione condivisa.

Con **Condividi finestra**, un utente su PC può trasmettere una finestra o scheda a un massimo di tre spettatori della sala. La funzione usa una connessione WebRTC diretta e l’audio dipende dalla sorgente scelta nel selettore del browser. La pausa del lettore YouTube vale per chi la preme. I comandi **Per tutti** sincronizzano l’intera sala.

La barra sotto lo schermo distingue **Per tutti** da **Per te**. Il tasto quadrato ferma il video sul dispositivo. Se una finestra condivisa arriva senza traccia audio, compare **Solo video**.

**Invia al Cinema** collega per 30 minuti la chat privata con **@checkmategame_bot** alla sala corrente. Gli invii diretti e gli inoltri da qualsiasi chat arrivano in coda, fino a 12 in attesa. Il collegamento si rinnova a ogni invio accettato e si può disattivare con **Scollega**.

La coda riproduce video MP4/WebM, foto, GIF e audio nei formati supportati fino a 16 MB. Testi e allegati senza anteprima appaiono come schede. Gli spettatori vedono i contenuti Telegram solo nella sala collegata. Chi ha aperto la sala può avviare la coda mentre è attiva un’altra sorgente e passare al contenuto successivo.

## Quando si scarica il film nella Lobby 3D

**Dal 17 dicembre 2026 sera (scelta del proprietario: «il cinema non deve spegnersi, passa a bassa risoluzione, se no
si spegne la tv olografica»)** il film gira di nuovo in tutta la Lobby 3D (`filmWanted` in `film.js`), ma lontano dal
cinema i canali passano alla qualità più bassa: oltre 7 m dalla porta (0; 6,22) `film.vicino` diventa falso e il
lettore (`public/cinema/lettore.js`, `qualita`) tiene hls.js sul livello più leggero del canale
(`autoLevelCapping = 0`); entro 5 m torna alla qualità normale. Vale per i canali HLS a più livelli letti da hls.js
(quelli che pesavano: circa 1,2 GB l'ora misurati il 17 dicembre stando fermi nell'atrio); il lettore di iPhone e
Safari, i video da un indirizzo semplice, YouTube e lo schermo condiviso restano come sono. **Da misurare sull'app
vera:** quanto scarica adesso il canale stando nell'atrio (pannello Network dei DevTools). Si prova con
`/_prova-lobby.html?film` (proiezione finta, `window.filmProva()` conta i video).

Dalla 1.1.23 (17 dicembre, «fermalo fuori») al giro dopo il film si fermava oltre 7 m dal cinema e l'ologramma della
sala giochi restava spento. Quello che segue era la regola dal 12 al 17 dicembre.

**Dal 12 dicembre 2026 sera (scelta del proprietario: «cinema e TV ologramma lasciali sempre accesi se qualcuno è
collegato»)** il film gira sempre, ovunque nella Lobby 3D, finché la Lobby è aperta e l'app è in primo piano
(`filmWanted` in `public/lobby3d/film.js`); si ferma solo con l'app nascosta, la Lobby chiusa o il telefono a riposo.
Così entrando al cinema o in sala giochi (ologramma, `public/lobby3d/ologramma.js`) è già lì, senza ripartire da capo.
Si sente solo in sala e vicino alla porta (sotto l'ologramma è muto dal 12 dicembre 2026 notte, scelta del
proprietario). Lo schermo che non si vede
(alle spalle, fuori dalla sala) non viene più nascosto: il suo riquadro resta piccolo, trasparente, dietro la scena
(`parcheggia`, `film.js`), perché un video nascosto o fuori dallo schermo i telefoni possono metterlo in pausa.
Prima (dalla mattina del 12 dicembre) girava solo in sala cinema, entro 4 m dalla porta e in sala giochi.

Per l'ologramma le immagini del film devono potersi leggere: il lettore (`public/cinema/lettore.js`) apre un video da
un indirizzo prima «con permesso» (`crossOrigin`); se il sito non lo concede si riapre senza (al cinema si vede come
prima, l'ologramma scrive «NON DISPONIBILE», come per YouTube). Nella Console resta una riga di errore CORS del primo
tentativo: è normale. Il sipario della porta si apre a 2,4 m e l'audio del film arriva a 1 m dalla porta: i 4 m danno un attimo di
vantaggio per farlo partire prima che si veda. Fino al 5 dicembre 2026 valeva tutto il corridoio dell'atrio da z 0,
compreso il punto dove si comincia (z 1,8): con un canale TV in proiezione il film si scaricava a ogni apertura della
Lobby 3D senza che si vedesse (2 MB nei primi 5 secondi, visti in una registrazione delle prestazioni dell'app vera).

## Lettore del film nella Lobby 3D e canali TV che si bloccano

Il film della sala cinema della Lobby 3D (canali e video da un indirizzo) usa il lettore della pagina del cinema:
`public/cinema/lettore.html` in un riquadro sullo schermo della sala, come YouTube (scelta del proprietario, 5
dicembre 2026). Il canale parte con `playStream` di `public/cinema/media.js`, lo stesso codice di `cinema.js`: HLS col
lettore del browser se lo sa leggere, altrimenti hls.js. La Lobby comanda il video del riquadro (volume, muto, pausa,
posizione) e ne legge le immagini per proiettore e locandina, quando il canale lo permette. Il suono «da sala» con Web
Audio (`cinemaMix`) per questi film non c'è più; le finestre condivise restano un video della Lobby.

Alcuni canali TV mandano ogni tanto un pezzo di audio rovinato (errore 3, `PIPELINE_ERROR_DECODE` sull'audio):
**qualunque lettore si ferma**, anche quello della pagina del cinema (provato il 5 dicembre 2026 nell'anteprima, col
lettore del browser e con hls.js, con e senza Web Audio). Cosa succede ora:
- con hls.js, `hlsRecovery` riprende il lettore (`recoverMediaError`; sugli errori di rete `startLoad`): il film si
  ferma qualche secondo e riparte. Si arrende dopo 30 riprese in un minuto o su un altro errore grave, e lo scrive
  nella Console («[Cinema] …»);
- nella Lobby, se il lettore si arrende (o il lettore del browser va in errore) il film si riapre da capo dopo mezzo
  secondo («[Cinema] film riaperto da capo» nella Console; scelta del proprietario, prima 3 secondi);
- nella pagina del cinema compare «Canale non riproducibile» con il tasto per ripartire, come prima.

Nella Lobby i canali TV contano come dirette anche se il cinema segna «live» solo YouTube (`live()` del lettore):
`syncTransport` non li sposta alla posizione della sala, che li portava in fondo alla diretta e li inceppava.