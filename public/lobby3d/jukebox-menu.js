// Il menu del jukebox (docs/jukebox.md): cosa suona, la ricerca su YouTube (o un link), i dischi nella giostra e la coda.
// Sul telefono in verticale sta in basso, se no a destra: il jukebox resta in vista accanto (jukebox.js, inquadra).
import { youtubeId } from '../cinema/media.js?v=fb632c8b95';
import { sigla } from '../jukebox-meccanica.js?v=87c016ce4d';

const STILE = `
.l3d-juke{position:fixed;margin:0;inset:0 0 0 auto;width:min(420px,52%);max-width:none;height:100%;max-height:none;box-sizing:border-box;
 padding:calc(var(--st,0px) + 12px) calc(var(--sr,0px) + 14px) calc(var(--sb,0px) + 12px) 14px;border:0;border-left:1px solid #8a6d32;
 background:rgba(17,14,22,.95);color:#f3efe4;font:15px system-ui,sans-serif;display:flex;flex-direction:column;gap:10px;overflow:hidden}
.l3d-juke:not([open]){display:none}
.l3d-juke.sotto{inset:auto 0 0 0;width:100%;height:52%;border-left:0;border-top:1px solid #8a6d32;border-radius:18px 18px 0 0;padding-left:calc(var(--sl,0px) + 14px);padding-top:12px}
.l3d-juke::backdrop{background:transparent}
.l3d-juke header{display:flex;align-items:center;gap:10px}
.l3d-juke h3{margin:0;flex:1;font-size:18px;color:#ffd257}
.l3d-juke h4{margin:12px 0 4px;font-size:13px;color:#ffd257;font-weight:700}
.l3d-juke .ora{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:rgba(255,255,255,.06);border-radius:12px;padding:8px 10px}
.l3d-juke .ora>div{flex:1 1 150px;min-width:0}
.l3d-juke strong,.l3d-juke small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.l3d-juke small{color:#bfb6cc;font-size:12.5px}
.l3d-juke form{display:flex;gap:8px}
.l3d-juke input[type=text]{flex:1;min-width:0;min-height:var(--h);box-sizing:border-box;padding:0 14px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:#0d0a13;color:#fff;font:16px system-ui,sans-serif}
.l3d-juke .avviso{color:#ffd9a0;font-size:13.5px}
.l3d-juke .avviso:empty{display:none}
.l3d-juke .liste{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain}
.l3d-juke .voce{display:flex;align-items:center;gap:10px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,.09)}
.l3d-juke .voce>div{flex:1;min-width:0}
.l3d-juke .voce b{flex:none;width:34px;color:#ffd257;font-size:14px}
.l3d-juke .voce button,.l3d-juke .ora button{padding:0 14px;font-size:14px}
.l3d-juke .vol{display:flex;align-items:center;gap:8px;font-size:14px}
.l3d-juke .vol input{flex:1;accent-color:#ffd257}
/* telefono in orizzontale: poco posto in altezza, scorre tutto il menu e non solo la lista */
@media (max-height:480px){.l3d-juke:not(.sotto){overflow:auto}.l3d-juke:not(.sotto) .liste{flex:none;overflow:visible}.l3d-juke:not(.sotto) .vol{order:1}.l3d-juke:not(.sotto) .liste{order:2}}
`;

// col menu aperto i tasti della Lobby sotto spariscono
const NASCOSTI = '.l3d-dock,.l3d-psx,.l3d-pdx,.l3d-moves,.l3d-stick,.l3d-act,.l3d-top';

export function creaMenuJukebox({ app, el, touch, manda, stato, volume, setVolume }) {
  const nodo = (tag, testo = '', classe = '') => {
    const n = document.createElement(tag);
    if (testo) n.textContent = testo;
    if (classe) n.className = classe;
    return n;
  };
  const tasto = (testo, fai, classe = '') => {
    const b = nodo('button', testo, classe);
    b.type = 'button';
    b.onclick = fai;
    return b;
  };
  let d = null,
    parti = null,
    risultati = null, // null: niente ricerca
    cerca = 0,
    avvisoT = 0;
  const messe = new Map(); // id → quando l'ho messa, per il tasto «Messa» subito

  function crea() {
    const stile = nodo('style');
    stile.textContent =
      STILE +
      NASCOSTI.split(',')
        .map(c => '.l3d:has(>.l3d-juke[open]) ' + c)
        .join(',') +
      '{visibility:hidden}';
    d = nodo('dialog', '', 'l3d-juke');
    d.setAttribute('aria-label', 'Jukebox');
    const testa = nodo('header');
    const x = tasto('✕', chiudi, 'tondo');
    x.setAttribute('aria-label', 'Chiudi il jukebox');
    x.autofocus = true; // sul telefono la tastiera non si apre da sola
    testa.append(nodo('h3', 'Jukebox'), x);
    const ora = nodo('div', '', 'ora');
    const form = nodo('form'),
      campo = nodo('input');
    campo.type = 'text';
    campo.placeholder = 'Titolo, cantante o link YouTube';
    campo.setAttribute('aria-label', 'Cerca una canzone');
    campo.maxLength = 200;
    campo.enterKeyHint = 'search';
    const vai = nodo('button', 'Cerca', 'l3d-oro');
    form.append(campo, vai);
    form.onsubmit = e => {
      e.preventDefault();
      trova(campo.value.trim());
      if (touch) campo.blur();
    };
    const avviso = nodo('div', '', 'avviso');
    avviso.setAttribute('role', 'status');
    const liste = nodo('div', '', 'liste');
    const vol = nodo('label', '🔊', 'vol'),
      cursore = nodo('input');
    cursore.type = 'range';
    cursore.min = 0;
    cursore.max = 100;
    cursore.value = volume();
    cursore.setAttribute('aria-label', 'Volume del jukebox, solo per te');
    cursore.oninput = () => setVolume(Number(cursore.value));
    vol.append(cursore);
    d.append(testa, ora, form, avviso, liste, vol);
    // toccando fuori si chiude; i tasti e i tocchi dentro non arrivano alla Lobby
    d.addEventListener('click', e => {
      if (e.target === d && !dentro(e)) chiudi();
    });
    for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'wheel', 'keydown', 'keyup'])
      d.addEventListener(ev, e => e.stopPropagation());
    el.append(stile, d);
    parti = { ora, avviso, liste, campo };
    addEventListener('resize', () => d.open && posto());
  }
  const dentro = e => {
    const r = d.getBoundingClientRect();
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  };
  const inPiedi = () => el.clientHeight > el.clientWidth;
  const posto = () => d.classList.toggle('sotto', inPiedi());
  function apri() {
    if (!d) crea();
    if (d.open) return;
    if (document.pointerLockElement) document.exitPointerLock?.();
    posto();
    aggiorna();
    d.showModal();
  }
  function chiudi() {
    d?.close();
  }
  function avviso(testo) {
    if (!d) return;
    parti.avviso.textContent = testo || '';
    clearTimeout(avvisoT);
    avvisoT = setTimeout(() => (parti.avviso.textContent = ''), 9000);
    messe.clear();
    aggiorna();
  }

  async function trova(q) {
    const id = youtubeId(q);
    if (id) {
      parti.campo.value = '';
      return scegli({ id });
    }
    if (q.length < 2) {
      risultati = null;
      return aggiorna();
    }
    const mio = ++cerca;
    avviso('Cerco…');
    try {
      const r = await fetch(
        '/api/cinema/youtube?' + new URLSearchParams({ mode: 'search', type: 'music', q: q.slice(0, 80) }),
        {
          headers: { Authorization: 'Bearer ' + app.token?.() },
          signal: AbortSignal.timeout(12000)
        }
      );
      const dati = await r.json();
      if (mio !== cerca) return;
      if (!r.ok) throw Error(dati.error);
      risultati = (dati.items || [])
        .filter(v => !v.live)
        .map(v => ({ id: v.id, titolo: v.name, autore: v.author }));
      avviso(risultati.length ? '' : 'Nessuna canzone trovata: prova con altre parole.');
      parti.liste.scrollTop = 0;
    } catch (e) {
      if (mio !== cerca) return;
      avviso(e.name === 'TimeoutError' || !e.message ? 'YouTube non risponde. Riprova.' : e.message);
    }
  }
  function scegli({ id, titolo, autore }) {
    if (manda({ fa: 'metti', id, titolo, autore }) === false)
      return avviso('Collegamento perso: riprova tra poco.');
    messe.set(id, Date.now());
    aggiorna();
  }

  function voce(b, v, azione) {
    const r = nodo('div', '', 'voce'),
      t = nodo('div');
    t.append(nodo('strong', v.titolo), nodo('small', v.sotto ?? v.autore));
    if (b) r.append(nodo('b', b));
    r.append(t);
    if (azione) r.append(azione);
    return r;
  }
  function metti(v, inCoda) {
    const gia = inCoda.has(v.id) || Date.now() - (messe.get(v.id) || 0) < 4000;
    const b = tasto(v.id === stato()?.brano?.id ? 'Suona' : gia ? 'In coda' : 'Metti', () => scegli(v));
    b.disabled = gia;
    b.setAttribute('aria-label', (gia ? 'Già in coda: ' : 'Metti ') + v.titolo);
    return b;
  }
  function aggiorna() {
    if (!d) return;
    const s = stato(),
      b = s?.brano;
    const testo = nodo('div');
    testo.append(
      nodo('strong', b ? b.titolo : s ? 'Non suona niente' : 'Mi collego…'),
      nodo(
        'small',
        b
          ? [b.autore, 'messa da ' + b.nome].filter(Boolean).join(' · ')
          : 'Scegli un disco o cerca una canzone'
      )
    );
    parti.ora.replaceChildren(testo);
    if (b)
      parti.ora.append(
        tasto('Salta', () => manda({ fa: 'salta', n: b.n })),
        tasto('Spegni', () => manda({ fa: 'spegni' }))
      );
    const inCoda = new Set([b?.id, ...(s?.coda || []).map(c => c.id)]);
    const liste = [];
    if (s?.coda.length)
      liste.push(
        nodo('h4', 'Dopo questa'),
        ...s.coda.map((c, i) => {
          const via = c.tua ? tasto('Togli', () => manda({ fa: 'togli', k: c.k })) : null;
          return voce(
            String(i + 1),
            { ...c, sotto: [c.autore, 'messa da ' + c.nome].filter(Boolean).join(' · ') },
            via
          );
        })
      );
    if (risultati?.length)
      liste.push(nodo('h4', 'Trovate su YouTube'), ...risultati.map(v => voce('', v, metti(v, inCoda))));
    if (s?.dischi.length)
      liste.push(
        nodo('h4', 'Dischi nel jukebox'),
        ...[...s.dischi].sort((x, y) => x.p - y.p).map(v => voce(sigla(v.p), v, metti(v, inCoda)))
      );
    const su = parti.liste.scrollTop;
    parti.liste.replaceChildren(...liste);
    parti.liste.scrollTop = su;
  }
  return {
    apri,
    chiudi,
    aggiorna,
    avviso,
    get aperto() {
      return !!d?.open;
    },
    // dove sta il menu e quanta parte dello schermo prende (da 0 a 1)
    sotto: inPiedi,
    quota: () => {
      if (!d?.open) return inPiedi() ? 0.52 : 0.4;
      return inPiedi() ? d.offsetHeight / el.clientHeight : d.offsetWidth / el.clientWidth;
    }
  };
}
