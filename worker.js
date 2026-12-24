import { holdsStool, STOOL_GRACE } from './server/club/club-stools.js';
import { machineUse } from './server/club/club-machines.js';
import { clubPose } from './server/club/posa.js';
import { removePinball } from './server/club/club-pinball.js';
import { clubMessage, NOT_MINE } from './server/club/messaggi.js';
import { BalillaHub } from './server/club/balilla-hub.js';
import { AirHockeyHub } from './server/club/airhockey-hub.js';
import { PingPongHub } from './server/club/pingpong-hub.js';
import { BowlingHub } from './server/club/bowling-hub.js';
import { FreccetteHub } from './server/club/freccette-hub.js';
import { PinballLive } from './server/club/club-pinball-live.js';
import { GtLive } from './server/club/club-gt-live.js';
import { SimulatorLeague } from './simulator/server.js';
import { memberAccess, telegramAccessTag } from './auth.js';
import { Blackboard } from './server/blackboard/blackboard-server.js';
import { Cinema } from './server/cinema/cinema-server.js';
import { TelegramCinema, cacheTelegramMedia } from './server/cinema/cinema-telegram.js';
import { YouTubeCatalog } from './server/cinema/cinema-youtube.js';
import { readCinemaMedia } from './server/cinema/cinema-media.js';
import { GolfRoom } from './server/games/golf-server.js';
import { F1Room } from './server/games/f1-server.js';
import { BiliardoRoom } from './server/games/biliardo-server.js';
import { RisikoRoom } from './server/games/risiko-server.js';
import { MotoTrialRoom } from './server/games/moto-trial-server.js';
import { BinottoGTRoom } from './server/games/binotto-gt-server.js';
import { BinottoRallyRoom } from './server/games/binotto-rally-server.js';
import { SbinnoKartRoom } from './server/games/sbinno-kart-server.js';
import { RuggineRoom } from './server/games/ruggine-server.js';
import { PongRoom } from './server/games/pong-server.js';
import { ZonaRoom } from './server/games/zona-server.js';
import { TurnNotices } from './server/lobby/turn-notices.js';
import {
  json,
  id,
  isInternal,
  INTERNAL_PATHS,
  failure,
  userOf,
  lobbyHub
} from './server/core/worker-shared.js';
import * as tables from './server/games/board/table-rules.js';
import { concluded } from './server/games/board/table-rules.js';
import { LobbyHub } from './server/lobby/lobby-hub.js';
import { handleRequest } from './api.js';
import { BackupHub, exportStorage, importStorage, encode, decode } from './server/core/backup.js';
import { TableRoom } from './server/games/board/tavolo.js';
import { withStorageCache } from './server/core/storage-cache.js';
import { MSG } from './public/messages.js';

export default {
  fetch: handleRequest,
  // Weekly cron (wrangler.jsonc → triggers): backup of all game data (backup.js).
  scheduled(_event, env, ctx) {
    ctx.waitUntil(
      env.ROOMS.get(env.ROOMS.idFromName('backup-v1')).fetch('https://internal/backups/run', {
        method: 'POST'
      })
    );
  }
};

export class Room extends TableRoom {
  constructor(ctx, env) {
    super(ctx, env); // la classe base di Cloudflare vuole il ctx vero
    // da qui in poi lo spazio passa dalla memoria: chiavi già lette non si rileggono (righe lette, storage-cache.js)
    ctx = withStorageCache(ctx);
    this.balilla = new BalillaHub(ctx);
    this.airhockey = new AirHockeyHub(ctx); // air hockey della sala giochi (docs/air-hockey.md)
    this.pingpong = new PingPongHub(ctx); // ping pong in due (docs/ping-pong.md)
    this.bowling = new BowlingHub(ctx); // bowling da 1 a 8 (docs/bowling.md)
    this.freccette = new FreccetteHub(ctx); // freccette da soli e da 2 a 8 (docs/freccette.md)
    this.pinballLive = new PinballLive(); // flipper dal vivo (docs/partite-dal-vivo.md)
    this.gtLive = new GtLive(); // Binotto GT dal vivo sugli schermi dei cabinati (docs/binotto-gt.md)
    this.ctx = ctx;
    this.env = env;
    this.moto = new MotoTrialRoom(ctx, env);
    this.gt = new BinottoGTRoom(ctx, env); // Binotto GT in più giocatori (docs/binotto-gt.md)
    this.rally = new BinottoRallyRoom(ctx, env); // Binotto Rally in più giocatori (docs/binotto-rally.md)
    this.kart = new SbinnoKartRoom(ctx, env); // Sbinno Kart in più giocatori (docs/kart.md)
    this.ruggine = new RuggineRoom(ctx, env); // Ruggine 89 in più giocatori (docs/ruggine-89.md)
    this.pong = new PongRoom(ctx, env);
    this.golf = new GolfRoom(ctx, env);
    this.f1 = new F1Room(ctx, env);
    this.biliardo = new BiliardoRoom(ctx, env);
    this.risiko = new RisikoRoom(ctx, env);
    this.cinema = new Cinema(ctx);
  }
  // Controllo dei collegamenti in diretta (sessione scaduta, uscito dal gruppo). Sulle richieste normali (poche) si fa
  // subito e si aspetta (guardSockets). Sui messaggi in diretta (passi, aste: tantissimi) al massimo ogni 5 secondi
  // e senza farli aspettare (guardSocketsSoon). In tutti e due i casi chiude solo chi Telegram dice davvero fuori
  // dal gruppo: se Telegram non risponde ("non so") il collegamento resta; a Telegram una domanda alla volta.
  guardSocketsSoon() {
    const now = Date.now();
    if (now - (this.guardAt || 0) < 5000) return;
    this.guardAt = now;
    this.guardSockets().catch(() => {});
  }
  async guardSockets() {
    const sockets = this.ctx.getWebSockets();
    if (!sockets.length) return;
    const tag = await telegramAccessTag(this.env);
    await Promise.all(
      sockets.map(async ws => {
        const a = ws.deserializeAttachment();
        if (a?.authDenied) return;
        const memberId =
          a?.memberId ||
          a?.user?.id ||
          (a?.player?.startsWith('tg:') ? a.player.slice(3) : null) ||
          (typeof a?.id === 'string' ? a.id.replace(/^tg:/, '') : null);
        let reason = null;
        if (!tag || a?.accessTag !== tag || !Number.isFinite(a?.expires) || a.expires <= Date.now())
          reason = MSG.expired;
        else if (!memberId || (await memberAccess({ id: memberId }, this.env)) === false)
          reason = 'Accesso al gruppo richiesto';
        if (reason) {
          try {
            ws.serializeAttachment({ ...a, authDenied: true });
            ws.close(4003, reason);
          } catch {}
        }
      })
    );
  }
  async fetch(req) {
    await this.guardSockets();
    const viewer = userOf(req)?.player || null;
    const path = new URL(req.url).pathname;
    // percorsi interni: solo con la chiave interna (vedi worker-shared.js)
    if (INTERNAL_PATHS.has(path) && !(await isInternal(req, this.env)))
      return json({ error: MSG.notFound }, 404);
    if (path.startsWith('/simulator/'))
      return (this.simulator ??= new SimulatorLeague(this.ctx, this.env)).fetch(req);
    if (path.startsWith('/notices/'))
      return (this.notices ??= new TurnNotices(this.ctx, this.env)).fetch(req);
    // Backup (backup.js): every object exports/imports its whole storage; 'backup-v1' keeps the snapshots.
    if (path === '/backup/export')
      return new Response(encode(await exportStorage(this.ctx.storage)), {
        headers: { 'Content-Type': 'application/json' }
      });
    if (path === '/backup/import' && req.method === 'POST') {
      const data = decode(await req.text());
      await this.ctx.blockConcurrencyWhile(() => importStorage(this.ctx.storage, data));
      // Restart this object so nothing cached in memory survives the restore.
      setTimeout(() => {
        try {
          this.ctx.abort('Ripristino dal backup');
        } catch {}
      }, 50);
      return json({ ok: true });
    }
    if (path.startsWith('/backups/')) return (this.backups ??= new BackupHub(this.ctx, this.env)).fetch(req);
    if (path === '/cinema/group-directory')
      return (this.telegramCinema ??= new TelegramCinema(this.ctx, this.env.BOT_TOKEN)).fetch(req);
    if (path === '/cinema/group-file')
      return req.method === 'POST'
        ? this.ctx.blockConcurrencyWhile(() => cacheTelegramMedia(req, this.ctx, this.env.BOT_TOKEN))
        : readCinemaMedia(req, this.ctx.storage);
    if (
      path === '/cinema/ws' ||
      ['arm', 'disarm', 'enqueue', 'asset', 'asset-ready'].some(action => path === '/cinema/group-' + action)
    )
      return this.cinema.fetch(req);
    if (path === '/cinema/youtube')
      return (this.youtube ??= new YouTubeCatalog(this.env.YOUTUBE_API_KEY)).fetch(req, viewer);
    if (path === '/blackboard/ws' || path === '/blackboard/create') return this.blackboard.fetch(req);
    if (path.startsWith('/pong/')) return this.pong.fetch(req);
    if (path.startsWith('/zona/')) return this.zona.fetch(req);
    if (new URL(req.url).pathname.startsWith('/golf/')) return this.golf.fetch(req);
    if (new URL(req.url).pathname.startsWith('/f1/')) return this.f1.fetch(req);
    if (new URL(req.url).pathname.startsWith('/biliardo/')) return this.biliardo.fetch(req);
    if (path.startsWith('/risiko/')) return this.risiko.fetch(req);
    if (new URL(req.url).pathname.startsWith('/moto-trial/')) return this.moto.fetch(req);
    if (path.startsWith('/binotto-gt/')) return this.gt.fetch(req);
    if (path.startsWith('/binotto-rally/')) return this.rally.fetch(req);
    if (path.startsWith('/sbinno-kart/')) return this.kart.fetch(req);
    if (path.startsWith('/ruggine/')) return this.ruggine.fetch(req);
    // amministrazione (solo da /api/admin/pinball, con ADMIN_TOKEN): toglie un punteggio falso dalla classifica
    if (path === '/pinball/remove' && req.method === 'POST') {
      const { table, id } = await req.json().catch(() => ({}));
      const removed = await this.ctx.blockConcurrencyWhile(() => removePinball(this.ctx, table, id));
      if (removed) await this.lobbyHub.lobbyBroadcast();
      return json({ removed });
    }
    if (
      Number(req.headers.get('Content-Length') || 0) >
      (path === '/lobby/number-connect-score' || path === '/lobby/create' ? 420000 : 4096)
    )
      return json({ error: MSG.tooBig }, 413);
    return this.ctx.blockConcurrencyWhile(async () => {
      try {
        const path = new URL(req.url).pathname;
        if (path.startsWith('/lobby/')) return this.lobbyHub.lobby(req, path);
        return await this.tableRequest(req, path, viewer);
      } catch (e) {
        return failure(e, 400, 'table');
      }
    });
  }

  summary(s) {
    return tables.tableSummary(s);
  }
  get lobbyHub() {
    return (this._lobbyHub ??= new LobbyHub(this.ctx, this.env));
  }
  // Zona Operativa (zona-server.js): creata solo nella sua Durable Object, al primo bisogno
  get zona() {
    return (this._zona ??= new ZonaRoom(this.ctx, this.env));
  }
  get blackboard() {
    return (this._blackboard ??= new Blackboard(this.ctx));
  }

  async webSocketMessage(ws, message) {
    // controllo del collegamento dal telefono: risposta subito, senza leggere niente
    if (message === 'ping') {
      try {
        ws.send('pong');
      } catch {}
      return;
    }
    this.guardSocketsSoon();
    if (ws.deserializeAttachment()?.authDenied) return;
    const a = ws.deserializeAttachment();
    const memberId =
      a?.memberId ||
      a?.user?.id ||
      (a?.player?.startsWith('tg:') ? a.player.slice(3) : null) ||
      (typeof a?.id === 'string' ? a.id.replace(/^tg:/, '') : null);
    // il gruppo lo controlla guardSocketsSoon (una volta al minuto): qui non si aspetta Telegram a ogni messaggio
    if (!memberId) {
      ws.close(4003, 'Accesso al gruppo richiesto');
      return;
    }
    if (!this.env.BOT_TOKEN || a?.accessTag !== (await telegramAccessTag(this.env))) {
      ws.close(4001, MSG.closeReopen);
      return;
    }
    if (a?.kind === 'blackboard') return this.blackboard.message(ws, message);
    if (a?.kind === 'cinema') return this.cinema.message(ws, message);
    if (a?.kind === 'moto-trial') return this.moto.message(ws, message);
    if (a?.kind === 'binotto-gt') return this.gt.message(ws, message);
    if (a?.kind === 'binotto-rally') return this.rally.message(ws, message);
    if (a?.kind === 'sbinno-kart') return this.kart.message(ws, message);
    if (a?.kind === 'ruggine') return this.ruggine.message(ws, message);
    if (a?.kind === 'pong') return this.pong.message(ws, message);
    if (a?.kind === 'zona') return this.zona.message(ws, message);
    if (a?.kind === 'biliardo') return this.biliardo.message(ws, message); // mira dal vivo (biliardo-server.js)
    if (a?.kind !== 'lobby') {
      ws.close(1008, 'Sola lettura.');
      return;
    }
    try {
      // la presenza può essere lunga fino a 2.048 caratteri (i campi della posa si controllano uno per uno), il resto
      // 512; un messaggio troppo lungo dice almeno «ti ho sentito», così non sparisci dall'elenco (analisi Fable, M5)
      if (typeof message !== 'string') return;
      if (message.length > 2048) {
        a.seen = Date.now();
        ws.serializeAttachment(a);
        return;
      }
      const b = JSON.parse(message);
      if (message.length > 512 && b?.type !== 'presence') return;
      if (b.type === 'balilla' && a.inClub && !a.closed) return this.balilla.message(ws, memberId, b);
      if (b.type === 'airhockey' && a.inClub && !a.closed) return this.airhockey.message(ws, memberId, b);
      if (b.type === 'pingpong' && a.inClub && !a.closed) return this.pingpong.message(ws, memberId, b);
      if (b.type === 'bowling' && a.inClub && !a.closed) return this.bowling.message(ws, memberId, b);
      if (b.type === 'freccette' && a.inClub && !a.closed) return this.freccette.message(ws, memberId, b);
      const club = await clubMessage(this, ws, a, b);
      if (club !== NOT_MINE) return;
      if (b.type !== 'presence') return;
      // App nascosta (away): sgabello e posto al balilla restano tuoi per un po' (il balilla libera il posto da solo
      // se il telefono tace, club-stools.js lo sgabello). Uscire dal club invece li libera subito.
      const away = !!b.away,
        wasAway = !!a.closed;
      if (away && !wasAway) a.closedAt = Date.now();
      a.inClub = b.inClub === true && !away;
      if (!a.inClub && !away) {
        delete a.stool;
        this.balilla.leave(ws);
        this.airhockey.leave(ws);
        this.pingpong.leave(ws);
        this.bowling.leave(ws);
        this.freccette.leave(ws);
      }
      if (wasAway && !away) {
        // di ritorno: lo sgabello vale ancora se non è passato troppo tempo e nessun altro l'ha preso
        const now = Date.now();
        if (
          a.stool &&
          (!a.inClub ||
            now - (a.closedAt || 0) >= STOOL_GRACE ||
            this.ctx.getWebSockets().some(other => {
              if (other === ws) return false;
              const o = other.deserializeAttachment();
              return o?.stool?.id === a.stool.id && holdsStool(o, a.stool.id, now);
            }))
        )
          delete a.stool;
        try {
          ws.send(JSON.stringify({ type: 'club-back', stool: a.stool || null }));
        } catch {}
      }
      a.room = typeof b.room === 'string' && /^[a-f0-9-]{36}$/.test(b.room) ? b.room : null;
      a.seen = Date.now();
      a.closed = !!b.away;
      a.clubPose = clubPose(b.pose, {
        closed: a.closed,
        // (solo da chi la guida adesso, deciso dal server: lobby-hub.js, catPick; analisi Fable G3)
        canGuideCat: () =>
          this.lobbyHub.catGuide === undefined || String(a.user?.id) === this.lobbyHub.catGuide,
        machineUse: pose =>
          machineUse(
            pose,
            a,
            this.ctx.getWebSockets().map(s => (s === ws ? a : s.deserializeAttachment()))
          )
      });
      // l'ultimo giro di giostra visto: a fine giro tutti scendono insieme e la posa perde «ride» prima che arrivi la
      // richiesta del premio; l'arbitro conta anche chi c'era fino a poco fa (analisi Fable, area 13, R4)
      // (in memoria, non nel collegamento: la posa lunga sta già vicina al limite dei 2 kB)
      if (a.clubPose?.ride && Number.isFinite(a.clubPose.dep) && a.user?.id != null)
        this.lobbyHub.noteRide(a.user.id, a.clubPose.ride, a.clubPose.dep);
      ws.serializeAttachment(a);
      // movimenti: messaggio piccolo con le sole persone, raccolto (al massimo ogni 200 ms)
      await this.lobbyHub.presenceBroadcast();
    } catch {}
  }
  async webSocketClose(ws, code) {
    this.guardSocketsSoon();
    const attachment = ws.deserializeAttachment();
    if (attachment?.kind === 'blackboard') return this.blackboard.close(ws);
    if (attachment?.kind === 'cinema') return this.cinema.close(ws);
    if (attachment?.kind === 'moto-trial') {
      await this.moto.close(ws);
    } else if (attachment?.kind === 'binotto-gt') {
      await this.gt.close(ws);
    } else if (attachment?.kind === 'binotto-rally') {
      await this.rally.close(ws);
    } else if (attachment?.kind === 'sbinno-kart') {
      await this.kart.close(ws);
    } else if (attachment?.kind === 'ruggine') {
      await this.ruggine.close(ws);
    } else if (attachment?.kind === 'zona') {
      this.zona.close(ws);
    } else if (attachment?.kind === 'pong') {
      await this.pong.close(ws);
    } else if (attachment?.kind === 'lobby') {
      this.balilla.leave(ws);
      this.airhockey.leave(ws);
      this.pingpong.leave(ws);
      this.bowling.leave(ws);
      this.freccette.leave(ws);
      this.pinballLive.leave(ws);
      this.gtLive.leave(ws);
      attachment.closed = true;
      ws.serializeAttachment(attachment);
      await this.lobbyHub.lobbyBroadcast();
    } else if (attachment?.player && (code === 1000 || code === 1001)) {
      await this.ctx.blockConcurrencyWhile(async () => {
        const s = await this.ctx.storage.get('state');
        if (
          s &&
          concluded(s) &&
          s.players.some(p => p.id === attachment.player) &&
          !this.hasResultViewer(s, { socket: ws })
        ) {
          await this.removeTable(s, 'dismissed');
          this.notifyTableRemoved(s.room);
        }
      });
    }
    try {
      ws.close(code === 1006 ? 1000 : code);
    } catch {}
  }
  webSocketError(ws) {
    this.balilla.leave(ws);
    this.airhockey.leave(ws);
    this.pingpong.leave(ws);
    this.bowling.leave(ws);
    this.freccette.leave(ws);
    const kind = ws.deserializeAttachment()?.kind;
    if (kind === 'blackboard') return this.blackboard.close(ws);
    if (kind === 'cinema') return this.cinema.close(ws);
    if (kind === 'moto-trial') return this.moto.close(ws);
    if (kind === 'binotto-gt') return this.gt.close(ws);
    if (kind === 'binotto-rally') return this.rally.close(ws);
    if (kind === 'sbinno-kart') return this.kart.close(ws);
    if (kind === 'ruggine') return this.ruggine.close(ws);
    if (kind === 'pong') return this.pong.close(ws);
    if (kind === 'zona') return this.zona.close(ws);
    ws.close(1011, 'Riconnettersi.');
  }
  async alarm() {
    this.guardSocketsSoon();
    if (this.ctx.id.toString() === this.env.ROOMS.idFromName('binotto-simulator-league-v1').toString())
      return (this.simulator ??= new SimulatorLeague(this.ctx, this.env)).alarm();
    if (this.ctx.id.toString() === this.env.ROOMS.idFromName('cinema-streamer-v1').toString())
      return this.cinema.alarm();
    if (this.ctx.id.toString() === this.env.ROOMS.idFromName('turn-notices-v1').toString())
      return (this.notices ??= new TurnNotices(this.ctx, this.env)).alarm();
    if (await this.ctx.storage.get('cinema-upload')) return this.ctx.storage.deleteAll();
    if (await this.ctx.storage.get('golf')) return this.golf.alarm();
    if (await this.ctx.storage.get('f1')) return this.f1.alarm();
    if (await this.ctx.storage.get('biliardo')) return this.biliardo.alarm();
    if (await this.ctx.storage.get('risiko')) return this.risiko.alarm();
    if (await this.ctx.storage.get('moto-trial')) return this.moto.alarm();
    if (await this.ctx.storage.get('binotto-gt')) return this.gt.alarm();
    if (await this.ctx.storage.get('binotto-rally')) return this.rally.alarm();
    if (await this.ctx.storage.get('sbinno-kart')) return this.kart.alarm();
    if (await this.ctx.storage.get('ruggine')) return this.ruggine.alarm();
    if (await this.ctx.storage.get('pong')) return this.pong.alarm();
    if (this.ctx.id.toString() === this.env.ROOMS.idFromName('checkmate-lobby-v1').toString())
      return this.lobbyHub.alarm();
    return this.tableAlarm();
  }
}
