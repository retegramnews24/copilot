// Bar della sala poker (docs/poker.md, «Bar»): la fila degli ordini al barman. Messaggio {type: 'bar', action}:
//   ordina (k: bevanda del menu, g: ghiaccio se si sceglie) · annulla (solo se il barman non ha ancora cominciato) ·
//   sorso (chi è seduto al posto del suo bicchiere ne beve un sorso: r cala, ts è l'ora del sorso, tutti lo vedono) ·
//   tempo (un telefono nella sala: è ora di decidere, vedi decidi in bar-menu.js).
// Si ordina solo da dentro la sala; una bevanda per volta a testa; tutto gratis. Dove portare il bicchiere si decide
// quando la bevanda è pronta (scelta del proprietario, 12 dicembre 2026): seduto al tavolo → sul tavolo davanti al
// posto; seduto al bar → sul bancone davanti allo sgabello; in piedi → in mano; andato via → al suo posto al tavolo se
// è iscritto al torneo, se no sul bancone davanti a uno sgabello libero. Il barman ritira i bicchieri vuoti.
// Menu, tempi e strada in public/bar-menu.js, uguali per server e telefono: l'elenco della Lobby porta la fila (bar) e
// l'ora del server. Al bancone e al tavolo il bicchiere resta al posto (posati, chiave barPosati): l'ultimo per posto,
// per mezz'ora, finché il barman non lo ritira.
import {
  BEVANDA,
  SP,
  conGhiaccio,
  cronologia,
  daSalvare,
  decidi,
  mettiInFila,
  postoDi,
  posatiDa
} from '../../public/bar-menu.js';
import { inSalaPoker } from './sala-poker.js';

const MAX_FILA = 12;
const ZITTO = 65000; // chi non si fa sentire da tanto non è più nella sala (come al poker)

// la fila senza le voci già finite (il barman è tornato al banco)
const fila = (ordini, now) => cronologia(ordini, now).filter(o => o.fine > now);

// chi è nella sala adesso (dall'ultima posa di ogni collegamento): u → {x, z, seduto} nelle coordinate della stanza
function presenze(ctx, now) {
  const per = new Map();
  for (const ws of ctx?.getWebSockets?.() || []) {
    let a;
    try {
      a = ws.deserializeAttachment();
    } catch {
      continue;
    }
    const u = a?.user?.id != null ? String(a.user.id) : '';
    if (!u || a.closed || !a.inClub || now - (a.seen || now) > ZITTO || !inSalaPoker(a.clubPose)) continue;
    const p = a.clubPose;
    per.set(u, { x: p.x - SP.x, z: p.z - SP.z, seduto: p.station === 'seat' });
  }
  return per;
}
async function informazioni(ctx, now) {
  const qui = presenze(ctx, now);
  const poker = (await ctx?.storage.get('poker')) || null;
  const sgabelli = new Set();
  for (const p of qui.values()) {
    const posto = p.seduto ? postoDi(p) : null;
    if (posto?.[0] === 'b') sgabelli.add(Number(posto.slice(1)));
  }
  return {
    dove: u => qui.get(String(u)) || null,
    pokerPosto: u => {
      const k = (poker?.posti || []).findIndex(p => p && String(p.id) === String(u));
      return k >= 0 ? k : null;
    },
    sgabelli
  };
}

// legge la fila e i bicchieri, decide quello che c'è da decidere e salva se è cambiato qualcosa
async function aggiorna(ctx, now) {
  const storage = ctx.storage;
  let ordini = (await storage.get('barOrdini')) || [];
  const posati = posatiDa(ordini, (await storage.get('barPosati')) || [], now);
  let numero = (await storage.get('barNumero')) || 0;
  const r = decidi(ordini, posati, now, await informazioni(ctx, now), () => ++numero);
  if (r.cambiato) {
    ordini = cronologia(r.ordini, now).map(daSalvare);
    await storage.put('barNumero', numero);
    await storage.put('barOrdini', ordini);
  }
  return { ordini, posati, cambiato: r.cambiato };
}

// lo stato del bar per l'elenco della Lobby (lobby-hub.js); ctx serve per sapere chi è nella sala
export async function barState(storage, now = Date.now(), ctx = { storage }) {
  const { ordini, posati } = await aggiorna(ctx, now);
  return { ora: now, posati, ordini: fila(ordini, now).map(daSalvare) };
}

export async function barMessage(room, ws, a, b) {
  if (!a.inClub || a.closed) return;
  const ctx = room.ctx;
  const storage = ctx.storage;
  const now = Date.now();
  const u = String(a.user?.id ?? '');
  if (!u) return;
  // si salva l'inizio di ogni voce (s): ricalcolato per quelle non ancora cominciate
  const tieni = async lista => {
    // prima i bicchieri già appoggiati dalla fila di prima (i finiti stanno per sparire dalla fila)
    await storage.put(
      'barPosati',
      posatiDa((await storage.get('barOrdini')) || [], (await storage.get('barPosati')) || [], now)
    );
    await storage.put('barOrdini', cronologia(lista, now).map(daSalvare));
    await aggiorna(ctx, now);
    await room.lobbyHub.lobbyBroadcast();
  };
  if (b.action === 'ordina') {
    const bev = BEVANDA.get(b.k);
    if (!bev || !inSalaPoker(a.clubPose)) return;
    const lista = fila((await storage.get('barOrdini')) || [], now);
    // una bevanda per volta a testa: quella di prima deve essere già arrivata
    if (lista.some(o => o.u === u && !o.rit && o.consegna > now)) return;
    if (lista.filter(o => !o.rit).length >= MAX_FILA) return;
    const id = ((await storage.get('barNumero')) || 0) + 1;
    await storage.put('barNumero', id);
    const nome = String(a.user?.name || 'Giocatore').slice(0, 24);
    await tieni(
      mettiInFila(lista, { id, u, nome, k: bev.k, g: conGhiaccio(bev, b.g === true), at: now }, now)
    );
    return;
  }
  // è ora di decidere qualcosa (una bevanda pronta, il barman arrivato da chi era in piedi): lo dice un telefono
  // nella sala, al più due volte al secondo
  if (b.action === 'tempo') {
    if (!inSalaPoker(a.clubPose) || now - (a.barTempoAt || 0) < 500) return;
    a.barTempoAt = now;
    ws.serializeAttachment?.(a);
    if ((await aggiorna(ctx, now)).cambiato) await room.lobbyHub.lobbyBroadcast();
    return;
  }
  // un sorso dal bicchiere che il barman ti ha lasciato al posto dove sei seduto (scelta del proprietario: «Bevi»);
  // finito l'ultimo sorso il barman viene a ritirare il bicchiere
  if (b.action === 'sorso') {
    const p = a.clubPose;
    if (!inSalaPoker(p) || now - (a.barSorsoAt || 0) < 1000) return;
    const posto = postoDi({ x: p.x - SP.x, z: p.z - SP.z });
    const lista = posatiDa(
      (await storage.get('barOrdini')) || [],
      (await storage.get('barPosati')) || [],
      now
    );
    const mio = lista.find(x => x.posto === posto && x.u === u && x.r > 0);
    if (!posto || !mio) return;
    mio.r -= 1;
    mio.ts = now;
    a.barSorsoAt = now;
    ws.serializeAttachment?.(a);
    await storage.put('barPosati', lista);
    await aggiorna(ctx, now);
    await room.lobbyHub.lobbyBroadcast();
    return;
  }
  if (b.action === 'annulla') {
    const lista = fila((await storage.get('barOrdini')) || [], now);
    const i = lista.findIndex(o => o.u === u && !o.rit && o.start > now);
    if (i < 0) return;
    lista.splice(i, 1);
    await tieni(lista);
  }
}
