// Flipper dal vivo (docs/partite-dal-vivo.md): chi gioca manda 20 volte al secondo una «fotografia» piccola della
// partita (pack); chi guarda vicino al tavolo la ridisegna circa 100 ms indietro (liveView), muovendo palline e
// palette tra due fotografie già arrivate. Su chi guarda niente fisica: la fisica del flipper usa sin, cos e numeri a
// caso, e rifatta su un altro telefono partendo dai tasti andrebbe da un'altra parte dopo pochi secondi.
// Codice puro (niente pagina), usato anche dal server (server/club/club-pinball-live.js) per controllare i messaggi.
// La fotografia è un elenco di numeri (non un oggetto con i nomi): i messaggi della Lobby stanno sotto i 512 caratteri.
export const LIVE_EVERY = 50; // ms tra una fotografia e l'altra mentre la pallina è in gioco
export const LIVE_IDLE = 1000; // a partita finita basta una al secondo
export const LIVE_DELAY = 110; // ms di ritardo di chi guarda: copre una fotografia arrivata tardi
export const LIVE_STALE = 5000; // chi gioca tace da tanto (app chiusa, rete caduta): il tavolo torna in attesa
export const LIVE_SOUNDS = [
  'flip',
  'bumper',
  'sling',
  'target',
  'lane',
  'launch',
  'lap',
  'pit',
  'eject',
  'drain',
  'tilt',
  'nudge',
  'hit',
  'ramp',
  'rampUp',
  'rampFail',
  'combo',
  'skill',
  'extra',
  'jackpot',
  'super',
  'post',
  'wall',
  'saved' // in fondo: i numeri di quelli prima non cambiano
];
const MAX_EVENTS = 6,
  MAX_BALLS = 3,
  MSG_LEN = 32;
// posizioni nella fotografia
const GID = 0,
  N = 1,
  CLOCK = 2,
  KEYS = 3,
  FLAGS = 14,
  RAMP_FLASH = 15,
  MSG = 16,
  FLIPS = 17,
  BALLS = 18,
  FLASH = 19,
  EVENTS = 20,
  SIZE = 21;

const r = v => Math.round(v);
const kickers = t => (t.kickers ??= t.walls.filter(w => w.kicker));

// gid: numero a caso della partita (una partita nuova azzera chi guarda); n: numero della fotografia;
// keys: 1 pulsante sinistro, 2 destro, 4 leva tirata; events: suoni dall'ultima fotografia ({type, power})
export function pack(g, n, gid, keys, events = []) {
  const t = g.t;
  let flags = 0;
  g.lanes.forEach((on, i) => on && i < 3 && (flags |= 1 << i));
  if (g.multiball) flags |= 8;
  if (g.superLit) flags |= 16;
  if (g.extraLit) flags |= 32;
  if (g.tilted) flags |= 64;
  if (g.over) flags |= 128;
  t.targets.forEach((x, i) => x.down && i < 8 && (flags |= 256 << i));
  const rf = g.rampFlash && g.clock - (g.rampFlash.at ?? 0) < 1 ? g.rampFlash.k : -1;
  return [
    gid,
    n,
    r(g.clock * 1000),
    keys,
    r(g.plunger * 100),
    g.score,
    g.ball,
    g.mult,
    g.lights,
    g.laps,
    r(g.save * 10),
    r(g.comboTimer * 10),
    g.skillLane,
    g.hour ?? 0,
    flags,
    rf,
    g.messageTime > 0 ? String(g.message).slice(0, MSG_LEN) : '',
    t.flippers.map(f => r((f.a - f.rest) * 1000)),
    g.balls
      .slice(0, MAX_BALLS)
      .map(b =>
        b.ramp
          ? [r(b.x * 1000), r(b.y * 1000), b.ramp.k ?? 0, r(b.ramp.s * 1000)]
          : [r(b.x * 1000), r(b.y * 1000)]
      ),
    [
      ...t.bumpers.map(b => b.flash),
      ...kickers(t).map(w => w.flash || 0),
      ...t.targets.map(x => x.flash || 0),
      g.pitFlash
    ].map(v => r(v * 100)),
    events
      .slice(-MAX_EVENTS)
      .map(e => [Math.max(0, LIVE_SOUNDS.indexOf(e.type)), r(Math.max(0, Math.min(1, e.power ?? 0.6)) * 10)])
  ];
}

const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const ints = (list, max, lo, hi) =>
  Array.isArray(list) && list.length <= max && list.every(v => int(v, lo, hi));
// fotografia ben fatta (la controlla anche il server prima di girarla a chi guarda)
export function validLive(s) {
  return (
    Array.isArray(s) &&
    s.length === SIZE &&
    s.slice(0, FLAGS + 2).every(v => Number.isInteger(v) && Math.abs(v) <= 1e9) &&
    int(s[GID], 0, 1e9) &&
    int(s[N], 0, 1e9) &&
    int(s[CLOCK], 0, 1e9) &&
    typeof s[MSG] === 'string' &&
    s[MSG].length <= MSG_LEN &&
    ints(s[FLIPS], 3, -4000, 4000) &&
    Array.isArray(s[BALLS]) &&
    s[BALLS].length <= MAX_BALLS &&
    s[BALLS].every(b => (b?.length === 2 || b?.length === 4) && b.every(v => int(v, -1000, 3000))) &&
    ints(s[FLASH], 16, 0, 1000) && // centesimi di secondo (la buca dei box resta accesa più di un secondo)
    Array.isArray(s[EVENTS]) &&
    s[EVENTS].length <= MAX_EVENTS &&
    s[EVENTS].every(e => e?.length === 2 && int(e[0], 0, LIVE_SOUNDS.length - 1) && int(e[1], 0, 10))
  );
}

// mette la fotografia a dentro la partita «finta» g (fatta con newGame); con b e u (0…1) palette e palline stanno
// tra a e b
function apply(g, a, b = null, u = 0) {
  const t = g.t,
    flags = a[FLAGS];
  g.clock = a[CLOCK] / 1000;
  g.plunger = a[4] / 100;
  g.score = a[5];
  g.ball = a[6];
  g.mult = a[7];
  g.lights = a[8];
  g.laps = a[9];
  g.save = a[10] / 10;
  g.comboTimer = a[11] / 10;
  g.skillLane = a[12];
  g.hour = a[13];
  g.lanes = [0, 1, 2].map(i => !!(flags & (1 << i)));
  g.multiball = !!(flags & 8);
  g.superLit = !!(flags & 16);
  g.extraLit = !!(flags & 32);
  g.tilted = !!(flags & 64);
  g.over = !!(flags & 128);
  t.targets.forEach((x, i) => (x.down = !!(flags & (256 << i))));
  g.rampFlash = a[RAMP_FLASH] >= 0 ? { k: a[RAMP_FLASH], at: g.clock } : null;
  g.message = a[MSG];
  g.messageTime = a[MSG] ? 1 : 0;
  g.keys = a[KEYS];
  const mix = (x, y) => (b ? x + (y - x) * u : x);
  t.flippers.forEach((f, i) => {
    const v = a[FLIPS][i] ?? 0;
    f.a = f.rest + mix(v, b?.[FLIPS][i] ?? v) / 1000;
  });
  const next = b?.[BALLS];
  g.balls = a[BALLS].map((p, i) => {
    const q = next?.length === a[BALLS].length ? next[i] : null;
    // tra le due fotografie la stessa pallina: sul piano se è vicina (una pallina persa cambia l'ordine), sulla
    // stessa rampa se è ancora lì
    if (p.length === 4) {
      const s = q?.length === 4 && q[2] === p[2] ? mix(p[3], q[3]) : p[3];
      return { x: p[0] / 1000, y: p[1] / 1000, vx: 0, vy: 0, ramp: { k: p[2], s: s / 1000, v: 0 } };
    }
    const near = q?.length === 2 && Math.hypot(q[0] - p[0], q[1] - p[1]) < 120;
    return {
      x: (near ? mix(p[0], q[0]) : p[0]) / 1000,
      y: (near ? mix(p[1], q[1]) : p[1]) / 1000,
      vx: 0,
      vy: 0
    };
  });
  const flash = a[FLASH].map(v => v / 100);
  let k = 0;
  for (const bm of t.bumpers) bm.flash = flash[k++] ?? 0;
  for (const w of kickers(t)) w.flash = flash[k++] ?? 0;
  for (const x of t.targets) x.flash = flash[k++] ?? 0;
  g.pitFlash = flash[k] ?? 0;
}

// Chi guarda: receive(s, ora) a ogni fotografia, frame(ora) a ogni disegno. frame dà la partita finta da disegnare
// (o null: niente partita) e mette in sounds i suoni da far sentire adesso ({type, power}).
// L'ora di chi gioca (orologio della partita) e quella di chi guarda non sono uguali: offset è la differenza più
// piccola vista (la fotografia arrivata più in fretta), che può salire piano se gli orologi vanno a velocità diverse.
export function liveView(newGame) {
  let g = null,
    buf = [],
    offset = 0,
    gid = null,
    heard = -Infinity,
    played = -1;
  return {
    receive(s, now) {
      if (!validLive(s)) return false;
      if (s[GID] !== gid || !g) {
        gid = s[GID];
        g = newGame();
        buf = [];
        played = s[N] - 1;
        offset = now - s[CLOCK];
      }
      const last = buf[buf.length - 1];
      if (last && (s[N] <= last[N] || s[CLOCK] < last[CLOCK])) return false; // doppia o arrivata dopo la seguente
      offset = Math.min(now - s[CLOCK], offset + 2);
      buf.push(s);
      if (buf.length > 60) buf.shift();
      heard = now;
      return true;
    },
    end() {
      g = null;
      gid = null;
      buf = [];
    },
    get heard() {
      return heard;
    },
    frame(now, sounds = []) {
      if (!g || !buf.length) return null;
      if (now - heard > LIVE_STALE) {
        this.end();
        return null;
      }
      const at = now - offset - LIVE_DELAY;
      let i = buf.length - 1;
      while (i > 0 && buf[i][CLOCK] > at) i--;
      const a = buf[i],
        b = buf[i + 1] || null;
      for (const s of buf)
        if (s[N] > played && s[CLOCK] <= at) {
          for (const [type, power] of s[EVENTS]) sounds.push({ type: LIVE_SOUNDS[type], power: power / 10 });
          played = s[N];
        }
      const span = b ? b[CLOCK] - a[CLOCK] : 0;
      apply(g, a, b, span > 0 ? Math.max(0, Math.min(1, (at - a[CLOCK]) / span)) : 0);
      if (i > 2) buf.splice(0, i - 1);
      return g;
    }
  };
}
