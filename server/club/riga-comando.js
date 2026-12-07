// Riga di comando dell'amministratore (docs/riga-di-comando.md, scelte del proprietario del 7 dicembre 2026): nell'app
// il tasto ` la apre, si scrive un comando e il server risponde. Solo l'amministratore: lo stesso della sala della
// sicurezza, il segreto SECURITY_ADMIN_ID del Worker (l'id Telegram). Il controllo vero è qui sul server.
// Comandi: /load N btn @utente (N BTN nel vassoio della cassa, solo per quella persona, senza avvisi), /registro
// (gli ultimi 50 comandi), /aiuto.
// La persona si trova dal nome utente Telegram: la Lobby se lo segna ogni volta che qualcuno apre l'app
// (rememberUser, da lobby-hub.js), quindi deve averla aperta almeno una volta.
import { readWallet, trayBtn, walletMessage } from './club-wallet.js';

export const REGISTRO = 50; // comandi tenuti nel registro
const REGISTRO_KEY = 'comandi-registro';
const TESTO_MAX = 200;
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
  '/registro · gli ultimi ' + REGISTRO + ' comandi',
  '/aiuto · questo elenco',
  'Esc o ` chiude la riga di comando.'
];
const LOAD = /^\/load\s+(\d{1,15})\s*(?:btn\b)?\s*(@?[A-Za-z0-9_]{3,40})$/i;
const ORA = new Intl.DateTimeFormat('it-IT', {
  timeZone: 'Europe/Rome',
  day: 'numeric',
  month: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
});

async function registra(ctx, voce) {
  const list = (await ctx.storage.get(REGISTRO_KEY)) || [];
  list.push(voce);
  await ctx.storage.put(REGISTRO_KEY, list.slice(-REGISTRO));
}

// un comando: {ok, righe: [testo…], to: id di chi ha ricevuto qualcosa}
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
  let out;
  if (cmd === '/load') {
    const m = t.match(LOAD),
      n = m ? Number(m[1]) : 0,
      username = m ? cleanUsername(m[2]) : '';
    if (!m || !Number.isSafeInteger(n) || n <= 0 || !username)
      out = { ok: false, righe: ['Scrivi così: /load 50 btn @utente'] };
    else {
      const who = await ctx.storage.get(userKey(username));
      if (!who?.id)
        out = {
          ok: false,
          righe: ['Utente @' + username + " non trovato: deve aver aperto l'app almeno una volta."]
        };
      else {
        await trayBtn(ctx, who.id, n, now);
        out = {
          ok: true,
          righe: [
            'Fatto: ' + n + ' BTN nella cassa di @' + username + (who.name ? ' (' + who.name + ')' : '') + '.'
          ],
          to: who.id
        };
      }
    }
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
// ha scritto ({type: 'wallet', …, comando: {ok, righe}}: il telefono la passa alla riga di comando); chi riceve i BTN
// vede solo il saldo nuovo, senza avvisi (scelta del proprietario).
export async function commandMessage(room, ws, a, b) {
  const out = await room.ctx.blockConcurrencyWhile(() => runCommand(room.ctx, room.env, a, b.testo));
  const w = await readWallet(room.ctx, a);
  if (w) ws.send(JSON.stringify(walletMessage(w, { comando: { ok: out.ok, righe: out.righe } })));
  if (out.to) await room.lobbyHub?.tellWallets?.([out.to]);
}
