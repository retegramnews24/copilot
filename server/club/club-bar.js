// Bar della sala poker (docs/poker.md, «Bar»): la fila degli ordini al barman. Messaggio {type: 'bar', action}:
//   ordina (k: bevanda del menu, g: ghiaccio se si sceglie) · annulla (solo se il barman non ha ancora cominciato).
// Si ordina solo da dentro la sala; una bevanda per volta a testa; tutto gratis. Il barman porta il bicchiere dove eri
// quando hai ordinato (al bancone da dietro il bancone, al tavolo o in piedi uscendo dal bar). Menu, tempi e strada in
// public/bar-menu.js, uguali per server e telefono: l'elenco della Lobby porta la fila (bar) e l'ora del server.
// Al bancone e al tavolo il bicchiere resta al posto (posati, chiave barPosati): l'ultimo per posto, per mezz'ora.
//   sorso: chi è seduto al posto del suo bicchiere ne beve un sorso (r cala, ts è l'ora del sorso: tutti lo vedono)
import { BEVANDA, SP, consegna, cronologia, conGhiaccio, posatiDa } from '../../public/bar-menu.js';
import { inSalaPoker } from './sala-poker.js';

const MAX_FILA = 12;

// la fila senza gli ordini già finiti (il barman è tornato al banco)
async function fila(storage, now = Date.now()) {
  const ordini = (await storage.get('barOrdini')) || [];
  return cronologia(ordini, now).filter(o => o.fine > now);
}

async function posati(storage, now) {
  return posatiDa((await storage.get('barOrdini')) || [], (await storage.get('barPosati')) || [], now);
}

export async function barState(storage, now = Date.now()) {
  return {
    ora: now,
    posati: await posati(storage, now),
    ordini: (await fila(storage, now)).map(({ id, u, nome, k, g, at, d, start }) => ({
      id,
      u,
      nome,
      k,
      g,
      at,
      d,
      s: start
    }))
  };
}

export async function barMessage(room, ws, a, b) {
  if (!a.inClub || a.closed) return;
  const storage = room.ctx.storage;
  const now = Date.now();
  const u = String(a.user?.id ?? '');
  if (!u) return;
  // si salva l'inizio di ogni ordine (s): ricalcolato per quelli non ancora cominciati
  const tieni = async lista => {
    // prima i bicchieri già appoggiati dalla fila di prima (i finiti stanno per sparire dalla fila)
    await storage.put('barPosati', await posati(storage, now));
    const conti = cronologia(lista, now);
    await storage.put(
      'barOrdini',
      conti.map(({ id, u, nome, k, g, at, d, start }) => ({ id, u, nome, k, g, at, d, s: start }))
    );
    await room.lobbyHub.lobbyBroadcast();
  };
  if (b.action === 'ordina') {
    const bev = BEVANDA.get(b.k);
    const p = a.clubPose;
    if (!bev || !inSalaPoker(p)) return;
    const lista = await fila(storage, now);
    // una bevanda per volta a testa: quella di prima deve essere già arrivata
    if (lista.some(o => o.u === u && o.consegna > now) || lista.length >= MAX_FILA) return;
    const dove = consegna({ x: p.x - SP.x, z: p.z - SP.z });
    const id = ((await storage.get('barNumero')) || 0) + 1;
    await storage.put('barNumero', id);
    lista.push({
      id,
      u,
      nome: String(a.user?.name || 'Giocatore').slice(0, 24),
      k: bev.k,
      g: conGhiaccio(bev, b.g === true),
      at: now,
      d: dove
    });
    await tieni(lista);
    return;
  }
  // un sorso dal bicchiere che il barman ti ha lasciato al posto dove sei seduto (scelta del proprietario: «Bevi»)
  if (b.action === 'sorso') {
    const p = a.clubPose;
    if (!inSalaPoker(p) || now - (a.barSorsoAt || 0) < 1000) return;
    const posto = consegna({ x: p.x - SP.x, z: p.z - SP.z }).posto;
    const lista = await posati(storage, now);
    const mio = lista.find(x => x.posto === posto && x.u === u && x.r > 0);
    if (!posto || !mio) return;
    mio.r -= 1;
    mio.ts = now;
    a.barSorsoAt = now;
    ws.serializeAttachment?.(a);
    await storage.put('barPosati', lista);
    await room.lobbyHub.lobbyBroadcast();
    return;
  }
  if (b.action === 'annulla') {
    const lista = await fila(storage, now);
    const i = lista.findIndex(o => o.u === u && o.start > now);
    if (i < 0) return;
    lista.splice(i, 1);
    await tieni(lista);
  }
}
