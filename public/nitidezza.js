// Nitidezza che si abbassa da sola, comune a Binotto GT (docs/binotto-gt.md, «Nitidezza automatica») e alla Lobby 3D
// (lobby3d/grafica.js; prima due regole quasi uguali, unite il 30 dicembre 2026). Solo conti: si prova in node.
// Ogni 2 secondi si guarda quanto ci mettono i fotogrammi; se il ritmo voluto non si tiene si disegnano meno punti, un decimo
// alla volta, mai sotto 0,75; se scendere non serve si torna com'era.
// - Prima di dire che non serve si scende fino a tre decimi: a 60 Hz un fotogramma dura 16,7 o 33,3 ms, e col primo decimo può
//   non cambiare ancora niente.
// - Se risalendo si torna a faticare, o se scendere non è servito, prima di riprovare si aspetta ogni volta il doppio: se no
//   l'immagine andrebbe su e giù di continuo.
// - Se scendere non è servito due volte di fila ci si ferma lì (un telefono in risparmio energia resta a 30 qualunque cosa si
//   disegni). Si riprova solo se le cose cambiano: i fotogrammi si allungano ancora, o nel frattempo il ritmo si era tenuto.
const SCALA_MIN = 0.6,
  DECIMO = 0.1,
  FINESTRA = 2000,
  BUONE = 3, // finestre buone di fila per risalire
  BUONE_MAX = 144, // quasi cinque minuti
  TENTATIVI = 3, // decimi prima di dire che scendere non serve
  INUTILE = 30000, // e quanto si aspetta poi prima di riprovare
  INUTILE_MAX = 240000,
  INUTILI = 2, // prove andate a vuoto prima di smettere
  PEGGIO = 1.15; // di quanto devono allungarsi i fotogrammi per riprovare lo stesso
export function creaNitidezza() {
  let massimo = 1,
    voluto = 0,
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
    inutileFino = 0,
    inutili = 0, // prove andate a vuoto di fila, a che ritmo voluto e con che media
    aVuoto = { obiettivo: 0, media: 0 };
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
      inutili = 0;
      salita = false;
      prova = null;
    },
    // dt: millisecondi tra gli ultimi due disegni; obiettivo: quanti se ne vogliono. true se i punti sono cambiati
    guarda(dt, ora, obiettivo = 1000 / 60) {
      if (obiettivo !== voluto) {
        // ritmo nuovo (la Lobby da ferma va a 30): i tempi di prima non si confrontano con questi
        voluto = obiettivo;
        somma = conti = inizio = 0;
        prova = null;
      }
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
        inutili++;
        aVuoto = { obiettivo, media: p.media };
        buone = 0;
      } else if (media > obiettivo * 1.25) {
        const cambiato = inutili < INUTILI || obiettivo !== aVuoto.obiettivo || media > aVuoto.media * PEGGIO;
        if (ora >= inutileFino && siScende && cambiato) {
          nuova = giu;
          prova = { scala, media, decimi: 1 };
          if (salita) volute = Math.min(BUONE_MAX, volute * 2);
        }
        buone = 0;
      } else if (media < obiettivo * 1.08) {
        if (obiettivo === aVuoto.obiettivo) inutili = 0;
        if (scala < 1 && ++buone >= volute) {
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
