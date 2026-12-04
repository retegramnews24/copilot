# Struttura del codice

Questa guida descrive dove intervenire quando lavoriamo su una singola funzione di Binottoland e come continuare a separare il progetto senza cambiare il comportamento delle parti non coinvolte.

## Struttura presente

```text
worker.js                  ingresso Worker, routing API e Durable Object
auth.js                    accesso: firma Telegram, sessioni, appartenenza al gruppo
api.js                     rotte /api e numero di versione
server/
  core/                    pezzi comuni del server, limiti dei collegamenti, backup, bot Telegram
  lobby/                   Lobby (presenze, chat, avvisi), classifiche, avvisi «tocca a te»
  club/                    club 3D: portafoglio e gettoni, sgabelli, macchinette, flipper, balilla
  cinema/                  server e integrazioni del Cinema
  radio/                   catalogo e metadati della radio
  blackboard/              backend della Lavagna
  games/                   giochi online (Pong, F1, biliardo, golf, Moto Trial, Zona e i suoi bot); stanza-a-turni.js
                           è la base delle partite a turni (F1, Biliardo, Golf), sala-dal-vivo.js quella delle sale
                           con i collegamenti aperti (Moto Trial, Pong): un gioco online nuovo parte da lì
    board/                 regole, motori e computer dei giochi da tavolo
simulator/                 server di Binotto Simulator
public/
  app.js                   Lobby classica e collegamenti fra le funzioni
  sessione.js, club-3d.js  accesso e richieste al server; avvio della Lobby 3D
  *-link.js, gioco-link.js collegamenti ai giochi nel loro iframe; gioco-link.js è la base comune (riquadro, Telegram,
                           aggiornamento delle partite a turni): un gioco nuovo nel suo iframe parte da lì
  suoni-brevi.js           suono breve sintetizzato comune (blip)
  lobby3d/                 Lobby 3D (sale, cabinati, gatta, slot...)
  personaggio/             personaggio, gettoniera e suoni delle monete: li usano Lobby 3D e Lunapark
  lunapark/                Lunapark
  cinema/                  interfaccia Cinema, catalogo e condivisione schermo
  blackboard/              lavagna
  arcade/                  giochi arcade
  gara/, biliardo/, golf/, moto-trial/, ruggine/, zona/, giulio/, simulator/   un gioco per cartella
tests/                     verifiche dei moduli e dei runtime
scripts/                   rilascio, timbri ?v=, backup, spostamento dei file (sposta.mjs)
```

Le cartelle sotto `public/` sono il confine per l’interfaccia di ciascun gioco; il server sta in `server/`. I file
usati sia dal telefono sia dal server (per esempio `public/messages.js`, `public/coin-games.js`, `public/slot-rules.js`)
restano in `public/` e il server li importa da lì. Per spostare file si usa `scripts/sposta.mjs` con la tabella
`scripts/spostamenti.json` (`docs/pulizia-codice.md`): riscrive gli import e lascia invariati endpoint e stato
salvato.

## Regole per le modifiche

- Per un gioco, partire dalla sua cartella `public/<gioco>/` e dal relativo modulo server o regole.
- Per il Cinema, mantenere separati interfaccia (`public/cinema/`), coordinamento del Worker (`worker.js`) e moduli server in `server/cinema/`.
- Lasciare a `worker.js` il ruolo di ingresso e instradamento; non accorpare lì logica di interfaccia o regole di gioco.
- Ogni controllo su chi può entrare (firma `initData`, sessione, membri del gruppo `TELEGRAM_ALLOWED_GROUP_ID`) sta in `auth.js`. Un modulo di gioco non deve definire o duplicare questi controlli: riceve l’utente già verificato nell’header `X-Checkmate-User`.
- Modificare i file condivisi solo quando la funzione li richiede davvero. La lobby in `public/app.js` deve contenere solo i collegamenti necessari fra lobby e moduli.
- Quando una funzione ha più responsabilità, estrarla in un modulo dedicato vicino alla funzione che la usa, evitando una riscrittura generale.
- Ogni riorganizzazione dei moduli deve essere un cambiamento separato dal lavoro funzionale: prima si spostano i file e si aggiornano gli import, poi si modifica il comportamento.
- Il codice va scritto leggibile, una istruzione per riga, non compattato su righe lunghe. `auth.js`, `simulator/` e `public/simulator/` sono formattati con Prettier (`.prettierrc.json`): dopo una modifica eseguire `npm run format:simulator`, e `npm run format:check` deve passare. `public/simulator/geometry.js` contiene solo coordinate dei circuiti ed è escluso. Gli altri moduli si formattano allo stesso modo quando vengono toccati, in un commit separato.

## Prossimi passi

Il piano per dividere i file grandi (`worker.js`, `public/lobby3d/lobby3d.js`, `public/app.js`, la scena di F1, il
Simulator) sta in `docs/pulizia-codice.md`: una tappa alla volta, prima si sposta e poi si cambia.

## Cinema: confine fra le sorgenti

- **Guarda insieme** apre link HTTPS a stream o YouTube.
- **Condividi finestra** usa il modulo WebRTC del Cinema.
- **Invia al Cinema** riceve video, immagini e audio inviati o inoltrati al bot Telegram.
- La riproduzione dei media della coda Telegram rimane nel Cinema anche se viene rimossa una funzione di upload diretto dal dispositivo.

Le sorgenti hanno percorsi distinti. Una modifica a una sorgente non deve rimuovere o cambiare le altre.
