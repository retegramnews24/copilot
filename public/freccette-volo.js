// Il volo della freccia (docs/freccette.md, «Fisica del tiro» e «Il tiro: pagina di prova»): misure dell'angolo delle
// freccette e la parabola dalla mano al bersaglio, per disegnare il tiro sul telefono di chi tira e di chi guarda. I
// punti li conta freccette-regole.js dal punto in cui la freccia si pianta (quello che si manda al server).
// Coordinate dell'angolo (come il modello di blender/freccette.blend esportato): muro su z = 0, stanza verso +z, x = 0
// al centro del bersaglio, y = 0 il pavimento. Metri.

export const G = 9.81;
export const H_BULL = 1.73; // centro del bersaglio da terra
export const Z_FACCIA = 0.078; // faccia del bersaglio (7,8 cm dal muro)
export const Z_CONTORNO = 0.07; // anello nero di gomma
export const Z_LUCE = 0.126; // bordo davanti dell'anello di luce
export const Z_DOGHE = 0.03;
export const Z_OCHE = Z_FACCIA + 2.37; // lato della pedana dove stanno le punte dei piedi
export const R_BERSAGLIO = 0.2255;
export const R_CONTORNO = 0.36;
export const R_LUCE = [0.364, 0.392];
export const V0 = 5.5; // m/s, la velocità giusta (studi: 5,2-5,5)
// dove la mano lascia la freccia: 45 cm oltre la pedana, a 1,56 m da terra, un po' a destra
export const MANO = { x: 0.13, y: 1.56, z: Z_OCHE - 0.43 };

// La velocità che porta la freccia nel punto (ax, ay) del bersaglio (metri dal centro) con la parabola bassa; forza
// 1 = giusta (più forte arriva più in alto), lato e alto in gradi (il tiro storto). Ritorna {vx, vy, vz}.
export function lancio(ax, ay, forza = 1, lato = 0, alto = 0, v0 = V0, da = MANO) {
  const tx = ax,
    ty = H_BULL + ay,
    tz = Z_FACCIA;
  const dx = tx - da.x,
    dz = tz - da.z,
    D = Math.hypot(dx, dz),
    dy = ty - da.y,
    k = (G * D * D) / (2 * v0 * v0),
    disc = D * D - 4 * k * (k + dy);
  const th = (disc >= 0 ? Math.atan((D - Math.sqrt(disc)) / (2 * k)) : Math.PI / 4) + (alto * Math.PI) / 180;
  const psi = Math.atan2(dx, -dz) + (lato * Math.PI) / 180,
    v = v0 * forza;
  return { vx: Math.sin(psi) * v * Math.cos(th), vy: v * Math.sin(th), vz: -Math.cos(psi) * v * Math.cos(th) };
}

// Dove va a finire un tiro (senza disegnarlo): {cosa, x, y, t, punto: {x, y, z}, vel}
// cosa: 'bersaglio' (si pianta: x, y metri dal centro), 'contorno' (si pianta nella gomma, 0 punti), 'luce'
// (sull'anello di luce: rimbalza), 'doghe' (sul legno: rimbalza), 'terra' (corta)
export function vola(vel, da = MANO, passo = 1 / 480) {
  const p = { ...da },
    v = { x: vel.vx, y: vel.vy, z: vel.vz };
  const taglio = (prima, z) => {
    const f = (prima.z - z) / (prima.z - p.z);
    return { x: prima.x + (p.x - prima.x) * f, y: prima.y + (p.y - prima.y) * f, z };
  };
  const esito = (cosa, c, t) => ({ cosa, x: c.x, y: c.y - H_BULL, t, punto: c, vel: { ...v } });
  for (let t = 0; t < 3; t += passo) {
    const prima = { ...p };
    // passo esatto della parabola: la gravità conta mezzo passo
    p.x += v.x * passo;
    p.y += v.y * passo - (G * passo * passo) / 2;
    p.z += v.z * passo;
    v.y -= G * passo;
    for (const [z, cosa, dentro] of [
      [Z_LUCE, 'luce', r => r >= R_LUCE[0] && r <= R_LUCE[1]],
      [Z_FACCIA, 'bersaglio', r => r <= R_BERSAGLIO],
      [Z_CONTORNO, 'contorno', r => r <= R_CONTORNO],
      [Z_DOGHE, 'doghe', () => true]
    ])
      if (prima.z > z && p.z <= z) {
        const c = taglio(prima, z);
        if (dentro(Math.hypot(c.x, c.y - H_BULL))) return esito(cosa, c, t + passo);
      }
    if (p.y <= 0) return esito('terra', { ...p, y: 0 }, t + passo);
  }
  return esito('terra', { ...p }, 3);
}

// La posizione della freccia al tempo t del volo (per disegnarla): {x, y, z} e la velocità {x, y, z}
export function inVolo(vel, t, da = MANO) {
  return {
    pos: { x: da.x + vel.vx * t, y: da.y + vel.vy * t - (G * t * t) / 2, z: da.z + vel.vz * t },
    vel: { x: vel.vx, y: vel.vy - G * t, z: vel.vz }
  };
}

// un numero a caso con la campana (deviazione 1): l'errore della mano
export const campana = (r = Math.random) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
