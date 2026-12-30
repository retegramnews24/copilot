// Binotto GT, la scelta dell'auto nel menu (docs/binotto-gt.md, «Menu con le categorie»): GT3, Prototipi, Auto di serie;
// poi l'auto e le sue livree. Prima di partire l'auto scelta si vede in grande; in pausa restano solo i riquadri.
// Le foto (foto/<auto>.webp, foto/<auto>-<livrea>.webp) si rifanno con anteprima/_prova-gt-foto.html.
import { CLASSI, VEICOLI, classeDi } from './veicoli.js?v=71a4902f0b';

const $ = id => document.getElementById(id);
const foto = (id, livrea = VEICOLI[id].livree?.[0].id) =>
  new URL(`foto/${id}${livrea ? '-' + livrea : ''}.webp`, import.meta.url).href;
const trazione = v => (v.davanti === 0 ? 'dietro' : v.davanti === 1 ? 'davanti' : 'integrale');

function bottone(nome, sotto, immagine) {
  const b = document.createElement('button');
  b.type = 'button';
  if (immagine) b.append(Object.assign(new Image(), { src: immagine, alt: '' }));
  b.append(nome);
  if (sotto) b.append(Object.assign(document.createElement('small'), { textContent: sotto }));
  return b;
}
const premuto = (b, si) => b.setAttribute('aria-pressed', String(si));

// scegli(id) = cambia l'auto del gioco; inPausa() = c'è un giro in corso
export function creaMenuAuto({ scegli, inPausa }) {
  let auto = null,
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
      const carta = (carte[id] = bottone(VEICOLI[id].nome, '', foto(id)));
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
    $('riga-livree').hidden = !v?.livree;
    $('livree').replaceChildren(
      ...(v?.livree || []).map((l, i) => {
        const b = bottone(l.nome, '', foto(auto, l.id));
        premuto(b, i === 0); // per ora ce n'è una sola: la scelta arriva con la seconda
        return b;
      })
    );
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
      if ($('foto').src !== foto(auto)) $('foto').src = foto(auto);
      $('foto').alt = v.nome;
    }
  }
  return {
    // l'auto del gioco è questa: il menu si mette sulla sua categoria
    mostra(id) {
      auto = id;
      classe = classeDi(id);
      ultima[classe] = id;
      disegna();
    }
  };
}
