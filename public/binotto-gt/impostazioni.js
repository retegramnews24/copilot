// Binotto GT, le regolazioni del menu di pausa (docs/binotto-gt.md, «Fisica da pista»): aiuti alla guida, visuale, effetti
// e suoni, ricordate sul dispositivo. Di base i valori scelti dal proprietario. Il menu si usa col mouse, col dito, coi
// tasti e col pad; la scena resta in vista e cambia mentre si sposta un cursore.
// effetti di velocità (velocita.js): i valori scelti dal proprietario, 26 dicembre 2026
const VELOCITA = { scia: 0.6, bassa: 0.5, campo: 1, trema: 0.1, aria: 0.3 };
const CHIAVE = 'binotto-gt-regolazioni';
// col dito (telefono) gli effetti che costano di più partono spenti
const leggero = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const cento = x => Math.round(x * 100);
// gruppo: [nome, scritta, da, a, passo, base, unità, vista da mostrare mentre si regola (come in gioco.js)]
export const GRUPPI = {
  // spenti di base, come li usa il proprietario: servono a chi è meno esperto. Solo con la fisica nuova
  aiuti: [
    ['contro', 'Aiuto controsterzo', 0, 180, 5, 0, '%'],
    ['stabile', 'Aiuto contro il testacoda', 0, 200, 5, 0, '%']
  ],
  visuale: [
    ['fuori', 'Campo visivo, da dietro', 40, 90, 1, 60, '°', 0],
    ['dentro', 'Campo visivo, da dentro, cruscotto e cofano', 40, 100, 1, 62, '°', 1],
    ['alto', 'Sedile: più basso o più alto', -12, 7, 1, 0, ' cm', 1],
    ['avanti', 'Sedile: più indietro o più avanti', -20, 15, 1, 0, ' cm', 1]
  ],
  effetti: [
    ['scia', 'Sfocatura di movimento', 0, 200, 5, leggero ? 0 : cento(VELOCITA.scia), '%'],
    ['bassa', 'Telecamera bassa', 0, 120, 5, cento(VELOCITA.bassa), '%', 0],
    ['campo', 'Il mondo si allarga', 0, 200, 5, cento(VELOCITA.campo), '%'],
    ['trema', 'Vibrazione della telecamera', 0, 200, 5, cento(VELOCITA.trema), '%'],
    ['aria', 'Scie nell’aria', 0, 200, 5, leggero ? 0 : cento(VELOCITA.aria), '%'],
    ['schizzi', 'Schizzi sullo schermo', 0, 200, 5, 100, '%'],
    ['alza', 'Sassi, zolle e polvere', 0, 200, 5, 100, '%'],
    ['fumo', 'Fumo delle gomme', 0, 200, 5, 100, '%'],
    ['vibrazione', 'Vibrazione del pad', 0, 200, 5, 100, '%']
  ],
  suoni: [
    ['gomme', 'Stridolio delle gomme', 0, 200, 5, 100, '%'],
    ['terra', 'Rumore fuori pista', 0, 200, 5, 100, '%'],
    ['cordoli', 'Rumore dei cordoli', 0, 200, 5, 150, '%'],
    ['urti', 'Rumore degli urti', 0, 200, 5, 100, '%']
  ]
};
const VOCI = Object.values(GRUPPI).flat();

// valori buoni da quello che c'era salvato: quello che manca o è sbagliato torna alla base
export function leggiValori(salvati) {
  return Object.fromEntries(
    VOCI.map(([k, , da, a, , base]) => [
      k,
      Number.isFinite(salvati?.[k]) ? Math.max(da, Math.min(a, salvati[k])) : base
    ])
  );
}

// opzioni = il riquadro del menu, con un [data-gruppo] per ogni gruppo; mostra(vista) = telecamera da far vedere (null =
// la sua); cambiato() = i valori sono altri
export function creaImpostazioni(opzioni, { mostra, cambiato }) {
  let salvati = null;
  try {
    salvati = JSON.parse(localStorage.getItem(CHIAVE));
  } catch {
    /* memoria del browser vietata: valgono i valori di base */
  }
  const valori = leggiValori(salvati),
    campi = {};
  function scrivi(k) {
    const { i, b, unita, conSegno } = campi[k];
    i.value = valori[k];
    b.textContent = i.disabled ? 'solo GT' : (conSegno && valori[k] > 0 ? '+' : '') + valori[k] + unita;
  }
  function metti(k, v) {
    const { i } = campi[k];
    valori[k] = Math.max(Number(i.min), Math.min(Number(i.max), v));
    scrivi(k);
  }
  function fatto() {
    cambiato();
    try {
      localStorage.setItem(CHIAVE, JSON.stringify(valori));
    } catch {
      /* memoria piena o vietata: valgono finché il gioco è aperto */
    }
  }
  for (const [gruppo, voci] of Object.entries(GRUPPI))
    for (const [k, nome, da, a, passo, , unita, vista = null] of voci) {
      const l = document.createElement('label');
      l.className = 'cursore';
      l.innerHTML = `<span>${nome} <b></b></span><input type="range" min="${da}" max="${a}" step="${passo}">`;
      const i = l.querySelector('input');
      i.id = 'reg-' + k;
      campi[k] = { i, b: l.querySelector('b'), unita, conSegno: da < 0 };
      i.addEventListener('input', () => (metti(k, Number(i.value)), mostra(vista), fatto()));
      i.addEventListener('focus', () => mostra(vista));
      scrivi(k);
      opzioni.querySelector(`[data-gruppo="${gruppo}"]`).append(l);
    }

  // --- pad e frecce
  // le voci di un gruppo chiuso hanno un posto ma non si possono scegliere: lo dice solo checkVisibility
  const siVede = v => v.getClientRects().length > 0 && (v.checkVisibility?.() ?? true);
  const menu = opzioni.closest('.scheda'),
    voci = () =>
      [...menu.querySelectorAll('summary, button, input, select')].filter(
        // di una fila di livree conta solo quella scelta: con destra e sinistra si cambia
        v => !v.disabled && siVede(v) && (v.type !== 'radio' || v.checked)
      );
  function scorri(verso) {
    const vive = voci(),
      ora = vive.indexOf(document.activeElement);
    const v = vive[ora < 0 ? 0 : (ora + verso + vive.length) % vive.length];
    v?.focus();
    v?.scrollIntoView({ block: 'nearest' });
  }
  function regola(verso) {
    const e = document.activeElement;
    if (!menu.contains(e)) return;
    if (e.matches('select')) {
      e.selectedIndex = (e.selectedIndex + verso + e.options.length) % e.options.length;
      e.dispatchEvent(new Event('change'));
      e.focus();
    } else if (e.type === 'radio') {
      const fila = [...menu.querySelectorAll(`input[name="${e.name}"]:enabled`)].filter(siVede); // le livree di questa categoria
      fila[(fila.indexOf(e) + verso + fila.length) % fila.length].click();
      menu.querySelector(`input[name="${e.name}"]:checked`).focus();
    } else if (e.type === 'range') {
      e.value = Number(e.value) + verso * Number(e.step);
      e.dispatchEvent(new Event('input'));
    }
  }
  let tenuto = null,
    dopo = 0,
    aPrima = true;
  return {
    valori,
    // un valore in percento, da 0 a 1 e oltre
    quota: k => valori[k] / 100,
    // gli aiuti alla guida ci sono solo con la fisica nuova
    conAiuti(si) {
      for (const [k] of GRUPPI.aiuti) ((campi[k].i.disabled = !si), scrivi(k));
    },
    base() {
      for (const [k, , , , , base] of VOCI) metti(k, base);
      fatto();
    },
    aperto() {
      aPrima = true; // la A già premuta entrando non conta
    },
    // le frecce su e giù cambiano voce invece di spostare il cursore
    tasto(e) {
      const lato = { ArrowLeft: -1, ArrowRight: 1 }[e.code];
      if (lato && document.activeElement?.type === 'radio') {
        e.preventDefault();
        return regola(lato);
      }
      const verso = { ArrowUp: -1, ArrowDown: 1 }[e.code];
      if (!verso) return;
      e.preventDefault();
      scorri(verso);
    },
    // a ogni fotogramma mentre il menu è aperto; tenendo premuta la croce il valore corre
    pad(p, ora) {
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
      if (dove && ora >= dopo) {
        dopo = ora + (dopo ? (dove === 'su' || dove === 'giu' ? 180 : 60) : 330);
        if (dove === 'su' || dove === 'giu') scorri(dove === 'su' ? -1 : 1);
        else regola(dove === 'meno' ? -1 : 1);
      }
      tenuto = dove;
      const a = giu(0),
        e = document.activeElement;
      if (a && !aPrima && menu.contains(e) && (e.matches('button, summary') || e.type === 'checkbox'))
        e.click();
      aPrima = a;
    }
  };
}
