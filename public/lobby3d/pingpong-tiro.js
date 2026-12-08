// Ping pong «La fionda» (docs/ping-pong.md, «Si ricomincia»): il tiro calcolato e il volo semplice della pallina.
// Niente effetto e niente gomme (consiglio di Fable): si decide dove cade la pallina e si fa la parabola giusta; restano
// le misure del tavolo e il rimbalzo sul piano. Pallina più grande (6 cm) e più lenta del vero (scelta del proprietario):
// la gravità del gioco è più bassa, così la pallina vola più piano senza salire di più.
// Niente three qui dentro: si prova anche in node (tests/pingpong-fionda.test.mjs).

// tavolo vero (regolamento): x lungo il tavolo con la rete a x 0, y in alto, z di traverso; la mia metà è x > 0
export const TAVOLO = { L2: 1.37, W2: 0.7625, H: 0.76, RETE: 0.1525, RETE_W2: 0.915 };
export const F = {
  R: 0.03, // raggio della pallina (6 cm)
  G: 6, // gravità del gioco (m/s²): più bassa del vero, la pallina va più piano
  E: 0.85, // rimbalzo sul tavolo (in alto)
  KF: 0.95, // quanto resta della velocità in avanti al rimbalzo
  E_TERRA: 0.5,
  SOPRA_RETE: 0.04, // il tiro calcolato passa almeno 4 cm sopra la rete
  PASSO: 1 / 1000
};
const { L2, W2, H, RETE, RETE_W2 } = TAVOLO;

export const nuova = (p, v) => ({ p: [...p], v: [...v] });

// il tiro calcolato: da «da» a «a» (punto del tavolo { x, z }) in T secondi; se così non passa la rete, più alto (T più
// lungo). Restituisce la velocità di partenza e il tempo vero.
export function tiro(da, a, T) {
  const yA = H + F.R;
  for (let k = 0; k < 40; k++, T += 0.05) {
    const v = [(a.x - da[0]) / T, (yA - da[1] + 0.5 * F.G * T * T) / T, (a.z - da[2]) / T];
    // sopra la rete, se la attraversa
    if (Math.sign(da[0]) !== Math.sign(a.x) && Math.abs(v[0]) > 1e-6) {
      const tr = -da[0] / v[0];
      const y = da[1] + v[1] * tr - 0.5 * F.G * tr * tr;
      if (y < H + RETE + F.R + F.SOPRA_RETE) continue;
    }
    return { v, T };
  }
  return null;
}

// un passo della pallina (gravità esatta), coi rimbalzi su tavolo e pavimento e la rete. Restituisce gli eventi:
// { tipo: 'tavolo', lato: 1 (mia metà) | 0, x, z } | { tipo: 'rete' } | { tipo: 'terra' }
export function passo(b, dt) {
  const ev = [];
  const y0 = b.p[1],
    x0 = b.p[0];
  b.p[0] += b.v[0] * dt;
  b.p[1] += b.v[1] * dt - 0.5 * F.G * dt * dt;
  b.p[2] += b.v[2] * dt;
  b.v[1] -= F.G * dt;
  // tavolo: scende e passa il piano dentro il tavolo
  if (b.v[1] < 0 && y0 >= H + F.R && b.p[1] < H + F.R && Math.abs(b.p[0]) <= L2 && Math.abs(b.p[2]) <= W2) {
    b.p[1] = 2 * (H + F.R) - b.p[1];
    b.v[1] = -b.v[1] * F.E;
    b.v[0] *= F.KF;
    b.v[2] *= F.KF;
    ev.push({ tipo: 'tavolo', lato: b.p[0] >= 0 ? 1 : 0, x: b.p[0], z: b.p[2] });
  }
  // rete: attraversa x 0 sotto il nastro
  if (
    Math.sign(x0) !== Math.sign(b.p[0]) &&
    b.p[1] < H + RETE + F.R &&
    b.p[1] > H - 0.02 &&
    Math.abs(b.p[2]) < RETE_W2
  ) {
    b.p[0] = Math.sign(x0) * F.R;
    b.v[0] = -b.v[0] * 0.25;
    b.v[2] *= 0.5;
    ev.push({ tipo: 'rete' });
  }
  if (b.p[1] < F.R && b.v[1] < 0) {
    b.p[1] = F.R;
    b.v[1] = -b.v[1] * F.E_TERRA;
    b.v[0] *= 0.7;
    b.v[2] *= 0.7;
    ev.push({ tipo: 'terra' });
  }
  return ev;
}

// fa andare avanti di dt (in passi piccoli)
export function avanza(b, dt) {
  const ev = [];
  const n = Math.max(1, Math.ceil(dt / F.PASSO - 1e-9));
  for (let i = 0; i < n; i++) ev.push(...passo(b, dt / n));
  return ev;
}

// la strada della pallina da adesso (copie), fino a durata secondi o al pavimento: [{ t, p, ev }]
export function strada(b, durata = 3, ogni = 0.01) {
  const c = nuova(b.p, b.v);
  const out = [{ t: 0, p: [...c.p], ev: [] }];
  for (let t = ogni; t <= durata + 1e-9; t += ogni) {
    const ev = avanza(c, ogni);
    out.push({ t, p: [...c.p], ev });
    if (ev.some(e => e.tipo === 'terra')) break;
  }
  return out;
}

// quando e dove la pallina passa il piano x = X andando nel verso «verso» (+1 verso di me, -1 verso il computer),
// dopo il rimbalzo (come la simulazione, in passi da 1 ms). null se non ci arriva.
export function alPiano(b, X, verso, durata = 3) {
  const c = nuova(b.p, b.v);
  for (let t = 0; t < durata; t += F.PASSO) {
    const xPrima = c.p[0];
    const ev = passo(c, F.PASSO);
    if (ev.some(e => e.tipo === 'terra' || e.tipo === 'rete')) return null;
    if ((xPrima - X) * verso < 0 && (c.p[0] - X) * verso >= 0)
      return { t: t + F.PASSO, p: [...c.p], v: [...c.v] };
  }
  return null;
}

// dove si colpisce la pallina: il piano del colpo (sopra la fine del tavolo) e la zona buona su quel piano. Il mio
// personaggio resta fermo in mezzo (scelta del proprietario), quindi la pallina arriva sempre alla sua destra, di
// dritto, all'altezza giusta
export const PORTATA = { X: L2 - 0.1, yMin: H + 0.2, yMax: H + 0.45, zMin: -0.55, zMax: -0.25 };

// il tiro dell'altro (computer o battuta) verso di me, a portata: cerca un rimbalzo nella mia metà vicino a «voluto»
// ({ x, z }) e un tempo di volo tali che dopo il rimbalzo la pallina passi nella zona buona. caso: numeri a caso fra 0
// e 1 (per scegliere fra i tiri buoni). zona: dove deve passare (di solito la racchetta della mossa al contatto, con
// pochi centimetri di margine). tempo: 'veloce' (attacco: preferisce i tiri tesi e corti di tempo) o 'lento' (difesa:
// alti e lenti), pagando al massimo 48 cm di distanza dal punto voluto; senza, solo il punto. Restituisce { v, a (rimbalzo),
// T, colpo (dove la prenderò) }.
export function tiroAPortata(
  da,
  voluto = { x: 0.85, z: 0 },
  caso = Math.random,
  zona = PORTATA,
  tempo = null
) {
  const PORTATA = zona;
  const buoni = [];
  for (let bx = 0.4; bx <= PORTATA.X - 0.2 + 1e-9; bx += 0.05)
    for (let bz = -0.65; bz <= 0.65 + 1e-9; bz += 0.05)
      for (let T = 0.6; T <= 1.2 + 1e-9; T += 0.04) {
        const a = { x: bx, z: bz };
        const t = tiro(da, a, T);
        if (!t) continue;
        // dopo il rimbalzo (conto esatto: parabola, rimbalzo, parabola) fino al piano del colpo
        const vB = [t.v[0] * F.KF, -(t.v[1] - F.G * t.T) * F.E, t.v[2] * F.KF];
        if (vB[0] <= 0) continue;
        const tp = (PORTATA.X - bx) / vB[0];
        const p = [PORTATA.X, H + F.R + vB[1] * tp - 0.5 * F.G * tp * tp, bz + vB[2] * tp];
        if (p[1] < PORTATA.yMin || p[1] > PORTATA.yMax || p[2] < PORTATA.zMin || p[2] > PORTATA.zMax)
          continue;
        const colpo = { t: t.T + tp, p, v: [vB[0], vB[1] - F.G * tp, vB[2]] };
        const d = Math.hypot(bx - voluto.x, bz - voluto.z);
        const k = d + (tempo === 'veloce' ? 0.8 * (t.T - 0.6) : tempo === 'lento' ? 0.8 * (1.2 - t.T) : 0);
        buoni.push({ v: t.v, a, T: t.T, colpo, d, k });
      }
  if (!buoni.length) return null;
  // fra i più vicini al punto voluto, uno a caso
  buoni.sort((p, q) => p.k - q.k);
  return buoni[Math.floor(caso() * Math.min(6, buoni.length))];
}

// dall'altra parte del tavolo: x e z girati (il tavolo visto dall'altra testa)
export const specchio = p => [-p[0], p[1], -p[2]];

// in due la porta da cui passa la pallina che arriva all'altro è larga (docs/ping-pong.md, «Mira che conta»): la sua
// racchetta va da sola dove arriva la pallina, di dritto e di rovescio, coi piedi fermi (pingpong-braccio.js). Misurata
// col personaggio vero: col busto piegato al massimo di 24° la paletta arriva da 80 cm alla sua destra a 50 cm alla sua
// sinistra del centro del tavolo, fra 15 e 50 cm sopra il piano. X: il piano del colpo (quello della mossa del dritto).
export const portaLarga = X => ({ X, yMin: H + 0.15, yMax: H + 0.5, zMin: -0.8, zMax: 0.5 });

// in due (docs/ping-pong.md, «In due»): il mio tiro verso l'altro, che sta fermo dall'altra parte come me. Se il punto
// scelto è sul suo tavolo la pallina rimbalza lì vicino e passa dalla porta della sua racchetta (zona: vista da lui,
// uguale alla mia); fuori dal tavolo va dritta fuori. tempo: 'veloce' (attacco) o 'lento' (difesa), vedi tiroAPortata.
// caso: () => 0 prende sempre il tiro migliore (scelta del proprietario, 8 dicembre: la riga mostra il tiro vero).
// Restituisce { v, a (dove rimbalza), T (fra quanto) } o null.
export function tiroInDue(da, mira, zona = PORTATA, caso = () => 0, tempo = null) {
  if (mira.x < 0 && mira.x > -L2 && Math.abs(mira.z) < W2) {
    const s = tiroAPortata(specchio(da), { x: -mira.x, z: -mira.z }, caso, zona, tempo);
    if (s) return { v: specchio(s.v), a: { x: -s.a.x, z: -s.a.z }, T: s.T };
  }
  const t = tiro(
    da,
    mira,
    Math.hypot(mira.x - da[0], mira.z - da[2]) / (tempo === 'veloce' ? 5.4 : tempo === 'lento' ? 3 : 4.2)
  );
  return t ? { v: t.v, a: { ...mira }, T: t.T } : null;
}
