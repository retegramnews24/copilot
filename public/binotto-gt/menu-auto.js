// Binotto GT, la scelta dell'auto nel menu (docs/binotto-gt.md, «Menu con le categorie»): WEC, GT World, IMSA, Auto di serie, Personale;
// poi l'auto, la squadra, la sua livrea (con l'anno) e il numero. Prima di partire l'auto scelta si vede in grande; in pausa restano solo i riquadri.
// In corsa è lo stesso per tutti, dentro la stanza (gioco.js, mostraMenuAuto).
// Livree e numeri sono le file di gioco.js. Le foto (foto/<auto>.webp, livree/<livrea>-grande.webp) si rifanno con anteprima/_prova-gt-foto.html.
import {
  fotoGrande,
  fotoLivrea,
  gruppoDi,
  livreaDa,
  livreeDi,
  numeriDi,
  schedeDi,
  squadreDi
} from './livree.js?v=d94fdb56ef';
import { CLASSI, VEICOLI } from './veicoli.js?v=1829b6accf';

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

// scegli(id, livree) = cambia l'auto del gioco, con una di quelle livree (la prima che va bene); inPausa() = c'è un giro in corso;
// mostraLivrea() = porta in vista la livrea scelta nella fila; libera(livree) = almeno una di quelle non è già di un altro pilota
// (in corsa); cambiaLivrea(livree) = solo la livrea, la prima libera di quelle; resta = non tornare da soli sulla categoria dell'auto scelta
export function creaMenuAuto({ scegli, cambiaLivrea, inPausa, mostraLivrea, libera, resta }) {
  let auto = null,
    livrea = null, // per la GT e le hypercar
    classe = null;
  const ultimaDi = {}, // l'ultima livrea scelta in ogni squadra di una categoria
    ultima = {}, // l'ultima scelta in ogni categoria: { carta, livrea }
    classi = {},
    carte = [];
  const suaCarta = () => carte.find(k => k.id === auto && (!k.livree.length || k.livree.includes(livrea)));
  for (const [k, c] of Object.entries(CLASSI)) {
    const b = (classi[k] = bottone(c.nome, ''));
    b.addEventListener('click', () => {
      classe = k;
      // in pausa si guarda soltanto: cambiando auto il giro ripartirebbe da capo
      const carta = [ultima[k]?.carta, ...carte.filter(a => a.classe === k)].find(a => a && libera(a.livree)),
        mia = ultima[k]?.livrea;
      if (!carta || carta === suaCarta() || inPausa()) return disegna();
      scegli(
        carta.id,
        carta.livree.includes(mia) ? [mia, ...carta.livree.filter(l => l !== mia)] : carta.livree
      );
    });
    $('classi').append(b);
    for (const id of c.auto)
      for (const { livree, classe: sua = k } of schedeDi(id)) {
        if (sua !== k) continue; // la GT: qui solo le livree di questa categoria
        const b = bottone(
          VEICOLI[id].nome,
          // le hypercar hanno una squadra per carta; quella della Porsche cambia con la livrea
          !livree.length || id === 'gt' ? '' : livreaDa(livree[0]).squadra,
          livree.length ? fotoLivrea(livree[0]) : `foto/${id}.webp`
        );
        b.addEventListener('click', () => scegli(id, livree));
        $('auto').append(b);
        carte.push({ id, classe: k, b, livree });
      }
  }
  let squadraVista = '';
  // le squadre della carta: si tocca la squadra, poi sotto una delle sue livree
  function disegnaSquadre(livree) {
    const S = squadreDi(livree),
      fuoco = $('riga-squadre').contains(document.activeElement) && document.activeElement.value,
      fila = $('riga-squadre'),
      dove = fila.scrollLeft;
    $('scelta-squadra').hidden = S.length < 2;
    fila.classList.toggle('tante', S.length > 7); // in tre file che scorrono di lato, se no «Gioca» finisce troppo in basso
    fila.replaceChildren(
      ...S.map(([nome, sue]) => {
        const b = bottone(nome);
        b.value = nome;
        premuto(b, sue.includes(livrea));
        b.disabled = !sue.includes(livrea) && !libera(sue);
        b.addEventListener('click', () => {
          const mia = ultimaDi[classe + nome];
          if (!sue.includes(livrea)) cambiaLivrea(mia ? [mia, ...sue] : sue);
        });
        return b;
      })
    );
    if (fuoco) [...fila.children].find(b => b.value === fuoco)?.focus({ preventScroll: true });
    fila.scrollLeft = dove;
    // cambiata la squadra senza toccarla qui (altra categoria, scelta ricordata): si deve vedere
    const scelta = fila.querySelector('[aria-pressed="true"]');
    const vista = scelta && fila.clientWidth ? classe + scelta.value : ''; // '': fila nascosta, al ritorno riparte da capo
    if (vista === squadraVista) return;
    squadraVista = vista;
    if (!vista) return;
    const a = scelta.offsetLeft - fila.offsetLeft;
    if (a < fila.scrollLeft || a + scelta.offsetWidth > fila.scrollLeft + fila.clientWidth)
      fila.scrollLeft = a - (fila.clientWidth - scelta.offsetWidth) / 2;
  }
  function disegna() {
    const c = CLASSI[classe],
      mia = suaCarta(),
      v = mia.classe === classe ? VEICOLI[auto] : null; // null: categoria sfogliata in pausa, o con le auto già prese
    for (const k in classi) premuto(classi[k], k === classe);
    for (const k of carte) {
      k.b.hidden = k.classe !== classe;
      premuto(k.b, k === mia);
      k.b.disabled = k !== mia && !libera(k.livree);
    }
    const conLivree = !!v && livreeDi(auto).length > 0,
      numeri = conLivree ? numeriDi(livrea).length : 0;
    disegnaSquadre(conLivree ? mia.livree : []);
    $('scelta-livrea').hidden = !conLivree || mia.livree.length <= numeri; // una livrea sola: niente da scegliere
    $('scelta-numero').hidden = numeri < 2;
    if (conLivree) mostraLivrea();
    $('foto').hidden = $('dati-auto').hidden = !v;
    if (v) {
      $('nome-auto').textContent = v.nome;
      const { squadra, gara, numero } = conLivree ? livreaDa(livrea) : {};
      $('squadra-auto').textContent = conLivree ? [squadra, gara, numero].filter(Boolean).join(' · ') : '';
      $('detto-auto').textContent = v.detto[0].toUpperCase() + v.detto.slice(1);
      $('kg-auto').textContent = v.massa.toLocaleString('it', { useGrouping: 'always' });
      $('trazione-auto').textContent = trazione(v);
      $('marce-auto').textContent = v.rapporti.length;
      mettiFoto($('foto'), conLivree ? fotoGrande(livrea) : `foto/${auto}.webp`);
      if (conLivree) mettiFoto(mia.b.querySelector('img'), fotoLivrea(livrea));
      $('foto').alt = v.nome;
    } else {
      $('nome-auto').textContent = c.nome;
      $('squadra-auto').textContent = '';
      $('detto-auto').textContent = 'Già prese dagli altri piloti: scegli un’altra categoria.';
    }
  }
  return {
    // l'auto del gioco è questa: il menu si mette sulla sua categoria
    mostra(id, suaLivrea) {
      // in corsa lo stato arriva spesso: chi sta sfogliando un'altra categoria ci resta
      const resto = resta && id === auto && suaLivrea === livrea;
      auto = id;
      livrea = suaLivrea;
      const carta = suaCarta();
      if (!resto) classe = carta.classe;
      ultima[carta.classe] = { carta, livrea };
      if (suaLivrea && livreeDi(id).length) ultimaDi[carta.classe + gruppoDi(livrea)] = livrea;
      disegna();
    }
  };
}
