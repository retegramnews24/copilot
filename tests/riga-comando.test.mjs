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
    delete: async k => store.delete(k)
  },
  blockConcurrencyWhile: fn => fn(),
  getWebSockets: () => []
};
const told = [];
const room = {
  ctx,
  env: { SECURITY_ADMIN_ID: ' 900 ' },
  lobbyHub: {
    tellWallets: async ids => void told.push(...ids),
    lobbyBroadcast: async () => {},
    lobbyPayload: async () => ({ type: 'lobby' })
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

// il nome utente cambia di persona (raro): vale l'ultimo che ha aperto l'app
await rememberUser(ctx, { id: '12', name: 'Bruno', username: 'anna_prova' });
await say(admin, '/load 7 btn @anna_prova');
assert.equal((await readWallet(ctx, bruno.attachment)).vassoio.coin.btn, 7);

console.log('riga di comando: ok');
