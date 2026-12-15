// Riga di comando dell'amministratore (server/club/riga-comando.js, docs/riga-di-comando.md): /load N btn @utente mette
// N BTN nel vassoio della cassa (macchinetta del cambio) solo per quella persona, il saldo nuovo le arriva subito; solo
// l'amministratore (segreto SECURITY_ADMIN_ID) può usare i comandi; /registro e /aiuto. Passa dai messaggi veri del
// collegamento della Lobby (messaggi.js, clubMessage). Nomi finti.
import assert from 'node:assert/strict';
import { clubMessage } from '../server/club/messaggi.js';
import { rememberUser, runCommand, isAdmin, REGISTRO } from '../server/club/riga-comando.js';
import { readWallet, WALLET_START } from '../server/club/club-wallet.js';

const store = new Map();
const ctx = {
  storage: {
    get: async k => structuredClone(store.get(k)),
    put: async (k, v) => void store.set(k, structuredClone(v)),
    delete: async k => store.delete(k),
    list: async ({ prefix }) =>
      new Map([...store].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k, structuredClone(v)]))
  },
  blockConcurrencyWhile: fn => fn(),
  getWebSockets: () => live
};
const live = [],
  told = [],
  notices = [],
  backups = [];
let broadcasts = 0;
const room = {
  ctx,
  env: {
    SECURITY_ADMIN_ID: ' 900 ',
    ROOMS: {
      idFromName: name => name,
      get: name => ({
        fetch: async (url, init) => void backups.push({ name, url, body: JSON.parse(init.body) })
      })
    }
  },
  lobbyHub: {
    tellWallets: async ids => void told.push(...ids),
    lobbyBroadcast: async () => void broadcasts++,
    lobbyPayload: async () => ({ type: 'lobby' }),
    addNotice: async n => void notices.push(n)
  }
};
function socket(id, extra = {}) {
  return {
    attachment: { user: { id, name: 'P' + id }, memberId: id, inClub: false, ...extra },
    got: [],
    deserializeAttachment() {
      return structuredClone(this.attachment);
    },
    serializeAttachment(a) {
      this.attachment = structuredClone(a);
    },
    send(raw) {
      this.got.push(JSON.parse(raw));
    }
  };
}
const say = async (ws, testo) => {
  await clubMessage(room, ws, ws.deserializeAttachment(), { type: 'comando', testo });
  return ws.got.at(-1);
};

// amministratore: l'id del segreto, anche con spazi; senza segreto nessuno
assert.equal(isAdmin(room.env, 900), true);
assert.equal(isAdmin(room.env, '900'), true);
assert.equal(isAdmin(room.env, '9000'), false);
assert.equal(isAdmin({}, '900'), false);
assert.equal(isAdmin({ SECURITY_ADMIN_ID: '' }, ''), false);

// chi apre l'app viene segnato per nome utente (minuscolo); senza nome utente niente
await rememberUser(ctx, { id: '11', name: 'Anna', username: 'Anna_Prova' });
await rememberUser(ctx, { id: '12', name: 'Bruno' });
assert.deepEqual(store.get('utente:anna_prova'), { id: '11', name: 'Anna' });
assert.equal([...store.keys()].filter(k => k.startsWith('utente:')).length, 1);

const admin = socket('900', { user: { id: '900', name: 'Capo', security: true } }),
  anna = socket('11'),
  bruno = socket('12');

// chi non è amministratore: «non permesso», niente BTN, niente registro (anche se il telefono dice security)
const no = await say(anna, '/load 50 btn @anna_prova');
assert.equal(no.type, 'wallet');
assert.deepEqual(no.comando, { ok: false, righe: ['Comando non permesso.'] });
const finto = socket('12', { user: { id: '12', name: 'Bruno', security: true } });
assert.equal((await say(finto, '/aiuto')).comando.ok, false, 'security nel collegamento non basta');
assert.equal(store.get('wallet:11'), undefined);
assert.equal(store.get('comandi-registro'), undefined);
assert.deepEqual(told, []);

// /load: N BTN nel vassoio della cassa (coin), solo per quella persona; il saldo vero non cambia finché non li prende
const yes = await say(admin, '/load 50 btn @anna_prova');
assert.equal(yes.comando.ok, true);
assert.match(yes.comando.righe[0], /^Fatto: 50 BTN nella cassa di @anna_prova \(Anna\)\.$/);
let w = await readWallet(ctx, anna.attachment);
assert.deepEqual(w.vassoio.coin, { gettoni: 0, btn: 50 });
assert.equal(w.btn, WALLET_START);
assert.deepEqual(told, ['11'], 'il saldo nuovo arriva subito ai collegamenti di Anna');
assert.equal(store.get('wallet:12'), undefined, 'a Bruno niente');
// si sommano, maiuscole e senza @ o senza «btn» vanno bene
await say(admin, '/LOAD 5 BTN Anna_Prova');
await say(admin, '/load 3 @anna_prova');
w = await readWallet(ctx, anna.attachment);
assert.equal(w.vassoio.coin.btn, 58);

// errori: utente mai visto, numero sbagliato, comando sconosciuto
assert.match((await say(admin, '/load 10 btn @nessuno')).comando.righe[0], /^Utente @nessuno non trovato/);
for (const t of [
  '/load 0 btn @anna_prova',
  '/load -5 btn @anna_prova',
  '/load dieci btn @anna_prova',
  '/load'
])
  assert.deepEqual(
    (await say(admin, t)).comando,
    { ok: false, righe: ['Scrivi così: /load 50 btn @utente'] },
    t
  );
assert.match((await say(admin, '/boh')).comando.righe[0], /^Comando sconosciuto: \/boh/);
assert.equal((await say(admin, 'x'.repeat(201))).comando.righe[0], 'Comando troppo lungo.');
assert.equal((await readWallet(ctx, anna.attachment)).vassoio.coin.btn, 58, 'gli errori non danno niente');

// /aiuto: l'elenco, non va nel registro
const aiuto = (await say(admin, '/aiuto')).comando;
assert.equal(aiuto.ok, true);
assert.ok(aiuto.righe.some(r => r.startsWith('/load N btn @utente')));
assert.ok(aiuto.righe.some(r => r.startsWith('/registro')));

// /registro: tutti i comandi dell'amministratore (fatti e no) con chi e cosa; al massimo REGISTRO
const reg = (await say(admin, '/registro')).comando;
assert.equal(reg.ok, true);
assert.equal(reg.righe.length, 9, 'il comando troppo lungo non entra');
assert.match(reg.righe[0], / · Capo · \/load 50 btn @anna_prova · fatto$/);
assert.match(reg.righe[3], / · Capo · \/load 10 btn @nessuno · no: Utente @nessuno non trovato/);
for (let i = 0; i < REGISTRO + 5; i++) await runCommand(ctx, room.env, admin.attachment, '/boh');
assert.equal(store.get('comandi-registro').length, REGISTRO);

// comandi nuovi (7 dicembre 2026)
const ok = async t => {
  const r = (await say(admin, t)).comando;
  assert.equal(r.ok, true, t + ': ' + r.righe[0]);
  return r.righe;
};
const no2 = async t => {
  const r = (await say(admin, t)).comando;
  assert.equal(r.ok, false, t);
  return r.righe[0];
};
// /gettoni: N gettoni nella cassa
assert.match((await ok('/gettoni 5 @anna_prova'))[0], /^Fatto: 5 gettoni nella cassa di @anna_prova/);
assert.equal((await readWallet(ctx, anna.attachment)).vassoio.coin.gettoni, 5);
assert.equal(await no2('/gettoni 0 @anna_prova'), 'Scrivi così: /gettoni 5 @utente');
// /saldo, /lega, /premi: guardano e basta
let righe = await ok('/saldo @anna_prova');
assert.match(righe[0], new RegExp('^@anna_prova \\(Anna\\) · ' + WALLET_START + ' BTN · 0 gettoni$'));
assert.equal(righe[1], 'Nella cassa da ritirare: 58 BTN · 5 gettoni');
assert.equal(righe[2], 'Lega Giochi: non iscritto');
assert.match((await ok('/lega anna_prova'))[0], /Lega Giochi: non iscritto/);
righe = await ok('/premi @anna_prova');
assert.match(righe[1], /\+5 gettoni · amministratore$/, 'il più recente in cima');
assert.match(righe.at(-1), /\+50 BTN · amministratore$/);
assert.match(await no2('/saldo'), /^Scrivi così: \/saldo @utente/);
// per il pannello di amministrazione: gli stessi numeri in ordine (dati) e il numero del comando (rif) che torna
let c = (await say(admin, '/saldo @anna_prova')).comando;
assert.deepEqual(c.dati, {
  saldo: { utente: '@anna_prova', btn: WALLET_START, gettoni: 0, cassa: { btn: 58, gettoni: 5 }, lega: 0 }
});
assert.equal(c.rif, undefined, 'senza rif niente rif');
// /togli N btn: dal saldo, mai sotto zero
assert.match((await ok('/togli 3 btn @anna_prova'))[0], new RegExp('ora ' + (WALLET_START - 3) + ' BTN'));
assert.match(await no2('/togli 100000 btn @anna_prova'), /ha solo 97 BTN: non ho tolto niente/);
assert.equal((await readWallet(ctx, anna.attachment)).btn, WALLET_START - 3);
// /togli flipper: il punteggio dalla classifica
store.set('pinballTop', [
  { id: '11', name: 'Anna', score: 9000, at: 1 },
  { id: '12', name: 'Bruno', score: 100, at: 2 }
]);
assert.match(await no2('/togli flipper gt @anna_prova'), /non è nella classifica del flipper GT/);
const before = broadcasts;
await ok('/togli flipper gp @anna_prova');
assert.deepEqual(
  store.get('pinballTop').map(e => e.name),
  ['Bruno']
);
assert.equal(broadcasts, before + 1, 'classifica nuova a tutti');
// /record
store.set('recordTutti', { 'moto-trial': { score: 605432, id: '11', at: 0 } });
righe = await ok('/record');
assert.ok(righe.includes('Flipper Grand Prix: 100 · Bruno'));
assert.ok(righe.includes('Flipper Binotto GT: nessun record'));
assert.ok(righe.includes('Moto Trial da soli (tempo dei 10 circuiti): 10:05.432 · @anna_prova'));
// /chi, /stato, /sblocca: dai collegamenti della Lobby
assert.deepEqual(await ok('/chi'), ['Nessuno collegato adesso.']);
const closed = [];
const lobbySocket = (id, name, extra) => ({
  deserializeAttachment: () => ({ kind: 'lobby', user: { id, name }, seen: Date.now(), ...extra }),
  close: code => closed.push([id, code])
});
live.push(
  lobbySocket('11', 'Anna', { inClub: true, clubPose: { station: 'flipper-gp' } }),
  lobbySocket('12', 'Bruno', { inClub: true, clubPose: { station: 'walk' } })
);
righe = await ok('/chi');
assert.deepEqual(righe, [
  'Collegati adesso (2):',
  'Anna @anna_prova · Lobby 3D · flipper-gp',
  'Bruno · Lobby 3D, a piedi'
]);
righe = await ok('/stato');
assert.match(righe[0], /^Binottoland \d+\.\d+\.\d+ · production$/);
assert.equal(righe[1], 'Collegati adesso: 2');
assert.equal(righe[2], 'Giochi e macchine in uso: flipper-gp');
c = (await say(admin, '/chi')).comando;
assert.deepEqual(c.dati.persone, [
  { id: '11', nome: 'Anna', utente: '@anna_prova', dove: 'Lobby 3D · flipper-gp' },
  { id: '12', nome: 'Bruno', utente: null, dove: 'Lobby 3D, a piedi' }
]);
c = (await say(admin, '/stato')).comando;
assert.equal(c.dati.stato.collegati, 2);
assert.deepEqual(c.dati.stato.inUso, ['flipper-gp']);
assert.equal(c.dati.stato.ambiente, 'production');
await clubMessage(room, admin, admin.deserializeAttachment(), { type: 'comando', testo: '/chi', rif: 7 });
assert.equal(admin.got.at(-1).comando.rif, 7, 'il numero del comando torna indietro');
assert.match((await ok('/sblocca @anna_prova'))[0], /^Fatto: chiusi 1 collegamenti di @anna_prova/);
assert.deepEqual(closed, [['11', 1012]]);
// /annuncio: nella campanella di tutti
assert.match(await no2('/annuncio'), /^Scrivi così: \/annuncio/);
assert.match(await no2('/annuncio ' + 'x'.repeat(161)), /troppo lungo/);
await ok('/annuncio Stasera alle 22 riavvio di 5 minuti');
assert.equal(notices.length, 1);
assert.equal(notices[0].text, '📢 Stasera alle 22 riavvio di 5 minuti');
assert.equal(notices[0].notice, 'annuncio');
// /backup: parte fuori dal blocco, il file va in privato all'amministratore
await ok('/backup');
assert.deepEqual(backups, [
  { name: 'backup-v1', url: 'https://internal/backups/run', body: { chat: '900' } }
]);

// il nome utente cambia di persona (raro): vale l'ultimo che ha aperto l'app
await rememberUser(ctx, { id: '12', name: 'Bruno', username: 'anna_prova' });
await say(admin, '/load 7 btn @anna_prova');
assert.equal((await readWallet(ctx, bruno.attachment)).vassoio.coin.btn, 7);

console.log('riga di comando: ok');
