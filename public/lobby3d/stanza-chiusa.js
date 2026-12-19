// Stanza chiusa (docs/prestazioni.md, «Sala poker più leggera»; 12 dicembre 2026, il proprietario: «dentro la sala
// poker ancora scatta tanto in alta da pc»). three.js scarta solo quello che è fuori dall'inquadratura, non quello che
// sta dietro i muri: da dentro la sala poker disegnava tutta la Lobby (3.762 disegni per fotogramma su Telegram per
// computer con la Alta, contando vetro vero e specchi: 36 fotogrammi al secondo anche con una scheda video potente,
// perché il limite è il processore). Da dentro, i pezzi della scena fuori dalla stanza passano al livello 1, che la
// telecamera (e gli specchi, e la foto a 360°) non guardano: non si disegnano. A porta aperta restano anche quelli
// della sala accanto (si vedono dalla porta). Non si tocca «visible», che il resto del codice usa per conto suo; le
// luci restano come sono. La lista si rifà ogni 2 secondi (chi entra o esce, cose che arrivano) e subito quando la porta
// si apre o si chiude; uscendo tutto torna com'era.
import * as THREE from 'three';
import { LIVELLO_PORTALI } from './portali.js?v=b415bb96f5';

// scatola: la stanza; accanto: la sala che si vede dalla porta aperta
export function creaStanzaChiusa(scene, scatola, accanto, propria) {
  const nascosti = new Map(); // pezzo → livelli di prima
  const b = new THREE.Box3();
  let prossimo = 0,
    portaPrima = null;
  function mostraTutto() {
    for (const [o, m] of nascosti) o.layers.mask = m;
    nascosti.clear();
    prossimo = 0;
    portaPrima = null;
  }
  // dentro: io dentro la stanza; aperta: la porta è aperta (anche solo un poco)
  function passo(dentro, aperta, ora) {
    if (!dentro) {
      if (nascosti.size) mostraTutto();
      return;
    }
    if (aperta !== portaPrima) {
      portaPrima = aperta;
      prossimo = 0;
    }
    if (ora < prossimo) return;
    prossimo = ora + 2000;
    for (const c of scene.children) {
      if (c === propria || c.isLight || c.isCamera) continue;
      b.setFromObject(c);
      const fuori = !b.isEmpty() && !b.intersectsBox(scatola) && !(aperta && b.intersectsBox(accanto));
      c.traverse(o => {
        if (!(o.isMesh || o.isLine || o.isPoints || o.isSprite)) return;
        if (fuori) {
          if (!nascosti.has(o)) {
            // (un pezzo scartato da portali.js torna al livello 0: uscendo lo rimette a posto portali.js)
            nascosti.set(o, o.layers.mask === LIVELLO_PORTALI ? 1 : o.layers.mask);
            o.layers.mask = 2;
          }
        } else if (nascosti.has(o)) {
          o.layers.mask = nascosti.get(o);
          nascosti.delete(o);
        }
      });
    }
  }
  return {
    passo,
    mostraTutto,
    get quanti() {
      return nascosti.size;
    }
  };
}
