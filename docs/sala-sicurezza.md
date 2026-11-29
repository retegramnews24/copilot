# Sala della sicurezza (Lobby 3D)

Stanza segreta della Lobby 3D, dietro la parete sud della sala giochi. Codice in `public/lobby3d/security-room.js`
(collegato da `lobby3d.js`), modello `blender/sicurezza.blend` → `public/lobby3d/models/sicurezza.glb`, costruito con
`blender/costruisci_sicurezza.py`.

## Scelte del proprietario (29 novembre 2026)

- **Dove:** sulla parete sinistra della sala giochi entrando dall'atrio (la parete sud), **dopo il muretto di Binotto
  Simulator**, verso l'angolo. La stanza sta dietro il muro, accanto al cinema.
- **Porta invisibile:** da fuori è un pezzo di muro uguale al resto (stesso murale, neon e zoccolo).
- **Solo l'admin** vede il tasto **«Apri porta segreta»**: a nessun altro compare. L'app lo riconosce dal **segreto
  `SECURITY_ADMIN_ID` del Worker** (l'id Telegram, non il nome: il repo è pubblico). Il server lo dice solo a lui nella
  risposta della sessione (`security: true`, `auth.js`); non entra nel gettone di sessione e non arriva agli altri.
- **Aperta, gli altri la vedono e possono entrare.** Da dentro chiunque la chiude (o la riapre per uscire), col
  pulsante sul muro accanto alla porta (rosso chiusa, verde aperta).
- **Stile:** regia moderna buia (pareti scure, luce bassa blu).
- **Dentro:** **una poltrona**, **una scrivania curva** con **4 monitor** e **8 monitor a muro** (due file da quattro).
- **Telecamere sugli 8 monitor a muro:** CAM 1 atrio, CAM 2 sala cinema, CAM 3 sala tavoli, CAM 4 sala giochi, CAM 5
  sala biliardo, CAM 6 la sala giochi dalla parte della porta segreta (si vede chi si avvicina), CAM 7 il tunnel della
  Zona Operativa, CAM 8 il vialetto del Lunapark (tutte e due dal fondo verso la porta: chi entra e chi esce). Dentro i
  giochi di Zona e Lunapark non si riprende: sono pagine a parte.
- **Telecamera del Lunapark girevole:** i tasti stanno sulla **pulsantiera sulla scrivania** (scelta del proprietario),
  a destra della tastiera: due tasti arancioni con la freccia. Davanti alla scrivania «◀ Gira a sinistra · CAM
  Lunapark» o «Gira a destra ▶» (E): il tasto si schiaccia e la telecamera gira di 10°, fino a 40° per parte.
- **Monitor della scrivania: schermate da regia:** pianta della Lobby coi puntini delle persone e **le porte segnate**
  (Zona Operativa, Lunapark, porta segreta: verde chiusa, rossa aperta), elenco di chi c'è e in che stanza, porte
  aperte o chiuse, ora e data.
- **Sensori delle porte:** niente oggetti da vedere sulle porte (provati e tolti, scelta del proprietario): basta la
  segnalazione sulla pianta e sullo schermo delle porte.

## Come funziona

- La porta, larga 1,2 m e alta quanto la stanza, è al centro x -16,3 sul muro z 6,15. Si apre arretrando di 40 cm
  dentro la stanza e scorrendo verso est contro il muro (lì non va niente).
- Gli altri lo sanno dalla posa: `sd` = numero dei cambi × 2 + 1 se aperta (`worker.js` la lascia passare, a piedi e
  seduti). Vince l'ultimo cambio visto; chi arriva dopo la vede aperta se lo è.
- Stanza: 8,25 × 6,7 m (x da -18,85 a -10,6, z da 6,3 a 13), alta come le altre. Muri, pavimento, soffitto, luci e
  porta li fa il codice; mobili e monitor il modello (origine al centro della stanza).
- Le telecamere riprendono la scena vera, una per fotogramma (512 × 288), **solo quando sei dentro**; per ogni ripresa
  si accendono le luci di quella stanza. Le scritte (nome della telecamera, ora, puntino rosso) e le schermate da regia
  si ridisegnano una volta al secondo.
- Si siede sulla poltrona come sulle sedie della sala tavoli. Scrivania e parete dei monitor non si attraversano.
- Nella barra in alto la stanza si chiama «Sala sicurezza».

## Da fare una volta sola

In Cloudflare, su **tutti e due i Worker** (`binottoland-motore` e `binottoland-motore-staging`): Settings →
Variables and Secrets → aggiungi il secret **`SECURITY_ADMIN_ID`** con il proprio id Telegram (un numero). Senza il
secret il tasto non compare a nessuno.

## Prova locale

`public/_prova-sicurezza.html` (solo locale, fuori da git): la Lobby 3D come admin davanti alla porta segreta;
con `?ospite` come un altro giocatore (il tasto non c'è).
