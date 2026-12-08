// Il torneo di poker della sala segreta (docs/poker.md): tutto quello che succede al tavolo, senza soldi né
// collegamenti. Lo usano il server (server/club/club-poker.js, che paga le iscrizioni e il premio coi BTN e salva lo
// stato) e la pagina di prova dell'anteprima. Regole in poker-rules.js.
// Stato: {fase: 'iscrizioni' | 'torneo' | 'finito', quota, premio, posti: [{id, name, pronto, fiches, rientri, via,
// fuori, uscito}], inizio, bottone, n, mano, attesa, vincitore, finitoAt, usciti}.
// - iscrizioni: ci si iscrive a un posto (il primo sceglie la quota); chi si alza o va via riavrà la quota. Quando tutti
//   gli iscritti (almeno 2) sono pronti parte il torneo.
// - torneo: una mano dopo l'altra. mano = {n, carte (coperte: solo sul server), mazzo, board, boardAt, dateAt, inMano,
//   lasciato, allin, puntate (del giro), messe (della mano), alto, minRilancio, agito, giro (0 prima del flop, 1 flop,
//   2 turn, 3 river), turno, scade, sb, bb, fine}. Chi è via (alzato o scollegato) fa da solo: «check» se può, se no
//   lascia.
// - finito: il vincitore resta sul tavolo FINE_TORNEO, poi si torna alle iscrizioni.
// azione(s, chi, b, now, rand) cambia lo stato e restituisce {no, soldi: [{id, btn}]} (soldi da dare: quote rese e
// premio; le quote le prende chi chiama, prima, con quotaDa).
import {
  SEATS,
  QUOTE,
  START,
  RIENTRO,
  TURNO,
  PAUSA,
  FINE_TORNEO,
  DEAL_STEP,
  BOARD_STEP,
  bui,
  livelloDa,
  valuta,
  nuovoMazzo,
  piatti,
  mosse
} from './poker-rules.js?v=57a099359e';

export function nuovoTorneo() {
  return {
    fase: 'iscrizioni',
    quota: null,
    premio: 0,
    posti: Array(SEATS).fill(null),
    inizio: null,
    bottone: null,
    n: 0,
    mano: null,
    attesa: null,
    vincitore: null,
    finitoAt: null,
    usciti: 0
  };
}

const mioPosto = (s, id) => s.posti.findIndex(p => p?.id === id);
const puoRientrare = (s, p, now) =>
  s.fase === 'torneo' && p && !p.fuori && p.fiches === 0 && !p.rientri && now < s.inizio + RIENTRO;

// quanti BTN deve pagare chi manda b (iscriviti o rientra), o 0 se non deve pagare niente
export function quotaDa(s, id, b, now = Date.now()) {
  if (b.action === 'iscriviti') {
    if (s.fase !== 'iscrizioni' || mioPosto(s, id) >= 0) return 0;
    const k = b.seat;
    if (!Number.isInteger(k) || k < 0 || k >= SEATS || s.posti[k]) return 0;
    if (s.quota) return s.quota;
    return QUOTE.includes(b.btn) ? b.btn : 0;
  }
  if (b.action === 'rientra') {
    const k = mioPosto(s, id);
    return k >= 0 && puoRientrare(s, s.posti[k], now) ? s.quota : 0;
  }
  return 0;
}

// il prossimo posto dopo k (in giro) che soddisfa ok
function dopo(k, ok) {
  for (let i = 1; i <= SEATS; i++) {
    const j = (k + i) % SEATS;
    if (ok(j)) return j;
  }
  return null;
}

// ---------- una mano ----------
function nuovaMano(s, now, rand) {
  // chi è senza fiches e non può più rientrare è fuori
  for (const p of s.posti) if (p && !p.fuori && p.fiches === 0 && !puoRientrare(s, p, now)) esce(s, p);
  const vivi = s.posti.map((p, k) => (p && !p.fuori && p.fiches > 0 ? k : -1)).filter(k => k >= 0);
  if (vivi.length < 2) {
    // resta uno solo con le fiches: si aspetta chi può ancora rientrare (TURNO), poi il torneo è finito
    const rientro = s.posti.some(p => puoRientrare(s, p, now));
    if (rientro && (!s.attesa || now < s.attesa)) {
      s.attesa ||= now + TURNO;
      s.mano = null;
      return;
    }
    return finisci(s, now);
  }
  s.attesa = null;
  const vivo = j => vivi.includes(j);
  s.bottone = s.bottone == null ? vivi[rand(vivi.length)] : dopo(s.bottone, vivo);
  // in due il bottone fa il piccolo buio e parla per primo prima del flop
  const sb = vivi.length === 2 ? s.bottone : dopo(s.bottone, vivo);
  const bb = dopo(sb, vivo);
  const [piccolo, grande] = bui(livelloDa(s.inizio, now));
  s.n++;
  const m = {
    n: s.n,
    livello: livelloDa(s.inizio, now),
    mazzo: nuovoMazzo(rand),
    carte: {},
    board: [],
    boardAt: [],
    inMano: [],
    lasciato: {},
    allin: {},
    puntate: {},
    messe: {},
    alto: grande,
    minRilancio: grande,
    agito: {},
    giro: 0,
    turno: bb,
    scade: null,
    sb,
    bb,
    dateAt: now,
    fine: null
  };
  s.mano = m;
  // le carte: una alla volta a giro, partendo dal piccolo buio
  const ordine = [];
  for (let j = sb, i = 0; i < vivi.length; i++, j = dopo(j, vivo)) ordine.push(j);
  m.inMano = [...vivi];
  for (const k of ordine) m.carte[k] = [];
  for (let giro = 0; giro < 2; giro++) for (const k of ordine) m.carte[k].push(m.mazzo.pop());
  metti(s, sb, piccolo);
  metti(s, bb, grande);
  avanza(s, now + ordine.length * 2 * DEAL_STEP, rand);
}
// k mette f fiches nel giro (al più quelle che ha)
function metti(s, k, f) {
  const p = s.posti[k],
    m = s.mano;
  const x = Math.min(f, p.fiches);
  p.fiches -= x;
  m.puntate[k] = (m.puntate[k] || 0) + x;
  m.messe[k] = (m.messe[k] || 0) + x;
  if (p.fiches === 0) m.allin[k] = true;
}
// chi deve ancora parlare in questo giro
const inGioco = m => m.inMano.filter(k => !m.lasciato[k]);
const devono = m => inGioco(m).filter(k => !m.allin[k] && (!m.agito[k] || (m.puntate[k] || 0) < m.alto));
// dopo ogni mossa: il prossimo che deve parlare, o il giro dopo, o la fine della mano. t: da quando si può parlare (le
// carte devono essere arrivate sul tavolo)
function avanza(s, t, rand) {
  const m = s.mano;
  for (let giri = 0; giri < 200; giri++) {
    const vivi = inGioco(m);
    if (vivi.length === 1) return chiudi(s, t, false);
    const deve = devono(m);
    if (!deve.length) {
      // giro finito: le puntate vanno nel piatto
      m.puntate = {};
      m.agito = {};
      m.alto = 0;
      m.minRilancio = bui(m.livello)[1];
      const liberi = vivi.filter(k => !m.allin[k]);
      if (m.giro === 3) return chiudi(s, t, true);
      if (liberi.length <= 1) {
        // tutti all-in (o uno solo che può ancora puntare): si girano le carte comuni che mancano, una alla volta
        while (m.board.length < 5) {
          m.mazzo.pop(); // la carta bruciata
          const n = m.board.length < 3 ? 3 - m.board.length : 1;
          for (let i = 0; i < n; i++) {
            m.board.push(m.mazzo.pop());
            m.boardAt.push(t);
          }
          t += BOARD_STEP;
        }
        m.giro = 3;
        return chiudi(s, t - BOARD_STEP, true);
      }
      m.giro++;
      m.mazzo.pop();
      const n = m.giro === 1 ? 3 : 1;
      for (let i = 0; i < n; i++) {
        m.board.push(m.mazzo.pop());
        m.boardAt.push(t);
      }
      t += 600;
      m.turno = s.bottone; // dopo il flop parla per primo il primo a sinistra del bottone
      continue;
    }
    const k = dopo(m.turno, j => deve.includes(j));
    m.turno = k;
    m.scade = t + TURNO;
    // chi è via fa da solo, subito
    if (s.posti[k].via) {
      fai(s, k, (m.puntate[k] || 0) >= m.alto ? 'check' : 'lascia');
      continue;
    }
    return;
  }
}
// una mossa di k (già controllata)
function fai(s, k, azione, a) {
  const m = s.mano,
    p = s.posti[k];
  if (azione === 'lascia') m.lasciato[k] = true;
  else if (azione === 'chiama') metti(s, k, m.alto - (m.puntate[k] || 0));
  else if (azione === 'punta') {
    const prima = m.alto;
    metti(s, k, a - (m.puntate[k] || 0));
    const su = m.puntate[k] - prima;
    if (su >= m.minRilancio) {
      // rilancio pieno: tutti gli altri devono parlare di nuovo (e possono rilanciare)
      m.minRilancio = su;
      m.agito = {};
    }
    m.alto = Math.max(prima, m.puntate[k]);
  }
  m.agito[k] = true;
  if (p.fiches === 0 && m.inMano.includes(k) && !m.lasciato[k]) m.allin[k] = true;
}
// fine della mano: a chi vanno i piatti. carteSu: si scoprono le carte (showdown)
function chiudi(s, t, carteSu) {
  const m = s.mano;
  const vivi = inGioco(m);
  const vinto = {},
    mostra = {},
    nomi = {};
  let lista = [];
  if (!carteSu) {
    const tot = Object.values(m.messe).reduce((a, b) => a + b, 0);
    vinto[vivi[0]] = tot;
    lista = [{ tot, vincitori: [vivi[0]] }];
  } else {
    const val = {};
    for (const k of vivi) {
      val[k] = valuta([...m.carte[k], ...m.board]);
      mostra[k] = m.carte[k];
      nomi[k] = val[k].nome;
    }
    const { piatti: pp, reso } = piatti(m.messe, vivi);
    if (reso) vinto[reso.posto] = (vinto[reso.posto] || 0) + reso.f;
    // la fiche che avanza va al primo a sinistra del bottone
    const daSinistra = ks =>
      [...ks].sort((a, b) => ((a - s.bottone + SEATS - 1) % SEATS) - ((b - s.bottone + SEATS - 1) % SEATS));
    for (const pt of pp) {
      const best = Math.max(...pt.chi.map(k => val[k].punti));
      const vincitori = daSinistra(pt.chi.filter(k => val[k].punti === best));
      const parte = Math.floor(pt.tot / vincitori.length);
      let avanzo = pt.tot - parte * vincitori.length;
      for (const k of vincitori) {
        vinto[k] = (vinto[k] || 0) + parte + (avanzo > 0 ? 1 : 0);
        avanzo--;
      }
      lista.push({ tot: pt.tot, vincitori });
    }
  }
  for (const [k, f] of Object.entries(vinto)) s.posti[k].fiches += f;
  m.turno = null;
  m.scade = null;
  m.puntate = {};
  m.fine = { at: t, vinto, mostra, nomi, piatti: lista, showdown: carteSu, mostrate: {} };
}
// k è fuori dal torneo (senza fiches e senza rientro)
function esce(s, p) {
  p.fuori = true;
  p.uscito = ++s.usciti;
}
function finisci(s, now) {
  const k = s.posti.findIndex(p => p && !p.fuori && p.fiches > 0);
  for (const p of s.posti) if (p && !p.fuori && s.posti.indexOf(p) !== k) esce(s, p);
  const p = s.posti[k];
  s.fase = 'finito';
  s.finitoAt = now;
  s.mano = null;
  s.attesa = null;
  s.vincitore = p ? { id: p.id, name: p.name, posto: k, btn: s.premio } : null;
  return p ? [{ id: p.id, btn: s.premio }] : [];
}

// tutti gli iscritti (almeno 2) sono pronti: si comincia
function forseParte(s, now, rand) {
  const iscritti = s.posti.filter(Boolean);
  if (s.fase !== 'iscrizioni' || iscritti.length < 2 || !iscritti.every(x => x.pronto)) return;
  s.fase = 'torneo';
  s.inizio = now;
  nuovaMano(s, now, rand);
}

// ---------- i messaggi ----------
// chi: {id, name}; b: {action, seat, btn, a}; dentro: chi manda è nella sala (per iscriversi e sedersi)
export function azione(s, chi, b, now, rand, { dentro = true } = {}) {
  const id = chi.id;
  const k = mioPosto(s, id);
  const p = k >= 0 ? s.posti[k] : null;
  const act = b.action;
  const soldi = [];
  const no = why => ({ no: why, soldi });
  if (act === 'iscriviti') {
    const q = quotaDa(s, id, b, now);
    if (!dentro || !q) return no(s.fase !== 'iscrizioni' ? 'iniziato' : k >= 0 ? 'iscritto' : 'occupato');
    s.quota = q;
    s.premio += q;
    s.posti[b.seat] = {
      id,
      name: String(chi.name || 'Giocatore').slice(0, 24),
      pronto: false,
      fiches: START,
      rientri: 0,
      via: false,
      fuori: false
    };
    return { soldi, cambiato: true };
  }
  if (act === 'pronto' && s.fase === 'iscrizioni' && p) {
    p.pronto = b.si !== false;
    forseParte(s, now, rand);
    return { soldi, cambiato: true };
  }
  if (act === 'siedi') {
    if (p && p.via && dentro && b.seat === k) {
      p.via = false;
      return { soldi, cambiato: true };
    }
    return { soldi };
  }
  if (act === 'alzati') return { soldi: via(s, id, now, rand), cambiato: true };
  if (act === 'rientra') {
    if (!p || !puoRientrare(s, p, now)) return no('rientro');
    p.fiches = START;
    p.rientri = 1;
    p.via = false;
    s.premio += s.quota;
    // si aspettava solo lui: si riparte
    if (!s.mano && s.attesa) nuovaMano(s, now, rand);
    return { soldi, cambiato: true };
  }
  if (act === 'mostra') {
    const m = s.mano;
    if (m?.fine && !m.fine.showdown && m.fine.vinto[k] && m.carte[k]) {
      m.fine.mostra[k] = m.carte[k];
      return { soldi, cambiato: true };
    }
    return { soldi };
  }
  if (act === 'tempo') return tempo(s, now, rand);
  // le mosse di gioco: solo a chi tocca
  const m = s.mano;
  if (!['lascia', 'check', 'chiama', 'punta', 'allin'].includes(act)) return { soldi };
  if (s.fase !== 'torneo' || !m || m.fine || m.turno !== k || k < 0) return no('turno');
  if (now < m.scade - TURNO - 300) return no('turno'); // le carte non sono ancora arrivate
  const mv = mosse(m, k, p.fiches);
  if (act === 'lascia') fai(s, k, 'lascia');
  else if (act === 'check') {
    if (!mv.check) return no('check');
    fai(s, k, 'check');
  } else if (act === 'chiama') {
    if (mv.check) fai(s, k, 'check');
    else fai(s, k, 'chiama');
  } else if (act === 'allin') {
    if (mv.rilancio) fai(s, k, 'punta', mv.rilancio.max);
    else if (mv.check) fai(s, k, 'check');
    else fai(s, k, 'chiama');
  } else {
    const a = b.a;
    if (!mv.rilancio || !Number.isInteger(a)) return no('rilancio');
    if (a > mv.rilancio.max || a < mv.rilancio.min) return no('rilancio');
    fai(s, k, 'punta', a);
  }
  avanza(s, now, rand);
  return { soldi, cambiato: true };
}

// chi si alza o va via: alle iscrizioni libera il posto e riavrà la quota; nel torneo resta, assente
export function via(s, id, now, rand) {
  const k = mioPosto(s, id);
  if (k < 0) return [];
  const p = s.posti[k];
  if (s.fase === 'iscrizioni') {
    s.posti[k] = null;
    s.premio -= s.quota;
    const q = s.quota;
    if (!s.posti.some(Boolean)) {
      s.quota = null;
      s.premio = 0;
    }
    forseParte(s, now, rand);
    return [{ id, btn: q }];
  }
  if (s.fase === 'torneo' && !p.via) {
    p.via = true;
    // se toccava a lui fa subito da solo
    const m = s.mano;
    if (m && !m.fine && m.turno === k) {
      fai(s, k, (m.puntate[k] || 0) >= m.alto ? 'check' : 'lascia');
      avanza(s, now, rand);
    }
  }
  return [];
}

// i tempi finiti (li manda un telefono qualsiasi): turno scaduto, mano dopo, fine dell'attesa, nuove iscrizioni
export function tempo(s, now, rand) {
  const soldi = [];
  const m = s.mano;
  if (s.fase === 'torneo') {
    if (m && !m.fine && m.turno != null && now >= m.scade) {
      const k = m.turno;
      fai(s, k, (m.puntate[k] || 0) >= m.alto ? 'check' : 'lascia');
      avanza(s, now, rand);
      return { soldi, cambiato: true };
    }
    if ((m?.fine && now >= m.fine.at + PAUSA) || (!m && (!s.attesa || now >= s.attesa))) {
      soldi.push(...(nuovaMano(s, now, rand) || []));
      return { soldi, cambiato: true };
    }
  }
  if (s.fase === 'finito' && now >= s.finitoAt + FINE_TORNEO) {
    Object.assign(s, nuovoTorneo());
    return { soldi, cambiato: true };
  }
  return { soldi };
}

// quello che vedono tutti (le carte coperte no: solo quante sono, e quelle scoperte a fine mano)
export function pubblico(s, now = Date.now()) {
  const m = s.mano;
  const livello = livelloDa(s.inizio, now);
  return {
    fase: s.fase,
    quota: s.quota,
    premio: s.premio,
    inizio: s.inizio,
    livello,
    bui: bui(livello),
    bottone: s.bottone,
    attesa: s.attesa,
    vincitore: s.vincitore,
    finitoAt: s.finitoAt,
    posti: s.posti.map(p =>
      p
        ? {
            id: p.id,
            name: p.name,
            pronto: !!p.pronto,
            fiches: p.fiches,
            rientri: p.rientri,
            via: !!p.via,
            fuori: !!p.fuori,
            uscito: p.uscito || 0
          }
        : null
    ),
    mano: m && {
      n: m.n,
      livello: m.livello,
      inMano: m.inMano,
      lasciato: m.lasciato,
      allin: m.allin,
      puntate: m.puntate,
      messe: m.messe,
      alto: m.alto,
      minRilancio: m.minRilancio,
      agito: m.agito,
      giro: m.giro,
      turno: m.turno,
      scade: m.scade,
      sb: m.sb,
      bb: m.bb,
      dateAt: m.dateAt,
      board: m.board,
      boardAt: m.boardAt,
      fine: m.fine
    },
    now
  };
}
// le carte coperte di id (solo a lui)
export function mieCarte(s, id) {
  const k = mioPosto(s, id);
  const c = k >= 0 ? s.mano?.carte?.[k] : null;
  return c ? { n: s.mano.n, posto: k, carte: c } : null;
}
