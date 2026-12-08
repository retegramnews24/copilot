// Ping pong in due (docs/ping-pong.md, «Mira che conta»): la racchetta di chi riceve va da sola dove arriva la
// pallina, coi piedi fermi. Sulla posa del contatto della mossa (dritto o rovescio) si calcola una volta per pallina
// quanto piegare il busto di lato, quanto aprire o chiudere il gomito e quanto girare la spalla perché il centro della
// paletta sia sulla pallina; poi a ogni fotogramma della mossa si aggiunge quella correzione (con un peso da 0 a 1).
// Niente import di three: le classi arrivano da chi chiama (il gioco o la prova).

// c: il personaggio (torso, arms[1] spalla destra, elbows[1] gomito, paletta), già nella posa del contatto e con le
// matrici aggiornate; bersaglio: il punto (THREE.Vector3, nel mondo) dove deve stare il centro della paletta; avanti:
// verso dove guarda il personaggio (Vector3 nel mondo, orizzontale). Restituisce { busto, spalla, gomito, resta }: tre
// quaternioni da moltiplicare a sinistra delle rotazioni locali e quanto resta lontana la paletta (m).
export function correzioneBraccio(THREE, c, bersaglio, avanti, PIEGA_MAX = 0.42) {
  const { Vector3, Quaternion } = THREE;
  const tor = c.torso,
    spalla = c.arms[1],
    gomito = c.elbows[1],
    pal = c.paletta;
  const q0 = { t: tor.quaternion.clone(), s: spalla.quaternion.clone(), g: gomito.quaternion.clone() };
  const wp = (o, v = new Vector3()) => o.getWorldPosition(v);
  const wq = (o, q = new Quaternion()) => o.getWorldQuaternion(q);
  // il delta nel mondo «D» per un oggetto, visto nel suo genitore: L = P⁻¹ D P (si moltiplica a sinistra del locale)
  const locale = (o, D) => {
    const P = wq(o.parent);
    return P.clone().invert().multiply(D).multiply(P);
  };
  function prova(piega) {
    tor.quaternion.copy(q0.t);
    spalla.quaternion.copy(q0.s);
    gomito.quaternion.copy(q0.g);
    // il busto si piega di lato (attorno a dove guarda): + verso la sinistra del personaggio
    const Lb = locale(tor, new Quaternion().setFromAxisAngle(avanti, -piega));
    tor.quaternion.premultiply(Lb);
    tor.updateMatrixWorld(true);
    const S = wp(spalla),
      E = wp(gomito),
      R = wp(pal);
    const a = S.distanceTo(E),
      b = E.distanceTo(R);
    const d = Math.min(Math.max(S.distanceTo(bersaglio), Math.abs(a - b) + 1e-3), a + b - 1e-3);
    // il gomito: l'angolo fra braccio e avambraccio (fino alla paletta) che dà la distanza giusta
    const u = S.clone().sub(E),
      v = R.clone().sub(E);
    const t0 = u.angleTo(v),
      t1 = Math.acos(Math.min(1, Math.max(-1, (a * a + b * b - d * d) / (2 * a * b))));
    let n = new Vector3().crossVectors(u, v);
    if (n.lengthSq() < 1e-10) n = new Vector3(0, 1, 0).cross(u);
    n.normalize();
    const Dg = new Quaternion().setFromAxisAngle(n, t1 - t0);
    const Lg = locale(gomito, Dg);
    const R2 = E.clone().add(v.clone().applyQuaternion(Dg));
    // la spalla gira tutto il braccio verso il punto
    const Ds = new Quaternion().setFromUnitVectors(
      R2.clone().sub(S).normalize(),
      bersaglio.clone().sub(S).normalize()
    );
    const Ls = locale(spalla, Ds);
    gomito.quaternion.premultiply(Lg);
    spalla.quaternion.premultiply(Ls);
    tor.updateMatrixWorld(true);
    const resta = wp(pal).distanceTo(bersaglio);
    return { busto: Lb, spalla: Ls, gomito: Lg, resta, piega };
  }
  // il busto si piega solo se serve: il piegamento più piccolo che porta la paletta sulla pallina (entro 1 cm)
  let meglio = prova(0);
  for (let k = 1; k <= 12 && meglio.resta > 0.01; k++)
    for (const s of [1, -1]) {
      const r = prova((s * PIEGA_MAX * k) / 12);
      if (r.resta < meglio.resta - 0.003) meglio = r;
    }
  tor.quaternion.copy(q0.t);
  spalla.quaternion.copy(q0.s);
  gomito.quaternion.copy(q0.g);
  tor.updateMatrixWorld(true);
  return meglio;
}

// la correzione sulla posa di adesso, con peso k (0 niente, 1 tutta)
const UNO = { x: 0, y: 0, z: 0, w: 1 };
export function applicaBraccio(c, corr, k, q) {
  if (!corr || k <= 0) return;
  for (const [o, L] of [
    [c.torso, corr.busto],
    [c.arms[1], corr.spalla],
    [c.elbows[1], corr.gomito]
  ]) {
    q.copy(UNO).slerp(L, Math.min(1, k));
    o.quaternion.premultiply(q);
  }
}
