// I due joystick per guidare col telefono (Binotto GT e Binotto Rally, a tutto schermo e seduti al cabinato della
// Lobby 3D, e Sbinno Kart; richiesta del proprietario, 30 dicembre 2026: «metti i joystick invece dei pulsanti»): a sinistra lo
// sterzo, a destra gas (in su) e freno (in giù). Sono graduali: più si sposta il pomello, più si sterza o si accelera.
// Stesso aspetto dei cerchi della Lobby (lobby3d/stile.js, .l3d-stick).
const LATO = 124,
  POMELLO = 54,
  CORSA = 46; // quanto si sposta il pomello, in punti
const FERMO = 0.12; // al centro non fa niente

// da −1..1 del dito al comando: niente al centro, tutto un po' prima del bordo
export function quota(v, pieno = 0.92) {
  const a = Math.abs(v);
  return a <= FERMO ? 0 : Math.sign(v) * Math.min(1, (a - FERMO) / (pieno - FERMO));
}
// sterzo + = sinistra, come nei giochi, più dolce vicino al centro; gas e freno 0..1
export const daSterzo = x => {
  const q = quota(x);
  return { sterzo: q ? -Math.sign(q) * q * q * 0.4 - q * 0.6 : 0 };
};
export const daPedali = y => {
  const q = quota(y, 0.75);
  return { gas: q < 0 ? -q : 0, freno: q > 0 ? q : 0 };
};

function leva(nome, segni, verticale, muovi) {
  const el = document.createElement('div'),
    pomello = document.createElement('i');
  el.className = 'leva-guida';
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', nome);
  el.style.cssText = `position:relative;flex:none;width:${LATO}px;height:${LATO}px;box-sizing:border-box;border-radius:50%;background:rgba(18,14,28,.5);border:2px solid rgba(255,255,255,.35);pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none`;
  segni.forEach(([testo, colore], i) => {
    const s = document.createElement('span');
    s.textContent = testo;
    s.style.cssText =
      `position:absolute;font:800 12px/1 system-ui,sans-serif;color:${colore};pointer-events:none;` +
      (verticale
        ? `left:0;right:0;text-align:center;${i ? 'bottom' : 'top'}:9px`
        : `top:50%;transform:translateY(-50%);font-size:18px;${i ? 'right' : 'left'}:9px`);
    el.append(s);
  });
  pomello.style.cssText = `position:absolute;left:50%;top:50%;width:${POMELLO}px;height:${POMELLO}px;margin:-${POMELLO / 2}px 0 0 -${POMELLO / 2}px;box-sizing:border-box;border-radius:50%;background:rgba(255,255,255,.4);border:2px solid rgba(255,255,255,.7);pointer-events:none`;
  el.append(pomello);
  let dito = null;
  const segui = e => {
    const r = el.getBoundingClientRect();
    const v = verticale ? e.clientY - r.top - r.height / 2 : e.clientX - r.left - r.width / 2;
    const d = Math.max(-CORSA, Math.min(CORSA, v));
    pomello.style.transform = verticale ? `translateY(${d}px)` : `translateX(${d}px)`;
    muovi(d / CORSA);
  };
  const lascia = () => {
    if (dito === null) return;
    dito = null;
    pomello.style.transform = '';
    muovi(0);
  };
  el.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    if (dito !== null) return;
    dito = e.pointerId;
    try {
      el.setPointerCapture(dito); // il dito può uscire dal cerchio senza perdere il comando
    } catch {
      /* dito già sparito */
    }
    segui(e);
  });
  el.addEventListener('pointermove', e => e.pointerId === dito && segui(e));
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    el.addEventListener(ev, e => e.pointerId === dito && lascia());
  return { el, lascia };
}

// comanda({ sterzo }) oppure comanda({ gas, freno }) a ogni movimento, zero quando si alza il dito
export function creaLeve(comanda) {
  const sterzo = leva(
    'Sterzo',
    [
      ['◀', '#fff'],
      ['▶', '#fff']
    ],
    false,
    x => comanda(daSterzo(x))
  );
  const pedali = leva(
    'Gas e freno',
    [
      ['GAS', '#8ff0a4'],
      ['FRENO', '#ff9d94']
    ],
    true,
    y => comanda(daPedali(y))
  );
  return {
    sterzo: sterzo.el,
    pedali: pedali.el,
    // il gioco si chiude o i joystick spariscono col dito ancora giù
    lascia() {
      sterzo.lascia();
      pedali.lascia();
    }
  };
}
