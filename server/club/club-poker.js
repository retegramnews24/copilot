// Poker della sala segreta (docs/poker.md): un torneo di Texas Hold'em senza limite al tavolo della sala poker. Il
// torneo (iscrizioni, mani, piatti) sta in public/poker-torneo.js, le regole in public/poker-rules.js; qui: lo stato
// nello spazio della Lobby (chiave «poker»), i BTN (l'iscrizione si paga dal saldo, il premio va nel saldo del
// vincitore, la quota torna a chi si alza prima che il torneo parta), chi non è più collegato (alle iscrizioni perde il
// posto e riavrà la quota, nel torneo resta assente) e i messaggi. Il mazzo e le carte coperte stanno solo qui: a ogni
// telefono arrivano lo stato pubblico e le sue due carte, mai quelle degli altri (finché non si scoprono).
// Messaggio dal telefono: {type: 'poker', action: 'stato' | 'siedi' | 'alzati' | 'iscriviti' | 'pronto' | 'lascia' |
// 'check' | 'chiama' | 'punta' | 'allin' | 'rientra' | 'mostra' | 'tempo', seat, btn, si, a}. Il server risponde a ognuno
// nel club con {type: 'poker', ...stato, mie} (mie: le sue carte coperte, se è in mano); {type: 'poker-no', why} dice
// perché no.
import { azione, nuovoTorneo, quotaDa, via, pubblico, mieCarte } from '../../public/poker-torneo.js';
import { COIN_RATE, rouletteCash, takeBtn, walletMessage } from './club-wallet.js';
import { inSalaPoker } from './sala-poker.js';

export const POKER_KEY = 'poker';
const SILENT = 65000; // un collegamento che tace da tanto non tiene il posto (alle iscrizioni) o è assente (nel torneo)
const rand = n => {
  // intero da 0 a n-1 senza sbilanciamenti
  const lim = 4294967296 - (4294967296 % n);
  for (;;) {
    const v = crypto.getRandomValues(new Uint32Array(1))[0];
    if (v < lim) return v % n;
  }
};
const person = a => (a?.user?.id != null ? String(a.user.id) : null);

export async function readPoker(ctx) {
  const s = (await ctx.storage.get(POKER_KEY)) || nuovoTorneo();
  s.posti = Array.from({ length: 6 }, (_, i) => s.posti?.[i] || null);
  return s;
}
function liveIds(ctx, now) {
  const ids = new Set();
  for (const ws of ctx.getWebSockets()) {
    let a;
    try {
      a = ws.deserializeAttachment();
    } catch {
      continue;
    }
    if (a && !a.closed && a.inClub && now - (a.seen || now) < SILENT && person(a)) ids.add(person(a));
  }
  return ids;
}
// i BTN da dare (quote rese, premio): nel saldo, come le fiches cambiate alla roulette
async function paga(ctx, soldi, wallets, now) {
  for (const { id, btn } of soldi)
    if (btn > 0) wallets[id] = await rouletteCash(ctx, id, btn * COIN_RATE, now);
}

// un messaggio dal telefono; send(msg) a chi ha scritto, sendTo(id, msg) a una persona, ognuno(id => msg) a tutto il
// club (un messaggio per persona: ognuno riceve le sue carte)
export async function pokerMessage(ctx, a, b, { send, sendTo, ognuno }, now = Date.now()) {
  const id = person(a);
  if (!id || !a.inClub || a.closed) return;
  const s = await readPoker(ctx);
  const wallets = {};
  let changed = false;
  // chi non è più collegato: alle iscrizioni perde il posto (e riavrà la quota), nel torneo diventa assente
  const live = liveIds(ctx, now);
  live.add(id);
  for (const p of s.posti)
    if (p && !live.has(p.id) && !(s.fase === 'torneo' && p.via)) {
      await paga(ctx, via(s, p.id, now, rand), wallets, now);
      changed = true;
    }
  const dentro = inSalaPoker(a.clubPose);
  // l'iscrizione e il rientro si pagano prima, dal saldo
  // (quota 0: il torneo stesso dice perché no)
  const quota = quotaDa(s, id, b, now);
  let pagato = 0,
    gioca = true;
  if (b.action === 'iscriviti' && !dentro) {
    send({ type: 'poker-no', why: 'sala' });
    gioca = false;
  } else if (quota) {
    const w = await takeBtn(ctx, id, quota, now);
    if (w) wallets[id] = w;
    if (w?.ok) pagato = quota;
    else {
      send({ type: 'poker-no', why: 'btn', quota });
      gioca = false;
    }
  }
  if (gioca) {
    const r = azione(s, { id, name: a.user?.name }, b, now, rand, { dentro });
    if (r.no) send({ type: 'poker-no', why: r.no });
    // pagato ma non accettato (non dovrebbe capitare): la quota torna
    if (r.no && pagato) r.soldi.push({ id, btn: pagato });
    await paga(ctx, r.soldi, wallets, now);
    if (r.cambiato || r.soldi.length) changed = true;
  }
  if (changed) await ctx.storage.put(POKER_KEY, s);
  const pub = { type: 'poker', ...pubblico(s, now) };
  const per = pid => ({ ...pub, mie: mieCarte(s, pid) });
  if (changed) ognuno(per);
  else send(per(id));
  for (const [pid, w] of Object.entries(wallets)) if (w) sendTo(pid, walletMessage(w));
}
