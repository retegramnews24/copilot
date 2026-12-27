// Binotto GT, menu di pausa con visuale, effetti e volumi (docs/binotto-gt.md, «Fisica da pista»): per ora solo nella pagina di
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
// scelte = [id, scritta]: elenchi della pagina che da qui si cambiano uno alla volta, con un tasto
// gruppi = [titolo, [[id, scritta], …]]: cursori che stanno già nella pagina e si possono muovere anche da qui, in percento
export function creaPausa(riquadro, { mostra, riprendi, rimetti, vibra, gruppi, scelte = [] }) {
  const valori = leggi(),
    campi = {};
  riquadro.innerHTML =
    '<h1>Pausa</h1><button type="button" data-fa="riprendi">Riprendi</button><h2>Grafica</h2><section></section><h2>Visuale</h2><div></div>' +
    '<button type="button" data-fa="base">Visuale di base</button><div></div><button type="button" data-fa="baseEffetti">Aiuti, effetti e volumi di base</button><button type="button" data-fa="rimetti">Rimetti in pista</button><button type="button" data-fa="vibra">Accendi la vibrazione del DualSense</button>' +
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
  // --- effetti e volumi: comanda il cursore della pagina, qui c'è il suo gemello
  const altri = {},
    pagina = id => document.getElementById(id),
    percento = id => Math.round(pagina(id).value * 100);
  // gli aiuti alla guida ci sono solo sulla GT: sulle altre auto il loro cursore è spento
  function muovi(id, v) {
    const p = pagina(id);
    if (!p) return;
    p.value = v / 100;
    p.dispatchEvent(new Event('input'));
    p.dispatchEvent(new Event('change'));
    rileggi(id);
  }
  function rileggi(id) {
    const { i, b } = altri[id];
    i.disabled = !pagina(id);
    if (i.disabled) return void (b.textContent = 'solo GT');
    i.value = percento(id);
    b.textContent = i.value + '%';
  }
  const ricorda = () => {
    try {
      const tutti = JSON.parse(localStorage.getItem(CHIAVE + '-effetti')) || {};
      for (const id of Object.keys(altri)) if (pagina(id)) tutti[id] = percento(id);
      localStorage.setItem(CHIAVE + '-effetti', JSON.stringify(tutti));
    } catch {
      // memoria del browser vietata
    }
  };
  const posto = riquadro.querySelectorAll('div')[1];
  for (const [titolo, lista] of gruppi) {
    const h = document.createElement('h2');
    h.textContent = titolo;
    posto.append(h);
    for (const [id, nome] of lista) {
      const l = document.createElement('label'),
        p = pagina(id);
      l.className = 'cursore';
      l.innerHTML = `<span>${nome} <b></b></span><input type="range" min="0" max="${Math.round(p.max * 100)}" step="5">`;
      const i = l.querySelector('input');
      altri[id] = { i, b: l.querySelector('b'), base: percento(id) };
      i.dataset.altro = id;
      i.oninput = () => (muovi(id, Number(i.value)), ricorda());
      i.onfocus = () => mostra(null);
      rileggi(id);
      posto.append(l);
    }
  }
  try {
    const salvati = JSON.parse(localStorage.getItem(CHIAVE + '-effetti')) || {};
    for (const id of Object.keys(altri))
      if (Number.isFinite(salvati[id])) muovi(id, Math.max(0, Math.min(altri[id].i.max, salvati[id])));
  } catch {
    // memoria del browser vietata
  }
  const fai = {
    riprendi,
    rimetti,
    vibra,
    base() {
      for (const k of Object.keys(BASE)) cambia(k, BASE[k]);
    },
    baseEffetti() {
      for (const k of Object.keys(altri)) muovi(k, altri[k].base);
      ricorda();
    }
  };
  const scriviScelta = b => {
    const e = pagina(b.dataset.scelta);
    b.textContent = `${b.dataset.nome}: ${e.selectedOptions[0].text}`;
  };
  function cambiaScelta(b, verso) {
    const e = pagina(b.dataset.scelta),
      n = e.options.length;
    e.selectedIndex = (e.selectedIndex + verso + n) % n;
    e.dispatchEvent(new Event('change'));
    scriviScelta(b);
    b.focus(); // l'elenco della pagina, cambiando, lascia andare il fuoco
  }
  const tastiScelta = scelte.map(([id, nome]) => {
    const b = document.createElement('button');
    b.type = 'button';
    Object.assign(b.dataset, { scelta: id, nome });
    b.onclick = () => cambiaScelta(b, 1);
    riquadro.querySelector('section').append(b);
    return b;
  });
  const voci = [...riquadro.querySelectorAll('button, input')];
  for (const b of riquadro.querySelectorAll('button[data-fa]')) b.onclick = () => fai[b.dataset.fa]();

  const scorri = verso => {
    const vive = voci.filter(v => !v.disabled),
      ora = vive.indexOf(document.activeElement);
    vive[(ora + verso + vive.length) % vive.length].focus();
  };
  const regola = verso => {
    const i = document.activeElement;
    if (!voci.includes(i)) return;
    if (i.dataset.scelta) return cambiaScelta(i, verso);
    if (i.dataset.altro) {
      i.value = Number(i.value) + 5 * verso;
      i.oninput();
    } else if (i.dataset.k) cambia(i.dataset.k, valori[i.dataset.k] + verso);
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
      if (si) for (const id of Object.keys(altri)) rileggi(id);
      if (si) tastiScelta.forEach(scriviScelta);
      if (si) voci[0].focus();
      else document.activeElement?.blur();
    },
    // le frecce su e giù cambiano voce invece di spostare il cursore
    tasto(e) {
      // sinistra e destra: i cursori le usano già da soli, le scelte no
      const lato = { ArrowLeft: -1, ArrowRight: 1 }[e.code];
      if (lato && document.activeElement?.dataset.scelta) return (e.preventDefault(), regola(lato));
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
      if (a && !aPrima && (document.activeElement?.dataset.fa || document.activeElement?.dataset.scelta))
        document.activeElement.click();
      aPrima = a;
    }
  };
}
