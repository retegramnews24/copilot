// File dei giochi da scaricare all'avvio (docs/finiture-lobby.md, «Tutto pronto all'avvio»; scelta del proprietario,
// 10 dicembre 2026: «tutto deve caricare all'inizio tranne Zona e Lunapark», e la schermata di caricamento li aspetta,
// Binotto Simulator compreso). Scrive public/giochi-avvio.js con l'elenco degli indirizzi, uguali a quelli che usano
// i giochi (coi timbri ?v= dove ci sono), così il browser li ha già quando un gioco si apre.
// Tre elenchi: GIOCHI_FILE (la schermata di caricamento li aspetta), PISTE_FILE (servono a una pista sola: si scaricano
// subito dopo, senza far aspettare) e SALE_PESANTI (Zona e Lunapark, per ultimi).
// L'elenco: ogni file delle cartelle dei giochi (non le pagine .html, che si aprono con la versione dell'app
// nell'indirizzo) e i file fuori da lì che i giochi chiamano per nome (vendor, moduli in comune).
//   node scripts/giochi-avvio.mjs          -> riscrive l'elenco (lo fa anche «npm run stamp»)
//   node scripts/giochi-avvio.mjs --check  -> esce con errore se l'elenco non è aggiornato (tests/giochi-avvio.test.mjs)
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VEICOLI, veloce } from '../public/binotto-gt/veicoli.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
const OUT = join(pub, 'giochi-avvio.js');
// cartelle che non sono giochi da scaricare: la Lobby 3D e il personaggio (già all'avvio), vendor (solo i file
// chiamati), lo splash (all'avvio), e Zona e Lunapark (si scaricano quando si entra: scelta del proprietario)
const FUORI = new Set(['vendor', 'lobby3d', 'personaggio', 'splash', 'zona', 'lunapark']);
// file della Lobby 3D che arrivano solo al primo uso: suoni del caminetto, del bar e del balilla (il proprietario, 10
// dicembre 2026: «tutti i caricamenti a parte Zona e Lunapark all'inizio»). Le mosse del ping pong (pingpong.js) e
// il resto della Lobby si caricano già all'avvio.
const LOBBY_PRIMO_USO = /^lobby3d\/sounds\//;
// le livree della GT oltre alla menta e le voci delle hypercar: si scaricano quando si scelgono (il proprietario, 30
// dicembre 2026)
const LIVREE_GT = /^binotto-gt\/(livree\/|suoni\/(v6|bordo|aston|toyota|genesis)-)/;
const CODICE = /\.(m?js|css|html)$/;
const RIF =
  /["'(`]((?:\.{0,2}\/)?[\w./-]+\.(?:m?js|css|glb|gltf|bin|png|jpe?g|webp|gif|svg|mp3|ogg|wav|m4a|json|woff2?|wasm|txt))(\?v=[\w.-]*)?["')`]/g;

function tutti(dir, out = []) {
  for (const nome of readdirSync(dir)) {
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) tutti(p, out);
    else out.push(p);
  }
  return out;
}
const url = p => '/' + relative(pub, p).replaceAll('\\', '/');
const daEscludere = p => {
  const primo = relative(pub, p).split(/[\\/]/)[0];
  return FUORI.has(primo) && primo !== 'vendor';
};

// Sale pesanti (docs/prestazioni.md, proposta 4; scelta del proprietario, 12 dicembre 2026): Zona e Lunapark si
// scaricano piano DOPO che la Lobby è aperta, uno alla volta, senza far aspettare la schermata di caricamento
// (club-3d.js). Così entrando il browser li ha già.
const PESANTI = ['zona', 'lunapark'];

// File di una pista sola (Area 16, 16.8; scelta del proprietario, 30 dicembre 2026: «piste fuori dalla barra»): oggetti e
// disegni delle piste di Binotto GT, immagini dei circuiti del Simulator, piste di Sbinno Kart. Restano nell'attesa le auto
// e l'Autodromo Binotto, che la Lobby disegna all'avvio sugli schermi dei cabinati. I dati delle piste di Binotto GT
// (austin.js, fuji.js…) no: il gioco li chiede tutti insieme quando si apre.
export function diPista(indirizzo) {
  const u = indirizzo.split('?')[0];
  const gt = u.match(/^\/binotto-gt\/models\/([\w-]+)\.glb$/)?.[1];
  // le hypercar anche: saranno otto, e nella Lobby non si vedono
  if (gt) return (!VEICOLI[gt] && !gt.endsWith('-autodromo')) || veloce(gt);
  return (
    /^\/binotto-gt\/models\/[\w-]+-(fuori\.png|(abitacolo|metallo)\.webp)$/.test(u) ||
    /^\/simulator\/assets\/circuit-\d+\.webp$/.test(u) ||
    /^\/sbinno-kart\/pista-[\w-]+\.js$/.test(u) ||
    /^\/sbinno-kart\/models\/(?!kart\.)[\w-]+\.glb$/.test(u)
  );
}

export function elenco(scelte = null) {
  const cartelle =
    scelte || readdirSync(pub).filter(n => statSync(join(pub, n)).isDirectory() && !FUORI.has(n));
  const file = cartelle.flatMap(c => tutti(join(pub, c)));
  const indirizzi = new Set();
  for (const f of file) {
    if (/\.html$/.test(f) || /(^|[\\/])_prova/.test(relative(pub, f))) continue;
    if (LIVREE_GT.test(relative(pub, f).replaceAll('\\', '/'))) continue;
    // i file di codice si aggiungono come li chiamano gli altri (coi timbri), qui sotto; il resto così com'è
    if (!/\.(m?js|css)$/.test(f)) indirizzi.add(url(f));
  }
  if (!scelte)
    for (const f of tutti(join(pub, 'lobby3d')))
      if (LOBBY_PRIMO_USO.test(relative(pub, f).replaceAll('\\', '/'))) indirizzi.add(url(f));
  // chi chiama chi: dentro le cartelle dei giochi, con la cartella del file e quella della pagina per i nomi relativi;
  // anche dentro i file comuni che i giochi chiamano (vendor, moduli fuori dalle cartelle), a catena
  const coda = file.filter(x => CODICE.test(x)),
    visti = new Set(coda);
  for (let k = 0; k < coda.length; k++) {
    const f = coda[k];
    const testo = readFileSync(f, 'utf8');
    const pagina = join(pub, relative(pub, f).split(/[\\/]/)[0]);
    for (const m of testo.matchAll(RIF)) {
      const [, rif, timbro = ''] = m;
      if (/^\/\//.test(rif)) continue;
      // codice senza timbro: solo se chiamato davvero (import, src, href), non nominato in un commento
      if (
        !timbro &&
        /\.(m?js|css)$/.test(rif) &&
        !/(from\s*|import\(\s*|src=|href=)$/.test(testo.slice(Math.max(0, m.index - 12), m.index))
      )
        continue;
      const candidati = rif.startsWith('/')
        ? [join(pub, rif)]
        : [resolve(dirname(f), rif), resolve(pagina, rif), join(pub, rif)];
      const p = candidati.find(c => c.startsWith(pub) && existsSync(c) && statSync(c).isFile());
      if (
        !p ||
        /\.html$/.test(p) ||
        (daEscludere(p) && !(scelte && scelte.includes(relative(pub, p).split(/[\\/]/)[0])))
      )
        continue;
      indirizzi.add(url(p) + timbro);
      if (/\.(m?js|css)$/.test(p) && !visti.has(p)) {
        visti.add(p);
        coda.push(p);
      }
    }
  }
  return [...indirizzi].sort();
}

export function testo(lista = elenco()) {
  const giaQui = new Set(lista);
  const pesanti = elenco(PESANTI).filter(u => !giaQui.has(u) && !/(^|\/)_prova/.test(u));
  return (
    '// Generato da scripts/giochi-avvio.mjs: non modificare a mano («npm run stamp» lo rifà).\n' +
    "// File dei giochi (tranne Zona e Lunapark) da scaricare all'avvio: club-3d.js li fa aspettare alla schermata di\n" +
    "// caricamento (docs/finiture-lobby.md, «Tutto pronto all'avvio»).\n" +
    'export const GIOCHI_FILE = [\n' +
    lista
      .filter(u => !diPista(u))
      .map(u => "  '" + u + "'")
      .join(',\n') +
    '\n];\n' +
    '// File di una pista sola: si scaricano dopo la schermata di caricamento, uno alla volta (club-3d.js).\n' +
    'export const PISTE_FILE = [\n' +
    lista
      .filter(diPista)
      .map(u => "  '" + u + "'")
      .join(',\n') +
    '\n];\n' +
    '// Zona e Lunapark: si scaricano piano dopo che la Lobby è aperta (club-3d.js; docs/prestazioni.md, proposta 4).\n' +
    'export const SALE_PESANTI = [\n' +
    pesanti.map(u => "  '" + u + "'").join(',\n') +
    '\n];\n'
  );
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const nuovo = testo();
  const vecchio = existsSync(OUT) ? readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') : '';
  if (process.argv.includes('--check')) {
    if (vecchio !== nuovo) {
      console.error('public/giochi-avvio.js non è aggiornato: lancia "npm run stamp".');
      process.exit(1);
    }
    console.log("PASS Giochi all'avvio: " + (nuovo.match(/^ {2}'/gm) || []).length + " file nell'elenco.");
  } else if (vecchio !== nuovo) {
    writeFileSync(OUT, nuovo);
    console.log('Elenco dei file dei giochi scritto: ' + (nuovo.match(/^ {2}'/gm) || []).length + ' file.');
  }
}
