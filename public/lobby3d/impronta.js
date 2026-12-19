// Impronta della Lobby (docs/pulizia-codice.md, tappa 14.5): quanti oggetti, luci e triangoli, i punti dove si
// preme un tasto, gli urti, i muri e la posa in sei punti fissi. Dividendo lobby3d.js deve restare identica.
// (spostata qui da lobby3d.js il 10 dicembre 2026, per fare posto alla vista da fuori di Binotto GT)
// kit: { scene, spots, colliders, wallMeshes, pos, currentPose, heading (in lettura e scrittura) }
export function misuraImpronta(kit) {
  const { scene, spots, colliders, wallMeshes, pos, currentPose } = kit;
  let oggetti = 0,
    mesh = 0,
    luci = 0,
    triangoli = 0;
  scene.traverse(o => {
    if (o.userData.segnaposto) return; // luci segnaposto (luci.js): non sono parte della scena
    // pezzi fermi uniti per materiale (unisci-sale.js): non contano, i pezzi di prima restano nella scena (nascosti) e
    // contano loro: così l'impronta non dipende da quando le sale si sono unite (19 dicembre 2026)
    if (o.userData.unione) return;
    oggetti++;
    if (o.isLight) luci++;
    if (!o.isMesh || !o.geometry) return;
    mesh++;
    const g = o.geometry;
    const n = (g.index ? g.index.count : g.attributes.position?.count || 0) / 3;
    triangoli += Math.round(n * (o.isInstancedMesh ? o.count : 1));
  });
  const r = v => Math.round(v * 100) / 100;
  // la gatta gira per il club: del suo punto conta solo che ci sia
  const punti = spots.map(s =>
    (s.label === 'Birzebugia' ? [s.label, s.where] : [s.label, s.where, r(s.x), r(s.z)]).join(' ')
  );
  const urti = colliders.map(c => [c.x0, c.x1, c.z0, c.z1].map(r).join(','));
  const prima = { x: pos.x, z: pos.z, heading: kit.heading };
  const pose = [
    [0, 0],
    [3, -3],
    [-4, 6],
    [6, 8],
    [-6, -4],
    [2, 15]
  ].map(([x, z]) => {
    pos.x = x;
    pos.z = z;
    kit.heading = 0;
    return currentPose();
  });
  pos.x = prima.x;
  pos.z = prima.z;
  kit.heading = prima.heading;
  return { oggetti, mesh, luci, triangoli, muri: wallMeshes.length, punti, urti, pose };
}
