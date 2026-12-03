# Radio: catalogo e brano in onda

[← Binottoland](../README.md)

Il catalogo richiede fino a 200 risultati italiani e conserva gli URL HTTPS utilizzabili. I preferiti restano personali. Il brano viene mostrato come testo scorrevole sotto i controlli, solo quando disponibile. Le emittenti che non trasmettono metadati ICY, o li offrono solo con API proprie, non mostrano titolo e artista.

## Radio del bancone (Lobby 3D e Lunapark)

Scelte del proprietario (3 dicembre 2026):

- La radio del bancone è **una sola** per la Lobby 3D e il Lunapark: la stazione scelta al bancone.
- Si sente **uguale dappertutto**: in tutte le sale, nei corridoi e nel parco. Niente più volume che cala con la
  distanza (prima usciva da 16 casse agli angoli delle sale e allontanandosi non si sentiva). Le casse restano come
  arredo.
- **Al cinema no**: entrando dalla tenda la radio sfuma fino a zero e torna uscendo (`lobby3d.js`, `setClubGain`).
- **Un volume solo**, ricordato sul dispositivo (`club-radio-volume`, all'inizio 0,5; chi aveva già scelto un volume nel
  parco riparte da quello). Lo muovono il cursore «Radio» della Lobby 3D (compare mentre scegli la radio al bancone) e
  il cursore 📻 in basso a destra nel Lunapark.
- Nella Zona Operativa e nella Lobby classica la radio del bancone non suona, come prima.

Codice: `public/radio.js` (`binottolandClubRadio`: `sync`, `clubVolume`, `setClubVolume`, `setClubGain`),
`public/app.js` (`clubAudio`), `public/lobby3d/mixer.js`, `public/lunapark-ponte.js`.

## Catalogo e brano in onda

L'audio rimane diretto tra dispositivo e stazione. L'endpoint autenticato `/api/radio/now-playing?station=UUID` risolve la stazione attraverso Radio Browser e legge solo un breve campione ICY: massimo 10 secondi, 256 KiB e quattro blocchi. Non accetta URL arbitrari dal client; verifica gli indirizzi e i redirect. I risultati hanno una cache breve per isolate e le richieste simultanee alla stessa stazione condividono il probe. Il client aggiorna ogni minuto durante l'ascolto con app visibile; pausa e cambio stazione invalidano le risposte precedenti.
