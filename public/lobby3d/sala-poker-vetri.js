// Vetri della sala poker (docs/poker.md, «Vetri veri»): bottiglie, bicchieri, caraffa, gocce del lampadario. Alla
// costruzione della sala i loro materiali (trasparenti semplici nel modello) diventano vetro fisico di three.js, con
// le stesse impostazioni (Bassa: come prima). Con la Media riflettono di più la sala; con la Alta sono vetro vero
// («transmission»): si vede attraverso con la rifrazione e le bottiglie colorate tingono quello che c'è dietro. La
// Alta costa un disegno in più della sala (quello che sta dietro ai vetri) quando un vetro è inquadrato.
// Le vetrate no: dietro c'è la città, che è già una foto.
import * as THREE from 'three';
import { livelloGrafica } from './grafica.js?v=612bf61d9c';

const VETRI = /^(pk_vetro|sp_vetro_(?!scuro)|sp_gocce)/;

export function creaVetri() {
  const fisici = []; // [materiale fisico, opacità di prima]
  let livello = '',
    controllo = 0;

  // al posto di ogni materiale di vetro, uno fisico con gli stessi valori (prima che il barman ne faccia le copie)
  function prepara(sala) {
    const nuovi = new Map();
    const fisico = m => {
      if (!nuovi.has(m)) {
        const f = new THREE.MeshPhysicalMaterial();
        THREE.MeshStandardMaterial.prototype.copy.call(f, m);
        // la copia «standard» rimette defines = { STANDARD } e toglie PHYSICAL: senza, il vetro vero (Alta) cercava
        // «ior» e non si compilava («program not valid», bicchieri e lampadario spariti; 12 dicembre 2026)
        f.defines = { STANDARD: '', PHYSICAL: '' };
        f.name = m.name;
        f.ior = 1.5;
        f.specularIntensity = 1;
        f.attenuationColor.copy(m.color);
        f.attenuationDistance = m.name.startsWith('sp_vetro_') ? 0.04 : 0.6; // le bottiglie colorate tingono di più
        f.thickness = m.name.startsWith('pk_vetro') ? 0.004 : 0.008;
        nuovi.set(m, f);
        fisici.push({
          f,
          opacita: m.opacity,
          ruvido: m.roughness,
          riflesso: null,
          colore: m.color.clone(),
          lato: m.side,
          disegnate: m.name.startsWith('sp_gocce')
        });
      }
      return nuovi.get(m);
    };
    sala.traverse(o => {
      if (!o.isMesh) return;
      const tutti = [].concat(o.material);
      if (!tutti.some(m => VETRI.test(m.name))) return;
      const via = tutti.map(m => (VETRI.test(m.name) ? fisico(m) : m));
      o.material = Array.isArray(o.material) ? via : via[0];
    });
  }

  function aggiorna(dt) {
    controllo -= dt;
    if (controllo > 0) return;
    controllo = 0.5;
    const l = livelloGrafica();
    if (l === livello) return;
    livello = l;
    for (const v of fisici) {
      // Le gocce del lampadario sono strisce piatte con le gocce disegnate in un'immagine trasparente: col vetro vero
      // three.js non guarda la trasparenza dell'immagine, tutta la striscia diventava vetro e, col soffitto buio
      // dietro, nera (12 dicembre 2026 notte, il proprietario: «i vetrini sono neri, non splendono»). Restano come nel
      // modello in ogni grafica, come con la Bassa: bianche e lucide alla luce del lampadario
      const { f } = v,
        lv = v.disegnate ? 'bassa' : l,
        vero = lv === 'alta';
      v.riflesso ??= f.envMapIntensity; // quello messo da sala-poker.js (riflessi), dopo la costruzione
      f.transmission = vero ? 1 : 0;
      f.transparent = !vero;
      f.opacity = vero ? 1 : v.opacita;
      f.roughness = vero ? 0.04 : v.ruvido;
      // il vetro non ha luce «diffusa» (quella delle superfici opache): col colore pieno, le luci della sala lo
      // facevano biancastro (segnalato dal proprietario). Con Media resta un velo del colore e i suoi riflessi; con la
      // Alta il colore tinge solo la luce che passa
      f.color.copy(v.colore).multiplyScalar(lv === 'media' ? 0.12 : 1);
      f.envMapIntensity = lv === 'alta' ? Math.max(v.riflesso, 0.6) : v.riflesso;
      // vetro vero a una faccia (12 dicembre 2026 notte, scelta del proprietario): a due facce three.js 170, a ogni
      // fotogramma, gira il lato di ogni vetro due volte e lo segna «da rifare» (needsUpdate), e ricalcola il programma
      // di ognuno dei 61 vetri della sala: su Telegram per computer circa 2 ms a fotogramma inquadrando il bar
      f.side = vero ? THREE.FrontSide : v.lato;
      f.needsUpdate = true;
    }
  }

  return { prepara, aggiorna };
}
