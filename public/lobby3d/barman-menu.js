// Il menu del bar della sala poker (docs/poker.md, «Bar»): il tasto «🍸 Chiedi al barman» (dentro la sala), la lista
// delle bevande per gruppi col ghiaccio a scelta, l'ordine in fila e il suo stato; e il tasto «🍸 Bevi (F)» quando sei
// seduto al posto dove il barman ti ha lasciato il bicchiere (scelta del proprietario, 8 dicembre 2026).
import { BEVANDA, GRUPPI, MENU, conGhiaccio, cronologia } from '../bar-menu.js?v=226d4b6ead';

const STILE_TASTO =
  'position:fixed;right:12px;left:auto;width:auto;margin:0;z-index:2147483000;padding:9px 14px;border-radius:999px;border:1px solid #8a6d32;background:#151216ee;color:#eee3cc;font:600 14px system-ui,sans-serif;cursor:pointer';

export function creaMenuBar({ app, notice }) {
  const tasto = document.createElement('button');
  tasto.type = 'button';
  tasto.textContent = '🍸 Chiedi al barman';
  tasto.hidden = true;
  tasto.style.cssText = STILE_TASTO + ';top:calc(var(--ui-safe-top,0px) + 96px)';
  tasto.onclick = () => apriMenu();
  const bevi = document.createElement('button');
  bevi.type = 'button';
  bevi.hidden = true;
  bevi.style.cssText = STILE_TASTO + ';top:calc(var(--ui-safe-top,0px) + 140px)';
  const sorso = () => app.barSend?.({ action: 'sorso' });
  bevi.onclick = sorso;
  document.body.append(tasto, bevi);
  // F per bere (come la cola), quando il tasto c'è e non si sta scrivendo
  addEventListener('keydown', e => {
    if (e.code !== 'KeyF' || bevi.hidden || e.repeat || /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || ''))
      return;
    if (document.querySelector('dialog[open]')) return;
    sorso();
  });
  let menu = null;
  function stato() {
    const s = app.bar?.();
    const adesso = Date.now() + (s ? s.ora - s.qui : 0);
    const fila = s ? cronologia(s.ordini || []) : [];
    const io = String(app.me?.()?.id ?? '');
    const i = fila.findIndex(o => o.u === io && adesso < o.consegna);
    if (i < 0) return { testo: '', mio: null };
    const o = fila[i],
      nome = BEVANDA.get(o.k)?.nome || o.k;
    const davanti = fila.slice(0, i).filter(x => adesso < x.fine).length;
    return {
      mio: o,
      testo:
        adesso < o.start
          ? `In fila: ${davanti + 1}º · ${nome}`
          : adesso < o.pronto
            ? `Il barman prepara il tuo ${nome}`
            : `Il barman ti porta il ${nome}`
    };
  }
  function apriMenu() {
    if (document.pointerLockElement) document.exitPointerLock?.();
    if (!menu) menu = creaMenu();
    menu.aggiorna();
    menu.d.showModal();
  }
  function creaMenu() {
    const d = document.createElement('dialog');
    d.style.cssText =
      'background:#111014;color:#eee3cc;border:1px solid #8a6d32;border-radius:14px;padding:14px 16px;width:min(94vw,520px);max-height:86vh;font:15px system-ui,sans-serif';
    const h = document.createElement('h3');
    h.textContent = 'Chiedi al barman · tutto offerto dalla casa';
    h.style.cssText = 'margin:0 0 6px;color:#d9b45a;font-weight:600';
    const st = document.createElement('div');
    st.style.cssText = 'min-height:1.3em;margin-bottom:6px;color:#f3d98a';
    const annulla = document.createElement('button');
    annulla.type = 'button';
    annulla.textContent = 'Annulla il mio ordine';
    annulla.style.cssText =
      'margin-bottom:8px;padding:6px 10px;border-radius:8px;border:1px solid #8a6d32;background:#1d1a17;color:#eee3cc';
    annulla.onclick = () => app.barSend?.({ action: 'annulla' });
    const gl = document.createElement('label');
    gl.style.cssText = 'display:flex;gap:8px;align-items:center;margin-bottom:8px';
    const gc = document.createElement('input');
    gc.type = 'checkbox';
    gc.checked = true;
    gc.style.cssText = 'width:18px;height:18px;margin:0;flex:none';
    gl.append(gc, document.createTextNode('Con ghiaccio (dove si può scegliere)'));
    const lista = document.createElement('div');
    lista.style.cssText = 'overflow:auto;max-height:56vh;padding-right:4px';
    const tasti = [];
    for (const gruppo of GRUPPI) {
      const t = document.createElement('div');
      t.textContent = gruppo;
      t.style.cssText = 'margin:10px 0 6px;color:#d9b45a;font-weight:600';
      const box = document.createElement('div');
      box.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px';
      for (const b of MENU.filter(x => x.gruppo === gruppo)) {
        const bt = document.createElement('button');
        bt.type = 'button';
        bt.textContent = b.nome + (b.g === true ? ' 🧊' : '');
        bt.style.cssText =
          'padding:9px 8px;border-radius:10px;border:1px solid #4a3c22;background:#1d1a17;color:#eee3cc;text-align:left;cursor:pointer';
        bt.onclick = () => {
          app.barSend?.({ action: 'ordina', k: b.k, g: conGhiaccio(b, gc.checked) });
          notice?.(`Ordinato: ${b.nome}`, 'info');
          d.close();
        };
        box.append(bt);
        tasti.push(bt);
      }
      lista.append(t, box);
    }
    const chiudi = document.createElement('button');
    chiudi.type = 'button';
    chiudi.textContent = 'Chiudi';
    chiudi.style.cssText =
      'margin-top:10px;width:100%;padding:10px;border-radius:10px;border:0;background:#d9b45a;color:#111;font-weight:600;cursor:pointer';
    chiudi.onclick = () => d.close();
    d.append(h, st, annulla, gl, lista, chiudi);
    document.body.append(d);
    return {
      d,
      aggiorna() {
        const s = stato();
        st.textContent = s.testo || 'Scegli cosa bere: il barman lo prepara e te lo porta al posto.';
        const adesso = Date.now() + ((app.bar?.()?.ora || 0) - (app.bar?.()?.qui || 0));
        annulla.hidden = !(s.mio && adesso < s.mio.start);
        for (const bt of tasti) bt.disabled = !!s.mio;
      }
    };
  }
  setInterval(() => menu?.d.open && menu.aggiorna(), 1000);
  return {
    // il tasto del menu si vede solo dentro la sala
    mostraTasto(qui) {
      if (tasto.hidden === !qui) return;
      tasto.hidden = !qui;
      if (!qui && menu?.d.open) menu.d.close();
    },
    // il tasto «Bevi»: col nome della bevanda, solo seduto al posto del tuo bicchiere (testo vuoto: niente tasto)
    bevi(testo) {
      bevi.hidden = !testo;
      if (testo && bevi.textContent !== testo) bevi.textContent = testo;
    }
  };
}
