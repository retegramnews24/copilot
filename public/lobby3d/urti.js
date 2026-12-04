// Urti del personaggio contro muri e mobili della Lobby 3D. Prima dentro lobby3d.js (collide): qui da solo, senza
// grafica, così ha la sua prova (tests/lobby3d-urti.test.mjs; analisi di Fable, area 15, proposta 15.9).
// p: il punto dove sta il personaggio ({ x, z }), che viene spostato fuori dagli ostacoli; boxes: gli ostacoli, scatole
// viste dall'alto ({ x0, x1, z0, z1 }, li aggiunge «solid» di muri.js); r: l'ingombro del personaggio (R di costanti.js).
// Due passate: uscendo da un ostacolo si può entrare in quello accanto (un angolo tra due muri).
export function collideBoxes(p, boxes, r) {
  for (let pass = 0; pass < 2; pass++)
    for (const b of boxes) {
      const cx = Math.max(b.x0, Math.min(b.x1, p.x)),
        cz = Math.max(b.z0, Math.min(b.z1, p.z));
      const dx = p.x - cx,
        dz = p.z - cz,
        d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-9) {
        const d = Math.sqrt(d2);
        p.x = cx + (dx / d) * r;
        p.z = cz + (dz / d) * r;
      } else {
        // dentro la scatola: fuori dal lato più vicino
        const o = [
          [p.x - b.x0, -1, 0],
          [b.x1 - p.x, 1, 0],
          [p.z - b.z0, 0, -1],
          [b.z1 - p.z, 0, 1]
        ].sort((a, c) => a[0] - c[0])[0];
        p.x += o[1] * (o[0] + r);
        p.z += o[2] * (o[0] + r);
      }
    }
}
