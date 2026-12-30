// Pannello di amministrazione della Lobby 3D (15 dicembre 2026, il proprietario: «questo pannello diventerà pannello
// amministrazione»; zone scelte da lui: Luci, Terminale, Persone, Server). Solo l'amministratore vero
// (app.me().security) e le pagine di prova dell'anteprima. Un tondo «🛠» a destra apre la finestra di lato, non
// bloccante: si cammina e si gira la visuale mentre è aperta (comandi.js lascia passare i tasti con la classe
// pannello-luci). Si apre sul cruscotto (scelta del proprietario, proposta 2): quattro riquadri coi numeri del momento
// (luci salvate, persone collegate, versione del server, ultimo comando) e gli ultimi comandi; un tocco entra nella zona,
// «←» torna al cruscotto.
// - Luci: pannello-luci.js (cursori, lampeggio, «Salva sul server»).
// - Terminale: la riga di comando (public/riga-comando.js, docs/riga-di-comando.md) dentro la finestra, anche sul
//   telefono: Tab completa, frecce per la cronologia.
// - Persone: chi è collegato (/chi), con saldo e premi, «Vai da lui» nella 3D, «Sblocca» (due tocchi) e i comandi per
//   BTN e gettoni già scritti nel terminale (il numero lo mette l'amministratore).
// - Server: versione e persone collegate (/stato), registro dei comandi, record, annuncio a tutti e backup (due tocchi).
// Le zone Persone e Server usano solo i comandi che c'erano già: il server controlla che sia l'amministratore.
import { allaFine } from '../vita.js?v=d8b7afe642';
import { creaPannelloLuci } from './pannello-luci.js?v=22ea8f0c67';

const PROVA = location.pathname.includes('/_prova');
const ZONE = [
  ['luci', '💡 Luci'],
  ['terminale', '⌨️ Terminale'],
  ['persone', '👥 Persone'],
  ['server', '🖥 Server']
];
const ORO = '#d9b45a',
  BORDO = '#8a6d32',
  FONDO = '#1d1a17',
  TESTO = '#eee3cc',
  GRIGIO = '#a99a80';
// (width, min-height e font-weight: app.css allarga ogni tasto a tutta la riga e alto 44 px)
const stileTasto = `width:auto;min-height:0;font-weight:400;margin:0;border:1px solid ${BORDO};background:${FONDO};color:${TESTO};border-radius:8px;padding:6px 10px;cursor:pointer;font:inherit;font-size:13px`;

// un pezzo di pagina con stile e testo
function pezzo(tag, stile = '', testo = '') {
  const e = document.createElement(tag);
  if (stile) e.style.cssText = stile;
  if (testo) e.textContent = testo;
  return e;
}
function tasto(testo, fai, stile = '') {
  const b = pezzo('button', stileTasto + ';' + stile, testo);
  b.type = 'button';
  b.onclick = () => fai(b);
  return b;
}
// un tasto che chiede un secondo tocco entro 5 secondi (per le cose che non si annullano)
function tastoSicuro(testo, avviso, fai) {
  let primo = 0;
  return tasto(testo, b => {
    if (performance.now() - primo > 5000) {
      primo = performance.now();
      b.textContent = '⚠️ ' + avviso + ': tocca di nuovo';
      setTimeout(() => {
        if (b.isConnected && performance.now() - primo >= 5000) b.textContent = testo;
      }, 5100);
      return;
    }
    primo = 0;
    b.textContent = testo;
    fai(b);
  });
}
// le righe di una risposta del server, verdi se è andato bene
function righe(box, c) {
  box.replaceChildren();
  if (!c) {
    box.append(pezzo('div', 'color:#ff8a7a', 'Nessuna risposta dal server.'));
    return;
  }
  for (const r of c.righe || []) box.append(pezzo('div', `color:${c.ok ? '#9be08f' : '#ff8a7a'}`, String(r)));
}

export function creaPannelloAdmin({ el, app, place, ...perLuci }) {
  const luci = creaPannelloLuci({ ...perLuci, app });
  const admin = () => app?.me?.()?.security === true;
  const consentito = () => PROVA || admin();
  const terminale = () => app?.rigaComando?.() || null;

  // ---- il tondo ----
  const tondo = document.createElement('button');
  tondo.type = 'button';
  tondo.className = 'tondo';
  tondo.textContent = '🛠';
  tondo.title = 'Pannello di amministrazione';
  tondo.setAttribute('aria-label', 'Pannello di amministrazione');
  tondo.hidden = true;
  (el.querySelector('.l3d-pdx') || el).prepend(tondo);
  setInterval(() => {
    const s = consentito();
    if (tondo.hidden === s) tondo.hidden = !s;
  }, 1000);

  // ---- la finestra ----
  const d = document.createElement('dialog');
  // pannello-luci: comandi.js lascia camminare e girare la visuale mentre è aperta
  d.className = 'pannello-luci pannello-admin';
  d.setAttribute('aria-label', 'Pannello di amministrazione');
  d.style.cssText = `background:#111014;color:${TESTO};border:1px solid ${BORDO};border-radius:14px;padding:10px 14px 14px;width:min(94vw,500px);max-height:86vh;overflow:auto;font:14px system-ui,sans-serif;user-select:none;-webkit-user-select:none;position:fixed;top:56px;right:10px;left:auto;margin:0;z-index:100`;
  document.body.append(d);
  allaFine(() => d.remove());
  // in alto: «←» (dentro una zona: torna al cruscotto), il titolo, «✕»
  const testa = pezzo(
    'div',
    'display:flex;gap:8px;align-items:center;position:sticky;top:-10px;background:#111014;padding:4px 0 8px;margin-bottom:6px;border-bottom:1px solid #2b2620;z-index:1'
  );
  const indietro = tasto('←', () => mostra('cruscotto'), 'padding:6px 12px');
  indietro.setAttribute('aria-label', 'Torna al cruscotto');
  const titolo = pezzo('div', `flex:1;color:${ORO};font-weight:600;font-size:16px`);
  const chiudi = tasto('✕', () => d.close(), 'padding:6px 12px');
  chiudi.setAttribute('aria-label', 'Chiudi il pannello');
  testa.append(indietro, titolo, chiudi);
  const corpo = pezzo('div');
  d.append(testa, corpo);
  const zone = {
    cruscotto: pezzo('div'),
    luci: luci.zona,
    terminale: pezzo('div'),
    persone: pezzo('div'),
    server: pezzo('div')
  };
  let zona = 'cruscotto';

  function mostra(z) {
    zona = z;
    indietro.hidden = z === 'cruscotto';
    titolo.textContent = z === 'cruscotto' ? 'Amministrazione' : ZONE.find(([k]) => k === z)[1];
    corpo.replaceChildren(zone[z]);
    d.scrollTop = 0;
    if (z === 'cruscotto') disegnaCruscotto();
    else if (z === 'luci') luci.apri();
    else if (z === 'terminale') disegnaTerminale();
    else if (z === 'persone') disegnaPersone();
    else disegnaServer();
  }
  // si apre sempre sul cruscotto (scelta del proprietario, 15 dicembre 2026: proposta 2 «Cruscotto a riquadri»)
  tondo.onclick = () => {
    if (d.open) return d.close();
    if (document.pointerLockElement) document.exitPointerLock?.();
    window.getSelection?.()?.removeAllRanges();
    // non bloccante: resta aperto di lato e intanto si gira la visuale col mouse
    d.show();
    mostra('cruscotto');
  };

  // ---- Cruscotto: quattro riquadri coi numeri del momento, poi gli ultimi comandi ----
  function riquadro(z, icona, nome, numero, sotto, coloreSotto = GRIGIO) {
    const r = document.createElement('button');
    r.type = 'button';
    r.className = 'riquadro-' + z;
    r.setAttribute('aria-label', nome + ': ' + numero + ', ' + sotto);
    r.style.cssText = `width:auto;min-height:0;margin:0;text-align:left;display:flex;flex-direction:column;gap:2px;padding:12px;border:1px solid ${BORDO};border-radius:12px;background:${FONDO};color:${TESTO};cursor:pointer;font:inherit;font-weight:400`;
    r.append(
      pezzo('div', 'font-size:14px', icona + ' ' + nome),
      pezzo(
        'div',
        `font-size:22px;font-weight:600;color:${ORO};white-space:nowrap;overflow:hidden;text-overflow:ellipsis`,
        numero
      ),
      pezzo('div', `font-size:12px;color:${coloreSotto}`, sotto)
    );
    r.onclick = () => mostra(z);
    return r;
  }
  async function disegnaCruscotto() {
    const box = zone.cruscotto,
      t = terminale();
    const griglia = pezzo('div', 'display:grid;grid-template-columns:1fr 1fr;gap:10px');
    const sotto = pezzo('div', 'margin-top:14px');
    box.replaceChildren(griglia, sotto);
    const disegna = (chi, stato, registro) => {
      const l = luci.riassunto();
      const ultimo = t?.ultimo?.();
      griglia.replaceChildren(
        riquadro(
          'luci',
          '💡',
          'Luci',
          String(l.voci),
          (l.server ? 'valori sul server' : 'valori del file') +
            (l.cambiate ? ` · ${l.cambiate} da salvare` : '')
        ),
        riquadro(
          'persone',
          '👥',
          'Persone',
          chi === undefined ? '…' : chi ? String(chi.length) : '—',
          chi === undefined ? 'chiedo al server' : chi ? 'collegate adesso' : 'serve il server'
        ),
        riquadro(
          'server',
          '🖥',
          'Server',
          stato === undefined ? '…' : stato ? stato.versione : '—',
          stato === undefined
            ? 'chiedo al server'
            : stato
              ? (stato.ambiente === 'staging' ? 'staging (prova)' : stato.ambiente) + ' · risponde'
              : t
                ? 'non risponde'
                : 'serve il server',
          stato ? '#9be08f' : stato === null && t ? '#ff8a7a' : GRIGIO
        ),
        riquadro(
          'terminale',
          '⌨️',
          'Terminale',
          ultimo ? ultimo.split(' ')[0] : '—',
          ultimo ? ultimo : 'nessun comando ancora'
        )
      );
      sotto.replaceChildren();
      if (registro?.length) {
        sotto.append(pezzo('div', `color:${GRIGIO};font-size:12.5px;margin-bottom:4px`, 'Ultimi comandi'));
        for (const r of registro.slice(-4).reverse())
          sotto.append(pezzo('div', 'font-size:12.5px;padding:5px 0;border-bottom:1px solid #2b2620', r));
      }
    };
    disegna();
    if (!t) return disegna(null, null);
    const [c1, c2, c3] = await Promise.all([t.esegui('/chi'), t.esegui('/stato'), t.esegui('/registro')]);
    if (zona !== 'cruscotto') return;
    const registro = c3?.ok && !/vuoto/.test(c3.righe?.[0] || '') ? c3.righe : [];
    disegna(c1?.dati?.persone ?? null, c2?.dati?.stato ?? null, registro);
  }

  const senzaServer = box =>
    box.replaceChildren(
      pezzo(
        'div',
        `color:${GRIGIO};margin:10px 0`,
        PROVA
          ? "Qui serve il server: nella pagina di prova della Lobby non c'è (prova con /_prova-comando.html)."
          : 'Il terminale non è pronto: riprova tra un attimo.'
      )
    );

  // ---- Terminale ----
  function disegnaTerminale() {
    const box = zone.terminale,
      t = terminale();
    if (!t) return senzaServer(box);
    box.replaceChildren();
    box.append(
      pezzo(
        'div',
        `color:${GRIGIO};font-size:12px;margin:4px 0 8px`,
        'Tab completa il comando o il @nome · frecce su e giù: i comandi già scritti · i suggerimenti sotto si possono toccare'
      )
    );
    const posto = pezzo('div', 'user-select:text;-webkit-user-select:text');
    box.append(posto);
    t.monta(posto);
  }
  // porta al terminale con un comando già scritto (il cursore dove va il numero)
  function scriviNelTerminale(testo, cursore) {
    mostra('terminale');
    terminale()?.scrivi(testo, cursore);
  }

  // ---- Persone ----
  async function disegnaPersone() {
    const box = zone.persone,
      t = terminale();
    if (!t) return senzaServer(box);
    box.replaceChildren(pezzo('div', `color:${GRIGIO};margin:8px 0`, 'Chiedo al server chi è collegato…'));
    const c = await t.esegui('/chi');
    if (zona !== 'persone') return;
    box.replaceChildren();
    const su = pezzo('div', 'display:flex;gap:8px;align-items:center;margin:6px 0 10px');
    const intesta = pezzo('div', `flex:1;color:${ORO};font-weight:600`);
    su.append(
      intesta,
      tasto('↻ Aggiorna', () => disegnaPersone())
    );
    box.append(su);
    const persone = c?.dati?.persone;
    if (!Array.isArray(persone)) {
      intesta.textContent = 'Persone collegate';
      const r = pezzo('div');
      righe(r, c);
      box.append(r);
    } else {
      intesta.textContent = `Collegati adesso: ${persone.length}`;
      if (!persone.length) box.append(pezzo('div', `color:${GRIGIO}`, 'Nessuno collegato adesso.'));
      for (const p of persone) box.append(scheda(p, t));
    }
    // chi non è collegato: dal nome utente
    const cerca = pezzo('div', 'margin-top:14px;padding-top:10px;border-top:1px solid #2b2620');
    cerca.append(pezzo('div', `color:${ORO};font-weight:600;margin-bottom:6px`, "Un'altra persona"));
    const riga = pezzo('div', 'display:flex;gap:6px;flex-wrap:wrap');
    const campo = document.createElement('input');
    campo.type = 'text';
    campo.placeholder = '@nome utente';
    campo.autocomplete = 'off';
    campo.autocapitalize = 'off';
    campo.spellcheck = false;
    campo.setAttribute('aria-label', 'Nome utente');
    campo.style.cssText = `margin:0;min-height:0;box-sizing:border-box;flex:1;min-width:140px;padding:6px 8px;border-radius:8px;border:1px solid ${BORDO};background:#0b0a10;color:${TESTO};font:inherit;user-select:text;-webkit-user-select:text`;
    const esito = pezzo('div', 'margin-top:6px;font-size:13px');
    const utente = () => {
      const u = campo.value.trim().replace(/^@?/, '@');
      return /^@[A-Za-z0-9_]{3,40}$/.test(u) ? u : '';
    };
    const conUtente = fai => () => {
      const u = utente();
      if (!u)
        return righe(esito, { ok: false, righe: ['Scrivi il nome utente Telegram, per esempio @anna.'] });
      fai(u);
    };
    riga.append(
      campo,
      tasto(
        'Saldo',
        conUtente(async u => righe(esito, await t.esegui('/saldo ' + u)))
      ),
      tasto(
        'Premi',
        conUtente(async u => righe(esito, await t.esegui('/premi ' + u)))
      )
    );
    cerca.append(riga, esito);
    box.append(cerca);
  }
  function scheda(p, t) {
    const s = pezzo('div', 'padding:8px 0;border-bottom:1px solid #2b2620');
    const nome = pezzo('div', 'font-weight:600');
    nome.textContent = p.nome + (p.utente ? ' ' : '');
    if (p.utente) nome.append(pezzo('span', `color:${ORO};font-weight:400`, p.utente));
    const dove = pezzo('div', `color:${GRIGIO};font-size:12.5px;margin:1px 0 6px`, p.dove);
    const tasti = pezzo('div', 'display:flex;gap:6px;flex-wrap:wrap');
    const esito = pezzo('div', 'margin-top:6px;font-size:13px');
    // «Vai da lui»: solo se cammina nella Lobby 3D (la posizione arriva con le presenze, app.peers)
    const posa = (app?.peers?.() || []).find(u => String(u.id) === p.id)?.clubPose;
    if (place && Number.isFinite(posa?.x) && Number.isFinite(posa?.z))
      tasti.append(tasto('📍 Vai da lui', () => place(posa.x + 0.9, posa.z + 0.9)));
    if (p.utente) {
      const u = p.utente;
      tasti.append(
        tasto('Saldo', async () => {
          const c = await t.esegui('/saldo ' + u);
          const x = c?.dati?.saldo;
          if (!x) return righe(esito, c);
          esito.replaceChildren(
            pezzo(
              'div',
              'color:#9be08f',
              `${x.btn} BTN · ${x.gettoni} gettoni · nella cassa: ${x.cassa.btn} BTN, ${x.cassa.gettoni} gettoni` +
                (x.lega ? ' · Lega Giochi ✓' : '')
            )
          );
        }),
        tasto('Premi', async () => righe(esito, await t.esegui('/premi ' + u))),
        tasto('+ BTN', () => scriviNelTerminale(`/load  btn ${u}`, 6)),
        tasto('+ Gettoni', () => scriviNelTerminale(`/gettoni  ${u}`, 9)),
        tastoSicuro('Sblocca', 'Chiude i suoi collegamenti', async () =>
          righe(esito, await t.esegui('/sblocca ' + u))
        )
      );
    } else
      tasti.append(
        pezzo(
          'span',
          `color:${GRIGIO};font-size:12.5px;align-self:center`,
          'senza nome utente Telegram: niente comandi'
        )
      );
    s.append(nome, dove, tasti, esito);
    return s;
  }

  // ---- Server ----
  let fps = null;
  async function disegnaServer() {
    const box = zone.server,
      t = terminale();
    if (!t) return senzaServer(box);
    box.replaceChildren(pezzo('div', `color:${GRIGIO};margin:8px 0`, 'Chiedo al server…'));
    const c = await t.esegui('/stato');
    if (zona !== 'server') return;
    box.replaceChildren();
    const sezione = testo =>
      box.append(pezzo('div', `color:${ORO};font-weight:600;margin:12px 0 6px`, testo));
    sezione('Server');
    const st = c?.dati?.stato;
    if (st) {
      const tabella = pezzo(
        'div',
        'display:grid;grid-template-columns:auto 1fr;gap:3px 12px;font-size:13.5px'
      );
      for (const [k, v] of [
        ['Versione', st.versione],
        ['Ambiente', st.ambiente === 'staging' ? 'staging (prova)' : st.ambiente],
        ['Collegati adesso', String(st.collegati)],
        ['Giochi e macchine in uso', st.inUso.length ? st.inUso.join(', ') : 'nessuno']
      ])
        tabella.append(pezzo('span', `color:${GRIGIO}`, k), pezzo('span', '', v));
      box.append(tabella);
    } else {
      const r = pezzo('div');
      righe(r, c);
      box.append(r);
    }
    // questo telefono: fotogrammi al secondo misurati mentre la zona è aperta
    sezione('Questo telefono');
    const qui = pezzo('div', 'font-size:13.5px');
    box.append(qui);
    misuraFps(qui);
    // registro, record, backup
    sezione('Comandi');
    const fila = pezzo('div', 'display:flex;gap:6px;flex-wrap:wrap');
    const uscita = pezzo(
      'div',
      'margin-top:8px;max-height:30vh;overflow:auto;font:12.5px/1.4 ui-monospace,Consolas,monospace;white-space:pre-wrap;user-select:text;-webkit-user-select:text'
    );
    fila.append(
      tasto('↻ Aggiorna', () => disegnaServer()),
      tasto('📋 Registro dei comandi', async () => righe(uscita, await t.esegui('/registro'))),
      tasto('🏆 Record', async () => righe(uscita, await t.esegui('/record'))),
      tastoSicuro('💾 Backup adesso', 'Il bot ti manda il file', async () =>
        righe(uscita, await t.esegui('/backup'))
      )
    );
    box.append(fila, uscita);
    // annuncio a tutti
    sezione('Annuncio a tutti (campanella della Lobby)');
    const riga = pezzo('div', 'display:flex;gap:6px;flex-wrap:wrap');
    const campo = document.createElement('input');
    campo.type = 'text';
    campo.maxLength = 160;
    campo.placeholder = 'Stasera alle 22 riavvio di 5 minuti';
    campo.setAttribute('aria-label', "Testo dell'annuncio");
    campo.style.cssText = `margin:0;min-height:0;box-sizing:border-box;flex:1;min-width:160px;padding:6px 8px;border-radius:8px;border:1px solid ${BORDO};background:#0b0a10;color:${TESTO};font:inherit;user-select:text;-webkit-user-select:text`;
    const esito = pezzo('div', 'margin-top:6px;font-size:13px');
    riga.append(
      campo,
      tastoSicuro('📢 Manda', 'Lo vedono tutti', async () => {
        const testo = campo.value.trim();
        if (!testo) return righe(esito, { ok: false, righe: ['Scrivi prima il testo.'] });
        const r = await t.esegui('/annuncio ' + testo);
        righe(esito, r);
        if (r?.ok) campo.value = '';
      })
    );
    box.append(riga, esito);
  }
  function misuraFps(qui) {
    cancelAnimationFrame(fps?.raf);
    let n = 0,
      da = performance.now();
    const giro = ora => {
      if (!qui.isConnected || !d.open) return;
      n++;
      if (ora - da >= 1000) {
        qui.textContent = `Fotogrammi al secondo: ${Math.round((n * 1000) / (ora - da))} · grafica ${perLuci.grafica?.() || '?'}`;
        n = 0;
        da = ora;
      }
      fps.raf = requestAnimationFrame(giro);
    };
    qui.textContent = 'Fotogrammi al secondo: misuro…';
    fps = { raf: requestAnimationFrame(giro) };
  }

  return { tondo, apri: () => tondo.onclick(), mostra };
}
