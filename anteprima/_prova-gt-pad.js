// Binotto GT, la vibrazione del DualSense e del DualSense Edge (docs/binotto-gt.md, «Fisica da pista»): per ora solo nella
// pagina di prova. Chrome su Windows non li fa vibrare coi comandi normali dei pad, quindi si parla direttamente col pad
// (WebHID): serve il permesso di chi gioca, una volta per pagina aperta. Via cavo e via Bluetooth il messaggio è diverso.
const SONY = 0x054c,
  NORMALE = 0x0ce6,
  EDGE = 0x0df2;

const TAVOLA = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
export function controllo(byte) {
  let c = 0xffffffff;
  for (const b of byte) c = TAVOLA[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// il messaggio di vibrazione (forte e leggero 0-1): { id, dati } da mandare al pad
export function messaggio(forte, leggero, { radio, edge, lungo = 47 }) {
  const corpo = new Uint8Array(47);
  // l'Edge ha la vibrazione nuova, che si accende in un altro punto
  corpo[0] = edge ? 2 : 3;
  corpo[38] = edge ? 4 : 0;
  corpo[2] = Math.round(255 * Math.max(0, Math.min(1, leggero)));
  corpo[3] = Math.round(255 * Math.max(0, Math.min(1, forte)));
  if (!radio) {
    const dati = new Uint8Array(Math.max(47, lungo));
    dati.set(corpo);
    return { id: 2, dati };
  }
  const dati = new Uint8Array(77);
  dati[0] = 2;
  dati.set(corpo, 1);
  // in fondo la somma di controllo: senza, il pad scarta tutto
  new DataView(dati.buffer).setUint32(73, controllo([0xa2, 0x31, ...dati.subarray(0, 73)]), true);
  return { id: 0x31, dati };
}

// Via Bluetooth, una volta svegliato così, il pad cambia lingua e Chrome può non leggerlo più: tasti e levette si prendono
// da qui, messi come li darebbe Chrome
export function comandiDa(d) {
  const asse = i => (d.getUint8(i) - 127.5) / 127.5,
    a = d.getUint8(8),
    b = d.getUint8(9),
    c = d.getUint8(10),
    croce = a & 15,
    tasto = si => ({ pressed: !!si, value: si ? 1 : 0 }),
    grilletto = i => ({ pressed: d.getUint8(i) > 25, value: d.getUint8(i) / 255 });
  return {
    axes: [asse(1), asse(2), asse(3), asse(4)],
    buttons: [
      tasto(a & 32), // croce
      tasto(a & 64), // cerchio
      tasto(a & 16), // quadrato
      tasto(a & 128), // triangolo
      tasto(b & 1),
      tasto(b & 2),
      grilletto(5),
      grilletto(6),
      tasto(b & 16), // Create
      tasto(b & 32), // Options
      tasto(b & 64),
      tasto(b & 128),
      tasto([7, 0, 1].includes(croce)),
      tasto([3, 4, 5].includes(croce)),
      tasto([5, 6, 7].includes(croce)),
      tasto([1, 2, 3].includes(croce)),
      tasto(c & 1)
    ]
  };
}

export function creaPad(cambia = () => {}) {
  let pad = null,
    tipo = null,
    letto = null,
    lettoAt = 0,
    voglio = [0, 0],
    scade = 0,
    ultimo = '',
    occupato = false,
    sveglio = false;
  const c_e = () => typeof navigator !== 'undefined' && !!navigator.hid;

  async function manda(f, l) {
    const { id, dati } = messaggio(f, l, tipo);
    await pad.sendReport(id, dati);
  }
  async function gira() {
    if (!pad || occupato) return;
    const [f, l] = performance.now() < scade ? voglio : [0, 0],
      ora = [f, l].map(x => Math.round(x * 40)).join();
    if (ora === ultimo) return;
    occupato = true;
    try {
      // il primo messaggio lo mette solo in ascolto
      if (!sveglio) await manda(0, 0);
      sveglio = true;
      await manda(f, l);
      ultimo = ora;
    } catch (e) {
      console.warn('Vibrazione del pad non riuscita', e);
      perso('Il pad non ha accettato la vibrazione: ' + (e?.message || e));
    }
    occupato = false;
  }
  function perso(perche) {
    pad?.close?.().catch(() => {});
    pad = letto = null;
    ultimo = '';
    sveglio = false;
    cambia(false, perche);
  }
  async function apri(d) {
    if (!d.opened) await d.open();
    const esce = d.collections.flatMap(c => c.outputReports || []),
      peso = r => (r?.items || []).reduce((t, i) => t + i.reportSize * i.reportCount, 0) / 8;
    tipo = {
      radio: esce.some(r => r.reportId === 0x31),
      edge: d.productId === EDGE,
      lungo: peso(esce.find(r => r.reportId === 2))
    };
    d.addEventListener('inputreport', e => {
      if (e.reportId !== 0x31 || e.data.byteLength < 12) return;
      letto = { id: d.productName + ' (Bluetooth)', connected: true, ...comandiDa(e.data) };
      lettoAt = performance.now();
    });
    pad = d;
    ultimo = '';
    sveglio = false;
    cambia(true, tipo.radio ? 'via Bluetooth' : 'via cavo');
    // un colpetto per dire che funziona
    voglio = [0.8, 0.6];
    scade = performance.now() + 450;
  }
  const mio = d =>
    d.vendorId === SONY &&
    [NORMALE, EDGE].includes(d.productId) &&
    d.collections.some(c => c.usagePage === 1 && c.usage === 5);
  if (c_e()) {
    setInterval(gira, 25);
    navigator.hid.addEventListener('disconnect', e => e.device === pad && perso('Pad scollegato.'));
    navigator.hid.addEventListener('connect', e => !pad && mio(e.device) && apri(e.device).catch(() => {}));
    navigator.hid
      .getDevices()
      .then(l => {
        const d = l.find(mio);
        return d && !pad && apri(d);
      })
      .catch(() => {});
    addEventListener('pagehide', () => pad && manda(0, 0).catch(() => {}));
  }
  return {
    get possibile() {
      return c_e();
    },
    get acceso() {
      return !!pad;
    },
    // va chiamata da un clic: il browser chiede quale pad
    async collega() {
      if (pad) return void ((voglio = [0.8, 0.6]), (scade = performance.now() + 450));
      try {
        const lista = await navigator.hid.requestDevice({
          filters: [NORMALE, EDGE].map(productId => ({ vendorId: SONY, productId, usagePage: 1, usage: 5 }))
        });
        const d = lista.find(mio);
        if (d) await apri(d);
        else cambia(false, 'Nessun pad scelto.');
      } catch (e) {
        perso('Non riesco ad aprire il pad: ' + (e?.message || e));
      }
    },
    // forte e leggero 0-1; se nessuno lo ripete si spegne da solo
    scuoti(f, l) {
      voglio = [f, l];
      scade = performance.now() + 160;
      gira(); // subito: l'attimo più forte di un urto dura poco
    },
    // il pad letto da qui, quando Chrome non ci riesce più
    leggi: () => (letto && performance.now() - lettoAt < 1000 ? letto : null)
  };
}
