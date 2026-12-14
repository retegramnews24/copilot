import { initial, act, advance, nextAlarm, view } from './engine.js';
import { collectNotices } from './notify.js';
import { lobbySummary } from './summary.js';
import { collectPrizes } from './prizes.js';
import { failure, userOf, json, lobbyHub, internalHeaders } from '../server/core/worker-shared.js';
import { MSG } from '../public/messages.js';
// The existing Room namespace routes one dedicated object here. No changes to game-table storage.
export class SimulatorLeague {
  constructor(ctx, env = {}) {
    this.ctx = ctx;
    this.env = env;
  }
  // Group notices are opt-in: secret/var SIMULATOR_NOTIFY=true on the Worker. Best effort, at most once:
  // notices are always marked as produced, so switching it on later never replays old ones.
  async notify(messages) {
    if (!messages.length || this.env.SIMULATOR_NOTIFY !== 'true' || !this.env.BOT_TOKEN) return;
    const chat = String(this.env.TELEGRAM_ALLOWED_GROUP_ID || '-1001803941686');
    for (const text of messages)
      await fetch('https://api.telegram.org/bot' + this.env.BOT_TOKEN + '/sendMessage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
        signal: AbortSignal.timeout(5000)
      }).catch(() => null);
  }
  // premi in gettoni (gare vinte, campionato) alla Lobby, che li mette nel vassoio della macchinetta del cambio
  // Un premio che non arriva alla Lobby resta in coda (simulator:prizeQueue) e si rimanda alla volta dopo: prima era
  // già segnato come dato e andava perso (analisi Fable, area 12, M14). La Lobby lo paga una volta sola per chiave.
  async sendPrizes(prizes) {
    if (!this.env.ROOMS) return;
    const queued = (await this.ctx.storage.get('simulator:prizeQueue')) || [];
    const all = [...queued, ...prizes.filter(p => !queued.some(q => q.key === p.key))];
    if (!all.length) return;
    const headers = await internalHeaders(this.env),
      failed = [];
    for (const result of all)
      try {
        const res = await lobbyHub(this.env).fetch('https://internal/lobby/result', {
          method: 'POST',
          headers,
          body: JSON.stringify(result)
        });
        if (!res.ok) {
          console.error('Simulator: premio non registrato dalla Lobby', result.key, res.status);
          failed.push(result);
        }
      } catch (e) {
        console.error('Simulator: premio non inviato', result.key, e);
        failed.push(result);
      }
    if (failed.length || queued.length) {
      if (failed.length) await this.ctx.storage.put('simulator:prizeQueue', failed.slice(-50));
      else await this.ctx.storage.delete('simulator:prizeQueue');
    }
  }
  // Lo stato salvato resta in memoria (testo in `saved`) finché l'oggetto è sveglio: la pagina chiede ogni 3-15
  // secondi e prima ogni richiesta rileggeva tutti i pezzi (righe lette del piano gratuito, docs/stato.md). La
  // memoria cambia solo quando la transazione è andata a buon fine; se fallisce si rilegge.
  async transact(closure) {
    try {
      const out = await this.ctx.storage.transaction(closure);
      if (this.pending !== undefined) this.saved = this.pending;
      return out;
    } catch (e) {
      this.saved = undefined;
      throw e;
    } finally {
      this.pending = undefined;
    }
  }
  async load(tx, now) {
    if (this.saved !== undefined) return JSON.parse(this.saved);
    const count = await tx.get('simulator:parts');
    if (!count) return initial(now);
    const keys = Array.from({ length: count }, (_, i) => 'simulator:part:' + i);
    const pieces = await tx.get(keys);
    const text = keys.map(k => pieces.get(k)).join('');
    this.saved = text;
    return JSON.parse(text);
  }
  async save(tx, s, now, data = JSON.stringify(s)) {
    const parts = Math.ceil(data.length / 40000),
      old =
        this.saved !== undefined
          ? Math.ceil(this.saved.length / 40000)
          : (await tx.get('simulator:parts')) || 0;
    this.pending = data;
    const values = { 'simulator:parts': parts };
    for (let i = 0; i < parts; i++) values['simulator:part:' + i] = data.slice(i * 40000, (i + 1) * 40000);
    await tx.put(values);
    if (old > parts)
      await tx.delete(Array.from({ length: old - parts }, (_, i) => 'simulator:part:' + (parts + i)));
    const alarm = nextAlarm(s, now);
    if (alarm) await tx.setAlarm(alarm);
    else await tx.deleteAlarm();
  }
  async fetch(req) {
    const u = userOf(req);
    if (!u?.id) return json({ error: MSG.login }, 401);
    const path = new URL(req.url).pathname;
    // Lobby summary: read-only, no save, no presence update.
    if (path === '/simulator/summary') {
      if (req.method !== 'GET') return json({ error: MSG.method }, 405);
      const now = Date.now(),
        s = await this.transact(tx => this.load(tx, now));
      return json(lobbySummary(s, u.id, now));
    }
    if (!['/simulator/state', '/simulator/action'].includes(path)) return json({ error: MSG.notFound }, 404);
    if (
      (path.endsWith('state') && req.method !== 'GET') ||
      (path.endsWith('action') && req.method !== 'POST')
    )
      return json({ error: MSG.method }, 405);
    let body = null;
    try {
      if (req.method === 'POST') {
        const raw = await req.text();
        if (raw.length > 4096) return json({ error: MSG.tooBig }, 413);
        body = JSON.parse(raw);
        if (!body || typeof body !== 'object') throw Error(MSG.unreadable);
      }
      let notices = [],
        prizes = [];
      const response = await this.transact(async tx => {
        const now = Date.now(),
          s = await this.load(tx, now),
          before = JSON.stringify(s);
        advance(s, now);
        s.visitors ??= {};
        for (const [id, v] of Object.entries(s.visitors)) if (v.seen < now - 86400000) delete s.visitors[id];
        // The visitor list counts as online for 25 s: refresh it every 10 s, not on every request.
        const name = u.name || 'Utente Telegram',
          seen = body?.action === 'presence' && !body.visible ? 0 : now,
          old = s.visitors[u.id];
        if (!old || old.name !== name || !seen !== !old.seen || seen - old.seen >= 10000)
          s.visitors[u.id] = { id: u.id, name, seen };
        if (body) {
          act(s, u, body, now);
          if (body.action !== 'presence') s.revision++;
        }
        notices = collectNotices(s, now);
        prizes = collectPrizes(s);
        // A request that changed nothing (a plain read) writes nothing: Durable Object writes are billed per row.
        const after = JSON.stringify(s);
        if (after !== before) await this.save(tx, s, now, after);
        return json(view(s, u, now));
      });
      if (notices.length) this.ctx.waitUntil?.(this.notify(notices));
      await this.sendPrizes(prizes);
      return response;
    } catch (e) {
      return failure(e, 400, 'simulator');
    }
  }
  async alarm() {
    let notices = [],
      prizes = [];
    await this.transact(async tx => {
      const now = Date.now(),
        s = await this.load(tx, now);
      advance(s, now);
      s.revision++;
      notices = collectNotices(s, now);
      prizes = collectPrizes(s);
      await this.save(tx, s, now);
    });
    await this.sendPrizes(prizes);
    await this.notify(notices);
  }
}
