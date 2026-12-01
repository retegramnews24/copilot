// L'ascoltatore del Lunapark: a ogni fotogramma l'«orecchio» va dove sta la telecamera e guarda dove guarda lei, così
// ogni suono del parco (motore unico, sorgenti.js) arriva dalla sua parte e cala con la distanza.
// Mare, gabbiani e musica degli altoparlanti sono stati tolti su richiesta del proprietario (30 novembre 2026, piano dei
// suoni in docs/lunapark.md: «i suoni logorroici devono essere tolti, dovremo ripartire da zero»). I file restano in
// suoni/ (elenco in suoni/LEGGIMI.txt) per quando si deciderà cosa rimettere.
export function makeSuoni(getAudio) {
  return {
    // ogni fotogramma: telecamera (ascoltatore)
    update(camera) {
      const ac = getAudio();
      if (!ac || ac.state !== 'running') return;
      const now = ac.currentTime;
      const c = camera.position;
      const L = ac.listener;
      const f = camera.getWorldDirection(camera.userData.dir || (camera.userData.dir = c.clone()));
      if (L.positionX) {
        L.positionX.setTargetAtTime(c.x, now, 0.05);
        L.positionY.setTargetAtTime(c.y, now, 0.05);
        L.positionZ.setTargetAtTime(c.z, now, 0.05);
        L.forwardX.setTargetAtTime(f.x, now, 0.05);
        L.forwardY.setTargetAtTime(f.y, now, 0.05);
        L.forwardZ.setTargetAtTime(f.z, now, 0.05);
        L.upX.value = 0;
        L.upY.value = 1;
        L.upZ.value = 0;
      } else {
        L.setPosition(c.x, c.y, c.z);
        L.setOrientation(f.x, f.y, f.z, 0, 1, 0);
      }
    }
  };
}
