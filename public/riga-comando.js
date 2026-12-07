// Riga di comando dell'amministratore (docs/riga-di-comando.md, scelte del proprietario del 7 dicembre 2026): il tasto
// ` (Backquote, in alto a sinistra sotto Esc) la apre e la chiude, Invio manda il comando, Esc chiude; frecce su e giù
// per i comandi già scritti. Solo dal computer e solo per l'amministratore (me().security, lo dice il server nella
// sessione come per la porta della sala della sicurezza): agli altri non si apre. Il server controlla di nuovo
// (server/club/riga-comando.js). Vale nella Lobby 3D e nella Lobby classica: mentre è aperta la 3D ignora i tasti
// (comandi.js non muove niente con un dialog aperto).
// send(messaggio) → true se è partito; la risposta arriva col saldo ({comando: {ok, righe}}) e passa da risposta().
export function createCommandLine({ me, send, win = globalThis.window, doc = globalThis.document }) {
  if (!win || !doc) return { risposta() {}, apri() {}, chiudi() {}, aperta: () => false };
  let box = null,
    out = null,
    input = null,
    wait = 0;
  const storia = [];
  let pos = 0;
  const admin = () => me?.()?.security === true;
  function riga(testo, colore) {
    const p = doc.createElement('div');
    p.textContent = testo;
    if (colore) p.style.color = colore;
    out.append(p);
    while (out.childElementCount > 300) out.firstElementChild.remove();
    out.scrollTop = out.scrollHeight;
  }
  function crea() {
    box = doc.createElement('dialog');
    box.className = 'riga-comando';
    box.setAttribute('aria-label', 'Riga di comando');
    box.style.cssText =
      'position:fixed;inset:0 0 auto 0;margin:0;width:100%;max-width:none;box-sizing:border-box;padding:10px 14px 12px;border:0;border-bottom:2px solid #c9a24a;background:rgba(14,12,20,.94);color:#e8e2d0;font:14px/1.4 ui-monospace,Consolas,monospace;box-shadow:0 8px 30px #000a';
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
    input.spellcheck = false;
    input.setAttribute('aria-label', 'Comando');
    input.placeholder = '/aiuto';
    input.style.cssText =
      'flex:1;min-width:0;padding:6px 8px;border:1px solid #554a35;border-radius:6px;background:#0b0a10;color:#f6eedc;font:inherit;outline:none';
    form.append(pr, input);
    box.append(out, form);
    form.onsubmit = e => {
      e.preventDefault();
      manda();
    };
    box.oncancel = e => {
      e.preventDefault();
      chiudi();
    };
    input.addEventListener('keydown', e => {
      if (e.code === 'Backquote' || e.key === '`') {
        e.preventDefault();
        chiudi();
      } else if (e.key === 'ArrowUp' && storia.length) {
        e.preventDefault();
        pos = Math.max(0, pos - 1);
        input.value = storia[pos];
      } else if (e.key === 'ArrowDown' && storia.length) {
        e.preventDefault();
        pos = Math.min(storia.length, pos + 1);
        input.value = storia[pos] ?? '';
      }
      e.stopPropagation(); // i tasti scritti qui non arrivano alla Lobby
    });
    for (const type of ['keyup', 'pointerdown', 'pointerup', 'click', 'wheel', 'touchstart'])
      box.addEventListener(type, e => e.stopPropagation());
    doc.body.append(box);
    riga("Riga di comando · /aiuto per l'elenco · Esc per chiudere", '#9a917c');
  }
  function apri() {
    if (!admin()) return;
    if (!box) crea();
    if (box.open) return;
    if (doc.pointerLockElement) doc.exitPointerLock?.();
    box.showModal();
    input.focus();
  }
  function chiudi() {
    if (!box?.open) return;
    box.close();
  }
  function manda() {
    const testo = input.value.trim();
    if (!testo) return;
    input.value = '';
    if (storia.at(-1) !== testo) storia.push(testo);
    if (storia.length > 50) storia.shift();
    pos = storia.length;
    riga('> ' + testo, '#c9a24a');
    if (!send({ type: 'comando', testo })) {
      riga('Non collegato al server: riprova tra un attimo.', '#ff8a7a');
      return;
    }
    clearTimeout(wait);
    wait = setTimeout(() => riga('Nessuna risposta dal server.', '#ff8a7a'), 6000);
  }
  function risposta(c) {
    if (!c || !Array.isArray(c.righe)) return;
    clearTimeout(wait);
    if (!box) crea();
    for (const r of c.righe) riga(String(r), c.ok ? '#9be08f' : '#ff8a7a');
  }
  win.addEventListener(
    'keydown',
    e => {
      if (!(e.code === 'Backquote' || e.key === '`') || e.repeat || !admin()) return;
      // mentre si scrive in un altro campo (chat, nomi…) il tasto scrive e basta
      const t = e.target;
      if (t !== input && (t?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName || ''))) return;
      if (box?.open) return; // dal campo della riga la chiude il suo keydown
      e.preventDefault();
      e.stopPropagation();
      apri();
    },
    true
  ); // prima di tutti: il tasto non arriva alla Lobby
  return { risposta, apri, chiudi, aperta: () => !!box?.open };
}
