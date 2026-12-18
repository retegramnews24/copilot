// Percorso e fisica dello scivolo del portale (docs/portale.md). Gli stessi numeri di blender/portale_scivolo_build.py,
// dove il proprietario l'ha scelto guardando la discesa: caduta a picco di 11 m, curva morbida (raggio 7 m), spirale
// di tre giri e mezzo, curve a S, rettilineo d'uscita di 14 m. Solo conti, niente three: lo provano anche le prove
// (tests/scivolo.test.mjs). Le coordinate sono quelle del gioco (y in alto); in Blender erano (x, -z, y).
// raggio del tunnel: 2,8 m di diametro, per starci in piedi e camminarci (richiesta del proprietario: il pupazzo vero
// dentro il tunnel; in Blender era un tubo da 1,1 m)
export const R = 1.4;
export const PASSO = 0.25; // distanza tra gli anelli del tubo
export const GIUNTO = 2; // lunghezza di un pezzo colorato, con la flangia
export const SOPRA_FONDO = 0.3; // gli occhi di chi scivola, sopra la plastica
export const ATTRITO = 0.15; // frenata della plastica (in proporzione a g)
export const ARIA = 0.04; // frenata dell'aria (in proporzione a v²)
// scelte del proprietario (17 dicembre 2026): ×3,25 provando col cursore su staging, poi «aumentiamo un po'» col
// pupazzo vero nel tunnel: ×4, circa 6 s di discesa (prima ancora +50%, poi il triplo: 4,5)
export const VELOCITA = 4;
export const PARTENZA = 5.6; // velocità entrando dal portale (come dopo 1,6 m di caduta)
const G = 9.81;

const CIMA = 46;
const CADUTA = 11;
const RAGGIO_CURVA = 7;
const FINE_SPIRALE = 11.05;
const PENDENZA = (14 * Math.PI) / 180;
const GIRI = 3.5;

// punti guida in Blender (x, y, z con z in alto)
function guida() {
  const zc = CIMA - CADUTA;
  const p = [];
  const n = Math.floor(CADUTA / 1.1);
  for (let k = 0; k < n; k++) p.push([-RAGGIO_CURVA, 2, CIMA - (CADUTA * k) / n]);
  const fineCurva = Math.PI / 2 - PENDENZA;
  for (let k = 0; k <= 8; k++) {
    const f = (fineCurva * k) / 8;
    p.push([-RAGGIO_CURVA * Math.cos(f), 2, zc - RAGGIO_CURVA * Math.sin(f)]);
  }
  const ultimo = p[p.length - 1];
  const inizio = ultimo[2] - -ultimo[0] * Math.tan(PENDENZA);
  const m = GIRI * 12;
  for (let k = 0; k <= m; k++) {
    const a = ((-90 + (360 * GIRI * k) / m) * Math.PI) / 180;
    p.push([3 * Math.cos(a), 5 + 3 * Math.sin(a), inizio - ((inizio - FINE_SPIRALE) * k) / m]);
  }
  p.push(
    [-3, 8.6, 10.4],
    [-6, 7, 9.6],
    [-8, 4, 8.8],
    [-8.5, 1, 8.0],
    [-7, -1.5, 7.2],
    [-4, -2.5, 6.4],
    [-1, -2, 5.6],
    [2, -1.5, 4.8],
    [5, -1.5, 4.1]
  );
  for (let k = 1; k <= 6; k++) p.push([5 + (14 * k) / 6, -1.5, 4.1 - (2.6 * k) / 6]);
  p.push([20.5, -1.5, 1.38], [21.5, -1.5, 1.35]);
  return p.map(([x, y, z]) => [x, z, -y]);
}

// curva liscia per i punti guida (Catmull-Rom), poi un punto ogni PASSO metri
function fitta(punti, passi = 24) {
  const out = [];
  const ps = [punti[0], ...punti, punti[punti.length - 1]];
  for (let i = 1; i < ps.length - 2; i++) {
    const [p0, p1, p2, p3] = [ps[i - 1], ps[i], ps[i + 1], ps[i + 2]];
    for (let k = 0; k < passi; k++) {
      const t = k / passi,
        t2 = t * t,
        t3 = t2 * t;
      out.push(
        [0, 1, 2].map(
          j =>
            0.5 *
            (2 * p1[j] +
              (-p0[j] + p2[j]) * t +
              (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 +
              (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)
        )
      );
    }
  }
  out.push(punti[punti.length - 1]);
  return out;
}

// il percorso: punti ogni PASSO metri (p), direzione (t), curvatura (k: verso il centro della curva, 1/raggio),
// lunghezza totale
export function percorso() {
  const fitti = fitta(guida());
  const p = [fitti[0].slice()];
  let s = 0,
    prossimo = PASSO;
  for (let i = 1; i < fitti.length; i++) {
    const a = fitti[i - 1],
      b = fitti[i];
    const lung = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    while (lung > 0 && s + lung >= prossimo) {
      const f = (prossimo - s) / lung;
      p.push([0, 1, 2].map(j => a[j] + (b[j] - a[j]) * f));
      prossimo += PASSO;
    }
    s += lung;
  }
  const n = p.length;
  const t = p.map((_, i) => {
    const a = p[Math.max(i - 1, 0)],
      b = p[Math.min(i + 1, n - 1)];
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l = Math.hypot(...d) || 1;
    return d.map(v => v / l);
  });
  // curvatura su 1 m (4 passi) per parte, così non trema
  const k = t.map((_, i) => {
    const a = t[Math.max(i - 4, 0)],
      b = t[Math.min(i + 4, n - 1)];
    const ds = (Math.min(i + 4, n - 1) - Math.max(i - 4, 0)) * PASSO || 1;
    return [0, 1, 2].map(j => (b[j] - a[j]) / ds);
  });
  return { p, t, k, lunghezza: (n - 1) * PASSO };
}

// un passo della discesa: s (metri dall'entrata), v (m/s), dt in secondi veri. La pendenza viene dalla direzione del
// tubo; il tempo dello scivolo corre VELOCITA volte più svelto (scelta del proprietario)
export function avanza(stato, dt, giu, vel = VELOCITA) {
  const h = (dt * vel) / 4;
  for (let i = 0; i < 4; i++) {
    const acc = G * giu - G * ATTRITO - ARIA * stato.v * stato.v;
    stato.v = Math.max(0.6, stato.v + acc * h);
    stato.s += stato.v * h;
  }
  return stato;
}

// quanto dura la discesa, in secondi veri (per le prove e per il documento)
export function durata(perc = percorso(), vel = VELOCITA) {
  const st = { s: 0, v: PARTENZA };
  let tempo = 0;
  while (st.s < perc.lunghezza && tempo < 120) {
    const i = Math.min(Math.round(st.s / PASSO), perc.t.length - 1);
    avanza(st, 1 / 60, -perc.t[i][1], vel);
    tempo += 1 / 60;
  }
  return tempo;
}
