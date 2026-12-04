# Controlli a mano prima di ogni rilascio

La Lobby 3D e i giochi in diretta hanno poche prove automatiche: i 9 passi di GitHub vedono se una pagina non parte
(`test:pagine`), ma non se la 3D si blocca giocando o se un tasto non risponde. Questa lista si fa **su staging, prima di portare su main**: circa 10 minuti, con un
telefono e il computer (Telegram Desktop). Se qualcosa non va, non si porta su main.

Su Telegram Desktop gli errori si vedono con il tasto destro sulla mini app → «Ispeziona» (serve «Enable webview
inspecting» nelle impostazioni avanzate di Telegram). Nella Console non devono comparire righe rosse nuove.

## 1. Apertura (telefono e computer)

- [ ] La mini app si apre, lo splash parte e finisce, si entra senza «Accesso non valido».
- [ ] La versione in Impostazioni → Informazioni è quella nuova.
- [ ] Si apre la Lobby 3D: il personaggio si muove, la scena non è ferma (sul computer era successo per un errore
      della radio).

## 2. Camminare nella 3D

- [ ] Telefono: i due cerchi in basso muovono e girano; i tasti attorno al cerchio di destra (salto, colpo,
      parata, abbassarsi) rispondono.
- [ ] Computer: W A S D, mouse agganciato con un clic, Esc lo libera (compare «Esc libera il mouse»), V cambia
      vista.
- [ ] Si entra in ogni sala: atrio, Sala tavoli, sala giochi, sala biliardo, cinema. Luci accese, niente blocchi
      entrando.
- [ ] Nell'atrio la Lavagna è appesa al muro, mostra il disegno e avvicinandosi si apre. In sala giochi non ci
      sono cabinati con il nome in minuscolo (vuol dire che un gioco ha cambiato nome).
- [ ] Bacheca della 3D: «Entra» su un avviso chiude la 3D e mostra la partita.
- [ ] Il tasto «?» (e H sul computer) mostra i comandi giusti per quello che si sta facendo.
- [ ] Se c'è a portata di mano un portatile con schermo tattile: usato con mouse e tastiera mostra i comandi del
      computer.

## 3. Sedersi e sgabelli

- [ ] Divano e cinema: ci si siede e ci si alza.
- [ ] Sgabello: Prendi, Posa, sedersi, ↑ ↓ e 〰 da seduto. Sul telefono i tasti gialli sono in basso a sinistra
      sopra il joystick.

## 4. Giochi nella 3D

- [ ] Flipper Grand Prix e Binotto GT: si parte, flipper e leva rispondono (telefono: zona tratteggiata in basso
      al centro), si esce con ✕ o E.
- [ ] Calcio balilla **in due** (telefono + computer): ognuno muove la sua coppia, la pallina esce con Spazio o
      con un tocco al centro, il gol conta, la riga di stato in alto è giusta. Uno esce e rientra: riprende il posto.
- [ ] Pong sul monitor: si accende, la racchetta si muove, si spegne.
- [ ] Volumi: il cinema dentro la sala; radio, balilla e flipper solo quando ci sei dentro (scegliendo la radio,
  giocando al balilla o al flipper), non passandoci vicino; cambiano davvero il volume.

## 5. Pagine e giochi fuori dalla 3D

- [ ] «Lobby classica» riporta alla pagina normale; Tab non finisce su tasti nascosti con la 3D aperta.
- [ ] Un gioco da tavolo (per esempio Forza 4 contro l'IA): si crea, si muove, «Non tocca a te» se si prova fuori
      turno.
- [ ] Un gioco arcade e la Lavagna si aprono e si torna alla Lobby.
- [ ] Impostazioni: Aspetto, Personaggio e pallina (con i Comandi), Informazioni.
- [ ] Ruggine 89 dal telefono, una volta dalla pagina Giochi e una dal cabinato della 3D: si corre, gli avversari
      girano, «Esci» riporta indietro e la 3D **non** si riapre sotto il gioco (niente radio del club mentre si corre).
- [ ] F1 on paper! online **in due**: si crea la gara, l'altro entra dalla campanella, qualche giro di mosse,
      «Centra» porta sulla propria auto, poi uno abbandona: l'altro vede guidare il pilota automatico.

## 6. Rete

- [ ] Modalità aereo per qualche secondo con la 3D aperta: compare «Riconnessione…», poi sparisce da solo e la
      Lobby torna a muoversi.

## 7. Gettoni, premi, porte e Lunapark (analisi Fable, area 12)

- [ ] Lunapark: pagare una giostra e un chiosco, poi aspettare un minuto nel parco: il saldo resta sceso (prima
      tornava com'era).
- [ ] Lunapark: vincere a un gioco a premio (per esempio il pugno forte) e trovare i 5 gettoni nel vassoio della
      macchinetta del cambio.
- [ ] **In due** agli autoscontri: si parte insieme, spingere 3 o 4 macchinine libere e controllare che l'amico non ti
      perda; a fine giro il premio va a uno solo.
- [ ] **In due**: la porta del Lunapark (pulsante) e la porta segreta della sala sicurezza (se c'è il secret
      `SECURITY_ADMIN_ID`) si vedono aprire anche dall'amico; da fuori la porta del Lunapark si apre solo col pulsante.
- [ ] Un gioco a gettone dalla 3D (flipper, balilla o un cabinato): il saldo scende di uno solo.
- [ ] Slot: un giro, le vincite nel vassoio della slot, «Prendi» le mette nel saldo.

## 8. Correzioni dell'area 13 (verifica Fable dell'area 12)

- [ ] **In due** al balilla: il primo che si siede paga un gettone, l'amico che arriva dopo gioca gratis; a fine
      partita «di nuovo» costa un gettone solo a chi lo preme; senza gettoni compare INSERT COIN. Niente premi.
- [ ] Pugno forte vinto al primo colpo: i 5 gettoni arrivano nel vassoio della macchinetta del cambio.
- [ ] **In due** agli autoscontri: a fine giro il premio arriva davvero nel vassoio (a uno solo).
- [ ] **In due**: un amico si siede nella 3D mentre tu sei nella Lobby classica; apri la 3D e lo vedi seduto.

## 9. Proposte 13.5-13.13 (Pong, flipper, Zona, Moto Trial, parco)

- [ ] **In due** a Pong online: finita la partita, la rivincita col tasto di riavvio scala un gettone a testa; chi
      non ha gettoni vede INSERT COIN.
- [ ] Flipper con 0 gettoni dopo la prima partita: compare INSERT COIN.
- [ ] Zona: con 3 ingressi già pagati la gettoniera dice «Hai già 3 ingressi pagati» e il saldo non scende.
- [ ] **In due** nella 3D: i colori dei personaggi restano giusti mentre camminate; cambiando la maglia l'amico la
      vede cambiare.
- [ ] **In due** a Moto Trial: chiudere e riaprire la corsa a metà circuito, poi arrivare al traguardo: vale.
- [ ] Slot: due giri di fila velocissimi: il secondo dice «Aspetta un attimo e riprova».
