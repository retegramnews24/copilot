// Binotto GT, menu di pausa con campo visivo e sedile (docs/binotto-gt.md, «Fisica da pista»): per ora solo nella pagina di
// prova. Si usa col pad, coi tasti o col mouse; la scena resta in vista e cambia mentre si sposta un cursore. I valori
// restano salvati su questo computer.
const CHIAVE = 'binotto-gt-prova-vista';
export const VOCI = [
  // nome, scritta, da, a, passo, base, unità, vista da mostrare mentre si regola
  ['fuori', 'Campo visivo, da dietro', 40, 90, 1, 60, '°', 0],
  ['dentro', 'Campo visivo, da dentro e dal cofano', 40, 100, 1, 62, '°', 3],
  ['alto', 'Sedile: più basso o più alto', -12, 7, 1, 0, ' cm', 3],
  ['avanti', 'Sedile: più indietro o più avanti', -20, 15, 1, 0, ' cm', 3]
];
const BASE = Object.fromEntries(VOCI.map(([k, , , , , base]) => [k, base]));

function leggi() {
  try {
    const salvati = JSON.parse(localStorage.getItem(CHIAVE)) || {};
    return Object.fromEntries(
      VOCI.map(([k, , da, a, , base]) => [
        k,
        Number.isFinite(salvati[k]) ? Math.max(da, Math.min(a, salvati[k])) : base
      ])
    );
  } catch {
    return { ...BASE }; // memoria del browser vietata: valgono finché la pagina è aperta
  }
}

// riquadro = dove si mette il menu; mostra(vista) = telecamera da far vedere; riprendi, rimetti = cosa fanno i tasti
export function creaPausa(riquadro, { mostra, riprendi, rimetti }) {
  const valori = leggi(),
    campi = {};
  riquadro.innerHTML =
    '<h1>Pausa</h1><button type="button" data-fa="riprendi">Riprendi</button><h2>Visuale</h2><div></div>' +
    '<button type="button" data-fa="base">Visuale di base</button><button type="button" data-fa="rimetti">Rimetti in pista</button>' +
    '<p>Pad: croce su e giù per scegliere, destra e sinistra per regolare, ✕ (A) conferma, Options riprende.<br>Tasti: frecce, Invio, Esc.</p>';
  const scrivi = k => {
    const { i, b, unita, conSegno } = campi[k];
    i.value = valori[k];
    b.textContent = (conSegno && valori[k] > 0 ? '+' : '') + valori[k] + unita;
  };
  const cambia = (k, v) => {
    const { i, vista } = campi[k];
    valori[k] = Math.max(Number(i.min), Math.min(Number(i.max), v));
    scrivi(k);
    mostra(vista);
    try {
      localStorage.setItem(CHIAVE, JSON.stringify(valori));
    } catch {
      // come sopra
    }
  };
  for (const [k, nome, da, a, passo, , unita, vista] of VOCI) {
    const l = document.createElement('label');
    l.className = 'cursore';
    l.innerHTML = `<span>${nome} <b></b></span><input type="range" min="${da}" max="${a}" step="${passo}">`;
    const i = l.querySelector('input');
    campi[k] = { i, b: l.querySelector('b'), unita, vista, conSegno: da < 0 };
    i.dataset.k = k;
    i.oninput = () => cambia(k, Number(i.value));
    i.onfocus = () => mostra(vista);
    scrivi(k);
    riquadro.querySelector('div').append(l);
  }
  const fai = {
    riprendi,
    rimetti,
    base() {
      for (const k of Object.keys(BASE)) ((valori[k] = BASE[k]), cambia(k, BASE[k]));
    }
  };
  const voci = [...riquadro.querySelectorAll('button, input')];
  for (const b of riquadro.querySelectorAll('button')) b.onclick = () => fai[b.dataset.fa]();

  const scorri = verso => {
    const ora = voci.indexOf(document.activeElement);
    voci[(ora + verso + voci.length) % voci.length].focus();
  };
  const regola = verso => {
    const i = document.activeElement;
    if (i?.dataset.k && voci.includes(i)) cambia(i.dataset.k, valori[i.dataset.k] + verso);
  };
  let tenuto = null,
    dopo = 0,
    aPrima = true;
  return {
    valori,
    get aperto() {
      return !riquadro.hidden;
    },
    apri(si) {
      riquadro.hidden = !si;
      aPrima = true; // la A già premuta entrando non conta
      if (si) voci[0].focus();
      else document.activeElement?.blur();
    },
    // le frecce su e giù cambiano voce invece di spostare il cursore
    tasto(e) {
      const verso = { ArrowUp: -1, ArrowDown: 1 }[e.code];
      if (!verso) return;
      e.preventDefault();
      scorri(verso);
    },
    // si chiama a ogni fotogramma mentre il menu è aperto; tenendo premuta la croce il valore corre
    pad(p, adesso) {
      if (!p) return;
      const giu = i => p.buttons[i]?.pressed,
        x = p.axes[0] || 0,
        y = p.axes[1] || 0;
      const dove =
        giu(12) || y < -0.6
          ? 'su'
          : giu(13) || y > 0.6
            ? 'giu'
            : giu(14) || x < -0.6
              ? 'meno'
              : giu(15) || x > 0.6
                ? 'piu'
                : null;
      if (dove !== tenuto) dopo = 0;
      if (dove && adesso >= dopo) {
        dopo = adesso + (dopo ? (dove === 'su' || dove === 'giu' ? 180 : 45) : 330);
        if (dove === 'su' || dove === 'giu') scorri(dove === 'su' ? -1 : 1);
        else regola(dove === 'meno' ? -1 : 1);
      }
      tenuto = dove;
      const a = giu(0);
      if (a && !aPrima && document.activeElement?.dataset.fa) document.activeElement.click();
      aPrima = a;
    }
  };
}
