// Base comune delle stanze dei giochi online a turni: F1 on paper!, Biliardo e Golf (analisi di Fable 5.6, parte del
// server; la parte del telefono è public/gioco-link.js). Una stanza è un Durable Object per partita; la base tiene:
// - la Lobby: riassunto della partita, risultato con i vincitori, chiusura della sala;
// - il salvataggio e la sveglia: partita in attesa chiusa dopo WAIT, partita finita tenuta KEEP, in gioco la sveglia
//   all'ora del prossimo turno (nextAlarm);
// - chi c'è: quando ogni giocatore ha chiesto lo stato l'ultima volta (assente dopo AWAY);
// - le richieste: init, state, close, il gettone all'ingresso e le risposte d'errore.
// Ogni gioco ci mette solo le sue regole (create, act, advance, summary, view) e i suoi testi (config).
// Prove: tests/stanza-a-turni.test.mjs, tests/arcade-result.test.mjs e `npm run test:table-runtime`.
import { failure, userOf, json, chargeGame, lobbyPost } from '../core/worker-shared.js';
import { MSG } from '../../public/messages.js';
import { INSERT_COIN } from '../../public/coin-games.js';

export const WAIT = 1800000, // una partita in cui non entra nessuno si chiude dopo 30 minuti
  KEEP = 300000, // una partita finita resta 5 minuti
  AWAY = 20000; // chi non chiede lo stato da 20 secondi è assente

export class StanzaATurni {
  // config: { key (chiave nel salvataggio), game, coin (gioco per il gettone), label (nei messaggi del registro),
  //   closed (sala che non c'è più), closeFailed, membersOnly, ownerOnly: [in attesa, in corso] }
  constructor(ctx, env, config) {
    this.ctx = ctx;
    this.env = env;
    this.config = config;
    // quando ogni giocatore ha chiesto lo stato l'ultima volta (in memoria: dopo un riavvio si riparte da adesso)
    this.seen = new Map();
    this.boot = Date.now();
  }

  // --- da cambiare nei giochi
  // la partita nuova (init): può essere async e salvare altro (la pista di F1)
  create() {
    throw Error(MSG.unknownAction);
  }
  // un'azione (POST): true salva e aggiorna la Lobby, 'save' solo salva, false niente, null azione sconosciuta;
  // una Response si manda così com'è (per esempio il gettone che manca)
  act() {
    return null;
  }
  // le mosse dovute (tempo scaduto, assenti): true se è cambiato qualcosa
  advance() {
    return false;
  }
  // quello che vedono i telefoni (url: la richiesta, null alla creazione; user: chi chiede, per le carte segrete)
  view(m) {
    return m;
  }
  // un GET diverso da state (la pista di F1): una Response, o null
  read() {
    return null;
  }
  // prima di andare avanti (dopo il caricamento della partita)
  async prepare() {}
  owner(m) {
    return m.owner;
  }
  nextAlarm(m) {
    return m.phase === 'waiting' ? m.created + WAIT : m.phase === 'finished' ? m.finished + KEEP : m.turnAt;
  }
  // leggere e scrivere la partita nell'archivio (F1 la tiene a blocchi)
  load() {
    return this.ctx.storage.get(this.config.key);
  }
  store(m) {
    return this.ctx.storage.put(this.config.key, m);
  }
  // cancella la partita salvata e la sveglia
  async clear() {
    await this.ctx.storage.deleteAll();
    await this.ctx.storage.deleteAlarm();
  }

  // --- uguale per tutti
  // da quanti ms quel giocatore non si fa sentire (Infinity se ha abbandonato)
  absence(m, now) {
    return id => (m.gone?.includes(id) ? Infinity : now - (this.seen.get(id) ?? this.boot));
  }
  // con la chiave interna: la Lobby accetta i risultati solo da un altro oggetto del server (worker-shared.js)
  lobby(path, body) {
    return lobbyPost(this.env, path, body);
  }
  async save(m) {
    await this.store(m);
    await this.ctx.storage.setAlarm(this.nextAlarm(m));
  }
  async update(m) {
    if (m.phase === 'finished' && m.winners.length) {
      const saved = await this.lobby('result', {
        key: m.room + ':' + this.config.game,
        game: this.config.game,
        mode: 'people',
        winners: m.winners
      });
      if (!saved.ok)
        console.error(this.config.label + ': risultato non registrato dalla Lobby', m.room, saved.status);
    }
    await this.lobby('update', this.summary(m));
  }
  async remove(m) {
    const removed = await this.lobby('remove', { room: m.room });
    if (!removed.ok) throw Error(this.config.closeFailed);
    await this.clear();
  }
  // il gettone lo scala il server quando entri nella partita (analisi Fable, area 12, M4): prima si paga, poi si
  // entra; se entrare non riesce il gettone torna. fresh: entra davvero (non c'era, c'è posto)
  async payToJoin(player, fresh, join) {
    if (fresh && !(await chargeGame(this.env, player, this.config.coin)))
      return json({ error: INSERT_COIN, coin: true }, 402);
    try {
      return join();
    } catch (error) {
      if (fresh) await chargeGame(this.env, player, this.config.coin, true);
      throw error;
    }
  }
  // chi può chiudere: solo chi gioca; in attesa e in corso chi l'ha creata, o gli altri se lei non c'è più
  closeRefused(m, player, now) {
    const { membersOnly, ownerOnly } = this.config;
    if (!m.players.some(p => p.id === player)) return json({ error: membersOnly }, 403);
    const owner = this.owner(m);
    if (m.phase !== 'finished' && player !== owner && this.absence(m, now)(owner) < AWAY)
      return json({ error: m.phase === 'waiting' ? ownerOnly[0] : ownerOnly[1] }, 403);
    return null;
  }
  // le mosse dovute: se è cambiato qualcosa si salva e si dice alla Lobby
  async step(m, now) {
    if (!(await this.advance(m, now))) return false;
    await this.save(m);
    await this.update(m);
    return true;
  }
  fetch(req) {
    return this.ctx.blockConcurrencyWhile(async () => {
      const user = userOf(req);
      if (!user?.player) return json({ error: MSG.login }, 401);
      const now = Date.now(),
        url = new URL(req.url),
        action = url.pathname.split('/').at(-1);
      let m = await this.load();
      try {
        if (action === 'init' && !m && req.method === 'POST') {
          m = await this.create(await req.json(), user, now);
          await this.save(m);
          return json({ state: this.view(m, null, user), summary: this.summary(m), now });
        }
        if (!m) return json({ error: this.config.closed }, 404);
        await this.prepare();
        if (m.players.some(p => p.id === user.player)) this.seen.set(user.player, now);
        await this.step(m, now);
        if (req.method === 'GET') {
          if (action === 'state')
            return json(
              url.searchParams.get('after') === String(m.revision)
                ? { now }
                : { state: this.view(m, url, user), now }
            );
          const other = this.read(action, m);
          if (other) return other;
        }
        if (req.method !== 'POST') return json({ error: MSG.unknownAction }, 405);
        const raw = await req.text();
        if (raw.length > 512) return json({ error: MSG.tooBig }, 413);
        const body = raw ? JSON.parse(raw) : {};
        if (action === 'close') {
          const refused = this.closeRefused(m, user.player, now);
          if (refused) return refused;
          await this.remove(m);
          return json({ ok: true });
        }
        const done = await this.act(action, m, user, body, now);
        if (done instanceof Response) return done;
        if (done === null) return json({ error: MSG.unknownAction }, 404);
        if (done) await this.save(m);
        if (done === true) await this.update(m);
        return json({ state: this.view(m, url, user), now });
      } catch (error) {
        return failure(error, 409, this.config.game);
      }
    });
  }
  alarm() {
    return this.ctx.blockConcurrencyWhile(async () => {
      const m = await this.load();
      if (!m) return;
      const now = Date.now();
      if (
        (m.phase === 'waiting' && now >= m.created + WAIT) ||
        (m.phase === 'finished' && now >= m.finished + KEEP)
      ) {
        await this.remove(m);
        return;
      }
      await this.prepare();
      if (!(await this.step(m, now))) await this.save(m);
    });
  }
}
