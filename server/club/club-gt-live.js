// Binotto GT dal vivo sugli schermi dei cabinati (docs/binotto-gt.md, «Il gioco dentro la Lobby»): come il flipper
// (club-pinball-live.js) il server della Lobby non calcola niente, gira le posizioni delle auto di chi gioca seduto a
// un cabinato a chi lo guarda da vicino (entro 5 m tutti gli schermi accesi, scelta del proprietario: il telefono di
// chi guarda manda «gt-watch» ogni 3 secondi per ogni cabinato lì vicino). Tutto in memoria: chi arriva riceve subito
// l'ultima fotografia.
export const GT_WATCH_FOR = 8000; // chi guarda e non si fa sentire da tanto esce dall'elenco
export const GT_LIVE_GAP = 45; // al massimo circa 22 fotografie al secondo a testa (il telefono ne manda 15)
export const GT_LIVE_STALE = 3000;
export const GT_CABINATI = 4;

// fotografia: [x, z, direzione, velocità, sterzo, freno, rollio, beccheggio] della mia auto e poi [x, z, direzione]
// di ognuna delle altre in corsa (al massimo 7), numeri piccoli
// id di una pista (public/binotto-gt/circuiti.js): qui si guarda solo che ne abbia la forma, chi disegna cerca la pista
export const idPista = v => typeof v === 'string' && /^[a-z0-9-]{1,30}$/.test(v);

export function validGtLive(s) {
  return (
    Array.isArray(s) &&
    s.length >= 8 &&
    s.length <= 8 + 3 * 7 &&
    (s.length - 8) % 3 === 0 &&
    // (il Nürburgring intero arriva a 6 km dal traguardo: con 5000 le sue fotografie si perdevano)
    s.every(v => Number.isFinite(v) && Math.abs(v) < 10000)
  );
}

function send(ws, text) {
  try {
    ws.send(text);
  } catch {}
}

export class GtLive {
  constructor() {
    this.watchers = new Map(); // collegamento → Map(cabinato → ultimo «gt-watch»)
    this.last = new Array(GT_CABINATI).fill(null); // ultima fotografia di ogni cabinato: { from, text, at }
    this.sentAt = new WeakMap();
  }
  // b: {type: 'gt-watch', cab, off?} oppure {type: 'gt-live', cab, s, p?, c?} / {…, end: true}
  message(ws, a, b, now = Date.now()) {
    const cab = Number.isInteger(b.cab) && b.cab >= 0 && b.cab < GT_CABINATI ? b.cab : null;
    if (cab === null || !a || a.closed) return;
    if (b.type === 'gt-watch') {
      if (!a.inClub) return;
      let cabs = this.watchers.get(ws);
      if (b.off === true) {
        cabs?.delete(cab);
        if (cabs && !cabs.size) this.watchers.delete(ws);
        return;
      }
      if (!cabs) this.watchers.set(ws, (cabs = new Map()));
      const nuovo = !cabs.has(cab) || now - cabs.get(cab) > GT_WATCH_FOR;
      cabs.set(cab, now);
      const last = this.last[cab];
      if (nuovo && last && now - last.at < GT_LIVE_STALE) send(ws, last.text);
      return;
    }
    if (b.type !== 'gt-live') return;
    const from = String(a.user?.id ?? '');
    // solo chi è seduto proprio a quel cabinato (anche a tutto schermo: lì la Lobby non è aperta ma la posa resta)
    const seduto = a.clubPose?.station === 'binotto-gt' && (a.clubPose.slot | 0) === cab;
    if (b.end === true) {
      if (this.last[cab]?.from === from) this.last[cab] = null;
      if (seduto || this.last[cab] === null)
        this.relay(cab, ws, JSON.stringify({ type: 'gt-live', cab, from, end: true }), now);
      return;
    }
    if (!seduto || now - (this.sentAt.get(ws) || 0) < GT_LIVE_GAP || !validGtLive(b.s)) return;
    this.sentAt.set(ws, now);
    // p: la prova di Binotto Rally (cabinati 3 e 4, indice in public/binotto-rally/prove.js); c: la pista di Binotto GT
    // (cabinati 1 e 2, id in public/binotto-gt/circuiti.js)
    const p = Number.isInteger(b.p) && b.p >= 0 && b.p < 16 ? { p: b.p } : {},
      c = idPista(b.c) ? { c: b.c } : {};
    const text = JSON.stringify({
      type: 'gt-live',
      cab,
      from,
      s: b.s.map(v => Math.round(v * 100) / 100),
      ...p,
      ...c
    });
    this.last[cab] = { from, text, at: now };
    this.relay(cab, ws, text, now);
  }
  relay(cab, from, text, now) {
    for (const [ws, cabs] of this.watchers) {
      const at = cabs.get(cab);
      if (at === undefined) continue;
      if (now - at > GT_WATCH_FOR) {
        cabs.delete(cab);
        if (!cabs.size) this.watchers.delete(ws);
      } else if (ws !== from) send(ws, text);
    }
  }
  leave(ws) {
    this.watchers.delete(ws);
  }
}
