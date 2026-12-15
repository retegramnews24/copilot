// Riga di comando dell'amministratore (docs/riga-di-comando.md, scelte del proprietario del 7 dicembre 2026): nell'app
// il tasto ` la apre, si scrive un comando e il server risponde. Solo l'amministratore: lo stesso della sala della
// sicurezza, il segreto SECURITY_ADMIN_ID del Worker (l'id Telegram). Il controllo vero è qui sul server.
// Comandi: /load, /gettoni, /togli, /saldo, /lega, /premi, /record, /chi, /stato, /sblocca, /annuncio, /backup,
// /registro, /aiuto (l'elenco in AIUTO).
// La persona si trova dal nome utente Telegram: la Lobby se lo segna ogni volta che qualcuno apre l'app
// (rememberUser, da lobby-hub.js), quindi deve averla aperta almeno una volta.
import { RECORDS_KEY, readWallet, takeBtn, trayBtn, trayGettoni, walletMessage } from './club-wallet.js';
import { PINBALL_KEYS, removePinball } from './club-pinball.js';
import { VERSION } from '../core/versione.js';
import { id as newId } from '../core/worker-shared.js';

export const REGISTRO = 50; // comandi tenuti nel registro
const REGISTRO_KEY = 'comandi-registro';
const TESTO_MAX = 200;
const ANNUNCIO_MAX = 160;
const userKey = username => 'utente:' + username.toLowerCase();
// nome utente Telegram: lettere, numeri e trattino basso (con o senza @ davanti)
const cleanUsername = u =>
  typeof u === 'string' && /^@?[A-Za-z0-9_]{3,40}$/.test(u.trim()) ? u.trim().replace(/^@/, '') : '';

export const isAdmin = (env, id) =>
  !!env?.SECURITY_ADMIN_ID && id != null && String(env.SECURITY_ADMIN_ID).trim() === String(id);

// chi apre l'app: nome utente → id Telegram (e nome), si riscrive solo se è cambiato
export async function rememberUser(ctx, user) {
  const u = cleanUsername(user?.username);
  if (!u || user.id == null) return;
  const k = userKey(u),
    v = { id: String(user.id), name: String(user.name || '').slice(0, 30) },
    was = await ctx.storage.get(k);
  if (was?.id !== v.id || was?.name !== v.name) await ctx.storage.put(k, v);
}

export const AIUTO = [
  'Comandi:',
  '/load N btn @utente · N BTN nella cassa di quella persona (la macchinetta del cambio)',
  '/gettoni N @utente · N gettoni nella cassa di quella persona',
  '/togli N btn @utente · toglie N BTN dal saldo (per correggere un errore)',
  '/togli flipper gp|gt @utente · toglie il punteggio di quella persona dalla classifica di un flipper',
  '/saldo @utente · BTN, gettoni, cassa e Lega di una persona (non cambia niente)',
  '/lega @utente · fino a quando vale la Lega Giochi',
  '/premi @utente · gli ultimi premi e regali ricevuti',
  '/record · i record di tutti (flipper e giochi a punti)',
  '/chi · chi è collegato adesso e dove sta',
  '/stato · versione, persone collegate, giochi in uso',
  "/sblocca @utente · chiude i collegamenti della Lobby di quella persona (l'app si ricollega da sola): libera quello che teneva occupato",
  '/annuncio testo · un avviso a tutti nella campanella della Lobby',
  '/backup · una copia dei dati adesso, il bot la manda in privato',
  '/registro · gli ultimi ' + REGISTRO + ' comandi',
  '/aiuto · questo elenco',
  'Esc o ` chiude la riga di comando.'
];
const USER = '(@?[A-Za-z0-9_]{3,40})';
const LOAD = new RegExp('^/load\\s+(\\d{1,15})\\s*(?:btn\\b)?\\s*' + USER + '$', 'i');
const GETTONI = new RegExp('^/gettoni\\s+(\\d{1,15})\\s*(?:gettoni\\b)?\\s*' + USER + '$', 'i');
const TOGLI_BTN = new RegExp('^/togli\\s+(\\d{1,15})\\s*(?:btn\\b)?\\s*' + USER + '$', 'i');
const TOGLI_FLIPPER = new RegExp('^/togli\\s+flipper\\s+(gp|gt)\\s+' + USER + '$', 'i');
const ONLY_USER = cmd => new RegExp('^/' + cmd + '\\s+' + USER + '$', 'i');
const ORA = new Intl.DateTimeFormat('it-IT', {
  timeZone: 'Europe/Rome',
  day: 'numeric',
  month: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
});
const GIORNO = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'long' });
const GAMES = {
  acquedotto: 'Acquedotto! (livello)',
  'lunar-lander-3d': 'Lunar Lander 3D (punti)',
  'moto-trial': 'Moto Trial da soli (tempo dei 10 circuiti)',
  'binotto-gt': 'Binotto GT da soli (giro migliore)'
};
const time = ms => {
  const s = ms / 1000;
  return Math.floor(s / 60) + ':' + (s % 60).toFixed(3).padStart(6, '0');
};
const n = v => Number(v || 0).toLocaleString('it-IT');

async function registra(ctx, voce) {
  const list = (await ctx.storage.get(REGISTRO_KEY)) || [];
  list.push(voce);
  await ctx.storage.put(REGISTRO_KEY, list.slice(-REGISTRO));
}
// @utente → {id, name, username} oppure la risposta d'errore
async function findUser(ctx, raw) {
  const username = cleanUsername(raw);
  const who = username && (await ctx.storage.get(userKey(username)));
  if (!who?.id)
    return {
      error: {
        ok: false,
        righe: ['Utente @' + username + " non trovato: deve aver aperto l'app almeno una volta."]
      }
    };
  return { ...who, username, label: '@' + username + (who.name ? ' (' + who.name + ')' : '') };
}
// id Telegram → @nome utente (per i record), dalle persone che hanno aperto l'app
async function namesById(ctx) {
  const map = new Map();
  for (const [k, v] of await ctx.storage.list({ prefix: 'utente:' }))
    if (v?.id) map.set(String(v.id), '@' + k.slice('utente:'.length));
  return map;
}
// collegamenti della Lobby vivi (app aperta), uno per persona: il più recente
function lobbySockets(ctx) {
  const out = [];
  for (const ws of ctx.getWebSockets?.() || []) {
    let a;
    try {
      a = ws.deserializeAttachment();
    } catch {
      continue;
    }
    if (a?.kind === 'lobby' && a.user?.id != null) out.push({ ws, a });
  }
  return out;
}
function people(ctx, now) {
  const by = new Map();
  for (const s of lobbySockets(ctx)) {
    if (s.a.closed || now - (s.a.seen || 0) > 65000) continue;
    const prior = by.get(String(s.a.user.id));
    if (!prior || (s.a.seen || 0) >= (prior.a.seen || 0)) by.set(String(s.a.user.id), s);
  }
  return [...by.values()];
}
const where = a => {
  const st = a.clubPose?.station;
  if (a.room) return 'in un gioco (' + String(a.room).slice(0, 24) + ')';
  if (!st) return a.inClub ? 'Lobby 3D' : 'Lobby classica';
  if (st === 'walk') return 'Lobby 3D, a piedi';
  if (st === 'seat') return 'cinema, seduto';
  if (st === 'lunapark') return 'Lunapark';
  return 'Lobby 3D · ' + st;
};

async function walletOf(ctx, raw) {
  const who = await findUser(ctx, raw);
  if (who.error) return who;
  return { who, w: await readWallet(ctx, { user: { id: who.id } }) };
}

// un comando: {ok, righe: [testo…], to: id di chi ha ricevuto qualcosa, dopo: cosa fare fuori dal blocco}
export async function runCommand(ctx, env, a, testo, now = Date.now()) {
  const t = typeof testo === 'string' ? testo.trim().replace(/\s+/g, ' ') : '';
  if (!isAdmin(env, a?.user?.id)) return { ok: false, righe: ['Comando non permesso.'] };
  if (!t) return { ok: false, righe: ["Scrivi un comando: /aiuto per l'elenco."] };
  if (t.length > TESTO_MAX) return { ok: false, righe: ['Comando troppo lungo.'] };
  const cmd = t.split(' ')[0].toLowerCase();
  if (cmd === '/aiuto' || cmd === '/help') return { ok: true, righe: AIUTO };
  if (cmd === '/registro') {
    const list = (await ctx.storage.get(REGISTRO_KEY)) || [];
    if (!list.length) return { ok: true, righe: ['Il registro è vuoto.'] };
    return {
      ok: true,
      righe: list.map(
        v =>
          ORA.format(new Date(v.at)) +
          ' · ' +
          v.da +
          ' · ' +
          v.testo +
          ' · ' +
          (v.ok ? 'fatto' : 'no: ' + v.esito)
      )
    };
  }
  // comandi che guardano e basta: niente registro
  if (cmd === '/saldo' || cmd === '/lega' || cmd === '/premi') {
    const m = t.match(ONLY_USER(cmd.slice(1)));
    if (!m) return { ok: false, righe: ['Scrivi così: ' + cmd + ' @utente'] };
    const { who, w, error } = await walletOf(ctx, m[1]);
    if (error) return error;
    const lega =
      w.lega?.until > now
        ? 'Lega Giochi fino al ' + GIORNO.format(new Date(w.lega.until)) + (w.lega.off ? ' (disdetta)' : '')
        : 'Lega Giochi: non iscritto';
    if (cmd === '/lega') return { ok: true, righe: [who.label + ' · ' + lega] };
    if (cmd === '/premi') {
      const list = (w.premi || []).slice().reverse();
      if (!list.length) return { ok: true, righe: [who.label + ': nessun premio ricordato.'] };
      return {
        ok: true,
        righe: [
          who.label + ' · ultimi premi:',
          ...list.map(
            p =>
              ORA.format(new Date(p.at)) +
              ' · ' +
              [p.g ? '+' + p.g + ' gettoni' : '', p.b ? '+' + p.b + ' BTN' : ''].filter(Boolean).join(' ') +
              ' · ' +
              p.why
          )
        ]
      };
    }
    const cassa = w.vassoio?.coin;
    return {
      ok: true,
      // per il pannello di amministrazione (zona Persone): gli stessi numeri, in ordine
      dati: {
        saldo: {
          utente: '@' + who.username,
          btn: w.btn | 0,
          gettoni: w.gettoni | 0,
          cassa: { btn: cassa?.btn | 0, gettoni: cassa?.gettoni | 0 },
          lega: w.lega?.until > now ? w.lega.until : 0
        }
      },
      righe: [
        who.label + ' · ' + n(w.btn) + ' BTN · ' + n(w.gettoni) + ' gettoni',
        'Nella cassa da ritirare: ' +
          (cassa ? n(cassa.btn) + ' BTN · ' + n(cassa.gettoni) + ' gettoni' : 'niente'),
        lega
      ]
    };
  }
  if (cmd === '/record') {
    const records = (await ctx.storage.get(RECORDS_KEY)) || {},
      names = await namesById(ctx),
      who = id => names.get(String(id)) || 'id ' + id,
      righe = ['Record di tutti:'];
    for (const [table, key] of Object.entries(PINBALL_KEYS)) {
      const top = ((await ctx.storage.get(key)) || [])[0];
      righe.push(
        'Flipper ' +
          (table === 'gp' ? 'Grand Prix' : 'Binotto GT') +
          ': ' +
          (top ? n(top.score) + ' · ' + top.name : 'nessun record')
      );
    }
    for (const [game, title] of Object.entries(GAMES)) {
      const r = records[game];
      righe.push(
        title +
          ': ' +
          (r
            ? (game === 'moto-trial' || game === 'binotto-gt' ? time(r.score) : n(r.score)) +
              ' · ' +
              who(r.id)
            : 'nessun record')
      );
    }
    const nc = [...(await ctx.storage.list({ prefix: 'number-connect:' })).values()].sort(
      (x, y) => y.points - x.points
    )[0];
    righe.push('Number Connect: ' + (nc ? n(nc.points) + ' · ' + nc.name : 'nessun record'));
    return { ok: true, righe };
  }
  if (cmd === '/chi' || cmd === '/stato') {
    const list = people(ctx, now);
    const inUse = list
      .map(s => s.a.clubPose?.station)
      .filter(st => st && !['walk', 'seat', 'lunapark'].includes(st));
    if (cmd === '/stato')
      return {
        ok: true,
        // per il pannello di amministrazione (zona Server)
        dati: {
          stato: {
            versione: VERSION,
            ambiente: env?.APP_ENV || 'production',
            collegati: list.length,
            inUso: [...new Set(inUse)]
          }
        },
        righe: [
          'Binottoland ' + VERSION + ' · ' + (env?.APP_ENV || 'production'),
          'Collegati adesso: ' + list.length,
          'Giochi e macchine in uso: ' + (inUse.length ? [...new Set(inUse)].join(', ') : 'nessuno')
        ]
      };
    if (!list.length) return { ok: true, dati: { persone: [] }, righe: ['Nessuno collegato adesso.'] };
    const names = await namesById(ctx);
    return {
      ok: true,
      // per il pannello di amministrazione (zona Persone): id, nome, @utente (se ha aperto l'app) e dove sta
      dati: {
        persone: list
          .map(s => ({
            id: String(s.a.user.id),
            nome: String(s.a.user.name || 'Giocatore').slice(0, 30),
            utente: names.get(String(s.a.user.id)) || null,
            dove: where(s.a)
          }))
          .sort((x, y) => x.nome.localeCompare(y.nome))
      },
      righe: [
        'Collegati adesso (' + list.length + '):',
        ...list
          .map(
            s =>
              String(s.a.user.name || 'Giocatore').slice(0, 30) +
              (names.get(String(s.a.user.id)) ? ' ' + names.get(String(s.a.user.id)) : '') +
              ' · ' +
              where(s.a)
          )
          .sort((x, y) => x.localeCompare(y))
      ]
    };
  }
  let out;
  if (cmd === '/load' || cmd === '/gettoni') {
    const m = t.match(cmd === '/load' ? LOAD : GETTONI),
      num = m ? Number(m[1]) : 0;
    if (!m || !Number.isSafeInteger(num) || num <= 0)
      out = {
        ok: false,
        righe: [cmd === '/load' ? 'Scrivi così: /load 50 btn @utente' : 'Scrivi così: /gettoni 5 @utente']
      };
    else {
      const who = await findUser(ctx, m[2]);
      if (who.error) out = who.error;
      else {
        await (cmd === '/load' ? trayBtn : trayGettoni)(ctx, who.id, num, now);
        out = {
          ok: true,
          righe: [
            'Fatto: ' + num + (cmd === '/load' ? ' BTN' : ' gettoni') + ' nella cassa di ' + who.label + '.'
          ],
          to: who.id
        };
      }
    }
  } else if (cmd === '/togli') {
    const mb = t.match(TOGLI_BTN),
      mf = t.match(TOGLI_FLIPPER);
    if (!mb && !mf)
      out = { ok: false, righe: ['Scrivi così: /togli 5 btn @utente oppure /togli flipper gp @utente'] };
    else {
      const who = await findUser(ctx, (mb || mf)[2]);
      if (who.error) out = who.error;
      else if (mf) {
        const table = mf[1].toLowerCase();
        out = (await removePinball(ctx, table, who.id))
          ? {
              ok: true,
              righe: [
                'Fatto: tolto il punteggio di ' + who.label + ' dal flipper ' + table.toUpperCase() + '.'
              ],
              dopo: 'classifica'
            }
          : {
              ok: false,
              righe: [who.label + ' non è nella classifica del flipper ' + table.toUpperCase() + '.']
            };
      } else {
        const num = Number(mb[1]),
          w = Number.isSafeInteger(num) && num > 0 ? await takeBtn(ctx, who.id, num, now) : null;
        out = !w
          ? { ok: false, righe: ['Scrivi così: /togli 5 btn @utente'] }
          : w.ok
            ? {
                ok: true,
                righe: ['Fatto: tolti ' + num + ' BTN a ' + who.label + ' (ora ' + n(w.btn) + ' BTN).'],
                to: who.id
              }
            : { ok: false, righe: [who.label + ' ha solo ' + n(w.btn) + ' BTN: non ho tolto niente.'] };
      }
    }
  } else if (cmd === '/sblocca') {
    const m = t.match(ONLY_USER('sblocca'));
    const who = m ? await findUser(ctx, m[1]) : null;
    if (!m) out = { ok: false, righe: ['Scrivi così: /sblocca @utente'] };
    else if (who.error) out = who.error;
    else {
      let closed = 0;
      for (const s of lobbySockets(ctx))
        if (String(s.a.user.id) === String(who.id)) {
          try {
            s.ws.close(1012, 'sblocco');
            closed++;
          } catch {}
        }
      out = closed
        ? {
            ok: true,
            righe: [
              'Fatto: chiusi ' +
                closed +
                ' collegamenti di ' +
                who.label +
                '; la sua app si ricollega da sola.'
            ],
            dopo: 'presenze'
          }
        : { ok: false, righe: [who.label + ' non è collegato adesso.'] };
    }
  } else if (cmd === '/annuncio') {
    const testoAnnuncio = t.slice('/annuncio'.length).trim();
    if (!testoAnnuncio)
      out = { ok: false, righe: ['Scrivi così: /annuncio Stasera alle 22 riavvio di 5 minuti'] };
    else if (testoAnnuncio.length > ANNUNCIO_MAX)
      out = { ok: false, righe: ['Annuncio troppo lungo (al massimo ' + ANNUNCIO_MAX + ' lettere).'] };
    else
      out = {
        ok: true,
        righe: ['Fatto: annuncio nella campanella di tutti.'],
        annuncio: { id: newId(), notice: 'annuncio', text: '📢 ' + testoAnnuncio, at: now }
      };
  } else if (cmd === '/backup') {
    out = {
      ok: true,
      righe: ['Backup partito: tra poco il bot ti manda il file in privato.'],
      dopo: 'backup'
    };
  } else out = { ok: false, righe: ['Comando sconosciuto: ' + cmd.slice(0, 30) + ' · scrivi /aiuto'] };
  await registra(ctx, {
    at: now,
    da: String(a.user.name || a.user.id).slice(0, 30),
    testo: t,
    ok: out.ok,
    ...(out.ok ? {} : { esito: out.righe[0] })
  });
  return out;
}

// il messaggio {type: 'comando', testo} dal collegamento della Lobby (messaggi.js). La risposta torna col saldo di chi
// ha scritto ({type: 'wallet', …, comando: {ok, righe}}: il telefono la passa alla riga di comando); chi riceve BTN o
// gettoni vede solo il saldo nuovo, senza avvisi (scelta del proprietario).
// Quello che parla con altri archivi o con tutti (annuncio, classifica, backup) si fa dopo, fuori dal blocco: il
// backup chiede i dati anche a questa Lobby, e dentro il blocco si aspetterebbero a vicenda.
export async function commandMessage(room, ws, a, b) {
  const out = await room.ctx.blockConcurrencyWhile(async () => {
    const r = await runCommand(room.ctx, room.env, a, b.testo);
    if (r.annuncio) await room.lobbyHub?.addNotice?.(r.annuncio);
    return r;
  });
  const w = await readWallet(room.ctx, a);
  // rif: il numero che il telefono ha dato al comando (il pannello di amministrazione sa così a chi va la risposta)
  const comando = {
    ok: out.ok,
    righe: out.righe,
    ...(out.dati ? { dati: out.dati } : {}),
    ...(Number.isInteger(b.rif) ? { rif: b.rif } : {})
  };
  if (w) ws.send(JSON.stringify(walletMessage(w, { comando })));
  if (out.to) await room.lobbyHub?.tellWallets?.([out.to]);
  if (out.annuncio || out.dopo === 'classifica' || out.dopo === 'presenze')
    await room.lobbyHub?.lobbyBroadcast?.();
  if (out.dopo === 'backup' && room.env?.ROOMS) {
    const job = room.env.ROOMS.get(room.env.ROOMS.idFromName('backup-v1'))
      .fetch('https://internal/backups/run', {
        method: 'POST',
        body: JSON.stringify({ chat: String(a.user.id) })
      })
      .catch(e => console.warn('backup dalla riga di comando', e?.message));
    room.ctx.waitUntil?.(job);
  }
}
