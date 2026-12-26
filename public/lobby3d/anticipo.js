// Anticipo dei giochi al tavolo col server (air hockey e calcio balilla): il colpo si vede subito anche con la rete
// lenta. Il server resta l'unico a decidere; il telefono parte dall'ultimo stato arrivato e rifà da lì fino ad adesso
// i conti della stessa fisica, coi comandi mandati nel frattempo che il server non aveva ancora visto. Ogni comando ha un
// numero (n); il server rimanda l'ultimo arrivato (k) e da quanti ms ce l'ha (ka): da lì si sa a quale momento di
// questo orologio corrisponde ogni stato, senza misurare la rete a parte.
export const RIPETI = 0.25; // s: ogni quanto ripetere il comando a mano ferma, per misurare la rete
const MASSIMO = 0.35; // s: più in là non si indovina

export const adesso = () => performance.now() / 1000;

export function creaAnticipo() {
  let n = 0,
    scarto = null, // ora di qui (s) meno ora del server (s), allo stesso punto della partita
    anticipo = 0;
  const comandi = []; // { n, c: quando, ...dati }
  const locali = new Map(); // suono -> quando si è sentito qui
  return {
    comandi,
    manda(dati, ora = adesso()) {
      comandi.push({ n: ++n, c: ora, ...dati });
      if (comandi.length > 60) comandi.shift();
      return n;
    },
    // arrivato uno stato (t in ms del server): da che momento di qui bisogna ripartire
    arrivato({ t, k, ka }, ora = adesso()) {
      const c = k && comandi.find(x => x.n === k);
      if (c) {
        const s = c.c - (t - ka) / 1000;
        scarto = scarto == null || Math.abs(s - scarto) > 0.5 ? s : scarto + (s - scarto) * 0.12;
      }
      const da = scarto == null ? ora : Math.max(ora - MASSIMO, Math.min(ora, t / 1000 + scarto));
      anticipo += (ora - da - anticipo) * (anticipo ? 0.12 : 1);
      return da;
    },
    get anticipo() {
      return anticipo;
    },
    azzera() {
      comandi.length = 0;
      locali.clear();
      scarto = null;
      anticipo = 0;
    },
    // suoni: quello previsto qui si sente subito, e quando arriva lo stesso dal server non si ripete
    previsto(tipo, ora = adesso()) {
      if (ora - (locali.get(tipo) ?? -9) < 0.06) return false;
      locali.set(tipo, ora);
      return true;
    },
    giaSentito(tipo, ora = adesso()) {
      return ora - (locali.get(tipo) ?? -9) < anticipo + 0.12;
    }
  };
}
