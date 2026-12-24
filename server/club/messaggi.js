// Messaggi del club arrivati dal telefono (radio del bancone, volume dei tavoli, porta segreta, flipper, sgabelli,
// portafoglio). Prima stavano dentro worker.js, webSocketMessage (docs/pulizia-codice.md, tappa 14.11).
// room è la stanza della Lobby (worker.js, Room): ctx, env, lobbyHub e l'ultimo jackpot visto.
// Restituisce NOT_MINE se il messaggio non è del club; qualsiasi altra cosa vuol dire «fatto».
import { changeStool } from './club-stools.js';
import { rouletteMessage } from './club-roulette.js';
import { blackjackMessage } from './club-blackjack.js';
import { pokerMessage } from './club-poker.js';
import { recordPinball, resetRecordsOnce, startPinball } from './club-pinball.js';
import { enterGame, giftSeen, readWallet, serverRecord, useWallet, walletMessage } from './club-wallet.js';
import { commandMessage } from './riga-comando.js';
import {
  PER_TUTTI,
  STAZIONE_ID,
  basePoker,
  cambiaPersonali,
  canale,
  inSalaPoker,
  salaPokerState
} from './sala-poker.js';
import { barMessage } from './club-bar.js';
import { portaleMessage } from './club-portale.js';
import { jukeboxMessage } from './club-jukebox.js';
import { luciPulite } from './luci-lobby.js';
import { SVELA_BTN } from '../../public/bar-menu.js';

export const NOT_MINE = Symbol('non è del club');

// l'amministratore del club (segreto SECURITY_ADMIN_ID)
const adminSala = (room, a) =>
  !!room.env.SECURITY_ADMIN_ID && String(room.env.SECURITY_ADMIN_ID).trim() === String(a.user?.id);

export async function clubMessage(room, ws, a, b) {
  // Radio del bancone e volume dei tavoli valgono per tutto il club: al massimo un cambio ogni 4 secondi a testa,
  // così nessuno li tiene "occupati" cambiandoli di continuo.
  if ((b.type === 'table-volume' || b.type === 'club-radio') && a.inClub && !a.closed) {
    if (b.type === 'table-volume' && (!Number.isInteger(b.percent) || b.percent < 0 || b.percent > 100))
      return;
    if (
      b.type === 'club-radio' &&
      b.station !== null &&
      !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(b.station)
    )
      return;
    const now = Date.now();
    // troppo presto: solo a chi ha chiesto si rimanda lo stato vero, così il suo comando torna com'era
    if (now - (a.clubChangeAt || 0) < 4000)
      return ws.send(JSON.stringify(await room.lobbyHub.lobbyPayload()));
    a.clubChangeAt = now;
    ws.serializeAttachment(a);
    if (b.type === 'table-volume') await room.ctx.storage.put('tableVolume', b.percent);
    else await room.ctx.storage.put('clubRadio', b.station);
    await room.lobbyHub.lobbyBroadcast();
    return;
  }
  // Porta segreta della sala sicurezza (security-room.js): uno stato solo, sul server, come la radio (analisi Fable,
  // area 12, M8). La apre o la chiude l'admin (segreto SECURITY_ADMIN_ID) o chi è dentro la stanza (ultima posa);
  // al massimo un cambio al secondo a testa
  if (b.type === 'secret-door' && typeof b.open === 'boolean' && a.inClub && !a.closed) {
    const p = a.clubPose,
      inside = p && Number.isFinite(p.x) && Number.isFinite(p.z) && p.z > 6.15 && p.x > -19.05 && p.x < -10.4,
      admin =
        !!room.env.SECURITY_ADMIN_ID && String(room.env.SECURITY_ADMIN_ID).trim() === String(a.user?.id);
    const now = Date.now();
    // da fuori la apre anche chi ha almeno 150 BTN nel saldo (scelta del proprietario, 8 dicembre 2026)
    const ricco = !admin && !inside && ((await readWallet(room.ctx, a))?.btn | 0) >= SVELA_BTN;
    if ((!admin && !inside && !ricco) || now - (a.doorAt || 0) < 1000)
      return ws.send(JSON.stringify(await room.lobbyHub.lobbyPayload()));
    a.doorAt = now;
    ws.serializeAttachment(a);
    await room.ctx.storage.put('secretDoor', b.open);
    await room.lobbyHub.lobbyBroadcast();
    return;
  }
  // Sala poker (la stanza segreta, docs/poker.md): luci in due gruppi (colore 0-7 e intensità 0-100), caminetto e
  // musica accesi o spenti. Uno stato solo, uguale per tutti; lo cambia solo chi è dentro la sala (ultima posa), al
  // massimo 8 cambi al secondo a testa (i cursori mandano mentre si trascinano). Gli altri cambiano solo musica,
  // stazione e canale del televisore (PER_TUTTI); il resto solo l'amministratore (scelta del proprietario).
  if (b.type === 'sala-poker' && a.inClub && !a.closed) {
    const now = Date.now();
    if (!inSalaPoker(a.clubPose) || now - (a.pokerRoomAt || 0) < 120) return;
    const admin = adminSala(room, a);
    if (!admin)
      b = Object.fromEntries(Object.entries(b).filter(([k]) => k === 'type' || PER_TUTTI.includes(k)));
    const s = salaPokerState(await room.ctx.storage.get('salaPoker'));
    const luce = v =>
      v && Number.isInteger(v.c) && v.c >= 0 && v.c < 8 && Number.isInteger(v.i) && v.i >= 0 && v.i <= 100
        ? { c: v.c, i: v.i }
        : null;
    let cambiato = false;
    for (const k of ['lampadario', 'applique'])
      if (b[k] !== undefined && luce(b[k])) ((s[k] = luce(b[k])), (cambiato = true));
    for (const k of ['fuoco', 'musica', 'tende'])
      if (typeof b[k] === 'boolean') ((s[k] = b[k]), (cambiato = true));
    // stazione della musica (dalla lista della radio) e canale del televisore (dai preferiti del cinema; null = spento)
    if (typeof b.stazione === 'string' && STAZIONE_ID.test(b.stazione))
      ((s.stazione = b.stazione), (cambiato = true));
    if (b.tv === null || (b.tv && canale(b.tv))) ((s.tv = b.tv && canale(b.tv)), (cambiato = true));
    // volume dello scoppiettio del caminetto: uguale per tutti, come la radio (scelta del proprietario)
    if (Number.isInteger(b.volumeFuoco) && b.volumeFuoco >= 0 && b.volumeFuoco <= 100)
      ((s.volumeFuoco = b.volumeFuoco), (cambiato = true));
    // valori base: li salva solo l'amministratore (pannello dei valori base); «Impostazioni base» dal tablet li rimette
    if (b.base && typeof b.base === 'object' && admin) {
      await room.ctx.storage.put('salaPokerBase', basePoker(b.base));
      cambiato = true;
    }
    if (b.reset === true) {
      const base = basePoker(await room.ctx.storage.get('salaPokerBase'));
      for (const k of ['lampadario', 'applique', 'fuoco', 'musica', 'tende', 'volumeFuoco']) s[k] = base[k];
      cambiato = true;
    }
    if (!cambiato) return;
    a.pokerRoomAt = now;
    ws.serializeAttachment(a);
    await room.ctx.storage.put('salaPoker', s);
    await room.lobbyHub.lobbyBroadcast();
    return;
  }
  // sala poker, valori personali di ognuno (volume della musica e della TV, luci della città): salvati sul server, così
  // restano anche cambiando telefono o dopo un riavvio (scelta del proprietario). {get: true} li chiede indietro.
  if (b.type === 'sala-poker-pref' && a.inClub && !a.closed) {
    const id = String(a.user?.id ?? '');
    if (!id) return;
    const chiave = 'salaPokerPref:' + id;
    const vecchie = await room.ctx.storage.get(chiave);
    // si parte dai valori base; le luci della città le sceglie solo l'amministratore
    const come = { base: await room.ctx.storage.get('salaPokerBase'), admin: adminSala(room, a) };
    if (b.get === true)
      return ws.send(JSON.stringify({ type: 'sala-poker-pref', ...cambiaPersonali(vecchie, {}, come) }));
    const now = Date.now();
    if (now - (a.pokerPrefAt || 0) < 250) return;
    a.pokerPrefAt = now;
    ws.serializeAttachment(a);
    await room.ctx.storage.put(chiave, cambiaPersonali(vecchie, b, come));
    return;
  }
  // valori base delle luci della Lobby 3D (pannello delle luci, luci-lobby.js): li salva solo l'amministratore, al
  // massimo uno al secondo, e valgono subito per tutti
  if (b.type === 'luci-base' && a.inClub && !a.closed) {
    const now = Date.now();
    if (!adminSala(room, a) || now - (a.luciAt || 0) < 1000) return;
    const valori = luciPulite(b.valori);
    if (!valori) return;
    a.luciAt = now;
    ws.serializeAttachment(a);
    await room.ctx.storage.put('luciBase', { valori, quando: now });
    await room.lobbyHub.lobbyBroadcast();
    return;
  }
  // bar della sala poker: ordini al barman (club-bar.js)
  if (b.type === 'bar') {
    await barMessage(room, ws, a, b);
    return;
  }
  // flipper della Lobby 3D: la partita si annuncia all'inizio, poi il punteggio di fine partita entra nella
  // classifica (top 10 con il nome) se è possibile per il tempo giocato
  // (l'inizio si salva per persona, non nel collegamento: vedi club-pinball.js)
  // Il telefono tiene il messaggio finché non arriva {type:'ack', ref} e lo rimanda dopo ogni riapertura
  // (public/lobby-link.js): si conferma anche quando il punteggio non entra, così non lo rimanda per sempre.
  const ack = () => Number.isInteger(b.ref) && ws.send(JSON.stringify({ type: 'ack', ref: b.ref }));
  // flipper dal vivo: le fotografie della partita a chi guarda da vicino (club-pinball-live.js)
  if (b.type === 'pinball-live' || b.type === 'pinball-watch') {
    room.pinballLive?.message(ws, a, b);
    return;
  }
  // Binotto GT dal vivo: le posizioni delle auto a chi guarda il cabinato da vicino (club-gt-live.js)
  if (b.type === 'gt-live' || b.type === 'gt-watch') {
    room.gtLive?.message(ws, a, b);
    return;
  }
  if (b.type === 'pinball-start' && a.inClub && !a.closed) {
    const table = b.table === 'gt' ? 'gt' : 'gp';
    let paid = true;
    // il gettone lo scala il server all'inizio della partita (consuma quello messo dal telefono, analisi Fable M4)
    await room.ctx.blockConcurrencyWhile(() =>
      startPinball(
        room.ctx,
        a,
        table,
        Number.isInteger(b.ref) ? b.ref : null,
        async () => (paid = await enterGame(room.ctx, a.user?.id, 'flipper-' + table))
      )
    );
    ack();
    if (!paid) ws.send(JSON.stringify(walletMessage(await readWallet(room.ctx, a), { coin: 'flipper' })));
    return;
  }
  if (b.type === 'pinball-score' && a.inClub && !a.closed) {
    const table = b.table === 'gt' ? 'gt' : 'gp';
    // record personale battuto: il premio in gettoni nel vassoio (club-wallet.js); il primo punteggio fissa il record
    let won = 0;
    const better = await room.ctx.blockConcurrencyWhile(async () => {
      await resetRecordsOnce(room.ctx); // record di prima del salva pallina nuovo: via, una volta sola
      return recordPinball(room.ctx, a, b.score, table, async (score, top) => {
        won = await serverRecord(room.ctx, a.user?.id, 'flipper-' + table, score, top);
      });
    });
    ws.serializeAttachment(a);
    ack();
    if (won)
      ws.send(JSON.stringify(walletMessage(await readWallet(room.ctx, a), { prize: won, game: 'flipper' })));
    if (better) await room.lobbyHub.lobbyBroadcast();
    return;
  }
  if (b.type === 'stool' && a.inClub && !a.closed)
    return room.ctx.blockConcurrencyWhile(async () => {
      await changeStool(room.ctx, ws, b);
      await room.lobbyHub.lobbyBroadcast(false);
    });
  // roulette e blackjack della sala giochi (club-roulette.js, club-blackjack.js): posti, fiches e giro o mano, per
  // tutti nel club
  if ((b.type === 'roulette' || b.type === 'blackjack') && a.inClub && !a.closed) {
    const sockets = () => room.ctx.getWebSockets();
    const att = s => {
      try {
        return s.deserializeAttachment();
      } catch {
        return null;
      }
    };
    const out = (s, m) => {
      try {
        s.send(JSON.stringify(m));
      } catch {}
    };
    return room.ctx.blockConcurrencyWhile(() =>
      (b.type === 'blackjack' ? blackjackMessage : rouletteMessage)(room.ctx, a, b, {
        send: m => out(ws, m),
        sendTo: (id, m) => {
          for (const s of sockets()) if (String(att(s)?.user?.id) === id) out(s, m);
        },
        all: m => {
          for (const s of sockets()) {
            const x = att(s);
            if (x?.inClub && !x.closed) out(s, m);
          }
        }
      })
    );
  }
  // portale della Lobby 3D (club-portale.js, docs/portale.md): chi entra per primo; al massimo un tentativo al secondo
  if (b.type === 'portale' && a.inClub && !a.closed) {
    const now = Date.now();
    if (now - (a.portaleAt || 0) < 1000) return;
    a.portaleAt = now;
    ws.serializeAttachment(a);
    const out = (s, m) => {
      try {
        s.send(JSON.stringify(m));
      } catch {}
    };
    return room.ctx.blockConcurrencyWhile(() =>
      portaleMessage(room.ctx, a, b, {
        send: m => out(ws, m),
        altri: m => {
          for (const s of room.ctx.getWebSockets()) {
            if (s === ws) continue;
            let x = null;
            try {
              x = s.deserializeAttachment();
            } catch {}
            if (x?.inClub && !x.closed) out(s, m);
          }
        }
      })
    );
  }
  // jukebox della sala biliardo (club-jukebox.js, docs/jukebox.md): canzone, coda e dischi uguali per tutti
  if (b.type === 'jukebox' && a.inClub && !a.closed) {
    const now = Date.now();
    if (now - (a.jukeAt || 0) < 300) return;
    a.jukeAt = now;
    ws.serializeAttachment(a);
    const out = (s, m) => {
      try {
        s.send(JSON.stringify(m));
      } catch {}
    };
    return jukeboxMessage(room.ctx, a, b, {
      send: m => out(ws, m),
      ognuno: per => {
        for (const s of room.ctx.getWebSockets()) {
          let x = null;
          try {
            x = s.deserializeAttachment();
          } catch {}
          if (x?.inClub && !x.closed) out(s, per(String(x.user?.id ?? '')));
        }
      }
    });
  }
  // poker della sala segreta (club-poker.js, docs/poker.md): a ognuno lo stato del tavolo e solo le sue carte coperte
  if (b.type === 'poker' && a.inClub && !a.closed) {
    const att = s => {
      try {
        return s.deserializeAttachment();
      } catch {
        return null;
      }
    };
    const out = (s, m) => {
      try {
        s.send(JSON.stringify(m));
      } catch {}
    };
    return room.ctx.blockConcurrencyWhile(() =>
      pokerMessage(room.ctx, a, b, {
        send: m => out(ws, m),
        sendTo: (id, m) => {
          for (const s of room.ctx.getWebSockets()) if (String(att(s)?.user?.id) === id) out(s, m);
        },
        ognuno: per => {
          for (const s of room.ctx.getWebSockets()) {
            const x = att(s);
            if (x?.inClub && !x.closed) out(s, per(x.user?.id != null ? String(x.user.id) : ''));
          }
        }
      })
    );
  }
  // riga di comando dell'amministratore (riga-comando.js, docs/riga-di-comando.md): anche dalla Lobby classica
  if (b.type === 'comando' && a.user?.id != null) return commandMessage(room, ws, a, b);
  // portafoglio (club-wallet.js): saldo, cambio in gettoni e pagamento del cibo, solo per te
  if (b.type === 'wallet' && a.user?.id != null) {
    const w = await readWallet(room.ctx, a);
    ws.send(JSON.stringify(walletMessage(w)));
    return;
  }
  // la finestra del regalo di oggi è stata chiusa con OK (giftSeen): non torna più
  if (b.type === 'wallet-regalo-visto' && a.user?.id != null) {
    const w = await room.ctx.blockConcurrencyWhile(() => giftSeen(room.ctx, String(a.user.id)));
    if (w) ws.send(JSON.stringify(walletMessage(w)));
    return;
  }
  if (
    [
      'wallet-change',
      'wallet-pay',
      'wallet-play',
      'wallet-league',
      // il record non passa da qui: solo da /api/record (analisi Fable, area 12, M1)
      'wallet-slot',
      'wallet-take'
    ].includes(b.type) &&
    a.inClub &&
    !a.closed
  ) {
    const w = await room.ctx.blockConcurrencyWhile(() => useWallet(room.ctx, a, b));
    ack();
    // slot (docs/slot.md): il giro torna con i rulli; se il jackpot è cambiato lo vedono tutti
    const slot = b.type === 'wallet-slot' && w?.ok && w.slot?.ref === b.ref ? w.slot : null;
    if (w)
      ws.send(
        JSON.stringify(
          walletMessage(w, {
            ok: w.ok,
            ...(w.full ? { full: true } : {}),
            ...(Number.isInteger(b.ref) ? { ref: b.ref } : {}),
            ...(slot ? { slot } : {})
          })
        )
      );
    // (uno per le tre slot classiche, uno per ogni slot moderna)
    room.lastJackpots ??= {};
    const jk = slot && (['rossa', 'oro', 'nera'].includes(slot.m) ? 'classiche' : slot.m);
    if (slot && !w.again && (slot.btn || slot.jackpot !== room.lastJackpots[jk])) {
      room.lastJackpots[jk] = slot.jackpot;
      await room.lobbyHub.lobbyBroadcast();
    }
    return;
  }
  return NOT_MINE;
}
