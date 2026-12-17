# Portale e scivolo (17 dicembre 2026)

Idea del proprietario: ogni tanto nella Lobby 3D si apre un portale, la curiosità spinge a entrarci e chi entra cade
in uno scivolo chiuso e colorato (tubo da parco acquatico), con la sensazione di essere intrappolato.

## Scelte del proprietario (17 dicembre 2026)

- Il portale appare **ogni 3-10 minuti** (a caso) in un **punto a caso** della Lobby, **sul pavimento o su un muro**.
- **Lo vedono tutti, ma entra uno solo**: il primo che ci entra lo chiude dietro di sé.
- Chi entra **cade a picco** e poi fa **curve e giri** dentro il tubo; il personaggio **si può muovere** (a destra e a
  sinistra sulle pareti del tubo).
- Velocità: la discesa doveva durare 20-30 secondi; dopo il primo video più veloce del 50%, poi il triplo, poi
  scelta col cursore su staging ×3,25 (circa 7,4 secondi), poi col pupazzo vero nel tunnel «aumentiamo un po'»:
  **×4, circa 6 secondi** (`VELOCITA` in `scivolo-percorso.js`; il cursore non c'è più e il valore salvato sui
  telefoni si cancella da solo).
- **Il pupazzo vero cade davvero** (richieste del proprietario, 17 dicembre 2026 sera: «si doveva vedere il pupazzo
  cadere e potersi muovere dentro», «il pupazzo rimane con la realtà della Lobby, dentro il tunnel può muoversi,
  tranne la visuale bloccata dall'alto con un po' di senso di movimento»): sprofonda nel portale, cade nel pozzo e
  nel tunnel cammina e si gira coi comandi di sempre mentre lo scivolo lo trascina. Per starci in piedi il tunnel è
  largo **2,8 m** (in Blender il tubo era da 1,1 m). Vista ferma dall'alto e da dietro, con un po' di movimento.
- **Suoni** (richiesta del proprietario: «metti un suono carino»): risucchio entrando, fruscio della scivolata con un
  colpetto a ogni giunto, «pop» e rimbalzo all'uscita (`scivolo-suoni.js`, fatti con Web Audio).
- Alla fine **sbuca da un altro portale in un punto a caso della Lobby**.
- **Niente premi né costi**: è solo uno scherzo.
- **Nessun nome e nessun avviso**: il portale appare in silenzio, chi lo trova lo trova.

## Aspetto

- **Tubo colorato**: plastica lucida a pezzi da 2 m rosso, giallo, blu, verde (come gli scivoli dei parchi acquatici),
  con le flange tra un pezzo e l'altro; 1,1 m di diametro.
- **Portale a colori**: disco con una spirale rosso, giallo, verde, blu che gira, buio al centro, bordo bianco che
  brilla. All'entrata (sul pavimento o su un muro) e all'uscita; da dentro il tubo si vede arrivare quello d'uscita.

Scelti in Blender tra tre proposte (scartati: tubo blu traslucido con la striscia bianca a spirale, tubo arancio e
giallo con un pezzo trasparente ogni tre; portali oro e viola).

## Il percorso

Lo stesso in Blender (`blender/portale-scivolo.blend`, rifatto da `blender/portale_scivolo_build.py`) e nel gioco
(`public/lobby3d/scivolo-percorso.js`, numeri uguali):

1. **Caduta a picco** di 11 m dal portale (cima a 46 m).
2. **Curva morbida** (raggio 7 m, richiesta del proprietario) dal verticale alla pendenza della spirale, già nella
   direzione in cui la spirale parte.
3. **Spirale** di tre giri e mezzo, raggio 3 m, pendenza 14°, quasi 5 m tra un giro e l'altro.
4. **Curve a S** in discesa.
5. **Rettilineo d'uscita** di 14 m, lungo quanto la caduta (richiesta del proprietario).

Tubo lungo circa 136 m; non si tocca da nessuna parte (almeno 4,6 m tra due tratti). Fisica: gravità sulla pendenza,
attrito 0,15 g, aria 0,04 v², tempo che scorre 4,5 volte più svelto (`VELOCITA`). Si guarda dal fondo del tubo (30 cm
sopra la plastica); nelle curve si sale sulla parete di fuori. La telecamera «Discesa» del `.blend` mostra la discesa
a 1,5 (prima della seconda scelta).

## Come funziona nel gioco

- **Quando e dove** (`public/portale-orario.js`): il tempo è diviso in turni di 6,5 minuti; in ogni turno il portale
  si apre una volta, dopo 0-3,5 minuti dall'inizio (così tra due aperture passano 3-10 minuti), e resta aperto un
  minuto se nessuno ci entra (scelta di Claude). Sul muro 4 volte su 10. Lo calcola ogni telefono dall'ora: tutti lo
  vedono nello stesso posto, senza timer sul server.
- **Posti** (`public/lobby3d/scivolo-posti.js`): 64 sul pavimento (atrio, sala giochi, sala biliardo) e 22 sui muri
  (sala giochi, sala biliardo, sala tavoli), lontani da mobili, porte e punti d'azione; muri pieni. Niente cinema
  (pavimento in pendenza) né sala poker. Trovati con `lobby.portale.cercaPosti()` nell'anteprima: **da rifare se si
  spostano i mobili** e incollare nel file.
- **Chi entra** (`server/club/club-portale.js`): sul pavimento si entra passando al centro, sul muro andandoci contro.
  Il telefono chiede al server; il server controlla che il portale di quel turno sia aperto (30 s di margine per gli
  orologi) e che nessuno l'abbia già preso: a chi entra «tuo», agli altri nel club che si è chiuso. L'ultimo preso
  viaggia anche nel pacchetto della Lobby (`portale`), per chi arriva dopo.
- **La discesa** (`public/lobby3d/scivolo.js`): risucchio verso il centro del portale con lo schermo che diventa nero,
  poi il tubo, che sta 400 m sotto la Lobby su un livello suo della telecamera (livello 4: la Lobby intanto non si
  disegna), con le sue luci; si costruisce la prima volta che serve. Entrando, il tuo personaggio sprofonda nel
  portale (o entra nel muro) con le braccia in alto e la vista che va sopra il buco; poi un lampo nero e il tuo stesso
  personaggio (portato sul livello 4, rimesso com'era all'uscita) cade nel pozzo e scivola nel tunnel in piedi, coi
  piedi sulla parete dove lo spinge lo scivolo (in curva sale su quella di fuori). Comandi di sempre (WASD, frecce,
  joystick): avanti e indietro camminano lungo lo scivolo (±2,4 m/s), destra e sinistra di lato sulla parete; si gira
  verso dove cammina, con la sua camminata; fermo sta a braccia larghe come sul surf. La telecamera è ferma: 2,4 m
  sopra i piedi (vicino al soffitto) e 2,6 m dietro, nel pozzo guarda giù dall'alto; segue con un po' di ritardo, si
  allarga con la velocità e trema un poco. Gli altri non ti vedono (posa «scivolo»). In fondo il vortice d'uscita;
  si esce da un altro posto a caso (sul muro davanti al muro, sul pavimento dal centro) con una piccola spinta, e il
  portale d'uscita (solo tuo) si richiude dopo 2 s.
- **Prove**: `tests/scivolo.test.mjs` (orario, percorso, posti, server). Nell'anteprima
  `/_prova-lobby.html?portale` (server finto che dice subito «tuo»); dalla console `lobby.portale.forza(n)` apre un
  portale sul pavimento, `lobby.portale.forza(n, true)` sul muro; `lobby.portale.corsa` dice a che punto è la discesa.
  Nell'app vera (console dei DevTools, non la riga di comando col tasto `) è
  `document.querySelector('.l3d').lobby3d.portale.forza(0)`: il portale di prova si vede solo sul proprio telefono e
  lo scivolo parte senza chiedere al server (che non lo conosce e lo chiuderebbe: visto dal proprietario su staging).
  `forza()` senza numeri lo apre 1,8 m davanti a dove guardi.
  Senza `?portale` il portale non si apre mai, così l'impronta della Lobby non cambia.

## Da guardare

- Sul telefono: la discesa così veloce (5,5 s) fa girare la testa? Il joystick per spostarsi sulle pareti.
- Due telefoni: il portale nello stesso posto per tutti, e si chiude per l'altro quando il primo entra.
