// Pannello a tessere sopra il divano dell'atrio, al posto del panorama di montagne (scelte del proprietario del 12
// dicembre 2026; docs/finiture-lobby.md, «Pannello a tessere»): uno schermo LED col bordo nero moderno fatto di
// tessere quadrate che escono e rientrano dal muro (onde, gradini, scritte in rilievo), mentre sopra girano a ciclo
// scritte del club, notizie dal vivo (chi c'è, record dei flipper, jackpot delle slot), immagini dei giochi e figure
// astratte.
// Costo: tutte le tessere sono un oggetto solo (istanze: un disegno per le facce dello schermo, uno per i fianchi).
// Si muove e si ridisegna solo quando è nell'inquadratura (onBeforeRender): fuori vista non costa niente.
// kit: { app, scene }
import * as THREE from 'three';
import { JACKPOT_START } from '../slot-rules.js?v=02ed14b36d';
import { MODERN_NAMES, MODERN_JACKPOT_START } from '../slot-moderne-rules.js?v=c0bc017803';

// centro del pannello sul muro sud dell'atrio (dove stava il panorama), larghezza e altezza dello schermo
export const PANNELLO = { x: -4, y: 2.12, muro: 5.975, w: 4.04, h: 1.43 };
const COLS = 40,
  ROWS = 14,
  PX = 24, // pixel della tela per tessera
  W = COLS * PX,
  H = ROWS * PX,
  SPORGE = 0.3, // quanto escono al massimo le tessere (m; il proprietario: «più sporgenti»)
  FONDO = 0.05, // spessore del pannello dietro le tessere
  SPESSA = SPORGE + 0.06; // una tessera è una colonna lunga: anche tutta fuori non si vede il vuoto dietro
const ORO = '#f2c46b',
  CREMA = '#fff1d6',
  NOTTE = '#0a0d1c';
const FONT = 'Arial, Helvetica, sans-serif',
  INSEGNA = 'Impact, Haettenschweiler, "Arial Narrow Bold", "Arial Black", sans-serif';

// i giochi della Lobby con la sala dove si trovano (il Lunapark ha la porta in sala giochi; Golf e Moto Trial sono
// cabinati della sala giochi)
const GIOCHI = [
  ['🎱', 'Biliardo', 'Sala biliardo'],
  ['🏎️', 'Binotto GT', 'Sala giochi'],
  ['🎰', 'Slot', 'Sala giochi'],
  ['🃏', 'Poker', 'Stanza segreta'],
  ['🎡', 'Lunapark', 'Sala giochi'],
  ['🏓', 'Ping pong', 'Sala giochi'],
  ['⚽', 'Calcio balilla', 'Sala giochi'],
  ['🏒', 'Air hockey', 'Sala giochi'],
  ['♠️', 'Blackjack', 'Sala giochi'],
  ['🔴', 'Roulette', 'Sala giochi'],
  ['🎬', 'Cinema', 'Sala cinema'],
  ['⛳', 'Golf', 'Sala giochi'],
  ['🏍️', 'Moto Trial', 'Sala giochi'],
  ['🕹️', 'Cabinati', 'Sala giochi']
];

const liscia = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
// numero a caso ma sempre uguale per lo stesso seme (i gradini non sfarfallano)
const caso = n => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function buildPannello(kit) {
  const { app, scene } = kit;
  const P = PANNELLO,
    tw = P.w / COLS,
    th = P.h / ROWS;
  const root = new THREE.Group();
  root.position.set(P.x, P.y, P.muro);
  root.rotation.y = Math.PI; // il davanti (+z) guarda dentro l'atrio
  scene.add(root);

  // pannello nero col bordo sottile, come uno schermo vero
  const nero = new THREE.MeshStandardMaterial({ color: '#0b0c10', roughness: 0.55, metalness: 0.2 });
  const bordoM = new THREE.MeshStandardMaterial({ color: '#23252c', roughness: 0.35, metalness: 0.7 });
  const fondo = new THREE.Mesh(new THREE.BoxGeometry(P.w + 0.1, P.h + 0.1, FONDO), nero);
  fondo.position.z = FONDO / 2;
  root.add(fondo);
  for (const [w, h, x, y] of [
    [P.w + 0.12, 0.02, 0, (P.h + 0.1) / 2],
    [P.w + 0.12, 0.02, 0, -(P.h + 0.1) / 2],
    [0.02, P.h + 0.12, (P.w + 0.1) / 2, 0],
    [0.02, P.h + 0.12, -(P.w + 0.1) / 2, 0]
  ]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, FONDO + 0.03), bordoM);
    b.position.set(x, y, (FONDO + 0.03) / 2);
    root.add(b);
  }

  // la tela che si vede sulle tessere
  const tela = document.createElement('canvas');
  tela.width = W;
  tela.height = H;
  const g = tela.getContext('2d');
  const mappa = new THREE.CanvasTexture(tela);
  mappa.colorSpace = THREE.SRGBColorSpace;
  mappa.generateMipmaps = false;
  mappa.minFilter = THREE.LinearFilter;
  // il «vetro» di ogni tessera, disegnato una volta: un bordino scuro e un riflesso in alto a sinistra, così ogni
  // tessera sembra un cubetto lucido e non un pezzo di uno schermo piatto
  const vetro = document.createElement('canvas');
  vetro.width = W;
  vetro.height = H;
  {
    const gv = vetro.getContext('2d');
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const x = c * PX,
          y = r * PX;
        const riflesso = gv.createLinearGradient(x, y, x + PX, y + PX);
        riflesso.addColorStop(0, 'rgba(255,255,255,.22)');
        riflesso.addColorStop(0.45, 'rgba(255,255,255,0)');
        riflesso.addColorStop(1, 'rgba(0,0,0,.22)');
        gv.fillStyle = riflesso;
        gv.fillRect(x, y, PX, PX);
        gv.strokeStyle = 'rgba(0,0,0,.45)';
        gv.lineWidth = 2;
        gv.strokeRect(x + 1, y + 1, PX - 2, PX - 2);
      }
  }
  // la tela piccola, una cella per tessera: da lì le tessere chiare escono di più
  const piccola = document.createElement('canvas');
  piccola.width = COLS;
  piccola.height = ROWS;
  const gp = piccola.getContext('2d', { willReadFrequently: true });
  const luce = new Float32Array(COLS * ROWS),
    chiaro = new Float32Array(COLS * ROWS),
    forma = new Float32Array(COLS * ROWS); // quanto esce il blocco delle scritte sopra ogni tessera (blocchi)

  // tessere: una sola geometria a istanze; la faccia davanti (gruppo 4 del cubo, +z) prende il suo pezzo di tela
  // il colore delle istanze è per i fianchi; il davanti usa solo aSu (quanto è fuori: le tessere fuori sono più chiare)
  const schermo = new THREE.MeshBasicMaterial({ map: mappa, toneMapped: false });
  schermo.onBeforeCompile = s => {
    s.vertexShader =
      'attribute vec2 aCella;\nattribute float aSu;\nvarying float vSu;\n' +
      s.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\nvSu = aSu;\nvMapUv = (uv * 0.94 + 0.03 + aCella) / vec2(' +
          COLS +
          '.0, ' +
          ROWS +
          '.0);'
      );
    s.fragmentShader =
      'varying float vSu;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        'diffuseColor.rgb *= 0.8 + 0.32 * clamp(vSu, 0.0, 1.0);'
      );
  };
  schermo.customProgramCacheKey = () => 'pannello-led-2';
  // fianchi delle tessere del colore di quello che mostrano: quando escono sembrano cubetti di luce colorata
  const lato = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.42, metalness: 0.15 });
  const cubo = new THREE.BoxGeometry(tw - 0.006, th - 0.006, SPESSA);
  const celle = new Float32Array(COLS * ROWS * 2);
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      celle[i * 2] = c;
      celle[i * 2 + 1] = ROWS - 1 - r; // riga 0 in alto, la tela è capovolta
    }
  cubo.setAttribute('aCella', new THREE.InstancedBufferAttribute(celle, 2));
  const su = new THREE.InstancedBufferAttribute(new Float32Array(COLS * ROWS), 1);
  su.setUsage(THREE.DynamicDrawUsage);
  cubo.setAttribute('aSu', su);
  const tessere = new THREE.InstancedMesh(cubo, [lato, lato, lato, lato, schermo, lato], COLS * ROWS);
  tessere.name = 'pannello-led';
  const m = new THREE.Matrix4(),
    colore = new THREE.Color();
  const fuori = new Float32Array(COLS * ROWS), // quanto è fuori ogni tessera adesso (0-1, un po' di più nel rimbalzo)
    velocita = new Float32Array(COLS * ROWS),
    tinta = new Float32Array(COLS * ROWS * 3), // colore dei fianchi adesso
    tintaVuole = new Float32Array(COLS * ROWS * 3); // colore di quello che la tessera mostra
  function posa(i) {
    const r = Math.floor(i / COLS),
      c = i % COLS;
    // il davanti della tessera 4 cm fuori dal pannello quando è dentro, fino a SPORGE in più; il resto è nel pannello
    m.makeTranslation(
      -P.w / 2 + (c + 0.5) * tw,
      P.h / 2 - (r + 0.5) * th,
      FONDO + 0.04 + fuori[i] * SPORGE - SPESSA / 2
    );
    tessere.setMatrixAt(i, m);
    tessere.setColorAt(i, colore.setRGB(tinta[i * 3], tinta[i * 3 + 1], tinta[i * 3 + 2]));
    su.array[i] = fuori[i];
  }
  for (let i = 0; i < COLS * ROWS; i++) {
    fuori[i] = 1;
    posa(i);
  }
  tessere.computeBoundingSphere();
  for (let i = 0; i < COLS * ROWS; i++) {
    fuori[i] = 0;
    posa(i);
  }
  root.add(tessere);

  // ---------- immagini ----------
  // con il caricatore di three: la schermata di caricamento della Lobby le aspetta (DefaultLoadingManager), così il
  // pannello è pronto quando la Lobby si apre. testa: il punto da tenere al centro (in frazioni dell'immagine);
  // l'immagine di Binottoland sta sulla testa del personaggio e si avvicina piano (scelta del proprietario)
  const immagini = [
    { file: 'binottoland.jpg', testa: [0.5, 0.24] },
    { file: 'corsa-competizione.jpg', testa: null }
  ].map(f => {
    f.img = null;
    new THREE.ImageLoader().load(new URL(f.file, import.meta.url).href, img => (f.img = img));
    return f;
  });

  // ---------- notizie dal vivo ----------
  const nomeDi = u => String(u?.name || u?.first_name || u?.username || '').trim();
  function presenti() {
    const lista = [];
    for (const u of [app.me?.(), ...(app.peers?.() || [])]) {
      const n = nomeDi(u);
      if (n && !lista.includes(n)) lista.push(n);
    }
    return lista;
  }
  const record = kind => (app.pinballTop?.(kind) || [])[0];
  // il jackpot di ogni macchinetta: quello comune delle slot classiche e uno per ogni slot moderna (se il server non
  // l'ha ancora mandato, quello di partenza)
  function jackpot() {
    const classica = app.slotJackpot?.(),
      moderne = app.slotJackpots?.() || {};
    return [
      ['Slot classiche', Number.isFinite(classica) ? classica : JACKPOT_START],
      ...Object.entries(MODERN_NAMES).map(([k, nome]) => [
        nome,
        Number.isFinite(moderne[k]) ? moderne[k] : MODERN_JACKPOT_START
      ])
    ];
  }

  // ---------- disegno ----------
  function sfondo(a, b) {
    const sf = g.createLinearGradient(0, 0, W, H);
    sf.addColorStop(0, a);
    sf.addColorStop(1, b);
    g.fillStyle = sf;
    g.fillRect(0, 0, W, H);
  }
  // Scritte a blocchi (scelte del proprietario: «i caratteri sulla base dei quadrati, senza sbordare» e «le lettere
  // devono occupare meno quadrati possibili»): ogni lettera sta su un suo rettangolo di tessere intere, alto h e largo
  // solo quanto le serve (la I una colonna, la M di più), e il disegno della lettera lo riempie tutto, senza tessere
  // mezze vuote. Il rettangolo esce dal muro di «alto» (0-1, in forma[]). La scritta sta al centro tra le colonne da e
  // a; c0 la mette a una colonna precisa (anche fuori dal pannello, per le scritte che scorrono). o.peso: icona (emoji)
  // larga o.w colonne. o.misura: solo la larghezza, senza disegnare. Restituisce quante colonne è larga.
  const tempo = { k: 0, fine: 1 }; // tempo della scena in corso e quanto dura (per le lettere che entrano ed escono)
  const SPAZIO = 1; // colonne per uno spazio
  function blocchi(testo, r0, h, colore, o = {}) {
    const lettere = [...String(testo).toUpperCase()],
      da = o.da ?? 1,
      a = o.a ?? COLS - 1,
      alto = o.alto ?? 1;
    const size = h * PX;
    g.font = o.peso ? o.peso + ' ' + size + 'px ' + FONT : size + 'px ' + INSEGNA;
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    // il disegno vero di ogni lettera (senza i margini del carattere) e le colonne che le bastano
    const segni = lettere.map(ch => {
      if (ch === ' ') return { ch, col: SPAZIO };
      const m = g.measureText(ch),
        sx = m.actualBoundingBoxLeft,
        dx = m.actualBoundingBoxRight,
        su = m.actualBoundingBoxAscent,
        giu = m.actualBoundingBoxDescent;
      const largo = Math.max(1, sx + dx),
        altoSegno = Math.max(1, su + giu);
      const col = o.peso ? o.w || h : Math.max(1, Math.round((h * largo) / altoSegno));
      return { ch, col, sx, su, largo, altoSegno };
    });
    // troppo larga per lo spazio che c'è: le lettere si stringono di una colonna, le più larghe per prime
    let tot = segni.reduce((s, x) => s + x.col, 0);
    if (o.c0 == null)
      while (tot > a - da) {
        const piuLarga = segni.reduce((p, x) => (x.col > p.col ? x : p));
        if (piuLarga.col <= 1) break;
        piuLarga.col--;
        tot--;
      }
    if (o.misura) return tot;
    const c0 = o.c0 ?? da + Math.floor((a - da - tot) / 2);
    // le lettere escono una dopo l'altra da sinistra e a fine scena rientrano nello stesso ordine (o.fisso: sempre
    // fuori, per le scritte che scorrono); o.k e o.fine: il tempo da usare, se la scritta cambia dentro la scena
    const kk = o.k ?? tempo.k,
      fine = o.fine ?? tempo.fine,
      rit = o.ritardo ?? 0,
      base = g.globalAlpha;
    let c = c0;
    segni.forEach((s, n) => {
      const w = s.col,
        qui = c;
      c += w;
      if (s.ch === ' ' || qui + w <= 0 || qui >= COLS) return;
      const f = o.fisso
        ? 1
        : Math.min(liscia((kk - rit - n * 0.09) / 0.6), liscia((fine - kk - n * 0.04) / 0.6));
      if (f <= 0) return;
      // mentre si accende la lettera sfarfalla come un neon che parte
      const tremolio = f < 1 && caso(n * 7 + r0 + Math.floor(kk * 16)) < 0.4 ? 0.3 : 1;
      g.globalAlpha = base * f * tremolio;
      // un colore per riga, quello della scena (il proprietario: un colore per lettera erano «troppi colori»)
      const tinta = o.peso ? '#ffffff' : colore;
      const x0 = qui * PX + 2,
        y0 = r0 * PX + 2,
        bw = w * PX - 4,
        bh = h * PX - 4;
      // il fondo del blocco: scuro, con il riverbero del colore della lettera
      g.fillStyle = o.fondo || 'rgba(0,0,0,.35)';
      g.fillRect(x0, y0, bw, bh);
      const cx = x0 + bw / 2,
        cy = y0 + bh / 2;
      const alone = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(bw, bh) * 0.7);
      alone.addColorStop(0, tinta + '55');
      alone.addColorStop(1, tinta + '00');
      g.fillStyle = alone;
      g.fillRect(x0, y0, bw, bh);
      // la lettera stirata sul suo blocco: il disegno tocca i bordi del rettangolo (meno 3 px), niente tessere vuote
      const mx = 3,
        sxs = (bw - 2 * mx) / s.largo,
        sys = (bh - 2 * mx) / s.altoSegno,
        scala = o.peso ? Math.min(sxs, sys) : 0;
      g.save();
      if (o.peso)
        g.translate(cx - (s.largo / 2 - s.sx) * scala, cy + (s.altoSegno / 2 - (s.altoSegno - s.su)) * scala);
      else g.translate(x0 + mx + s.sx * sxs, y0 + mx + s.su * sys);
      g.scale(o.peso ? scala : sxs, o.peso ? scala : sys);
      // la lettera luminosa: il tubo con l'alone colorato (un passaggio solo: è la parte che costa di più), poi un
      // velo chiaro al centro
      g.shadowColor = tinta;
      g.shadowBlur = 12;
      g.fillStyle = tinta;
      g.fillText(s.ch, 0, 0);
      g.shadowColor = 'transparent';
      if (!o.peso) {
        g.globalAlpha *= 0.3;
        g.fillStyle = '#ffffff';
        g.fillText(s.ch, 0, 0);
      }
      g.restore();
      // le tessere sotto il blocco escono; una scritta che scorre può stare a metà tra due colonne: le tessere di bordo
      // escono quanto il blocco le copre
      const quanto = alto * f;
      for (let r = Math.max(0, r0); r < Math.min(ROWS, r0 + h); r++)
        for (let x = Math.max(0, Math.floor(qui)); x < Math.min(COLS, Math.ceil(qui + w)); x++) {
          const copre = Math.min(x + 1, qui + w) - Math.max(x, qui);
          forma[r * COLS + x] = Math.max(forma[r * COLS + x], quanto * copre);
        }
    });
    g.globalAlpha = base;
    return tot;
  }
  // Orologio con le cifre dei display (scelte del proprietario: «migliora i caratteri dell'orologio», due volte): ogni
  // cifra è larga 6 tessere e alta 11, i segmenti sono file di tessere intere e gli angoli si riempiono quando due
  // segmenti si toccano, così la cifra sembra disegnata e non fatta a pezzi. I segmenti spenti si vedono appena, come
  // in un display vero; quelli accesi escono dal muro. Una fascia scura dietro le stacca dalle onde di colore. I due
  // punti lampeggiano col secondo vero. testo: «14:35».
  const SEGMENTI = {
    0: 'abcdef',
    1: 'bc',
    2: 'abged',
    3: 'abgcd',
    4: 'fgbc',
    5: 'afgcd',
    6: 'afgedc',
    7: 'abc',
    8: 'abcdefg',
    9: 'abcdfg'
  };
  const CW = 6, // tessere di una cifra in larghezza
    CH = 11; // e in altezza
  // le tessere di una cifra accese da una serie di segmenti: [x, y]
  function tessereCifra(s) {
    const su = new Set(),
      metti = (x, y) => su.add(x + ',' + y),
      ha = l => s.includes(l);
    for (let x = 1; x < CW - 1; x++) {
      if (ha('a')) metti(x, 0);
      if (ha('g')) metti(x, 5);
      if (ha('d')) metti(x, CH - 1);
    }
    for (let y = 1; y < 5; y++) {
      if (ha('f')) metti(0, y);
      if (ha('b')) metti(CW - 1, y);
      if (ha('e')) metti(0, y + 5);
      if (ha('c')) metti(CW - 1, y + 5);
    }
    // angoli pieni dove i segmenti si incontrano
    if (ha('a') || ha('f')) metti(0, 0);
    if (ha('a') || ha('b')) metti(CW - 1, 0);
    if (ha('f') || ha('e') || ha('g')) metti(0, 5);
    if (ha('b') || ha('c') || ha('g')) metti(CW - 1, 5);
    if (ha('e') || ha('d')) metti(0, CH - 1);
    if (ha('c') || ha('d')) metti(CW - 1, CH - 1);
    return [...su].map(t => t.split(',').map(Number));
  }
  const TUTTE = tessereCifra('abcdefg'); // la sagoma dell'8: i segmenti spenti si disegnano appena
  function cifre(testo, r0, colore, alone, o = {}) {
    const pezzi = [...testo];
    const larghezza = pezzi.reduce((s, ch) => s + (ch === ':' ? 2 : CW), 0) + pezzi.length - 1;
    const c0 = Math.floor((COLS - larghezza) / 2);
    const kk = tempo.k,
      rit = o.ritardo ?? 0;
    // fascia scura dietro l'orologio
    g.fillStyle = 'rgba(5,6,14,.62)';
    g.fillRect((c0 - 1) * PX, r0 * PX, (larghezza + 2) * PX, CH * PX);
    const tessera = (x, y, accesa, f) => {
      const px = x * PX + 2,
        py = (r0 + y) * PX + 2,
        lato = PX - 4;
      if (!accesa) {
        g.fillStyle = 'rgba(255,255,255,.07)';
        g.fillRect(px, py, lato, lato);
        return;
      }
      // accesa: chiara al centro, del colore dell'orologio ai bordi, con l'alone
      const luce = g.createRadialGradient(
        px + lato / 2,
        py + lato / 2,
        1,
        px + lato / 2,
        py + lato / 2,
        lato * 0.75
      );
      luce.addColorStop(0, '#ffffff');
      luce.addColorStop(1, colore);
      g.fillStyle = luce;
      g.fillRect(px, py, lato, lato);
      const i = (r0 + y) * COLS + x;
      forma[i] = Math.max(forma[i], f);
    };
    let c = c0;
    pezzi.forEach((ch, n) => {
      const f = Math.min(liscia((kk - rit - n * 0.12) / 0.6), liscia((tempo.fine - kk - n * 0.05) / 0.6));
      if (ch === ':') {
        // i due punti lampeggiano col secondo vero, uguali per tutti
        const acceso = f > 0 && Math.floor(Date.now() / 1000) % 2 === 0;
        for (const y of [2, 3, 7, 8]) for (const x of [c, c + 1]) tessera(x, y, false, 0);
        if (acceso) {
          g.save();
          g.shadowColor = alone;
          g.shadowBlur = 10;
          for (const y of [2, 3, 7, 8]) for (const x of [c, c + 1]) tessera(x, y, true, f * 0.8);
          g.restore();
        }
        c += 2 + 1;
        return;
      }
      for (const [x, y] of TUTTE) tessera(c + x, y, false, 0);
      if (f > 0) {
        g.save();
        g.globalAlpha = f;
        g.shadowColor = alone;
        g.shadowBlur = 10;
        for (const [x, y] of tessereCifra(SEGMENTI[ch] || '')) tessera(c + x, y, true, f);
        g.restore();
      }
      c += CW + 1;
    });
  }
  // riflesso che passa sopra le scritte
  function lucido(k, vel = 0.5) {
    const x = ((k * vel) % 1.4) * W * 1.2 - W * 0.2;
    const l = g.createLinearGradient(x - 120, 0, x + 120, H);
    l.addColorStop(0, 'rgba(255,255,255,0)');
    l.addColorStop(0.5, 'rgba(255,255,255,.28)');
    l.addColorStop(1, 'rgba(255,255,255,0)');
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = l;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
  }
  function stelline(k, n, colore) {
    g.fillStyle = colore;
    for (let i = 0; i < n; i++) {
      const vive = (k * 0.7 + caso(i)) % 1;
      const a = Math.sin(vive * Math.PI);
      g.globalAlpha = a;
      // ognuna al centro di una tessera, mai a cavallo di due
      const x = Math.floor(caso(i * 3 + Math.floor(k * 0.7 + caso(i))) * COLS),
        y = Math.floor(caso(i * 7 + Math.floor(k * 0.7 + caso(i))) * ROWS);
      g.fillRect(x * PX + PX / 2 - 3, y * PX + PX / 2 - 3, 6, 6);
    }
    g.globalAlpha = 1;
  }
  function immagine(f, k, durata) {
    const img = f.img;
    if (!img?.naturalWidth) return sfondo('#1d2140', NOTTE);
    const p = k / durata,
      z = 1.05 + 0.12 * p;
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight) * z;
    const iw = img.naturalWidth * s,
      ih = img.naturalHeight * s;
    if (f.testa) {
      // ferma sulla testa, al centro del pannello, e si avvicina piano; mai oltre i bordi dell'immagine
      const x = Math.min(0, Math.max(W - iw, W / 2 - f.testa[0] * iw)),
        y = Math.min(0, Math.max(H - ih, H / 2 - f.testa[1] * ih));
      g.drawImage(img, x, y, iw, ih);
    } else g.drawImage(img, (W - iw) * p, (H - ih) / 2, iw, ih); // si allarga piano e scorre
  }

  // ---------- rilievo: quanto esce ogni tessera (0-1) ----------
  // Escono solo le tessere che portano un'informazione (scritte, numeri, icone, monete, lampadine): lo sfondo resta
  // piatto contro il muro (scelta del proprietario). I blocchi delle lettere respirano appena.
  const aBlocchi = (c, r, k, l, f) => f * (0.88 + 0.12 * Math.sin(k * 1.2 - c * 0.25));
  // prime due scritte animate con le tessere (richiesta del proprietario), sempre solo dentro le lettere:
  // BINOTTOLAND, un'onda che corre da sinistra a destra e alza le lettere una dopo l'altra
  const ondaLettere = (c, r, k, l, f) => f * (0.45 + 0.55 * liscia(0.5 + 0.5 * Math.sin(k * 2.4 - c * 0.42)));
  // BENVENUTI AL CLUB, un'onda in diagonale che sale dal basso dentro ogni lettera, come un'onda nel mare
  const ondaSu = (c, r, k, l, f) =>
    f * (0.5 + 0.5 * liscia(0.5 + 0.5 * Math.sin(k * 2 + r * 0.55 - c * 0.18)));

  // ---------- le scene, una dopo l'altra ----------
  let giro = 0; // quante volte è ripartito il ciclo (immagini e giochi cambiano a ogni giro)
  const scene3 = [
    {
      durata: 9,
      disegna(k) {
        sfondo('#0e1430', '#241231');
        stelline(k, 40, ORO);
        blocchi('BINOTTOLAND', 1, 7, ORO, { w: 3 });
        blocchi('PLAYGROUND', 10, 3, CREMA, { w: 2, alto: 0.55, ritardo: 0.8 });
        lucido(k);
      },
      rilievo: ondaLettere
    },
    {
      durata: 7,
      disegna(k) {
        sfondo('#0b2a2e', '#0a0d1c');
        blocchi('BENVENUTI', 1, 6, CREMA, { w: 4 });
        blocchi('AL CLUB', 8, 5, ORO, { w: 4, alto: 0.75, ritardo: 0.6 });
        lucido(k, 0.4);
      },
      rilievo: ondaSu
    },
    {
      durata: 10,
      disegna(k) {
        sfondo('#101a3a', NOTTE);
        const chi = presenti();
        blocchi(chi.length > 1 ? 'NEL CLUB · ' + chi.length : 'NEL CLUB ADESSO', 0, 3, ORO, {
          w: 2,
          alto: 0.5
        });
        // i nomi scorrono in modo continuo (il proprietario: «a scatti» quando andavano una tessera alla volta); quando
        // una lettera è a metà tra due colonne le tessere di bordo escono a metà
        const testo = (chi.length > 1 ? chi.join(' · ') : 'IL CLUB VI ASPETTA') + ' · ';
        const lungo = blocchi(testo, 5, 7, CREMA, { c0: 0, misura: true });
        for (let c = -((k * 6) % lungo); c < COLS; c += lungo)
          blocchi(testo, 5, 7, CREMA, { w: 3, c0: c, alto: 0.9, fisso: true });
      },
      rilievo: aBlocchi
    },
    {
      durata: 10,
      disegna(k) {
        const n = Math.floor(k / 2.5),
          [emoji, nome, sala] = GIOCHI[(giro * 5 + n) % GIOCHI.length];
        const tinte = ['#3a1030', '#0f2d4a', '#2a3a10', '#3d2208', '#102c2a'];
        sfondo(tinte[n % tinte.length], NOTTE);
        // un gioco ogni 2 secondi e mezzo: l'icona esce, poi il nome lettera per lettera, poi rientrano
        const t = { k: k % 2.5, fine: 2.5 };
        blocchi(emoji, 2, 10, '#fff', { ...t, w: 9, c0: 1, alto: 0.9, peso: '400' });
        // nome e, sotto, la sala dove si trova (al posto di «IN LOBBY», scelta del proprietario)
        blocchi(nome, 2, 5, CREMA, { ...t, da: 11, a: COLS - 1, ritardo: 0.15 });
        blocchi(sala, 9, 3, ORO, { ...t, da: 11, a: COLS - 1, alto: 0.5, ritardo: 0.5 });
      },
      rilievo: aBlocchi
    },
    {
      durata: 8,
      disegna(k) {
        sfondo('#2a0a2e', '#0a0d1c');
        const kind = k < 4 ? 'gp' : 'gt',
          top = record(kind),
          t = { k: k % 4, fine: 4 };
        blocchi(kind === 'gp' ? 'RECORD GRAND PRIX' : 'RECORD BINOTTO GT', 0, 3, ORO, {
          ...t,
          w: 2,
          alto: 0.5
        });
        if (top) {
          // solo il punteggio, grande (senza il nome, scelta del proprietario), che sale da zero come un contatore
          const su = Math.round(Number(top.score || 0) * liscia((t.k - 0.3) / 1.4));
          blocchi(su.toLocaleString('it-IT'), 4, 9, CREMA, { ...t, ritardo: 0.3 });
        } else {
          blocchi('CHI SARÀ', 4, 4, CREMA, { ...t, w: 4, ritardo: 0.3 });
          blocchi('IL PRIMO?', 9, 4, CREMA, { ...t, w: 4, ritardo: 0.8 });
        }
        stelline(k, 25, '#ff8fd0');
      },
      rilievo: aBlocchi
    },
    {
      // il jackpot di tutte le macchinette nella stessa schermata (scelta del proprietario): prima «JACKPOT» grande,
      // poi le quattro righe, nome a sinistra e cifra in BTN a destra che sale da zero; monete che piovono
      durata: 10,
      disegna(k) {
        sfondo('#3a2606', '#120a02');
        const lista = jackpot();
        // monete d'oro che cadono, una tessera alla volta, dietro le scritte
        for (let i = 0; i < 16; i++) {
          const c = Math.floor(caso(i * 5) * COLS),
            r = Math.floor((k * 7 + caso(i) * 20) % 20) - 3;
          if (r < 0 || r >= ROWS) continue;
          g.fillStyle = '#ffcf4a';
          g.beginPath();
          g.arc(c * PX + PX / 2, r * PX + PX / 2, 9, 0, 7);
          g.fill();
          g.fillStyle = '#b07a12';
          g.fillRect(c * PX + PX / 2 - 2, r * PX + PX / 2 - 5, 4, 10);
          forma[r * COLS + c] = Math.max(forma[r * COLS + c], 0.3);
        }
        // lampadine sui due fianchi che corrono in su
        for (const c of [0, COLS - 1])
          for (let r = 0; r < ROWS; r++) {
            const acceso = (r + Math.floor(k * 8)) % 3 === 0;
            g.fillStyle = acceso ? '#ffe08a' : '#5a3d10';
            g.beginPath();
            g.arc(c * PX + PX / 2, r * PX + PX / 2, 8, 0, 7);
            g.fill();
            if (acceso) forma[r * COLS + c] = 0.45;
          }
        blocchi('JACKPOT', 3, 8, ORO, { k, fine: 2.6 });
        lista.forEach(([nome, btn], i) => {
          const r0 = 1 + i * 3,
            dopo = 2.8 + i * 0.35,
            su = Math.round(btn * liscia((k - dopo - 0.3) / 1.4));
          blocchi(nome, r0, 3, ORO, { da: 1, a: 25, alto: 0.6, ritardo: dopo });
          blocchi(su + ' BTN', r0, 3, CREMA, { da: 25, a: COLS - 1, ritardo: dopo + 0.2 });
        });
        lucido(k, 0.6);
      },
      rilievo: aBlocchi
    },
    {
      durata: 9,
      disegna(k) {
        immagine(immagini[giro % immagini.length], k, 9);
      },
      // le parti chiare della foto in rilievo, e un'onda in diagonale che la attraversa
      rilievo: (c, r, k, l) => l * 0.8
    },
    {
      durata: 10,
      disegna(k) {
        // onde di colore, poi la scritta
        const img = g.createImageData(COLS, ROWS);
        for (let r = 0; r < ROWS; r++)
          for (let c = 0; c < COLS; c++) {
            const v =
              Math.sin(c * 0.21 + k * 1.3) + Math.sin(r * 0.37 - k * 0.9) + Math.sin((c + r) * 0.13 + k);
            const i = (r * COLS + c) * 4;
            img.data[i] = 90 + 80 * Math.sin(v + 0.0);
            img.data[i + 1] = 40 + 60 * Math.sin(v + 2.1);
            img.data[i + 2] = 150 + 100 * Math.sin(v + 4.2);
            img.data[i + 3] = 255;
          }
        gp.putImageData(img, 0, 0);
        g.imageSmoothingEnabled = true;
        g.drawImage(piccola, 0, 0, W, H);
        stelline(k, 70, '#ffffff');
        // ora e data italiane (al posto di «SCOPRI IL CLUB», scelta del proprietario), uguali per tutti
        const adesso = new Date(),
          ora = adesso.toLocaleTimeString('it-IT', {
            timeZone: 'Europe/Rome',
            hour: '2-digit',
            minute: '2-digit'
          }),
          data = adesso.toLocaleDateString('it-IT', {
            timeZone: 'Europe/Rome',
            weekday: 'long',
            day: 'numeric',
            month: 'long'
          });
        cifre(ora, 0, ORO, ORO, { ritardo: 4 });
        blocchi(data, 11, 3, CREMA, { alto: 0.7, ritardo: 4.8, fondo: 'rgba(0,0,0,.25)' });
      },
      rilievo: aBlocchi
    }
  ];

  // ---------- il ciclo ----------
  let quale = 0,
    ultimoDisegno = -1,
    ultimaPosa = -1,
    letture = 0,
    lettaScena = -1;
  const MOLLA = 14,
    FRENO = 2 * Math.sqrt(MOLLA), // frenata critica: nessun rimbalzo
    // tutto il pannello va a questa velocità (il proprietario: «troppo veloce»): scene, scritte, onde e nomi che
    // scorrono; le durate delle scene sono in questo tempo, quindi durano 1/LENTO volte di più
    LENTO = 0.75; // 0,55 era troppo lento e a scatti (il proprietario: «leggermente più veloce»)
  const CICLO = scene3.reduce((s, x) => s + x.durata, 0);
  function aggiorna() {
    const vero = performance.now() / 1000; // secondi veri: quante volte si disegna e la molla
    // Tutti vedono la stessa schermata nello stesso momento (scelta del proprietario): il punto del ciclo viene
    // dall'ora vera (Date.now, uguale su tutti i telefoni a meno di un attimo), non da quando si è aperta la Lobby
    const ora = (Date.now() / 1000) * LENTO;
    giro = Math.floor(ora / CICLO);
    let k = ora - giro * CICLO;
    for (quale = 0; k > scene3[quale].durata && quale < scene3.length - 1; quale++) k -= scene3[quale].durata;
    const sc = scene3[quale];
    // la tela al massimo 30 volte al secondo (come la Lobby da ferma), le tessere a ogni disegno
    if (vero - ultimoDisegno >= 0.032) {
      ultimoDisegno = vero;
      forma.fill(0);
      tempo.k = k;
      tempo.fine = sc.durata;
      g.save();
      sc.disegna(k);
      g.restore();
      g.drawImage(vetro, 0, 0); // bordino e riflesso di ogni tessera
      mappa.needsUpdate = true;
      // la tela in piccolo, una cella per tessera: il colore dei fianchi e, per le foto, quanto è chiara ogni tessera.
      // Una volta su quattro (circa 8 al secondo) e subito a ogni schermata nuova: rileggere i punti della tela fa
      // aspettare la scheda video (19 dicembre 2026, coi DevTools di Telegram e il processore rallentato 4 volte la
      // copia e la lettura erano il 14% del tempo nell'atrio); tessere e colori ci vanno incontro piano su una molla,
      // quindi a vederlo non cambia
      if (++letture % 4 === 0 || quale !== lettaScena) {
        lettaScena = quale;
        gp.clearRect(0, 0, COLS, ROWS);
        gp.drawImage(tela, 0, 0, COLS, ROWS);
        const d = gp.getImageData(0, 0, COLS, ROWS).data;
        let media = 0;
        for (let i = 0; i < chiaro.length; i++) {
          chiaro[i] = (0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]) / 255;
          media += chiaro[i];
          // i fianchi prendono il colore della tessera (in lineare, come vuole three), un po' più scuro del davanti
          for (let j = 0; j < 3; j++) tintaVuole[i * 3 + j] = 0.04 + 0.85 * Math.pow(d[i * 4 + j] / 255, 2.2);
        }
        media /= chiaro.length;
        // nelle foto escono solo le parti più chiare dello sfondo, non il loro contorno
        for (let i = 0; i < chiaro.length; i++) luce[i] = liscia((chiaro[i] - media - 0.05) / 0.28);
      }
    }
    if (vero - ultimaPosa < 1 / 61) return;
    const dt = ultimaPosa < 0 ? 0.05 : Math.min(0.1, vero - ultimaPosa);
    ultimaPosa = vero;
    // ogni tessera è su una molla frenata al punto giusto: parte piano, scivola e si ferma al suo posto senza passarlo
    // (il proprietario: «più lento e morbido», niente rimbalzo); in passi piccoli, così resta ferma anche se il
    // telefono disegna lento
    const passi = Math.ceil(dt / 0.017),
      h = dt / passi;
    const colori = 1 - Math.exp(-dt * 6);
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        let v = sc.rilievo(c, r, k, luce[i], forma[i]);
        v = Math.min(1, Math.max(0, v));
        for (let p = 0; p < passi; p++) {
          velocita[i] += ((v - fuori[i]) * MOLLA - velocita[i] * FRENO) * h;
          fuori[i] += velocita[i] * h;
        }
        if (fuori[i] < -0.04) {
          fuori[i] = -0.04;
          velocita[i] = 0;
        }
        for (let j = i * 3; j < i * 3 + 3; j++) tinta[j] += (tintaVuole[j] - tinta[j]) * colori;
        posa(i);
      }
    tessere.instanceMatrix.needsUpdate = true;
    tessere.instanceColor.needsUpdate = true;
    su.needsUpdate = true;
  }
  // si muove solo quando il pannello si disegna davvero (nell'inquadratura)
  tessere.onBeforeRender = aggiorna;
  return { root, tessere };
}
