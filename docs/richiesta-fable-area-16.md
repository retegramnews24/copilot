# Area 16: messaggio per Fable (30 dicembre 2026)

Ottimizzazione totale di Binottoland Playground, chiesta dal proprietario. Il testo qui sotto si incolla a Fable; la risposta
va incollata dal proprietario in una chat nuova di Claude Code, che la controlla nel codice e fa i giri di lavoro.

---

Ciao Fable. Parla sempre in italiano, con parole semplici. Ti chiedo un'analisi **in sola lettura**: non modificare file, non fare commit né push.

**Progetto:** Binottoland Playground, Mini App di Telegram del nostro circolo: Lobby 3D (three.js), giochi da tavolo, arcade, corse 3D, cinema, radio e jukebox. Gira su Cloudflare Workers con Durable Objects. Repo: `retegramnews24/copilot`, ramo **`staging`** (versione 1.1.37 più le ultime modifiche a Binotto GT). Scrivi in testa alla risposta il commit che hai letto. Se non riesci ad aprire il repo, dimmelo subito e fermati: non andare a memoria.

**Leggi prima:** `CLAUDE.md`, `docs/stato.md`, `docs/prestazioni.md`, `docs/analisi-fable.md` (le tue aree 1-13 e 15), `docs/pulizia-codice.md` (area 14), `docs/architecture/README.md`, e in `docs/binotto-gt.md` le parti «Movimento regolare», «Asfalto» e «Cruscotto vivo».

**Obiettivo:** rendere tutto il più leggero, veloce e fluido possibile **senza cambiare come si vede e come si gioca**. Dove un guadagno costa qualcosa che si vede, dillo chiaramente: decido io.

**Cosa guardare:**
1. **Avvio e scaricamento:** quanto pesa la prima apertura, cosa si scarica senza che serva, ordine di caricamento, precarico, file doppi o troppo grandi, cache e timbri `?v=`.
2. **Lobby 3D:** disegni, triangoli, luci, ombre, trasparenze, materiali, stanze che non si vedono, lavoro fatto a ogni fotogramma.
3. **Binotto GT**, il più pesante adesso: asfalto (sei letture di immagini per punto), sfocatura, riflessi, specchietto, ombre, GT nuova da circa 150.000 triangoli, corse in 8. Il proprietario gioca su un **portatile**, dove dall'abitacolo scattava un po'. Valuta anche una nitidezza che si abbassa da sola quando il computer fatica.
4. **Gli altri giochi**, uno per uno: Rally, Sbinno Kart, Golf, Moto Trial, Zona Operativa, Ruggine 89, Biliardo, bowling, freccette, ping pong, balilla, air hockey, Lunapark, Risiko, giochi da tavolo, arcade, Simulator.
5. **Telefono:** memoria, calore, batteria, blocchi dentro Telegram su Android e iPhone, pagina in secondo piano.
6. **Memoria e perdite:** cosa resta occupato uscendo da un gioco, da una sala, da una pista o da un'auto; ascoltatori, timer, texture, suoni.
7. **Server e costi Cloudflare:** messaggi al secondo, scritture nello storage, risvegli e sonno dei Durable Objects, allarmi, dati mandati a tutti quando basterebbe a uno, limiti del piano.
8. **Rete lenta:** frequenza e peso dei messaggi, riconnessioni, anticipo.
9. **Codice:** cose ripetute o morte che rallentano o rendono rischiose le modifiche.
10. **Prove e pubblicazione:** quanto durano, cosa non coprono, cosa si può fare insieme.
11. **Regressioni:** cosa si è appesantito dopo le tue aree e dopo le misure di `docs/prestazioni.md`.

**Regole:**
- Ogni punto va controllato nel codice di adesso. Segna **[V]** se l'hai verificato leggendo o misurando, **[S]** se è un sospetto da provare.
- Non inventare numeri: se non hai misurato scrivi «da misurare» e spiega come si misura.
- Non riproporre cose già fatte, già bocciate o già decise nei documenti. Se pensi che una decisione vada rivista, mettila a parte col perché.
- Non toccare senza dirlo: regole dei giochi, gettoni e premi, record, guida e fisica approvate, grafica approvata.
- Di' anche cosa non hai letto o hai letto solo in parte.

**Formato della risposta** (la incollo a Claude Code, che farà il lavoro):
1. **I 10 punti più importanti**, in ordine di guadagno.
2. **Tutti i punti**, al massimo 40, ognuno così: numero (16.1, 16.2…), titolo, [V] o [S], dove (file e funzione), cosa succede oggi, cosa fare, guadagno atteso, rischio (basso, medio, alto), fatica (piccola, media, grande), se si vede qualcosa di diverso, come provarlo.
3. **Giri di lavoro:** raggruppa i punti in 4-6 giri, ognuno da fare in una sessione; prima quelli con tanto guadagno e poco rischio.
4. **Domande per me:** solo scelte vere, con le opzioni e il tuo consiglio.
5. **Cose fatte bene** da non toccare, in breve.
