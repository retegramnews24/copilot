// Base comune delle sale dal vivo con i collegamenti aperti (WebSocket): Moto Trial e Pong (analisi di Fable 5.6,
// parte del server; per le partite a turni c'è stanza-a-turni.js). Tiene le parti uguali:
// - i collegamenti della sala (tag) e i messaggi a tutti;
// - chi si ricollega da un'altra finestra chiude il collegamento vecchio;
// - la Lobby: riassunto, risultato (che non deve mai fermare la sala), chiusura;
// - la sala vuota si chiude dopo EMPTY_GRACE.
// Ogni gioco ci mette le sue regole: chi entra, i messaggi, la partita.
import { lobbyPost } from '../core/worker-shared.js';

export const EMPTY_GRACE = 60_000; // una sala vuota si chiude dopo un minuto

export class SalaDalVivo {
  // config: { tag (dei collegamenti e chiave nel salvataggio), label (nei messaggi del registro) }
  constructor(ctx, env, config) {
    this.ctx = ctx;
    this.env = env;
    this.config = config;
  }
  // i collegamenti aperti della sala: { socket, member }
  connections() {
    return this.ctx
      .getWebSockets(this.config.tag)
      .map(socket => ({ socket, member: socket.deserializeAttachment() }))
      .filter(({ member }) => member && !member.closed);
  }
  send(socket, packet) {
    try {
      socket.send(typeof packet === 'string' ? packet : JSON.stringify(packet));
    } catch {}
  }
  sendAll(packet, list = this.connections(), except = null) {
    const data = JSON.stringify(packet);
    for (const { socket } of list) if (socket !== except) this.send(socket, data);
  }
  // la stessa persona da un'altra finestra: il collegamento vecchio si chiude (e non conta più)
  replace(previous, reason) {
    previous.socket.serializeAttachment({ ...previous.member, closed: true });
    previous.socket.close(4000, reason);
  }
  // un collegamento nuovo nella sala: accettato, con i dati della persona; restituisce la risposta per il telefono
  accept(member) {
    const pair = new WebSocketPair(),
      socket = pair[1];
    this.ctx.acceptWebSocket(socket, [this.config.tag]);
    socket.serializeAttachment(member);
    return this.upgraded(pair);
  }
  upgraded(pair) {
    return new Response(null, {
      status: 101,
      webSocket: pair[0],
      headers: { 'Sec-WebSocket-Protocol': 'checkmate' }
    });
  }
  // collegamento chiuso: false se lo era già
  markClosed(socket) {
    const member = socket.deserializeAttachment();
    if (!member || member.closed) return false;
    socket.serializeAttachment({ ...member, closed: true });
    return member;
  }
  emptyLater() {
    return this.ctx.storage.setAlarm(Date.now() + EMPTY_GRACE);
  }
  // riassunto per la Lobby (update) o chiusura (remove)
  lobby(action, summary) {
    return lobbyPost(this.env, action, summary);
  }
  // il premio di una partita: se la Lobby non risponde lo si scrive nel registro, la sala va avanti
  async reportResult(result) {
    try {
      const res = await lobbyPost(this.env, 'result', result);
      if (!res.ok)
        console.error(this.config.label + ': risultato non registrato dalla Lobby', result.key, res.status);
    } catch (e) {
      console.error(this.config.label + ': risultato non inviato', result.key, e);
    }
  }
  // la sveglia: se nessuno è tornato la sala si chiude
  async closeIfEmpty(room, summary) {
    if (!room || this.connections().length) return false;
    await this.lobby('remove', summary);
    return true;
  }
}
