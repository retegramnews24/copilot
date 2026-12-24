// Presenze della Lobby: chi c'è, dove e cosa fa (posa nella Lobby 3D e nel Lunapark), i movimenti in messaggi
// piccoli, la guida della gatta e l'ultimo giro di giostra. Prima stava in lobby-hub.js (docs/pulizia-codice.md,
// tappa 14.13): LobbyHub estende LobbyPresence, i metodi sono gli stessi con lo stesso this.
import { telegramAccessTag } from '../../auth.js';
import { activeTable } from '../games/board/match-series.js';
import { isArcade } from '../games/board/table-rules.js';

// premi del parco: chi è sceso dalla giostra da meno di 30 secondi conta ancora come «sulla giostra» (R4)
export const LUNA_RIDE_MEMORY = 30000;
// Movimenti (analisi Fable, area 13, R11): i colori del personaggio e il posto (slot, mode, pair) non cambiano a ogni
// passo, quindi viaggiano con l'elenco intero («chi c'è») e non nei messaggi piccoli dei movimenti. Il telefono li
// rimette nella posa (POSE_LOOK in public/app.js: le due liste devono restare uguali)
export const POSE_LOOK = [
  'shirt',
  'shorts',
  'accent',
  'hair',
  'skin',
  'accessori',
  'capi',
  'slot',
  'mode',
  'pair'
];
const poseLook = p => (p ? Object.fromEntries(POSE_LOOK.filter(k => k in p).map(k => [k, p[k]])) : null);
const poseMove = p =>
  p ? Object.fromEntries(Object.entries(p).filter(([k]) => !POSE_LOOK.includes(k))) : null;
export const rosterKey = users =>
  JSON.stringify(users.map(({ clubPose, ...rest }) => ({ ...rest, look: poseLook(clubPose) })));
export const poseMap = users => new Map(users.map(u => [u.id, JSON.stringify(poseMove(u.clubPose))]));

export class LobbyPresence {
  // Persone collegate alla Lobby, con dove sono e cosa fanno (posa nella Lobby 3D, sgabello, partita)
  usersFor(tables, games, tag) {
    const unique = new Map();
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (!tag || !a || a.accessTag !== tag || a.kind !== 'lobby' || a.closed || Date.now() - a.seen > 65000)
        continue;
      const prior = unique.get(a.user.id);
      // più connessioni della stessa persona (es. una vecchia rimasta aperta in Telegram): conta quella con una
      // partita aperta, altrimenti la più recente (che porta la posizione aggiornata nella Lobby 3D)
      if (
        !prior ||
        (a.room && !prior.room) ||
        (!!a.room === !!prior.room && (a.seen || 0) >= (prior.seen || 0))
      )
        unique.set(a.user.id, a);
    }
    const users = [...unique.values()]
      .map(a => {
        const own = games.find(
          g => !isArcade(g.game) && activeTable(g) && g.players.some(p => p.id === a.user.player)
        );
        const watching = tables.find(g => g.room === a.room);
        // agli altri solo quello che serve per disegnarli: niente nome utente Telegram né scadenza della sessione
        const { id, player, name, photo, avatar } = a.user;
        return {
          id,
          player,
          name,
          ...(photo !== undefined ? { photo } : {}),
          ...(avatar !== undefined ? { avatar } : {}),
          clubPose: a.clubPose ?? null,
          stool: a.stool ?? null,
          status: own
            ? 'In partita ' + own.number
            : watching
              ? (watching.game === 'moto-trial'
                  ? 'Moto Trial '
                  : watching.game === 'binotto-gt'
                    ? 'Binotto GT '
                    : watching.game === 'binotto-rally'
                      ? 'Binotto Rally '
                      : watching.game === 'sbinno-kart'
                        ? 'Sbinno Kart '
                        : watching.game === 'ruggine-89'
                          ? 'Ruggine 89 '
                          : watching.game === 'golf'
                            ? 'Golf '
                            : watching.game === 'pong'
                              ? 'Pong '
                              : watching.game === 'f1'
                                ? 'F1 on paper! '
                                : watching.game === 'biliardo'
                                  ? 'Biliardo '
                                  : watching.game === 'risiko'
                                    ? 'Risiko '
                                    : 'Guarda ') + watching.number
              : 'In Lobby',
          game: own?.room || null,
          viewingRoom: watching?.room || null
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
    this.catInfo = this.catPick(users);
    return users;
  }
  // Birzebugia, la gatta del club (docs/gatto.md, analisi Fable G3, scelta del proprietario): chi la guida lo decide
  // il server. Resta guida chi lo è finché è nella Lobby 3D con la mappa pronta (gm), anche al flipper o al balilla;
  // se esce o nasconde l'app passa al più piccolo tra chi ha la mappa. Lo stato «bbg» passa solo dalla guida e il
  // server tiene l'ultimo: la guida nuova riparte da lì (prima chi rientrava con l'id più piccolo se la riprendeva e
  // la faceva ricomparire altrove, e chi era al flipper si credeva guida mentre gli altri ne sceglievano un'altra)
  catPick(users) {
    const ids = users.filter(u => u.clubPose?.gm).map(u => String(u.id));
    // dopo una pausa del server (ibernazione) la memoria è vuota: la guida è chi ha ancora lo stato nella sua posa
    // (lo tiene solo la guida: worker.js scarta quello degli altri)
    if (this.catGuide === undefined) {
      const had = users.find(u => u.clubPose?.gm && u.clubPose?.bbg);
      this.catGuide = had ? String(had.id) : null;
    }
    if (!ids.includes(this.catGuide)) this.catGuide = ids.sort()[0] ?? null;
    for (const u of users)
      if (u.clubPose?.bbg) {
        if (String(u.id) === this.catGuide) this.catLast = u.clubPose.bbg;
        else {
          const { bbg, ...rest } = u.clubPose;
          u.clubPose = rest;
        }
      }
    return { g: this.catGuide, ...(this.catLast ? { s: this.catLast } : {}) };
  }
  // Movimenti nella Lobby 3D (presenze): un messaggio piccolo con le sole persone, al massimo ogni 200 ms (i cambi
  // nel frattempo si raccolgono in un solo invio), e solo se le persone sono cambiate. Il pacchetto completo
  // (tavoli, chat, classifiche…) parte solo quando cambia qualcos'altro (lobbyBroadcast).
  async presenceBroadcast() {
    if (this.presenceTimer) return;
    const wait = 200 - (Date.now() - (this.presenceAt || 0));
    if (wait > 0) {
      this.presenceTimer = setTimeout(() => {
        this.presenceTimer = null;
        this.presenceBroadcast().catch(() => {});
      }, wait);
      return;
    }
    this.presenceAt = Date.now();
    const tables = this.tablesCache ?? (await this.lobbyList());
    this.tablesCache = tables;
    const tag = await telegramAccessTag(this.env);
    const users = this.usersFor(
        tables,
        tables.filter(g => g.archived || activeTable(g)),
        tag
      ),
      // chi c'è (nome, foto, stato, sgabello, colori del personaggio…) senza le pose, e le pose a parte
      roster = rosterKey(users),
      poses = poseMap(users);
    const sockets = [];
    for (const ws of this.ctx.getWebSockets())
      try {
        const a = ws.deserializeAttachment();
        if (a?.kind === 'lobby' && tag && a.accessTag === tag) sockets.push([ws, a]);
      } catch {}
    // Analisi Fable, area 12, M13: prima a ogni passo partiva a tutti l'elenco intero (nome, foto, colori di tutti),
    // 58-94 MB in un'ora. Ora l'elenco intero parte solo quando cambia chi c'è; per i movimenti un messaggio piccolo
    // con le sole pose cambiate, e solo a chi è nella Lobby 3D o nel Lunapark (chi è altrove non le disegna).
    if (roster !== this.presenceRoster) {
      this.presenceRoster = roster;
      this.presencePoses = poses;
      const message = JSON.stringify({ type: 'users', users, cat: this.catInfo, now: Date.now() }); // now: l'ora del server (M10)
      for (const [ws] of sockets)
        try {
          ws.send(message);
        } catch {}
      return;
    }
    const moved = [],
      // Analisi Fable, area 13, R1: chi prende la posa adesso (apre la 3D, torna dalla Zona) non ha ricevuto i
      // movimenti di prima: a lui parte l'elenco intero, così vede anche chi è rimasto fermo
      joined = new Set();
    for (const [id, pose] of poses) {
      const before = this.presencePoses?.get(id);
      if (before === pose) continue;
      moved.push([id, JSON.parse(pose ?? 'null')]);
      if (pose !== 'null' && (before === undefined || before === 'null')) joined.add(id);
    }
    this.presencePoses = poses;
    if (!moved.length) return;
    const now = Date.now(),
      message = JSON.stringify({ type: 'moves', moves: moved, cat: { g: this.catInfo?.g ?? null }, now }),
      full = joined.size ? JSON.stringify({ type: 'users', users, cat: this.catInfo, now }) : '';
    const movedIds = new Set(moved.map(m => m[0]));
    for (const [ws, a] of sockets)
      if (a.clubPose || movedIds.has(a.user?.id))
        try {
          ws.send(joined.has(a.user?.id) ? full : message);
        } catch {}
  }
  // l'ultimo giro di giostra visto per ogni persona (per l'arbitro dei premi del parco, R4)
  noteRide(id, ride, dep, now = Date.now()) {
    this.lastRides ??= new Map();
    this.lastRides.set(String(id), { ride, dep, at: now });
    if (this.lastRides.size > 200)
      for (const [k, v] of this.lastRides) if (now - v.at >= LUNA_RIDE_MEMORY) this.lastRides.delete(k);
  }
}
