// Binotto GT, movimento regolare (docs/binotto-gt.md, «Movimento regolare»). Solo conti, niente three.js: si prova in
// node. La fisica va a passi fissi di 1/240 di secondo e lo schermo quasi mai: a 144 Hz ne capitavano uno o due per
// fotogramma e il mondo avanzava a passi diseguali. Qui: dove si disegna l'auto tra un passo e l'altro, e quando si disegna.

const CHIAVI = ['x', 'z', 'h', 'pitch', 'roll'];
const LONTANO = 1.5; // metri: di più in un passo solo non si fa, l'auto è stata spostata (rimessa in pista, griglia)

// Prima di ogni passo: segna(auto). Per disegnare: sposta(auto, quanto) mette l'auto tra gli ultimi due passi (quanto = parte
// del passo dopo già trascorsa, 0-1); rimetti(auto) le ridà i valori veri, che servono alla fisica e alla rete
export function creaMezzo() {
  let chi = null;
  const prima = {},
    vera = {};
  return {
    segna(auto) {
      chi = auto;
      for (const k of CHIAVI) prima[k] = auto[k];
    },
    sposta(auto, quanto) {
      for (const k of CHIAVI) vera[k] = auto[k];
      if (chi !== auto || Math.hypot(auto.x - prima.x, auto.z - prima.z) > LONTANO) return;
      for (const k of CHIAVI) auto[k] = prima[k] + (auto[k] - prima[k]) * quanto;
    },
    rimetti(auto) {
      for (const k of CHIAVI) auto[k] = vera[k];
    }
  };
}

// Tetto ai fotogrammi, come nella Lobby 3D (lobby3d/grafica.js, toccaDisegnare): sempre un numero intero di giri dello
// schermo, quindi a passi uguali. 144 Hz → 72 al secondo, 120 → 60, 90 → 90, 60 → 60
export function creaRitmo(tetto = 1000 / 60) {
  let prima = 0,
    giro = 1000 / 60,
    disegnato = 0;
  return ora => {
    if (ora <= prima) return false;
    const passato = Math.min(ora - prima, 50);
    if (prima && passato > 3) giro += (passato - giro) * (passato < giro ? 0.3 : 0.01);
    prima = ora;
    const ogni = Math.max(1, Math.floor(tetto / giro + 0.05));
    if (ora - disegnato < ogni * giro - giro / 2) return false;
    disegnato = ora;
    return true;
  };
}

// Riposo (docs/binotto-gt.md, «Menu e pausa a riposo»): col menu davanti e la scena ferma non serve ridisegnare sempre. Si
// disegna 30 volte al secondo finché si tocca qualcosa, poi 4 (quello che finisce di caricarsi si vede lo stesso). Se nella
// scena qualcosa si muove da sé (vivo: gli altri in pista, una ruota panoramica) restano 30
const SVEGLIO = 1500, // millisecondi dopo l'ultimo tocco
  TRENTA = 26, // tra un disegno e l'altro: a 60 Hz un giro sì e uno no, a 72 uguale
  QUATTRO = 240;
export function creaRiposo() {
  let toccato = -1e9,
    disegnato = -1e9,
    ultimo = 0,
    saltato = false,
    subito = false;
  return {
    tocca: ora => void (toccato = ora),
    // la tela è stata svuotata (misura nuova): il prossimo giro disegna comunque
    rifai: () => void (subito = true),
    // si disegna adesso?
    disegna(ora, riposa, vivo) {
      const ogni = !riposa ? 0 : vivo || ora - toccato < SVEGLIO ? TRENTA : QUATTRO;
      if (!subito && ora - disegnato < ogni) {
        ultimo = ora;
        saltato = true;
        return false;
      }
      disegnato = ora;
      subito = false;
      return true;
    },
    // da quando contare il tempo passato: riprendendo a giocare i disegni saltati in pausa non sono tempo di corsa
    daQuando(prima, riposa) {
      const da = saltato && !riposa ? ultimo : prima;
      saltato = false;
      return da;
    }
  };
}

// Nitidezza che si abbassa da sola (docs/binotto-gt.md, «Nitidezza automatica»; sì del proprietario, 30 dicembre 2026). La
// regola è quella della Lobby 3D (lobby3d/grafica.js, adattaRisoluzione): ogni 2 secondi si guarda quanto ci mettono i
// fotogrammi; se il computer non tiene i 60 al secondo si disegnano meno punti, un decimo alla volta, mai sotto 0,75; se
// scendere non serve si torna com'era. In più rispetto alla Lobby:
// - prima di dire che non serve si scende fino a tre decimi: a 60 Hz un fotogramma dura 16,7 o 33,3 ms, e col primo decimo può
//   non cambiare ancora niente;
// - se risalendo si torna a faticare, o se scendere non è servito, prima di riprovare si aspetta ogni volta il doppio: se no
//   l'immagine andrebbe su e giù per tutto il giro
const SCALA_MIN = 0.6,
  DECIMO = 0.1,
  FINESTRA = 2000,
  BUONE = 3, // finestre buone di fila per risalire
  BUONE_MAX = 144, // quasi cinque minuti
  TENTATIVI = 3, // decimi prima di dire che scendere non serve
  INUTILE = 30000, // e quanto si aspetta poi prima di riprovare
  INUTILE_MAX = 240000;
export function creaNitidezza(obiettivo = 1000 / 60) {
  let massimo = 1,
    scala = 1,
    somma = 0,
    conti = 0,
    inizio = 0,
    buone = 0,
    volute = BUONE,
    salita = false, // l'ultimo cambio è stato una risalita
    fermoFino = 0,
    prova = null, // dopo una discesa: { scala, media } di prima e quanti decimi si è scesi
    attesa = INUTILE,
    inutileFino = 0;
  const punti = s => Math.max(Math.min(0.75, massimo), massimo * s);
  return {
    // i punti da disegnare adesso per ogni punto della pagina
    get punti() {
      return punti(scala);
    },
    // il tetto del dettaglio scelto: se cambia si riparte da lì
    tetto(m) {
      if (m === massimo) return;
      massimo = m;
      scala = 1;
      somma = conti = inizio = buone = inutileFino = 0;
      volute = BUONE;
      attesa = INUTILE;
      salita = false;
      prova = null;
    },
    // dt: millisecondi tra gli ultimi due disegni, solo mentre si corre. true se i punti sono cambiati
    guarda(dt, ora) {
      if (!(dt > 0) || dt > 250 || ora < fermoFino) return false; // i blocchi (pista nuova, app nascosta) non contano
      if (!inizio) inizio = ora;
      somma += dt;
      conti++;
      if (ora - inizio < FINESTRA) return false;
      const media = somma / conti,
        p = prova,
        giu = Math.max(SCALA_MIN, scala - DECIMO),
        siScende = punti(giu) < punti(scala) - 0.001,
        servita = !p || media <= p.media * 0.92;
      let nuova = scala;
      somma = conti = 0;
      inizio = ora;
      prova = null;
      if (!servita && p.decimi < TENTATIVI && siScende) {
        nuova = giu;
        prova = { ...p, decimi: p.decimi + 1 };
      } else if (!servita) {
        nuova = p.scala; // scendere non è servito: il limite non è la scheda video
        inutileFino = ora + attesa;
        attesa = Math.min(INUTILE_MAX, attesa * 2);
        buone = 0;
      } else if (media > obiettivo * 1.25) {
        if (ora >= inutileFino && siScende) {
          nuova = giu;
          prova = { scala, media, decimi: 1 };
          if (salita) volute = Math.min(BUONE_MAX, volute * 2);
        }
        buone = 0;
      } else if (media < obiettivo * 1.08 && scala < 1) {
        if (++buone >= volute) {
          nuova = Math.min(1, scala + DECIMO);
          buone = 0;
        }
      } else buone = 0;
      if (nuova === scala) return false;
      const prima = punti(scala);
      salita = nuova > scala && !p;
      scala = nuova;
      fermoFino = ora + 1500; // rifare le immagini intermedie blocca un attimo: non conta
      inizio = 0;
      return punti(scala) !== prima;
    }
  };
}
