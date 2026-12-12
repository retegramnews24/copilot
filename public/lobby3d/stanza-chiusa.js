// Stanza chiusa (docs/prestazioni.md, «Sala poker più leggera»; 12 dicembre 2026, il proprietario: «dentro la sala
// poker ancora scatta tanto in alta da pc»). three.js scarta solo quello che è fuori dall'inquadratura, non quello che
// sta dietro i muri: da dentro la sala poker disegnava anche mezza Lobby (1.700 disegni per fotogramma con la Alta,
// in più gli specchi). Con la porta segreta chiusa i pezzi della scena tutti fuori dalla stanza passano al livello 1,
// che la telecamera (e gli specchi, e la foto a 360°) non guardano: non si disegnano. Non si tocca «visible», che il resto
// del codice usa per conto suo. Le luci restano come sono. La lista si rifà ogni 2 secondi (chi entra o esce, cose che
// arrivano); aprendo la porta, o uscendo, tutto torna subito com'era.
import * as THREE from 'three';

export function creaStanzaChiusa(scene, scatola, propria) {
  const nascosti = new Map(); // pezzo → livelli di prima
  const b = new THREE.Box3();
  let prossimo = 0;
  function mostraTutto() {
    for (const [o, m] of nascosti) o.layers.mask = m;
    nascosti.clear();
    prossimo = 0;
  }
  // chiusa: io dentro la stanza e la porta chiusa
  function passo(chiusa, ora) {
    if (!chiusa) {
      if (nascosti.size) mostraTutto();
      return;
    }
    if (ora < prossimo) return;
    prossimo = ora + 2000;
    for (const c of scene.children) {
      if (c === propria || c.isLight || c.isCamera) continue;
      b.setFromObject(c);
      const fuori = !b.isEmpty() && !b.intersectsBox(scatola);
      c.traverse(o => {
        if (!(o.isMesh || o.isLine || o.isPoints || o.isSprite)) return;
        if (fuori) {
          if (!nascosti.has(o)) {
            nascosti.set(o, o.layers.mask);
            o.layers.mask = 2;
          }
        } else if (nascosti.has(o)) {
          o.layers.mask = nascosti.get(o);
          nascosti.delete(o);
        }
      });
    }
  }
  return { passo, mostraTutto, get quanti() { return nascosti.size; } };
}
