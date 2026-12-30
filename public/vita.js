// La vita della Lobby 3D (docs/prestazioni.md, «Giro 6 dell'Area 16»): tutto quello che va tolto quando si spegne davvero
// (Zona e Lunapark) si annota qui. Prima si annotava solo mentre la Lobby si costruiva, e quello che nasce quando arrivano
// i modelli (air hockey, ping pong, roulette, blackjack, sala poker…) restava acceso per sempre, un po' di più a ogni giro.
//   creaVita().fai(funzione)  mentre gira, addEventListener di window e document e setInterval si annotano
//   nellaVita(funzione)       la stessa funzione, che più tardi girerà dentro la vita di adesso (caricatore-3d.js lo fa
//                             per ogni modello); a vita finita non fa più niente
//   allaFine(funzione)        cosa fare allo spegnimento (chiudere un suono, togliere una finestra dalla pagina)
let attuale = null;

export function creaVita() {
  let finita = false;
  const disfa = [];
  const vita = {
    allaFine: f => void disfa.push(f),
    fai(f) {
      if (finita) return undefined;
      if (attuale) return f(); // già dentro: ascoltatori e timer si annotano da sé
      const ogni = window.setInterval;
      attuale = vita;
      for (const dove of [window, document])
        dove.addEventListener = (tipo, fn, opz) => {
          disfa.push(() => dove.removeEventListener(tipo, fn, opz));
          EventTarget.prototype.addEventListener.call(dove, tipo, fn, opz);
        };
      window.setInterval = (...a) => {
        const id = ogni.apply(window, a);
        disfa.push(() => clearInterval(id));
        return id;
      };
      try {
        return f();
      } finally {
        delete window.addEventListener;
        delete document.addEventListener;
        window.setInterval = ogni;
        attuale = null;
      }
    },
    finisci() {
      finita = true;
      for (const f of disfa.splice(0))
        try {
          f();
        } catch {}
    }
  };
  return vita;
}
export function nellaVita(f) {
  const vita = attuale;
  return vita && f ? (...a) => vita.fai(() => f(...a)) : f;
}
export const allaFine = f => attuale?.allaFine(f);
