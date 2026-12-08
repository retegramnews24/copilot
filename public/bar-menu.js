// Bar della sala poker (docs/poker.md, «Bar»): il menu, le ricette, i tempi del barman e la sua strada. Lo usano il
// server (server/club/club-bar.js: fila degli ordini) e il telefono (lobby3d/barman.js: il barman che prepara e porta),
// così tutti vedono gli stessi gesti negli stessi momenti. Bevande gratis; il barman fa una bevanda alla volta, in fila.
// Coordinate «della stanza»: x e z della Lobby meno il centro della sala (SP); il bar è a x > 2,16, le vetrate a z +3,35.

export const SP = { x: -14.725, z: 9.65 };
// la porta segreta della sala si svela (e si apre da fuori) all'amministratore e a chi ha almeno questi BTN nel saldo
export const SVELA_BTN = 150;

// tipo: come si prepara (scelta del proprietario: «lento e scenografico»)
//   liscio · vino · bollicine (si stappa) · analcolico · build (si versa nel bicchiere) · mescola (mixing glass) ·
//   shake (shaker) · pestello (si pesta nel bicchiere)
// b: bicchiere (forme del modello: bicchiere_<b>), c: colore del liquido, l: livello (0-1) già nel modello,
// g: ghiaccio (true sempre, false mai, 'scelta' a scelta di chi ordina), u: guarnizioni, s: bottiglie che usa,
// sorsi: quanti sorsi ci sono
const m = (k, nome, gruppo, tipo, b, c, g, u, s, sorsi = 4) => ({
  k,
  nome,
  gruppo,
  tipo,
  b,
  c,
  g,
  u,
  s,
  sorsi
});
export const MENU = [
  m(
    'negroni',
    'Negroni',
    'Cocktail italiani',
    'mescola',
    'tumbler',
    '#9a1a10',
    true,
    ['fetta_arancia'],
    ['gin', 'vermouth', 'bitter']
  ),
  m(
    'americano',
    'Americano',
    'Cocktail italiani',
    'build',
    'highball',
    '#b0301a',
    true,
    ['fetta_arancia'],
    ['vermouth', 'bitter', 'soda']
  ),
  m(
    'spritz',
    'Spritz',
    'Cocktail italiani',
    'build',
    'calice_gin',
    '#f06a1a',
    true,
    ['fetta_arancia'],
    ['prosecco', 'aperitivo', 'soda']
  ),
  m(
    'bellini',
    'Bellini',
    'Cocktail italiani',
    'build',
    'flute',
    '#f5c89a',
    false,
    [],
    ['sciroppo', 'prosecco']
  ),
  m(
    'rossini',
    'Rossini',
    'Cocktail italiani',
    'build',
    'flute',
    '#e0506a',
    false,
    ['fragola'],
    ['sciroppo', 'prosecco']
  ),
  m(
    'martini',
    'Martini dry',
    'Grandi classici',
    'mescola',
    'coppa_martini',
    '#e8f0e0',
    false,
    ['oliva'],
    ['gin', 'vermouth']
  ),
  m(
    'manhattan',
    'Manhattan',
    'Grandi classici',
    'mescola',
    'coppa_martini',
    '#7a2a10',
    false,
    ['ciliegina'],
    ['bourbon', 'vermouth', 'angostura']
  ),
  m(
    'old_fashioned',
    'Old Fashioned',
    'Grandi classici',
    'mescola',
    'tumbler',
    '#a05a1a',
    true,
    ['fetta_arancia'],
    ['bourbon', 'sciroppo', 'angostura']
  ),
  m(
    'whisky_sour',
    'Whisky Sour',
    'Grandi classici',
    'shake',
    'coupette',
    '#e8c060',
    false,
    ['ciliegina'],
    ['bourbon', 'succo_lime', 'sciroppo']
  ),
  m(
    'mojito',
    'Mojito',
    'Freschi',
    'pestello',
    'highball',
    '#e8f4d8',
    true,
    ['menta', 'fetta_lime'],
    ['rum_bianco', 'succo_lime', 'sciroppo', 'soda']
  ),
  m(
    'moscow_mule',
    'Moscow Mule',
    'Freschi',
    'build',
    'tazza_rame',
    '#e8d8a8',
    true,
    ['fetta_lime'],
    ['vodka', 'succo_lime', 'ginger_beer']
  ),
  m(
    'margarita',
    'Margarita',
    'Freschi',
    'shake',
    'coppa_martini',
    '#e8f0b0',
    false,
    ['fetta_lime'],
    ['tequila', 'triple_sec', 'succo_lime']
  ),
  m(
    'daiquiri',
    'Daiquiri',
    'Freschi',
    'shake',
    'coupette',
    '#f0f4e0',
    false,
    ['fetta_lime'],
    ['rum_bianco', 'succo_lime', 'sciroppo']
  ),
  m(
    'caipirinha',
    'Caipirinha',
    'Freschi',
    'pestello',
    'tumbler',
    '#eef4d0',
    true,
    ['fetta_lime'],
    ['cachaca', 'sciroppo']
  ),
  m(
    'espresso_martini',
    'Espresso Martini',
    'Moderni',
    'shake',
    'coppa_martini',
    '#3a2010',
    false,
    ['chicchi_caffe'],
    ['vodka', 'liquore_caffe']
  ),
  m(
    'cosmopolitan',
    'Cosmopolitan',
    'Moderni',
    'shake',
    'coppa_martini',
    '#e05a7a',
    false,
    ['fetta_lime'],
    ['vodka', 'triple_sec', 'succo_lime']
  ),
  m(
    'paloma',
    'Paloma',
    'Moderni',
    'build',
    'highball',
    '#f4c8b8',
    true,
    ['fetta_lime'],
    ['tequila', 'succo_lime', 'soda']
  ),
  m(
    'gin_basil_smash',
    'Gin Basil Smash',
    'Moderni',
    'shake',
    'tumbler',
    '#b8e090',
    true,
    ['menta'],
    ['gin', 'succo_lime', 'sciroppo']
  ),
  m(
    'gin_tonic',
    'Gin tonic',
    'Moderni',
    'build',
    'calice_gin',
    '#eef6f0',
    true,
    ['fetta_lime'],
    ['gin', 'tonica']
  ),
  m('champagne', 'Champagne', 'Bollicine', 'bollicine', 'flute', '#f2e4a0', false, [], ['champagne']),
  m(
    'champagne_rose',
    'Champagne rosé',
    'Bollicine',
    'bollicine',
    'flute',
    '#f4b8a8',
    false,
    [],
    ['champagne_rose']
  ),
  m('prosecco', 'Prosecco', 'Bollicine', 'bollicine', 'flute', '#f0e6a8', false, [], ['prosecco']),
  m('vino_rosso', 'Vino rosso', 'Vini', 'vino', 'calice_vino', '#5a0a14', false, [], ['vino_rosso']),
  m('vino_bianco', 'Vino bianco', 'Vini', 'vino', 'calice_vino', '#f0e4a0', false, [], ['vino_bianco']),
  m('vino_rosato', 'Vino rosato', 'Vini', 'vino', 'calice_vino', '#f4a8a0', false, [], ['vino_rosato']),
  m('passito', 'Passito', 'Vini', 'vino', 'calice_piccolo', '#d89a30', false, [], ['passito'], 3),
  m('porto', 'Porto', 'Vini', 'vino', 'calice_piccolo', '#5a1a10', false, [], ['porto'], 3),
  m('scotch', 'Scotch', 'Whisky', 'liscio', 'tumbler', '#c07a2a', 'scelta', [], ['scotch']),
  m('bourbon', 'Bourbon', 'Whisky', 'liscio', 'tumbler', '#b0602a', 'scelta', [], ['bourbon']),
  m('torbato', 'Whisky torbato', 'Whisky', 'liscio', 'tumbler', '#a06a2a', 'scelta', [], ['torbato']),
  m('amaro', 'Amaro', 'Amari e digestivi', 'liscio', 'bicchierino', '#3a1206', 'scelta', [], ['amaro'], 2),
  m(
    'limoncello',
    'Limoncello',
    'Amari e digestivi',
    'liscio',
    'tulipano',
    '#f0e040',
    false,
    [],
    ['limoncello'],
    2
  ),
  m(
    'sambuca',
    'Sambuca',
    'Amari e digestivi',
    'liscio',
    'tulipano',
    '#f4f4f0',
    false,
    ['chicchi_caffe'],
    ['sambuca'],
    2
  ),
  m(
    'grappa',
    'Grappa bianca',
    'Amari e digestivi',
    'liscio',
    'tulipano',
    '#f4f2e8',
    false,
    [],
    ['grappa'],
    2
  ),
  m(
    'grappa_barricata',
    'Grappa barricata',
    'Amari e digestivi',
    'liscio',
    'tulipano',
    '#d0a040',
    false,
    [],
    ['grappa_barricata'],
    2
  ),
  m('gin_liscio', 'Gin', 'Distillati', 'liscio', 'shot', '#f4f6f4', 'scelta', [], ['gin'], 1),
  m('vodka', 'Vodka', 'Distillati', 'liscio', 'shot', '#f4f6f8', 'scelta', [], ['vodka'], 1),
  m('rum_bianco', 'Rum bianco', 'Distillati', 'liscio', 'shot', '#f4f2ea', 'scelta', [], ['rum_bianco'], 1),
  m(
    'tequila',
    'Tequila',
    'Distillati',
    'liscio',
    'shot',
    '#f2eedc',
    'scelta',
    ['fetta_lime'],
    ['tequila'],
    1
  ),
  m('rum_scuro', 'Rum scuro', 'Distillati', 'liscio', 'napoleone', '#7a3a10', 'scelta', [], ['rum_scuro'], 3),
  m('cognac', 'Cognac', 'Distillati', 'liscio', 'napoleone', '#9a5218', false, [], ['cognac'], 3),
  m('brandy', 'Brandy', 'Distillati', 'liscio', 'napoleone', '#8a4a18', false, [], ['brandy'], 3),
  m(
    'acqua_liscia',
    'Acqua liscia',
    'Analcolici',
    'analcolico',
    'highball',
    '#eef6fa',
    'scelta',
    [],
    ['acqua_liscia']
  ),
  m(
    'acqua_gassata',
    'Acqua gassata',
    'Analcolici',
    'analcolico',
    'highball',
    '#eef6fa',
    'scelta',
    ['fetta_limone'],
    ['acqua_gassata']
  ),
  m(
    'spremuta',
    "Spremuta d'arancia",
    'Analcolici',
    'analcolico',
    'highball',
    '#f8a020',
    'scelta',
    ['fetta_arancia'],
    []
  ),
  m(
    'pomodoro',
    'Succo di pomodoro',
    'Analcolici',
    'analcolico',
    'highball',
    '#c0201a',
    false,
    ['fetta_limone'],
    ['succo_pomodoro']
  ),
  m(
    'ginger_beer',
    'Ginger beer',
    'Analcolici',
    'analcolico',
    'highball',
    '#e8c880',
    true,
    ['fetta_lime'],
    ['ginger_beer']
  ),
  m(
    'chinotto',
    'Chinotto',
    'Analcolici',
    'analcolico',
    'highball',
    '#3a1a0a',
    true,
    ['fetta_arancia'],
    ['chinotto']
  ),
  m('cola', 'Cola', 'Analcolici', 'analcolico', 'highball', '#2a1206', true, ['fetta_limone'], ['cola'])
];
export const GRUPPI = [...new Set(MENU.map(x => x.gruppo))];
export const BEVANDA = new Map(MENU.map(x => [x.k, x]));
// col ghiaccio? (g: true sempre, false mai, 'scelta' secondo chi ordina)
export const conGhiaccio = (b, scelta) => (b.g === 'scelta' ? !!scelta : b.g === true);
// lo shot col ghiaccio diventa un tumbler
export const bicchiereDi = (b, ghiaccio) => (b.b === 'shot' && ghiaccio ? 'tumbler' : b.b);

// i secondi di preparazione non sono più fissi per tipo: sono quelli dei gesti veri (sequenza, più sotto)
const VELOCITA = 1.0; // m/s del barman quando porta il bicchiere
const DARE = 2.6; // secondi per porgere il bicchiere
export const CONSEGNA = 1.2; // dopo quanti secondi da quando arriva il bicchiere passa in mano

// ---------- i gesti del barman fatti in Blender (scelta del proprietario: classico elegante) ----------
// blender/barman_mosse.py → lobby3d/models/barman-mosse.json. Qui solo quanti fotogrammi dura ogni mossa (a 30 al
// secondo), che servono anche al server per i tempi; tests/club-bar.test.mjs controlla che siano quelli del file.
export const FPS_MOSSE = 30;
export const MOSSE = {
  riposo: 40,
  asciuga: 48,
  bicchiere: 40,
  bicchiere_destra: 40,
  prendi_shaker: 30,
  prendi_mixing: 30,
  ghiaccio: 60,
  prendi_bassa: 44,
  sali_media: 88,
  sali_alta: 104,
  versa: 42,
  dosa: 62,
  stappa: 74,
  shaker: 76,
  mescola: 80,
  pesta: 68,
  filtra: 68,
  guarnisce: 42,
  guarnisce_destra: 42,
  pronto: 20,
  pronto_destra: 20,
  porta: 1,
  porta_vecchio: 1,
  porge_bancone: 42,
  appoggia_tavolo: 56,
  caffe: 114
};
// le bottiglie sulle mensole del mobile (z della stanza; dal modello della sala) e la mensola: bassa (a portata di
// mano), media e alta (con la scala d'ottone). Il barman si mette 25 cm più in là (la bottiglia davanti alla destra).
export const BOTTIGLIE = {
  acqua_gassata: [-0.9, 'alta'],
  acqua_liscia: [-0.5, 'alta'],
  amaro: [0.7, 'bassa'],
  angostura: [-1.3, 'media'],
  aperitivo: [-0.1, 'media'],
  bitter: [0.3, 'media'],
  bourbon: [1.5, 'bassa'],
  brandy: [1.5, 'media'],
  cachaca: [1.1, 'media'],
  champagne: [0.3, 'alta'],
  champagne_rose: [-0.1, 'alta'],
  chinotto: [-2.9, 'alta'],
  cognac: [1.9, 'media'],
  cola: [-2.5, 'alta'],
  gin: [-1.3, 'bassa'],
  ginger_beer: [-2.1, 'alta'],
  grappa: [-0.5, 'bassa'],
  grappa_barricata: [-0.9, 'bassa'],
  limoncello: [0.3, 'bassa'],
  liquore_caffe: [-0.9, 'media'],
  passito: [-2.5, 'media'],
  porto: [-2.9, 'media'],
  prosecco: [0.7, 'alta'],
  rum_bianco: [-2.1, 'bassa'],
  rum_scuro: [-2.5, 'bassa'],
  sambuca: [-0.1, 'bassa'],
  sciroppo: [-1.7, 'media'],
  scotch: [1.9, 'bassa'],
  soda: [-1.7, 'alta'],
  succo_lime: [-2.1, 'media'],
  succo_pomodoro: [-2.25, 'bassa'],
  tequila: [-2.9, 'bassa'],
  tonica: [-1.3, 'alta'],
  torbato: [1.1, 'bassa'],
  triple_sec: [-0.5, 'media'],
  vermouth: [0.7, 'media'],
  vino_bianco: [1.5, 'alta'],
  vino_rosato: [1.1, 'alta'],
  vino_rosso: [1.9, 'alta'],
  vodka: [-1.7, 'bassa']
};
export const SCALA_CASA = 1.95; // dove sta la scala chiusa quando non serve (z della stanza, in fondo al bar)
const CAFFE_Z = -2.89; // davanti alla macchina dell'espresso
const PASSO = 1.0; // m/s camminando dietro il bancone; con la scala 0,7
const durata = m => MOSSE[m] / FPS_MOSSE;

// La sequenza dei gesti per una bevanda (secondi dall'inizio): prende il bicchiere (e lo shaker o il mixing glass),
// pesta, ghiaccio, poi per ogni bottiglia va a prenderla (con la scala se è in alto), torna, versa o dosa, la rimette;
// la scala torna al suo posto; shakera o mescola e filtra, guarnisce, prende il bicchiere pronto. Ogni passo:
// { m: mossa | 'cammina' | 'spingi', s, d, z0, z1 (camminando), base: {x, z, giro} (mossa), bott, indietro, ... }
const sequenze = new Map();
export function sequenza(b, ghiaccio) {
  const chiave = b.k + (ghiaccio ? '-g' : '');
  if (sequenze.has(chiave)) return sequenze.get(chiave);
  const passi = [];
  let t = 0,
    z = BANCO.z,
    scala = SCALA_CASA;
  const banco = { x: BANCO.x, z: BANCO.z, giro: 90 };
  const mossa = (m, base = banco, extra = {}) => {
    passi.push({ m, s: t, d: durata(m), base, ...extra });
    t += durata(m);
  };
  const cammina = (z1, m = 'cammina') => {
    if (Math.abs(z1 - z) < 0.01) return;
    const d = Math.abs(z1 - z) / (m === 'spingi' ? 0.7 : PASSO);
    passi.push({ m, s: t, d, z0: z, z1 });
    t += d;
    z = z1;
  };
  const recipiente = b.tipo === 'shake' ? 'shaker' : b.tipo === 'mescola' ? 'mixing' : null;
  if (recipiente) mossa('prendi_' + recipiente, banco, { recipiente });
  mossa(recipiente ? 'bicchiere_destra' : 'bicchiere');
  if (b.tipo === 'pestello') mossa('pesta');
  if (ghiaccio) mossa('ghiaccio');
  if (b.k === 'espresso_martini') {
    cammina(CAFFE_Z);
    mossa('caffe', { x: BANCO.x, z: CAFFE_Z, giro: 90 });
    cammina(BANCO.z);
  }
  b.s.forEach((nome, i) => {
    const [zb0, mensola] = BOTTIGLIE[nome] || [BANCO.z, 'bassa'];
    const zb = r2(zb0 - 0.25);
    const qui = { x: BANCO.x, z: zb, giro: 90 };
    const prendi = mensola === 'bassa' ? 'prendi_bassa' : 'sali_' + mensola;
    if (mensola !== 'bassa') {
      cammina(scala);
      cammina(zb, 'spingi');
      scala = zb;
    } else cammina(zb);
    mossa(prendi, qui, { bott: nome });
    cammina(BANCO.z);
    const versa =
      b.tipo === 'bollicine' && i === 0
        ? 'stappa'
        : recipiente || ((b.tipo === 'build' || b.tipo === 'pestello') && i === 0)
          ? 'dosa'
          : 'versa';
    mossa(versa, banco, { bott: nome, versata: i });
    cammina(zb);
    mossa(prendi, qui, { bott: nome, indietro: true });
    cammina(BANCO.z);
  });
  if (scala !== SCALA_CASA) {
    cammina(scala);
    cammina(SCALA_CASA, 'spingi');
    cammina(BANCO.z);
  }
  if (recipiente) {
    mossa(recipiente === 'shaker' ? 'shaker' : 'mescola', banco, { recipiente });
    mossa('filtra', banco, { recipiente });
  }
  if (b.u.length) mossa(recipiente ? 'guarnisce_destra' : 'guarnisce');
  mossa(recipiente ? 'pronto_destra' : 'pronto');
  const r = { passi, durata: t, versate: b.s.length };
  sequenze.set(chiave, r);
  return r;
}

// ---------- la strada del barman ----------
export const BANCO = { x: 3.32, z: 0.4 }; // dove lavora, dietro il bancone
const CORRIDOIO = { x: 3.32, z: 2.85 }; // in fondo al corridoio dietro il bancone (uscita verso le vetrate)
const USCITA = { x: 1.45, z: 2.85 }; // davanti al bancone, oltre il secchiello dello champagne
const TAVOLO = { x: -1.075, z: 0.25 };
const GIRO = 1.95; // raggio della strada attorno al tavolo (poltroncine comprese)
const r2 = v => Math.round(v * 100) / 100;

// ---------- dove il barman appoggia il bicchiere (scelta del proprietario, 8 dicembre 2026) ----------
// Al bancone lo mette sul piano davanti allo sgabello k (posto «b<k>»); al tavolo toglie il bicchiere vuoto dal
// portabicchieri del posto k e ci mette il suo (posto «t<k>»). In piedi niente posto: passa in mano come prima.
const sgabelloZ = k => r2(1.7 - 0.85 * k); // gli sgabelli del bar (sala-poker.js), z della stanza
const PIANO_BANCO = { x: 2.55, y: 1.101 }; // piano del bancone (1,10 m): ci arriva sporgendosi (porge_bancone)
const COPPA = { r: 0.625, da: 0.4, y: 0.7285 }; // portabicchieri del tavolo (blender/poker_build.py, COPPA)
const angoloPosto = k => -Math.PI / 2 + (Math.PI / 3) * k; // poltroncina k del tavolo
export function postoBicchiere(posto) {
  const k = Number(String(posto).slice(1));
  if (!Number.isInteger(k) || k < 0 || k > 5) return null;
  if (posto[0] === 'b') return { x: PIANO_BANCO.x, y: PIANO_BANCO.y, z: sgabelloZ(k) };
  if (posto[0] !== 't') return null;
  const a = angoloPosto(k) + COPPA.da;
  return { x: TAVOLO.x + COPPA.r * Math.cos(a), y: COPPA.y, z: TAVOLO.z - COPPA.r * Math.sin(a) };
}

// dove sta la bocca di chi siede al posto: a ogni sorso il bicchiere sale fin quasi lì (come al cinema)
export function boccaPosto(posto) {
  const k = Number(String(posto).slice(1));
  if (!Number.isInteger(k) || k < 0 || k > 5) return null;
  if (posto[0] === 'b') return { x: 1.98, y: 1.45, z: sgabelloZ(k) };
  if (posto[0] !== 't') return null;
  const a = angoloPosto(k);
  return { x: TAVOLO.x + 0.98 * Math.cos(a), y: 1.18, z: TAVOLO.z - 0.98 * Math.sin(a) };
}
export const SORSO = 1.2; // secondi del bicchiere che sale alla bocca e torna giù

// dove va a consegnare, data la posizione di chi ha ordinato (coordinate della stanza):
// al bancone (sgabelli: x tra 1,4 e 2,3) va nel corridoio dietro il bancone davanti allo sgabello e lo appoggia
// sporgendosi; al tavolo entra tra la
// poltroncina e quella dopo, dalla parte del portabicchieri; in piedi mezzo metro prima della persona, dalla parte del bar
export function consegna(p) {
  if (p.x > 1.4 && p.x < 2.3 && p.z > -3 && p.z < 3) {
    const k = Math.max(0, Math.min(5, Math.round((1.7 - p.z) / 0.85)));
    return { x: BANCO.x, z: r2(sgabelloZ(k)), banco: true, posto: 'b' + k };
  }
  const dx = p.x - TAVOLO.x,
    dz = p.z - TAVOLO.z,
    d = Math.hypot(dx, dz);
  if (d < 1.5) {
    const k = (((Math.round((Math.atan2(-dz, dx) - angoloPosto(0)) / (Math.PI / 3)) % 6) + 6) % 6) | 0;
    const a = angoloPosto(k) + 0.52;
    return {
      x: r2(TAVOLO.x + 1.2 * Math.cos(a)),
      z: r2(TAVOLO.z - 1.2 * Math.sin(a)),
      banco: false,
      posto: 't' + k
    };
  }
  const vx = USCITA.x - p.x,
    vz = USCITA.z - p.z,
    l = Math.hypot(vx, vz) || 1;
  return { x: r2(p.x + (vx / l) * 0.6), z: r2(p.z + (vz / l) * 0.6), banco: false };
}

// la strada da BANCO al punto di consegna d (e ritorno all'indietro): dietro il bancone, fuori dal fondo, attorno al
// tavolo se serve
export function strada(d) {
  if (d.banco) return [BANCO, { x: d.x, z: d.z }];
  const punti = [BANCO, CORRIDOIO, USCITA];
  const taglia = (a, b) => {
    // il segmento a-b passa dentro il cerchio del tavolo?
    const abx = b.x - a.x,
      abz = b.z - a.z,
      t = Math.max(
        0,
        Math.min(1, ((TAVOLO.x - a.x) * abx + (TAVOLO.z - a.z) * abz) / (abx * abx + abz * abz || 1))
      );
    return Math.hypot(a.x + abx * t - TAVOLO.x, a.z + abz * t - TAVOLO.z) < GIRO - 0.05;
  };
  if (taglia(USCITA, d)) {
    const ang = p => Math.atan2(p.z - TAVOLO.z, p.x - TAVOLO.x);
    const a0 = ang(USCITA);
    let a1 = ang(d),
      da = a1 - a0;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    const n = Math.max(1, Math.ceil(Math.abs(da) / (Math.PI / 6)));
    for (let i = 0; i <= n; i++) {
      const a = a0 + (da * i) / n;
      punti.push({ x: r2(TAVOLO.x + GIRO * Math.cos(a)), z: r2(TAVOLO.z + GIRO * Math.sin(a)) });
    }
  }
  punti.push({ x: d.x, z: d.z });
  return punti;
}
export const lunghezza = pts =>
  pts.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - pts[i].x, p.z - pts[i].z), 0);

// i tempi di ogni ordine (millisecondi del server): start (comincia), pronto (finito di preparare), arriva (al punto di
// consegna), consegna (passa in mano), fine (di nuovo al banco). Gli ordini sono in fila per «at» (quando è stato fatto).
// s: l'inizio fissato dal server. Un ordine già cominciato (s ≤ adesso) tiene il suo inizio anche quando quelli prima
// sono finiti e tolti dalla fila; gli altri si ricalcolano (per esempio dopo un ordine annullato). Il telefono chiama
// senza «adesso» e usa sempre s.
export function cronologia(ordini, adesso = Infinity) {
  let libero = 0;
  return ordini.map(o => {
    const b = BEVANDA.get(o.k);
    const start = Number.isFinite(o.s) && o.s <= adesso ? o.s : Math.max(o.at, libero);
    const pronto = start + (b ? sequenza(b, o.g).durata : 20) * 1000;
    const via = strada(o.d);
    const cammino = (lunghezza(via) / VELOCITA) * 1000;
    const arriva = pronto + cammino;
    // al bancone si sporge e lo appoggia (porge_bancone), al tavolo cambia il bicchiere (appoggia_tavolo), in piedi
    // lo porge in mano
    const [dare, dopo] = o.d?.banco
      ? [durata('porge_bancone'), 22 / FPS_MOSSE]
      : o.d?.posto
        ? [durata('appoggia_tavolo'), 36 / FPS_MOSSE]
        : [DARE, CONSEGNA];
    const fine = arriva + dare * 1000 + cammino;
    libero = fine;
    return { ...o, start, pronto, arriva, consegna: arriva + dopo * 1000, fine, via };
  });
}

// i bicchieri rimasti ai posti (bancone e tavolo): per ogni posto l'ultimo appoggiato, per mezz'ora. vecchi: quelli già
// ricordati ({id, k, g, u, posto, t, r, ts}: r sorsi rimasti, ts l'ultimo sorso); ordini: la fila (anche quelli finiti,
// non ancora tolti). Lo usano il server (club-bar.js, chiave barPosati) e la pagina di prova.
export const DURATA_POSATO = 30 * 60 * 1000;
export function posatiDa(ordini, vecchi, adesso) {
  const per = new Map();
  const nuovi = cronologia(ordini, adesso)
    .filter(o => o.d?.posto && o.consegna <= adesso)
    .map(o => ({
      id: o.id,
      k: o.k,
      g: o.g,
      u: o.u,
      posto: o.d.posto,
      t: o.consegna,
      r: BEVANDA.get(o.k)?.sorsi ?? 4,
      ts: 0
    }));
  for (const o of [...(vecchi || []), ...nuovi])
    if (adesso - o.t < DURATA_POSATO && !(per.get(o.posto)?.id >= o.id)) per.set(o.posto, o);
  return [...per.values()];
}
