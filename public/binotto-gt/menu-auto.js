// Binotto GT, la scelta dell'auto nel menu (docs/binotto-gt.md, «Menu con le categorie»): GT3, Prototipi, Auto di serie;
// poi l'auto e le sue livree. Prima di partire l'auto scelta si vede in grande; in pausa restano solo i riquadri.
// Le livree della GT sono la fila di gioco.js. Le foto (foto/<auto>.webp, livree/<livrea>-grande.webp) si rifanno con anteprima/_prova-gt-foto.html.
import { LIVREA_BASE, fotoGrande, fotoLivrea } from './livree.js?v=10c31cc71e';
import { CLASSI, VEICOLI, classeDi } from './veicoli.js?v=ebb02ad904';

const $ = id => document.getElementById(id);
// una foto che non arriva si richiede ancora due volte, con un indirizzo diverso (senza la risposta sbagliata già salvata)
export function mettiFoto(img, foto) {
  let volte = 0;
  img.onerror = () => {
    if (++volte <= 2)
      setTimeout(() => img.dataset.foto === foto && (img.src = foto + '?r=' + volte), 1200 * volte);
  };
  if (img.dataset.foto === foto) return;
  img.dataset.foto = foto;
  img.src = foto;
}
const trazione = v => (v.davanti === 0 ? 'dietro' : v.davanti === 1 ? 'davanti' : 'integrale');

function bottone(nome, sotto, immagine) {
  const b = document.createElement('button');
  b.type = 'button';
  if (immagine) {
    const i = Object.assign(new Image(), { alt: '' });
    mettiFoto(i, immagine);
    b.append(i);
  }
  b.append(nome);
  if (sotto) b.append(Object.assign(document.createElement('small'), { textContent: sotto }));
  return b;
}
const premuto = (b, si) => b.setAttribute('aria-pressed', String(si));

// scegli(id) = cambia l'auto del gioco; inPausa() = c'è un giro in corso; mostraLivrea() = porta in
// vista la livrea scelta nella fila
export function creaMenuAuto({ scegli, inPausa, mostraLivrea }) {
  let auto = null,
    livrea = null, // solo per la GT
    classe = null;
  const ultima = {}, // l'ultima auto scelta in ogni categoria
    classi = {},
    carte = {};
  for (const [k, c] of Object.entries(CLASSI)) {
    const b = (classi[k] = bottone(c.nome, c.auto.length ? '' : 'in arrivo'));
    b.addEventListener('click', () => {
      classe = k;
      // in pausa si guarda soltanto: cambiando auto il giro ripartirebbe da capo
      const id = ultima[k] || c.auto[0];
      if (id && id !== auto && !inPausa()) scegli(id);
      else disegna();
    });
    $('classi').append(b);
    for (const id of c.auto) {
      const carta = (carte[id] = bottone(
        VEICOLI[id].nome,
        '',
        id === 'gt' ? fotoLivrea(LIVREA_BASE) : `foto/${id}.webp`
      ));
      carta.addEventListener('click', () => scegli(id));
      $('auto').append(carta);
    }
  }
  function disegna() {
    const c = CLASSI[classe],
      v = c.auto.includes(auto) ? VEICOLI[auto] : null; // null: categoria vuota, o sfogliata in pausa
    for (const k in classi) premuto(classi[k], k === classe);
    for (const id in carte) {
      carte[id].hidden = !c.auto.includes(id);
      premuto(carte[id], id === auto);
    }
    $('riga-auto').hidden = !c.auto.length;
    const conLivree = v === VEICOLI.gt;
    $('scelta-livrea').hidden = !conLivree;
    if (conLivree) mostraLivrea();
    $('vetrina').classList.toggle('vuota', !c.auto.length);
    $('foto').hidden = $('dati-auto').hidden = !v;
    $('via').disabled = !c.auto.length && !inPausa();
    if (!c.auto.length) {
      $('nome-auto').textContent = c.nome + ' in arrivo';
      $('detto-auto').textContent = c.attesa;
    } else if (v) {
      $('nome-auto').textContent = v.nome;
      $('detto-auto').textContent = v.detto[0].toUpperCase() + v.detto.slice(1);
      $('kg-auto').textContent = v.massa.toLocaleString('it', { useGrouping: 'always' });
      $('trazione-auto').textContent = trazione(v);
      $('marce-auto').textContent = v.rapporti.length;
      mettiFoto($('foto'), conLivree ? fotoGrande(livrea) : `foto/${auto}.webp`);
      if (conLivree) mettiFoto(carte.gt.querySelector('img'), fotoLivrea(livrea));
      $('foto').alt = v.nome;
    }
  }
  return {
    // l'auto del gioco è questa: il menu si mette sulla sua categoria
    mostra(id, suaLivrea) {
      auto = id;
      livrea = suaLivrea;
      classe = classeDi(id);
      ultima[classe] = id;
      disegna();
    }
  };
}
