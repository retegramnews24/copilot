// Ping pong della sala giochi (docs/ping-pong.md): fisica della pallina, uguale per il server e per il telefono.
// Scelte del proprietario (6 dicembre 2026): effetto vero (top, taglio, laterale), gomme vere e diverse (la nera più
// veloce e con più presa, la rossa meno veloce e di controllo), colpo che nasce dal gesto; tutti i valori si regolano
// con gli slider dell'allenamento (anteprima/_prova-pingpong.html). Ritocchi dall'analisi di Fable: nastro morbido,
// Magnus che si appiattisce, presa da gomma liscia, bordo della paletta, volo leggero per le previsioni.
// Coordinate in metri come nella Lobby 3D: x lungo il tavolo (rete a x 0), y in alto (pavimento a 0), z di traverso.
// Pallina vera: 40 mm, 2,7 g, guscio sottile (momento d'inerzia 2/3 m r²).
// In aria: gravità, resistenza dell'aria (½ ρ Cd A v²) ed effetto Magnus (½ ρ CL A v², CL = S / (1 + 2 S)); l'effetto
// cala piano.
// Urti (tavolo, racchetta): rimbalzo lungo la normale e attrito nel punto di contatto; la pallina può slittare o
// «prendere» (fino al rotolamento, o oltre se la gomma ha molta presa). Passi da 1/2000 di secondo.

export const TAVOLO = { L2: 1.37, W2: 0.7625, H: 0.76, RETE_H: 0.1525, RETE_W2: 0.915 };
export const PALLINA = { r: 0.02, m: 0.0027 };
// racchetta (blender/pingpong_racchetta.py): mezzo spessore dal centro del legno alla superficie della gomma, e
// sagoma della paletta come superellisse (centro un po' sotto l'origine del modello)
export const RACCHETTA = { T: 0.0068, A: 0.0765, B: 0.0795, N: 2.5, C: -0.0092 };

export const PARAMETRI = {
  // resistenza, Magnus (quanto conta: 1 = la portanza vera, che si appiattisce con molto effetto), calo dell'effetto
  // (per secondo)
  aria: { cd: 0.45, cl: 1, calo: 0.3 },
  tavolo: { e: 0.88, mu: 0.25 }, // rimbalzo e attrito del piano
  rete: { e: 0.12, frena: 0.5 },
  // gomme: rimbalzo «e» a 3 m/s e «eVeloce» a 15 m/s (una gomma vera rimbalza meno quando la pallina arriva forte);
  // presa come una gomma liscia vera (analisi di Fable: sotto 1 è da puntinata)
  gomme: {
    nera: { e: 0.8, eVeloce: 0.7, mu: 1.5, presa: 1.35 }, // attacco: veloce, tanta presa
    rossa: { e: 0.75, eVeloce: 0.65, mu: 1.2, presa: 1.15 } // controllo: meno veloce, meno presa
  },
  pavimento: { e: 0.6 }
};

const RHO = 1.2;
const G = 9.81;
const STEP = 1 / 2000;
const I_FATT = 2 / 3; // guscio sottile
const ROT = 1 / (1 + 1 / I_FATT); // massa «utile» per fermare lo slittamento: 0,4 m

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]);
const norm = a => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const vec = { add, sub, mul, dot, cross, len, norm };

export function nuovaPallina(p = [0, 1, 0], v = [0, 0, 0], w = [0, 0, 0]) {
  return { p: [...p], v: [...v], w: [...w] };
}

// urto della pallina su una superficie con normale n (verso la pallina) che si muove a velocità vs
// gomma: { e, eVeloce?, mu, presa }; restituisce la velocità d'urto (m/s, per i suoni). Si usa anche fuori di qui
// (l'aiuto al colpo prova l'urto prima di farlo).
export function urto(b, n, vs, gomma) {
  const { r, m } = PALLINA;
  const I = I_FATT * m * r * r;
  const vrel = sub(b.v, vs);
  const vn = dot(vrel, n);
  if (vn >= 0) return 0;
  // gomma: rimbalzo «e» fino a 3 m/s, che scende fino a «eVeloce» a 15 m/s
  const k = Math.min(1, Math.max(0, (-vn - 3) / 12));
  const e = gomma.eVeloce === undefined ? gomma.e : gomma.e + (gomma.eVeloce - gomma.e) * k;
  const Jn = -(1 + e) * m * vn;
  // velocità del punto di contatto (in basso sulla pallina, verso la superficie)
  const rc = mul(n, -r);
  const vc = add(sub(vrel, mul(n, vn)), cross(b.w, rc));
  const slip = len(vc);
  let Jt = [0, 0, 0];
  if (slip > 1e-6) {
    const j = Math.min(gomma.mu * Jn, (gomma.presa ?? 1) * ROT * m * slip);
    Jt = mul(vc, -j / slip);
  }
  b.v = add(b.v, mul(add(mul(n, Jn), Jt), 1 / m));
  b.w = add(b.w, mul(cross(rc, Jt), 1 / I));
  return -vn;
}

// la racchetta: { p: centro del legno, n: normale verso la faccia nera, u: verso la cima della paletta,
// v: velocità (m/s), w: giro (rad/s, facoltativo) }; dice se la pallina è contro una delle due facce e quale.
// Il bordo della paletta conta anche il raggio della pallina (1 cm in più tutto attorno).
const BORDO = 0.01;
function contattoRacchetta(b, rk) {
  const { A, B, N, C } = RACCHETTA;
  const rel = sub(b.p, rk.p);
  const dn = dot(rel, rk.n);
  const side = cross(rk.u, rk.n);
  const a = dot(rel, side),
    c = dot(rel, rk.u) - C;
  const dentro = Math.abs(a / (A + BORDO)) ** N + Math.abs(c / (B + BORDO)) ** N <= 1;
  // sul bordo: fuori dalla gomma vera (nell'ultimo centimetro); fuori: verso dove sta la pallina, sul piano della faccia
  const bordo = dentro && Math.abs(a / A) ** N + Math.abs(c / B) ** N > 1;
  const fuori = bordo ? norm(add(mul(side, a), mul(rk.u, c))) : null;
  return { dn, dentro, bordo, fuori, faccia: dn >= 0 ? 'nera' : 'rossa' };
}

// un passo della pallina: aria, tavolo, rete, racchette (lista), pavimento. eventi: lista dove aggiungere
// { tipo: 'tavolo'|'rete'|'racchetta'|'pavimento', ... }
function passo(b, dt, P, racchette, eventi, prima) {
  const { r, m } = PALLINA;
  const A = Math.PI * r * r;
  const sp = len(b.v);
  // aria: resistenza e Magnus. Portanza CL = S / (1 + 2 S), con S = velocità della buccia / velocità della pallina:
  // cresce con l'effetto ma si appiattisce quando l'effetto è tanto e la pallina lenta
  const drag = mul(b.v, (-0.5 * RHO * P.aria.cd * A * sp) / m);
  const ws = len(b.w);
  let magnus = [0, 0, 0];
  if (sp > 1e-6 && ws > 1e-6) {
    const S = (r * ws) / sp;
    const CL = (P.aria.cl * S) / (1 + 2 * S);
    magnus = mul(cross(b.w, b.v), (0.5 * RHO * CL * A * sp) / (ws * m));
  }
  const acc = add(add(drag, magnus), [0, -G, 0]);
  b.v = add(b.v, mul(acc, dt));
  b.p = add(b.p, mul(b.v, dt));
  b.w = mul(b.w, Math.exp(-P.aria.calo * dt));

  // tavolo
  const { L2, W2, H, RETE_H, RETE_W2 } = TAVOLO;
  if (b.p[1] < H + r && b.p[1] > H - 0.02 && Math.abs(b.p[0]) <= L2 && Math.abs(b.p[2]) <= W2 && b.v[1] < 0) {
    b.p[1] = H + r;
    const forza = urto(b, [0, 1, 0], [0, 0, 0], { ...P.tavolo, presa: 1 });
    eventi.push({ tipo: 'tavolo', lato: b.p[0] >= 0 ? 1 : 0, x: b.p[0], z: b.p[2], forza });
  }
  // rete: piano a x 0 alto RETE_H, con la fascia in cima
  if (Math.abs(b.p[2]) < RETE_W2 && b.p[1] < H + RETE_H + r && b.p[1] > H) {
    const top = H + RETE_H;
    if (b.p[1] > top) {
      const d = [b.p[0], b.p[1] - top, 0];
      const dl = len(d);
      if (dl < r && dl > 1e-9) {
        const n = mul(d, 1 / dl);
        b.p = add([0, top, b.p[2]], mul(n, r));
        const forza = urto(b, n, [0, 0, 0], { e: P.rete.e * 2, mu: 0.3, presa: 0.5 });
        // il nastro vero cede: la pallina perde il 30% e non schizza in su (al massimo 1,2 m/s, circa 7 cm)
        if (forza > 0) {
          b.v = mul(b.v, 0.7);
          if (b.v[1] > 1.2) b.v[1] = 1.2;
        }
        if (forza > 0.3) eventi.push({ tipo: 'rete', sopra: true, forza });
      }
    } else if (Math.abs(b.p[0]) < r || Math.sign(b.p[0]) !== Math.sign(prima.p[0])) {
      const s = Math.sign(prima.p[0]) || 1;
      b.p[0] = s * r;
      const forza = urto(b, [s, 0, 0], [0, 0, 0], { e: P.rete.e, mu: 0.4, presa: 0.3 });
      b.v = [b.v[0], b.v[1] * P.rete.frena, b.v[2] * P.rete.frena];
      if (forza > 0.3) eventi.push({ tipo: 'rete', sopra: false, forza });
    }
  }
  // racchette: contro la faccia, o passata da una parte all'altra in questo passo. Conta solo se la pallina era già
  // davanti alla paletta: se ci entra dal bordo (la paletta la supera di lato) niente urto di faccia, così non la
  // prende la faccia dietro e non la sposta di colpo.
  for (const rk of racchette) {
    if (!rk) continue;
    const ora = contattoRacchetta(b, rk);
    if (!ora.dentro) continue;
    const pr = rk.prima ? contattoRacchetta(prima, rk.prima) : ora;
    if (!pr.dentro) continue;
    const s = Math.abs(pr.dn) > RACCHETTA.T + r * 0.5 ? Math.sign(pr.dn) : Math.sign(ora.dn) || 1;
    const passata = Math.sign(ora.dn) !== s;
    if (Math.abs(ora.dn) < RACCHETTA.T + r || passata) {
      // presa sul bordo: esce storta (verso il bordo) e con mezzo rimbalzo
      const n = ora.bordo ? norm(add(mul(rk.n, s), mul(ora.fuori, 0.6))) : mul(rk.n, s);
      // velocità della gomma nel punto di contatto: quella del centro più il giro della paletta
      const punto = sub(b.p, mul(n, r));
      const vs = add(rk.v || [0, 0, 0], rk.w ? cross(rk.w, sub(punto, rk.p)) : [0, 0, 0]);
      // si stanno allontanando (e non è passata dall'altra parte): niente urto e niente spostamento
      if (!passata && dot(sub(b.v, vs), n) >= 0) continue;
      // fuori dalla faccia giusta, poi l'urto con la gomma di quella faccia
      b.p = add(b.p, mul(n, RACCHETTA.T + r - s * ora.dn));
      const faccia = s > 0 ? 'nera' : 'rossa';
      const g = P.gomme[faccia];
      const gomma = ora.bordo
        ? { e: g.e * 0.5, eVeloce: (g.eVeloce ?? g.e) * 0.5, mu: g.mu, presa: g.presa * 0.5 }
        : g;
      const forza = urto(b, n, vs, gomma);
      if (forza > 0) eventi.push({ tipo: 'racchetta', chi: rk.chi, faccia, forza, bordo: ora.bordo });
    }
  }
  // pavimento
  if (b.p[1] < r && b.v[1] < 0) {
    b.p[1] = r;
    const forza = urto(b, [0, 1, 0], [0, 0, 0], { e: P.pavimento.e, mu: 0.4, presa: 1 });
    if (forza > 0.3) eventi.push({ tipo: 'pavimento', forza });
  }
}

// fa andare avanti la pallina di dt secondi in passi da 1/2000 s. racchette: [{ p, n, u, v, chi, prima }] dove
// «prima» è la posa all'inizio di dt (la racchetta si muove da prima a ora durante i passi). Restituisce gli eventi.
export function avanza(b, dt, P = PARAMETRI, racchette = []) {
  const eventi = [];
  const n = Math.max(1, Math.ceil(dt / STEP));
  const h = dt / n;
  const colpite = new Set();
  for (let i = 0; i < n; i++) {
    // posa della racchetta alla fine di questo passo, con la posa all'inizio del passo («prima»)
    const pose = racchette.map((rk, k) => {
      if (!rk || colpite.has(k)) return null;
      const da = rk.prima || rk;
      const ora = posaTra(da, rk, (i + 1) / n);
      ora.prima = posaTra(da, rk, i / n);
      ora.chi = rk.chi;
      ora.v = rk.v;
      ora.w = rk.w;
      return ora;
    });
    const prima = { p: [...b.p] };
    const quanti = eventi.length;
    passo(b, h, P, pose, eventi, prima);
    // dopo un colpo la stessa racchetta non ripicchia la pallina in questo dt
    for (const ev of eventi.slice(quanti))
      if (ev.tipo === 'racchetta') colpite.add(racchette.findIndex(rk => rk && rk.chi === ev.chi));
  }
  return eventi;
}

// volo leggero, per le previsioni (dove andrà la pallina, l'aiuto al colpo, il lanciapalle): passi da 1/500 di
// secondo e niente racchette. Il rimbalzo cade 0,4-1,2 cm più in là che coi passi veri: per prevedere basta.
// Restituisce gli eventi.
const PASSO_VELOCE = 1 / 500;
export function voloVeloce(b, dt, P = PARAMETRI) {
  const eventi = [];
  const n = Math.max(1, Math.ceil(dt / PASSO_VELOCE - 1e-9));
  const h = dt / n;
  for (let i = 0; i < n; i++) passo(b, h, P, NESSUNA, eventi, { p: [...b.p] });
  return eventi;
}
const NESSUNA = [];

// posa della racchetta a metà strada tra a (t = 0) e b (t = 1)
function posaTra(a, b, t) {
  const L = (x, y) => x + (y - x) * t;
  return {
    p: [L(a.p[0], b.p[0]), L(a.p[1], b.p[1]), L(a.p[2], b.p[2])],
    n: norm([L(a.n[0], b.n[0]), L(a.n[1], b.n[1]), L(a.n[2], b.n[2])]),
    u: norm([L(a.u[0], b.u[0]), L(a.u[1], b.u[1]), L(a.u[2], b.u[2])])
  };
}

// lanciapalle: pallina da (x0, y0, z0) verso il punto (xt, zt) del tavolo, con la velocità v0 (m/s) e l'effetto
// (giri al secondo: top > 0, taglio < 0; lato: laterale). Cerca l'alzo giusto simulando (aria ed effetto compresi).
export function lancio(
  { da = [-1.75, TAVOLO.H + 0.25, 0], a = [0.8, 0], v0 = 8, top = 20, lato = 0 } = {},
  P = PARAMETRI
) {
  const dir = norm([a[0] - da[0], 0, a[1] - da[2]]);
  // effetto: top attorno all'asse orizzontale perpendicolare al volo (fa scendere la pallina), laterale attorno a y
  // asse del top: col top la parte alta della pallina va avanti (ω × su = avanti)
  const asse = norm(cross([0, 1, 0], dir));
  const w = add(mul(asse, top * 2 * Math.PI), [0, lato * 2 * Math.PI, 0]);
  // quanto è andata avanti la pallina nel verso del tiro (vale per i tiri verso +x e verso -x): dove tocca il
  // tavolo, o dove è arrivata se non l'ha toccato (prima del tavolo = corta, oltre = lunga)
  const verso = Math.sign(a[0] - da[0]) || 1;
  const prova = alzo => {
    const c = Math.cos(alzo),
      s = Math.sin(alzo);
    const b = nuovaPallina(da, [dir[0] * v0 * c, v0 * s, dir[2] * v0 * c], w);
    for (let t = 0; t < 3; t += 0.004) {
      const ev = voloVeloce(b, 0.004, P);
      const tav = ev.find(e => e.tipo === 'tavolo');
      if (tav) return (tav.x - da[0]) * verso;
      if (b.p[1] < TAVOLO.H - 0.05) return (b.p[0] - da[0]) * verso;
    }
    return 99;
  };
  const meta = (a[0] - da[0]) * verso;
  let lo = -0.6,
    hi = 0.9;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (prova(mid) < meta) lo = mid;
    else hi = mid;
  }
  const alzo = (lo + hi) / 2;
  return nuovaPallina(
    da,
    [dir[0] * v0 * Math.cos(alzo), v0 * Math.sin(alzo), dir[2] * v0 * Math.cos(alzo)],
    w
  );
}
