# Sala della sicurezza (Lobby 3D)

Stanza segreta della Lobby 3D, dietro la parete sud della sala giochi. Codice in `public/lobby3d/security-room.js`
(collegato da `lobby3d.js`).

## Scelte del proprietario (29 novembre 2026)

- **Dove:** sulla parete sinistra della sala giochi entrando dall'atrio (la parete sud), **dopo il muretto di Binotto
  Simulator**, verso l'angolo. La stanza sta dietro il muro, accanto al cinema.
- **Porta invisibile:** da fuori è un pezzo di muro uguale al resto (stesso murale, neon e zoccolo).
- **Solo l'admin** vede il tasto **«Apri porta segreta»**: a nessun altro compare. L'app lo riconosce dal **segreto
  `SECURITY_ADMIN_ID` del Worker** (l'id Telegram, non il nome: il repo è pubblico). Il server lo dice solo a lui nella
  risposta della sessione (`security: true`, `auth.js`); non entra nel gettone di sessione e non arriva agli altri.
- **Aperta, gli altri la vedono e possono entrare.** Da dentro chiunque la chiude (o la riapre per uscire), col
  pulsante sul muro accanto alla porta (rosso chiusa, verde aperta).
- **Stanza vuota** (scelta del proprietario, dopo una prima versione): per ora solo stanza e porta. La prima versione
  aveva poltrona, scrivania curva con 4 schermate da regia, 8 monitor a muro con le telecamere della Lobby e una
  pulsantiera per girare la telecamera del Lunapark: tutto tolto, codice e modello compresi (si ritrova nella storia
  dei commit, «Sala della sicurezza: stanza segreta nella sala giochi»).

## Dall'8 dicembre 2026: è la sala poker

La stanza è arredata come **sala poker** (tutto in `docs/poker.md`, codice in `public/lobby3d/sala-poker.js`) e nella
barra in alto si chiama «Sala poker». Cambiano anche porta e pulsante:

- da dentro, a porta chiusa, boiserie e cornici continuano sulla porta (pezzo `porta_boiserie` del modello, attaccato
  alla lastra): non si vede né da fuori né da dentro;
- la porta è larga 1 m a x **-18,2** (prima -16,3, larga 1,2 m), nell'angolo dietro la roulette della sala giochi:
  ci si arriva passando tra la roulette e il muro ovest, e dentro camino e TV stanno al centro del muro (scelta del
  proprietario, 8 dicembre 2026);
- aperta, la lastra arretra di 40 cm e **scorre verso est** (a ovest della porta, dentro, c'è il caminetto);
- il pannellino col tasto rosso e verde non c'è più: da dentro la porta si apre e si chiude **davanti alla porta**
  (tasto «Apri la porta») o dal **tablet** sul mobiletto nell'angolo;
- pavimento, soffitto e luci della stanza vuota restano solo di riserva finché non arriva il modello della sala;
- **da fuori il tasto «Apri porta segreta» lo vedono l'amministratore e chi ha almeno 150 BTN nel saldo** (scelta del
  proprietario, 8 dicembre 2026; prima solo l'amministratore): anche il server accetta l'apertura da fuori solo da loro.

Le righe qui sotto raccontano la stanza com'era prima.

## Come funziona

- La porta, larga 1,2 m e alta quanto la stanza, è al centro x -16,3 sul muro z 6,15. Si apre arretrando di 40 cm
  dentro la stanza e scorrendo verso est contro il muro (lì non va niente).
- Lo stato è uno solo, sul server, come la radio del bancone (analisi Fable, area 12, M8): il telefono manda
  `{type: 'secret-door', open}` e il server lo accetta solo dall'admin (segreto `SECURITY_ADMIN_ID`) o da chi è dentro
  la stanza (la sua ultima posa), al massimo un cambio al secondo; tutti lo ricevono con l'elenco della Lobby
  (`secretDoor`). Prima ognuno teneva il suo stato nella posa (`sd`) e un non-admin poteva aprirla a mano.
- Stanza: 8,25 × 6,7 m (x da -18,85 a -10,6, z da 6,3 a 13), alta come le altre, pareti scure e due luci fredde.
- Nella barra in alto la stanza si chiama «Sala sicurezza».

## Da fare una volta sola

In Cloudflare, su **tutti e due i Worker** (`binottoland-motore` e `binottoland-motore-staging`): Settings →
Variables and Secrets → aggiungi il secret **`SECURITY_ADMIN_ID`** con il proprio id Telegram (un numero). Senza il
secret il tasto non compare a nessuno.

## Prova locale

`public/_prova-sicurezza.html` (solo locale, fuori da git): la Lobby 3D come admin davanti alla porta segreta;
con `?ospite` come un altro giocatore (il tasto non c'è).
