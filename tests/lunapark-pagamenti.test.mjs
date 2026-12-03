// Pagamenti del Lunapark lato telefono (public/lunapark-ponte.js, tappa 14.22; prima dentro public/app.js e senza
// prove). Il parco chiede di pagare con un messaggio; l'app chiede al server (/api/pay) e risponde al parco solo con
// la risposta vera. Provati: pagato, rifiutato dal server, senza gettoni, saldo non ancora arrivato, risposta persa e
// riprovata con lo stesso numero (così il server non fa pagare due volte), cibo con i BTN.
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM(
  '<div id="zona-overlay" hidden></div><p id="zona-status"></p><iframe id="zona-frame"></iframe>',
  { url: 'https://example.test/' }
);
const { window } = dom;
Object.assign(globalThis, { window, document: window.document, location: window.location });
globalThis.addEventListener = window.addEventListener.bind(window);
// il riquadro del parco è finto: la sua finestra raccoglie le risposte (nel finto browser un riquadro vuoto ha
// un'altra origine e i messaggi verso location.origin verrebbero scartati)
const answers = [];
const frame = {
  hidden: true,
  title: '',
  src: '',
  onload: null,
  contentWindow: { postMessage: m => answers.push(m) }
};

const { createLunaparkBridge } = await import('../public/lunapark-ponte.js');

let wallet = { btn: 3, gettoni: 2 };
let reply = null; // cosa fa il server finto alla prossima richiesta
const asked = [];
const kit = {
  $: id => (id === 'zona-frame' ? frame : window.document.getElementById(id)),
  clubAudio() {},
  err() {},
  makeLobby3D: async () => {},
  paidWallet: w => {
    if (Number.isInteger(w?.btn)) wallet = w;
  },
  request: async (path, body) => {
    asked.push({ path, ...body });
    return reply(body);
  },
  sendPresence() {},
  identity: { id: 1 },
  lobby3d: null,
  lobby3dBack: 0,
  lobby3dIdle: 0,
  onlineUsers: [],
  get walletState() {
    return wallet;
  }
};
const luna = createLunaparkBridge(kit);
luna.enterLunapark();
assert.equal(luna.lunaOpen, true);

// un messaggio come quelli del parco: data, origine e finestra che lo manda
const send = (data, origin = location.origin) => {
  const event = new window.Event('message');
  Object.assign(event, { data, origin, source: frame.contentWindow });
  window.dispatchEvent(event);
};
const pay = async data => {
  answers.length = 0;
  send(data);
  for (let i = 0; i < 20 && !answers.some(a => a?.type === 'lunapark-paid'); i++)
    await new Promise(r => setTimeout(r, 5));
  return answers.find(a => a?.type === 'lunapark-paid');
};

// 1. pagato: il server dice sì, il saldo vero arriva e il parco parte
reply = () => ({ ok: true, btn: 3, gettoni: 1 });
let a = await pay({ type: 'lunapark-pay', game: 'luna-ruota', id: 7 });
assert.equal(a.ok, true, 'pagato');
assert.equal(a.id, 7);
assert.equal(asked.at(-1).type, 'wallet-play');
assert.equal(wallet.gettoni, 1);

// 2. rifiutato dal server: il parco non parte
reply = () => ({ ok: false, btn: 3, gettoni: 1 });
a = await pay({ type: 'lunapark-pay', game: 'luna-ruota', id: 8 });
assert.equal(a.ok, false);
assert.match(a.why, /INSERT COIN|gettone/i);

// 3. senza gettoni non si chiede nemmeno al server
wallet = { btn: 3, gettoni: 0 };
const before = asked.length;
a = await pay({ type: 'lunapark-pay', game: 'luna-ruota', id: 9 });
assert.equal(a.ok, false);
assert.equal(asked.length, before, 'nessuna richiesta senza gettoni');

// 4. saldo non ancora arrivato
wallet = null;
a = await pay({ type: 'lunapark-pay', game: 'luna-ruota', id: 10 });
assert.equal(a.ok, false);
assert.match(a.why, /Saldo in arrivo/);

// 5. risposta persa (rete): il nuovo tentativo per la stessa cosa usa lo stesso numero
wallet = { btn: 3, gettoni: 2 };
reply = () => Promise.reject(new Error('rete'));
a = await pay({ type: 'lunapark-pay', game: 'luna-calcinculo', id: 11 });
assert.equal(a.ok, false);
const firstRef = asked.at(-1).ref;
reply = () => ({ ok: true, btn: 3, gettoni: 1 });
a = await pay({ type: 'lunapark-pay', game: 'luna-calcinculo', id: 12 });
assert.equal(a.ok, true);
assert.equal(asked.at(-1).ref, firstRef, 'stesso numero dopo una risposta persa');
// dopo la risposta il numero si dimentica: il giro dopo ne ha uno nuovo
await new Promise(r => setTimeout(r, 2));
reply = () => ({ ok: true, btn: 3, gettoni: 0 });
await pay({ type: 'lunapark-pay', game: 'luna-calcinculo', id: 13 });
assert.notEqual(asked.at(-1).ref, firstRef);

// 6. cibo dei chioschi: 1 BTN, richiesta wallet-pay; un nome strano non passa
wallet = { btn: 1, gettoni: 0 };
reply = () => ({ ok: true, btn: 0, gettoni: 0 });
a = await pay({ type: 'lunapark-buy', m: 'luna-gelato', id: 14 });
assert.equal(a.ok, true);
assert.equal(asked.at(-1).type, 'wallet-pay');
assert.equal(asked.at(-1).m, 'luna-gelato');
a = await pay({ type: 'lunapark-buy', m: 'GELATO!', id: 15 });
assert.equal(a.ok, false);

// 7. messaggi da un'altra pagina: ignorati
answers.length = 0;
send({ type: 'lunapark-pay', game: 'luna-ruota', id: 16 }, 'https://altro.example');
await new Promise(r => setTimeout(r, 0));
assert.equal(answers.length, 0);

console.log(
  'PASS pagamenti del Lunapark: pagato, rifiutato, senza gettoni, saldo in arrivo, risposta persa e riprovata, cibo.'
);
process.exit(0);
