// La Plancia della Lobby 3D (docs/tasti.md, punto 3.2 «2 · Plancia», scelta del proprietario l'8 dicembre 2026): i
// tasti in una fascia in basso, come il cruscotto di un'auto. In basso a sinistra si esce («✕ Esci»), in basso a
// destra vista «👁», volumi «🔊» e aiuto «?», al centro sopra la fascia quello che fai (la colonna dei giochi, `dock`) e
// in fondo il tasto d'azione oro. In alto resta solo la scritta con dove sei e il saldo; gli avvisi compaiono al suo
// posto. Lo stile («Scuro e oro») e i posti sono in stile.js; qui si mettono i tasti nei loro spazi.
// Telefono in verticale mentre cammini: il personaggio arriva fino a circa il 74% dell'altezza (misurato nella prova
// della Lobby, 9 dicembre 2026), quindi niente fascia in mezzo: azione e uscita in colonna sopra il cerchio di
// sinistra, vista, volumi e aiuto in colonna sopra l'arco di destra.

// la lettera della tastiera in una targhetta dentro il tasto, solo sul computer: «Apri · Lavagna (E)» diventa
// «Apri · Lavagna [E]». Il testo letto (textContent) resta quello scritto, così chi lo confronta non lo riscrive.
export function targhette(button) {
  let raw = button.textContent;
  Object.defineProperty(button, 'textContent', {
    configurable: true,
    get: () => raw,
    set(text) {
      raw = String(text ?? '');
      const parts = raw.split(/\s*\(([A-Za-zÀ-ú0-9]{1,6}|[↑↓←→]{1,2})\)/);
      const nodes = [];
      parts.forEach((p, i) => {
        if (i % 2) {
          const k = document.createElement('kbd');
          k.textContent = p;
          nodes.push(' ', k);
        } else if (p) nodes.push(p);
      });
      button.replaceChildren(...nodes);
    }
  });
  button.textContent = raw;
}

// i foglietti della Plancia (comandi, volumi, «Compra fiches»): ognuno sa con che tasto si apre e come si chiude
function foglio(f, apriCon, chiudi) {
  f.classList.add('l3d-foglio');
  f.apriCon = apriCon;
  f.chiudi = chiudi;
}
function chiudiFogli(el, tranne) {
  for (const f of el.querySelectorAll('.l3d-foglio:not([hidden])')) if (f !== tranne) f.chiudi?.();
}

// «Compra fiches» alla roulette e al blackjack: un tasto solo tra le mosse che apre le scelte (1 · 5 · 10 · 20 BTN e i
// gettoni) in un foglietto; una scelta lo chiude (docs/tasti.md, Plancia). mostra(sì/no) al posto di buyBar.hidden.
export function compraFiches(buyBar, el) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = 'Compra fiches';
  btn.hidden = true;
  btn.setAttribute('aria-expanded', 'false');
  const apri = on => {
    buyBar.hidden = !on;
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-expanded', String(on));
  };
  buyBar.style.cssText = '';
  buyBar.classList.add('l3d-compra');
  foglio(buyBar, btn, () => apri(false));
  buyBar.hidden = true;
  el.append(buyBar);
  btn.onclick = () => {
    if (buyBar.hidden) chiudiFogli(el, buyBar);
    apri(buyBar.hidden);
  };
  buyBar.addEventListener('click', e => {
    if (e.target.closest('button')) apri(false);
  });
  return {
    btn,
    mostra(on) {
      btn.hidden = !on;
      if (!on) apri(false);
    }
  };
}

export function buildPlancia({ el, touch, dock, actB, topBar, viewButton, mixPanel, helpPanel, toggleHelp }) {
  // l'uscita dalla Lobby 3D (comandi.js la mette sul tasto all'avvio): la teniamo per quando non stai facendo niente
  const esci = el.querySelector('.l3d-exit').onclick;
  const psx = document.createElement('div'),
    pdx = document.createElement('div');
  psx.className = 'l3d-psx';
  pdx.className = 'l3d-pdx';
  el.append(psx, pdx);

  // uscita: un tasto solo, «✕ Esci» dappertutto (scelta del proprietario)
  const exit = el.querySelector('.l3d-exit');
  exit.textContent = '✕ Esci';
  exit.setAttribute('aria-label', 'Esci dalla Lobby 3D');
  psx.append(exit);

  // in alto, una scritta sola: dove sei e, sotto, il saldo
  const wallet = el.querySelector('.club-wallet');
  if (wallet) {
    wallet.style.cssText = '';
    topBar.append(wallet);
  }

  // vista, volumi e aiuto: tondi a destra, l'aiuto per ultimo
  viewButton.classList.add('tondo');
  targhette(viewButton);
  const volumi = document.createElement('button');
  volumi.type = 'button';
  volumi.className = 'tondo';
  volumi.textContent = '🔊';
  volumi.setAttribute('aria-label', 'Volumi');
  volumi.setAttribute('aria-expanded', 'false');
  volumi.hidden = true;
  const help = el.querySelector('button[aria-label="Comandi"]');
  help.style.cssText = '';
  help.classList.add('tondo');
  if (!touch) help.textContent = '? (H)';
  targhette(help);
  pdx.append(viewButton, volumi, help);
  // il pannello dei comandi: foglietto sotto la scritta in alto, come quello dei volumi
  helpPanel.style.cssText = '';
  helpPanel.classList.add('l3d-foglio');

  // i volumi (cinema, radio, flipper, balilla) stanno dietro «🔊»: un foglietto sotto la scritta in alto. Il tondo c'è
  // solo quando almeno un volume serve (vicino a chi suona), come prima comparivano i cursori
  mixPanel.style.cssText = '';
  mixPanel.className = 'l3d-foglio l3d-volumi';
  mixPanel.hidden = true;
  el.append(mixPanel);
  const apriVolumi = open => {
    mixPanel.hidden = !open;
    volumi.setAttribute('aria-expanded', String(open));
    volumi.classList.toggle('on', open);
  };
  volumi.onclick = () => {
    if (mixPanel.hidden) chiudiFogli(el, mixPanel);
    apriVolumi(mixPanel.hidden);
  };
  setInterval(() => {
    const serve = [...mixPanel.children].some(c => c.style.display !== 'none');
    if (volumi.hidden === serve) volumi.hidden = !serve;
    if (!serve && !mixPanel.hidden) apriVolumi(false);
  }, 300);
  foglio(mixPanel, volumi, () => apriVolumi(false));
  foglio(helpPanel, help, () => toggleHelp(false));
  help.addEventListener('pointerdown', () => chiudiFogli(el, helpPanel));

  // un foglietto alla volta, e si chiude toccando fuori
  el.addEventListener(
    'pointerdown',
    e => {
      for (const f of el.querySelectorAll('.l3d-foglio:not([hidden])'))
        if (f.chiudi && !f.contains(e.target) && !f.apriCon?.contains(e.target)) f.chiudi();
    },
    true
  );

  // il tasto d'azione: in fondo alla colonna del gioco, e accanto quello che hai in mano («Mangia», «Bevi»)
  const riga = document.createElement('div');
  riga.className = 'l3d-riga';
  riga.append(actB);
  dock.append(riga);
  targhette(actB);

  // ogni tasto dei giochi dice il suo spazio con data-zona, anche quelli che arrivano dopo (sala poker, giochi):
  // «uscita» = l'uscita di quello che stai facendo, la fa il «✕ Esci» unico (il tasto vero resta nascosto);
  // «mano» = accanto all'azione; «stanza» = in basso a sinistra dopo l'uscita; «sistema» = in basso a destra
  // «aiuto» = dentro il foglietto del «?», sopra l'elenco dei comandi: al flipper e al calcio balilla sul telefono in
  // vista restano solo «✕» e «?» ai lati (scelta del proprietario), il resto («🔄 Cambia coppia», «⚙ Taratura») è qui
  const extra = document.createElement('div');
  extra.className = 'l3d-scelte l3d-extra';
  const tieniExtra = () => {
    if (extra.parentElement !== helpPanel) helpPanel.prepend(extra);
  };
  tieniExtra();
  new MutationObserver(tieniExtra).observe(helpPanel, { childList: true });
  const uscite = new Set();
  function instrada(n) {
    if (!(n instanceof HTMLElement)) return;
    const z = n.dataset.zona;
    if (z === 'uscita') {
      uscite.add(n);
      n.classList.add('l3d-via');
    } else if (z === 'mano' && n.parentElement !== riga) riga.append(n);
    else if (z === 'stanza' && n.parentElement !== psx) psx.append(n);
    else if (z === 'sistema' && n.parentElement !== pdx) pdx.insertBefore(n, help);
    else if (z === 'aiuto' && n.parentElement !== extra) {
      n.style.position = 'static';
      extra.append(n);
      // una scelta chiude il foglietto (dopo che il tasto ha fatto la sua cosa)
      n.addEventListener('pointerdown', () => setTimeout(() => toggleHelp(false)));
    }
    if (n.firstElementChild) for (const c of n.querySelectorAll('[data-zona]')) instrada(c);
  }
  instrada(el);
  new MutationObserver(list => {
    for (const r of list) for (const n of r.addedNodes) instrada(n);
  }).observe(el, { childList: true, subtree: true });
  // «✕ Esci»: se stai facendo qualcosa (seduto, a una macchinetta, al flipper, al balilla) ne esci, altrimenti lasci
  // la Lobby 3D. Alcuni tasti dei giochi reagiscono al tocco (pointerdown), gli altri al clic: si mandano tutti e due
  const inUso = b =>
    b.isConnected && !b.hidden && b.style.display !== 'none' && !b.closest('[hidden]');
  exit.onclick = e => {
    e.stopImmediatePropagation();
    const attivita = [...uscite].find(inUso);
    if (!attivita) return esci();
    attivita.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    attivita.click();
  };
  exit.addEventListener('pointerdown', e => e.stopPropagation());

  // telefono in verticale mentre cammini: l'uscita sta sopra la colonna dell'azione, che cambia altezza
  if (touch && 'ResizeObserver' in window)
    new ResizeObserver(() => el.style.setProperty('--l3d-dock-h', dock.offsetHeight + 'px')).observe(dock);
  return { psx, pdx, volumi };
}
