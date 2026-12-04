// Base comune dei collegamenti ai giochi (public/gioco-link.js): riquadro, Telegram, messaggi dell'iframe e giro di
// aggiornamento con «Collegamento perso / ripreso» e partita chiusa.
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<div id="o" hidden></div><iframe id="f"></iframe>', {
  url: 'https://unit.test/',
  pretendToBeVisual: true
});
const { window } = dom;
Object.assign(globalThis, { window, document: window.document, location: window.location });
const { createGameFrame, createPoller } = await import('../public/gioco-link.js');

const calls = [];
const tg = new Proxy(
  {
    BackButton: { show: () => calls.push('back:show'), hide: () => calls.push('back:hide') },
    HapticFeedback: { impactOccurred: style => calls.push('impact:' + style) }
  },
  { get: (t, k) => t[k] ?? (() => calls.push(String(k))) }
);
const overlay = document.getElementById('o'),
  frame = document.getElementById('f');
const sent = [];
Object.defineProperty(frame, 'contentWindow', { value: { postMessage: m => sent.push(m) } });
const got = [];
const view = createGameFrame({
  tg,
  prefix: 'x',
  overlay,
  frame,
  enterFullscreen: () => calls.push('fullscreen'),
  safeInsets: () => ({ top: 7 }),
  on: { ready: d => got.push(['ready', d.n]), exit: () => got.push(['exit']) }
});
const message = data =>
  window.dispatchEvent(
    new window.MessageEvent('message', { data, origin: 'https://unit.test', source: frame.contentWindow })
  );

// chiuso: non manda niente, non ascolta niente
view.post('a');
message({ type: 'x:ready', n: 1 });
assert.deepEqual(sent, []);
assert.deepEqual(got, []);
assert.equal(view.hide(), false, 'già chiuso');

// aperto: schermo intero, niente scorrimento verticale, tasto Indietro
view.show('/gioco.html');
assert.equal(view.visible(), true);
assert.equal(frame.getAttribute('src'), '/gioco.html');
assert.deepEqual(calls.splice(0), ['fullscreen', 'disableVerticalSwipes', 'back:show']);
view.post('state', { s: 1 });
view.insets();
assert.deepEqual(sent.splice(0), [
  { type: 'x:state', s: 1 },
  { type: 'x:insets', insets: { top: 7 } }
]);

// messaggi dell'iframe: i suoi, la conferma di chiusura, la vibrazione; gli altri si ignorano
message({ type: 'x:ready', n: 2 });
message({ type: 'x:exit' });
message({ type: 'y:ready', n: 3 });
message({ type: 'x:sconosciuto' });
message({ type: 'x:racing', on: true });
message({ type: 'x:racing', on: false });
message({ type: 'x:haptic', kind: 'impact', style: 'light' });
window.dispatchEvent(
  new window.MessageEvent('message', {
    data: { type: 'x:ready', n: 4 },
    origin: 'https://altro.test',
    source: frame.contentWindow
  })
);
assert.deepEqual(got, [['ready', 2], ['exit']]);
assert.deepEqual(calls.splice(0), [
  'enableClosingConfirmation',
  'disableClosingConfirmation',
  'impact:light'
]);

// chiuso: pagina vuota, Indietro nascosto, conferma di chiusura tolta, scorrimento di nuovo
assert.equal(view.hide(), true);
assert.equal(overlay.hidden, true);
assert.equal(frame.getAttribute('src'), 'about:blank');
assert.deepEqual(calls.splice(0), ['back:hide', 'disableClosingConfirmation', 'enableVerticalSwipes']);

// giro di aggiornamento
{
  globalThis.setInterval = () => 1;
  globalThis.clearInterval = () => {};
  const net = [],
    applied = [],
    closed = [];
  let answer = async () => ({ state: { revision: 1 } }),
    away = false;
  const poller = createPoller({
    request: path => answer(path),
    every: 900,
    url: room => '/api/g/' + room + '/state',
    apply: (room, result) => applied.push([room, result.state.revision]),
    gone: room => closed.push(room),
    post: (type, payload) => net.push([type, payload.lost, payload.message]),
    away: () => away
  });
  await poller.tick();
  assert.deepEqual(applied, [], 'senza stanza niente richieste');
  poller.start('r1');
  await poller.tick();
  assert.deepEqual(applied, [['r1', 1]]);
  away = true;
  await poller.tick();
  assert.equal(applied.length, 1, 'app ridotta a icona: niente richieste');
  away = false;
  answer = async () => {
    throw Object.assign(Error('rete'), { status: 500 });
  };
  await poller.tick();
  await poller.tick();
  assert.deepEqual(net, [], 'due errori non bastano');
  await poller.tick();
  assert.deepEqual(net, [['net', true, 'Collegamento perso, riprovo…']]);
  answer = async () => {
    throw Object.assign(Error('scaduta'), { status: 401 });
  };
  await poller.tick();
  assert.match(net[1][2], /./);
  assert.notEqual(net[1][2], 'Collegamento perso, riprovo…', 'sessione scaduta: messaggio suo');
  answer = async () => ({ state: { revision: 2 } });
  await poller.tick();
  assert.deepEqual(net[2], ['net', false, 'Collegamento ripreso.']);
  assert.deepEqual(applied.at(-1), ['r1', 2]);
  answer = async () => {
    throw Object.assign(Error('chiusa'), { status: 404 });
  };
  await poller.tick();
  assert.deepEqual(closed, ['r1']);
  // risposta arrivata dopo aver cambiato stanza: si butta
  let release;
  answer = () => new Promise(ok => (release = ok));
  poller.start('r2');
  const late = poller.tick();
  poller.start('r3');
  release({ state: { revision: 9 } });
  await late;
  assert.notDeepEqual(applied.at(-1), ['r2', 9]);
  poller.stop();
  await poller.tick();
}

console.log(
  'PASS collegamenti ai giochi: riquadro, Telegram, messaggi dell’iframe, aggiornamento, errori e partita chiusa.'
);
