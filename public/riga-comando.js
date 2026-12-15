// Riga di comando dell'amministratore (docs/riga-di-comando.md, scelte del proprietario del 7 dicembre 2026): il tasto
// ` (Backquote, in alto a sinistra sotto Esc) la apre e la chiude, Invio manda il comando, Esc chiude; frecce su e giù
// per i comandi già scritti. Solo per l'amministratore (me().security, lo dice il server nella sessione come per la
// porta della sala della sicurezza): agli altri non si apre. Il server controlla di nuovo
// (server/club/riga-comando.js). Vale nella Lobby 3D e nella Lobby classica: mentre è aperta la 3D ignora i tasti
// (comandi.js non muove niente con un dialog aperto).
// Dal 15 dicembre 2026 è anche la zona «Terminale» del pannello di amministrazione (public/lobby3d/pannello-admin.js,
// che la sposta dentro di sé con monta(), anche sul telefono): Tab completa il comando o il @nome utente (i suggerimenti
// sotto si possono anche toccare), la cronologia resta sul telefono (ultimi 50), esegui() manda un comando dai
// pulsanti delle zone e dà la risposta (coi dati in ordine, se il server li manda).
// send(messaggio) → true se è partito; la risposta arriva col saldo ({comando: {ok, righe, dati, rif}}) e passa da
// risposta().
export const COMANDI = [
  ['/load', '/load N btn @utente', 'N BTN nella cassa di quella persona'],
  ['/gettoni', '/gettoni N @utente', 'N gettoni nella cassa di quella persona'],
  ['/togli', '/togli N btn @utente · /togli flipper gp|gt @utente', 'toglie BTN o un punteggio del flipper'],
  ['/saldo', '/saldo @utente', 'BTN, gettoni, cassa e Lega'],
  ['/lega', '/lega @utente', 'fino a quando vale la Lega Giochi'],
  ['/premi', '/premi @utente', 'gli ultimi premi e regali'],
  ['/record', '/record', 'i record di tutti'],
  ['/chi', '/chi', 'chi è collegato adesso e dove sta'],
  ['/stato', '/stato', 'versione, persone collegate, giochi in uso'],
  ['/sblocca', '/sblocca @utente', "chiude i suoi collegamenti: l'app si ricollega da sola"],
  ['/annuncio', '/annuncio testo', 'un avviso a tutti nella campanella'],
  ['/backup', '/backup', 'una copia dei dati adesso'],
  ['/registro', '/registro', 'gli ultimi comandi'],
  ['/aiuto', '/aiuto', "l'elenco dei comandi"]
];
const CHIAVE_STORIA = 'binottoland-comandi-storia';
// il pezzo più lungo uguale all'inizio di tutte le parole
const inizioComune = parole =>
  parole.reduce((a, b) => {
    let i = 0;
    while (i < a.length && i < b.length && a[i].toLowerCase() === b[i].toLowerCase()) i++;
    return a.slice(0, i);
  });

export function createCommandLine({ me, send, win = globalThis.window, doc = globalThis.document }) {
  if (!win || !doc)
    return {
      risposta() {},
      apri() {},
      chiudi() {},
      aperta: () => false,
      ultimo: () => null,
      monta() {},
      esegui: async () => null,
      scrivi() {},
      utenti: () => []
    };
  let box = null,
    corpo = null,
    out = null,
    input = null,
    aiuto = null,
    wait = 0;
  let storia = [];
  try {
    storia = JSON.parse(win.localStorage?.getItem(CHIAVE_STORIA) || '[]').filter(s => typeof s === 'string');
  } catch {}
  let pos = storia.length;
  const conosciuti = new Set(); // @nomi utente visti (da /chi e dai comandi scritti)
  const attese = new Map(); // rif → risolvi
  let rif = 0;
  const admin = () => me?.()?.security === true;
  function riga(testo, colore) {
    if (!out) crea();
    const p = doc.createElement('div');
    p.textContent = testo;
    if (colore) p.style.color = colore;
    out.append(p);
    while (out.childElementCount > 300) out.firstElementChild.remove();
    out.scrollTop = out.scrollHeight;
  }
  // i suggerimenti sotto la riga: i comandi che cominciano così, o i @nomi utente
  function parolaCorrente() {
    const v = input.value,
      fine = input.selectionStart ?? v.length,
      inizio = v.lastIndexOf(' ', fine - 1) + 1;
    return { v, inizio, fine, parola: v.slice(inizio, fine), prima: inizio === 0 };
  }
  function candidati() {
    const { parola, prima } = parolaCorrente();
    if (prima)
      return parola.startsWith('/') ? COMANDI.filter(([c]) => c.startsWith(parola.toLowerCase())) : [];
    if (parola.startsWith('@'))
      return [...conosciuti]
        .filter(u => u.toLowerCase().startsWith(parola.toLowerCase()))
        .sort()
        .map(u => [u, '', '']);
    return [];
  }
  function metti(testo) {
    const { v, inizio, fine } = parolaCorrente();
    const dopo = v.slice(fine);
    input.value = v.slice(0, inizio) + testo + dopo;
    const c = inizio + testo.length;
    input.setSelectionRange?.(c, c);
    mostraAiuto();
  }
  function completa() {
    const c = candidati();
    if (!c.length) return;
    const { parola } = parolaCorrente();
    if (c.length === 1) metti(c[0][0] + ' ');
    else {
      const comune = inizioComune(c.map(x => x[0]));
      if (comune.length > parola.length) metti(comune);
    }
  }
  function mostraAiuto() {
    if (!aiuto) return;
    aiuto.replaceChildren();
    const c = candidati();
    const { v } = parolaCorrente();
    const cmd = COMANDI.find(([x]) => v.toLowerCase().startsWith(x + ' '));
    if (!c.length && cmd) {
      aiuto.textContent = cmd[1] + ' · ' + cmd[2];
      return;
    }
    for (const [x, uso, cosa] of c.slice(0, 14)) {
      const b = doc.createElement('button');
      b.type = 'button';
      b.textContent = x;
      if (cosa) b.title = uso + ' · ' + cosa;
      b.style.cssText =
        'width:auto;min-height:0;margin:0 6px 4px 0;padding:3px 7px;border:1px solid #554a35;border-radius:6px;background:#1a1720;color:#e8e2d0;font:inherit;font-size:12.5px;cursor:pointer';
      b.onclick = () => {
        metti(x + ' ');
        input.focus();
      };
      aiuto.append(b);
    }
  }
  function crea() {
    corpo = doc.createElement('div');
    corpo.className = 'riga-comando-corpo';
    corpo.style.cssText = 'font:14px/1.4 ui-monospace,Consolas,monospace;color:#e8e2d0';
    out = doc.createElement('div');
    out.className = 'riga-comando-uscita';
    out.setAttribute('role', 'log');
    out.style.cssText = 'max-height:38vh;overflow-y:auto;white-space:pre-wrap;margin-bottom:8px';
    const form = doc.createElement('form');
    form.style.cssText = 'display:flex;gap:8px;align-items:center;margin:0';
    const pr = doc.createElement('span');
    pr.textContent = '>';
    pr.style.color = '#c9a24a';
    input = doc.createElement('input');
    input.type = 'text';
    input.className = 'riga-comando-testo';
    input.maxLength = 200;
    input.autocomplete = 'off';
    input.autocapitalize = 'off';
    input.spellcheck = false;
    input.setAttribute('aria-label', 'Comando');
    input.placeholder = '/aiuto · Tab completa';
    input.style.cssText =
      'margin:0;min-height:0;flex:1;min-width:0;padding:6px 8px;border:1px solid #554a35;border-radius:6px;background:#0b0a10;color:#f6eedc;font:inherit;outline:none';
    const vai = doc.createElement('button');
    vai.type = 'submit';
    vai.textContent = '⏎';
    vai.setAttribute('aria-label', 'Manda il comando');
    vai.style.cssText =
      'width:auto;min-height:0;margin:0;padding:5px 10px;border:1px solid #554a35;border-radius:6px;background:#1a1720;color:#c9a24a;font:inherit;cursor:pointer';
    form.append(pr, input, vai);
    aiuto = doc.createElement('div');
    aiuto.className = 'riga-comando-aiuto';
    aiuto.style.cssText = 'min-height:1.2em;margin-top:6px;color:#9a917c;font-size:12.5px';
    corpo.append(out, form, aiuto);
    form.onsubmit = e => {
      e.preventDefault();
      manda();
    };
    input.addEventListener('input', mostraAiuto);
    input.addEventListener('keydown', e => {
      if (e.code === 'Backquote' || e.key === '`') {
        e.preventDefault();
        if (box?.open) chiudi();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        completa();
      } else if (e.key === 'ArrowUp' && storia.length) {
        e.preventDefault();
        pos = Math.max(0, pos - 1);
        input.value = storia[pos];
        mostraAiuto();
      } else if (e.key === 'ArrowDown' && storia.length) {
        e.preventDefault();
        pos = Math.min(storia.length, pos + 1);
        input.value = storia[pos] ?? '';
        mostraAiuto();
      } else if (e.key === 'Escape' && !box?.open) input.blur();
      e.stopPropagation(); // i tasti scritti qui non arrivano alla Lobby
    });
    for (const type of ['keyup', 'pointerdown', 'pointerup', 'click', 'wheel', 'touchstart'])
      corpo.addEventListener(type, e => e.stopPropagation());
    riga("Riga di comando · /aiuto per l'elenco · Tab completa · frecce: i comandi già scritti", '#9a917c');
  }
  function creaBox() {
    if (!corpo) crea();
    box = doc.createElement('dialog');
    box.className = 'riga-comando';
    box.setAttribute('aria-label', 'Riga di comando');
    box.style.cssText =
      'position:fixed;inset:0 0 auto 0;margin:0;width:100%;max-width:none;box-sizing:border-box;padding:10px 14px 12px;border:0;border-bottom:2px solid #c9a24a;background:rgba(14,12,20,.94);color:#e8e2d0;box-shadow:0 8px 30px #000a';
    box.oncancel = e => {
      e.preventDefault();
      chiudi();
    };
    doc.body.append(box);
  }
  function apri() {
    if (!admin()) return;
    if (!box) creaBox();
    if (box.open) return;
    box.append(corpo); // se era nel pannello di amministrazione torna qui
    if (doc.pointerLockElement) doc.exitPointerLock?.();
    box.showModal();
    input.focus();
  }
  function chiudi() {
    if (!box?.open) return;
    box.close();
  }
  // nel pannello di amministrazione (zona Terminale)
  function monta(el) {
    if (!corpo) crea();
    if (box?.open) box.close();
    el.append(corpo);
    out.scrollTop = out.scrollHeight;
  }
  function ricorda(testo) {
    if (storia.at(-1) !== testo) storia.push(testo);
    if (storia.length > 50) storia.shift();
    pos = storia.length;
    try {
      win.localStorage?.setItem(CHIAVE_STORIA, JSON.stringify(storia));
    } catch {}
    for (const u of testo.match(/@[A-Za-z0-9_]{3,40}/g) || []) conosciuti.add(u);
  }
  function manda() {
    const testo = input.value.trim();
    if (!testo) return;
    input.value = '';
    mostraAiuto();
    ricorda(testo);
    esegui(testo);
  }
  // un comando (anche dai pulsanti delle zone): si vede nel terminale e la risposta torna a chi l'ha chiesto
  function esegui(testo, { storia: inStoria = false } = {}) {
    if (!corpo) crea();
    if (inStoria) ricorda(testo);
    riga('> ' + testo, '#c9a24a');
    const n = ++rif;
    if (!send({ type: 'comando', testo, rif: n })) {
      riga('Non collegato al server: riprova tra un attimo.', '#ff8a7a');
      return Promise.resolve(null);
    }
    clearTimeout(wait);
    wait = setTimeout(() => {
      riga('Nessuna risposta dal server.', '#ff8a7a');
      for (const r of attese.values()) r(null);
      attese.clear();
    }, 6000);
    return new Promise(r => attese.set(n, r));
  }
  function risposta(c) {
    if (!c || !Array.isArray(c.righe)) return;
    if (!corpo) crea();
    for (const r of c.righe) riga(String(r), c.ok ? '#9be08f' : '#ff8a7a');
    for (const p of c.dati?.persone || []) if (p.utente) conosciuti.add(p.utente);
    // il server vecchio non rimanda il numero: va alla richiesta più vecchia
    const n = Number.isInteger(c.rif) ? c.rif : attese.keys().next().value;
    attese.get(n)?.(c);
    attese.delete(n);
    if (!attese.size) clearTimeout(wait); // con più comandi in attesa il tempo vale per l'ultimo
  }
  // scrive un comando nella riga senza mandarlo (per esempio «/load  btn @anna»: il numero lo mette l'amministratore)
  function scrivi(testo, cursore = testo.length) {
    if (!corpo) crea();
    input.value = testo;
    input.focus();
    input.setSelectionRange?.(cursore, cursore);
    mostraAiuto();
  }
  win.addEventListener(
    'keydown',
    e => {
      if (!(e.code === 'Backquote' || e.key === '`') || e.repeat || !admin()) return;
      // mentre si scrive in un altro campo (chat, nomi…) il tasto scrive e basta
      const t = e.target;
      if (t !== input && (t?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName || ''))) return;
      if (t === input && !box?.open) return; // nel pannello di amministrazione il tasto non fa niente
      if (box?.open) return; // dal campo della riga la chiude il suo keydown
      e.preventDefault();
      e.stopPropagation();
      apri();
    },
    true
  ); // prima di tutti: il tasto non arriva alla Lobby
  return {
    risposta,
    apri,
    chiudi,
    aperta: () => !!box?.open,
    ultimo: () => storia.at(-1) ?? null, // per il cruscotto del pannello di amministrazione
    monta,
    esegui,
    scrivi,
    utenti: () => [...conosciuti]
  };
}
