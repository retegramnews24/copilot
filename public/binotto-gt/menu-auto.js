// Binotto GT, la scelta dell'auto nel menu (docs/binotto-gt.md, «Menu con le categorie»): GT3, Prototipi, Auto di serie;
// poi l'auto e le sue livree. Prima di partire l'auto scelta si vede in grande; in pausa restano solo i riquadri.
// In corsa è lo stesso per tutti, dentro la stanza (gioco.js, mostraMenuAuto).
// Le livree sono la fila di gioco.js. Le foto (foto/<auto>.webp, livree/<livrea>-grande.webp) si rifanno con anteprima/_prova-gt-foto.html.
import { fotoGrande, fotoLivrea, livreeDi, schedeDi } from './livree.js?v=570bcfa9e8';
import { CLASSI, VEICOLI, classeDi } from './veicoli.js?v=d3e6cda5f2';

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
const trazione = v => v.trazione || (v.davanti === 0 ? 'dietro' : v.davanti === 1 ? 'davanti' : 'integrale');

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

// scegli(id, livree) = cambia l'auto del gioco, con una di quelle livree; inPausa() = c'è un giro in corso; mostraLivrea() = porta in
// vista la livrea scelta nella fila; libera(livree) = almeno una di quelle non è già di un altro pilota (in corsa);
// resta = non tornare da soli sulla categoria dell'auto scelta
export function creaMenuAuto({ scegli, inPausa, mostraLivrea, libera, resta }) {
  let auto = null,
    livrea = null, // per la GT e le hypercar
    classe = null;
  const presa = id => !schedeDi(id).some(s => libera(s.livree));
  const ultima = {}, // l'ultima auto scelta in ogni categoria
    classi = {},
    carte = [];
  for (const [k, c] of Object.entries(CLASSI)) {
    const b = (classi[k] = bottone(c.nome, ''));
    b.addEventListener('click', () => {
      classe = k;
      // in pausa si guarda soltanto: cambiando auto il giro ripartirebbe da capo
      const id = [ultima[k], ...c.auto].find(a => a && !presa(a));
      if (id && id !== auto && !inPausa()) scegli(id);
      else disegna();
    });
    $('classi').append(b);
    for (const id of c.auto) {
      for (const { nome, livree } of schedeDi(id)) {
        const b = bottone(
          nome || VEICOLI[id].nome,
          '',
          livree.length ? fotoLivrea(livree[0]) : `foto/${id}.webp`
        );
        b.addEventListener('click', () => scegli(id, livree));
        $('auto').append(b);
        carte.push({ id, b, nome, livree });
      }
    }
  }
  function disegna() {
    const c = CLASSI[classe],
      v = c.auto.includes(auto) ? VEICOLI[auto] : null; // null: categoria sfogliata in pausa, o con le auto già prese
    for (const k in classi) premuto(classi[k], k === classe);
    const mia = carte.find(k => k.id === auto && (!k.livree.length || k.livree.includes(livrea)));
    for (const k of carte) {
      k.b.hidden = !c.auto.includes(k.id);
      premuto(k.b, k === mia);
      k.b.disabled = k !== mia && !libera(k.livree);
    }
    const conLivree = !!v && livreeDi(auto).length > 0;
    $('scelta-livrea').hidden = !conLivree || mia.livree.length < 2;
    if (conLivree) mostraLivrea();
    $('foto').hidden = $('dati-auto').hidden = !v;
    if (v) {
      $('nome-auto').textContent = mia.nome || v.nome;
      $('detto-auto').textContent = v.detto[0].toUpperCase() + v.detto.slice(1);
      $('kg-auto').textContent = v.massa.toLocaleString('it', { useGrouping: 'always' });
      $('trazione-auto').textContent = trazione(v);
      $('marce-auto').textContent = v.rapporti.length;
      mettiFoto($('foto'), conLivree ? fotoGrande(livrea) : `foto/${auto}.webp`);
      if (conLivree) mettiFoto(mia.b.querySelector('img'), fotoLivrea(livrea));
      $('foto').alt = v.nome;
    } else {
      $('nome-auto').textContent = c.nome;
      $('detto-auto').textContent = 'Già prese dagli altri piloti: scegli un’altra categoria.';
    }
  }
  return {
    // l'auto del gioco è questa: il menu si mette sulla sua categoria
    mostra(id, suaLivrea) {
      // in corsa lo stato arriva spesso: chi sta sfogliando un'altra categoria ci resta
      if (id !== auto || suaLivrea !== livrea || !resta) classe = classeDi(id);
      auto = id;
      livrea = suaLivrea;
      ultima[classe] = id;
      disegna();
    }
  };
}
