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
  prendi_sotto: 28,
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
  caffe: 114,
  raffredda: 106,
  svuota: 54,
  taglia: 62,
  taglia_mezzo: 64,
  spreme: 84,
  scorza: 106,
  scorza_destra: 106
};
// la strada del barman: dove lavora, dietro il bancone
export const BANCO = { x: 3.32, z: 0.4 };
// le bottiglie sulle mensole del mobile (z della stanza; dal modello della sala) e la mensola: bassa, media, alta.
// Senza la scaletta (scelta del proprietario del 12 dicembre 2026: tutte a portata) quelle della mensola bassa vicine
// al posto di lavoro le prende girandosi (qualche passo: il barman si mette 25 cm più in là, la bottiglia davanti alla
// destra); tutte le altre le ha sotto il piano di lavoro (rastrelliera e frigo), davanti a sé.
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
const VICINE = 1.6; // metri dal posto di lavoro entro cui va alla mensola bassa
export const sottoBanco = nome => {
  const [z, mensola] = BOTTIGLIE[nome] || [BANCO.z, 'bassa'];
  return mensola !== 'bassa' || Math.abs(z - BANCO.z) > VICINE;
};
export const TAGLIERE_Z = 1.5; // davanti al tagliere (z della stanza): ci taglia gli agrumi
const CAFFE_Z = -2.89; // davanti alla macchina dell'espresso
const PASSO = 1.0; // m/s camminando dietro il bancone
const durata = m => MOSSE[m] / FPS_MOSSE;
// passaggi in più (scelte del proprietario, 12 dicembre 2026)
const FREDDI = new Set(['coppa_martini', 'coupette']); // bicchieri che si raffreddano col ghiaccio prima di filtrare
const SCORZA = new Set(['negroni', 'americano', 'old_fashioned', 'manhattan']); // scorza d'arancia e ultimo giro
// gli agrumi spremuti col spremiagrumi a mano invece del succo in bottiglia: quale frutto e quante metà
export function agrumiDi(b) {
  if (b.k === 'spremuta') return { frutto: 'arancia', volte: 2 };
  if (b.s.includes('succo_lime') || b.k === 'caipirinha') return { frutto: 'lime', volte: 1 };
  return null;
}

// La sequenza dei gesti per una bevanda (secondi dall'inizio): prende il bicchiere (e lo shaker o il mixing glass);
// raffredda il bicchiere col ghiaccio (cocktail serviti senza ghiaccio in coppa); taglia l'agrume sul tagliere e lo
// spreme; pesta; ghiaccio; per ogni bottiglia la prende (sotto il piano, o dalla mensola bassa vicina), versa o dosa,
// la rimette; shakera o mescola, butta il ghiaccio del bicchiere raffreddato, filtra; scorza e ultimo giro; taglia la
// fetta per la guarnizione, guarnisce, prende il bicchiere pronto. Ogni passo:
// { m: mossa | 'cammina', s, d, z0, z1 (camminando), base: {x, z, giro} (mossa), bott, indietro, versata, frutto }
const sequenze = new Map();
export function sequenza(b, ghiaccio) {
  const chiave = b.k + (ghiaccio ? '-g' : '');
  if (sequenze.has(chiave)) return sequenze.get(chiave);
  const passi = [];
  let t = 0,
    z = BANCO.z,
    versate = 0;
  const banco = { x: BANCO.x, z: BANCO.z, giro: 90 };
  const tagliere = { x: BANCO.x, z: TAGLIERE_Z, giro: 90 };
  const mossa = (m, base = banco, extra = {}) => {
    passi.push({ m, s: t, d: durata(m), base, ...extra });
    t += durata(m);
  };
  const cammina = z1 => {
    if (Math.abs(z1 - z) < 0.01) return;
    const d = Math.abs(z1 - z) / PASSO;
    passi.push({ m: 'cammina', s: t, d, z0: z, z1 });
    t += d;
    z = z1;
  };
  const recipiente = b.tipo === 'shake' ? 'shaker' : b.tipo === 'mescola' ? 'mixing' : null;
  const dx = recipiente ? '_destra' : '';
  const freddo = !!recipiente && !ghiaccio && FREDDI.has(b.b);
  const agrumi = agrumiDi(b);
  if (recipiente) mossa('prendi_' + recipiente, banco, { recipiente });
  mossa('bicchiere' + dx);
  if (freddo) mossa('raffredda');
  for (let i = 0; agrumi && i < agrumi.volte; i++) {
    cammina(TAGLIERE_Z);
    mossa('taglia_mezzo', tagliere, { frutto: agrumi.frutto });
    cammina(BANCO.z);
    mossa('spreme', banco, { frutto: agrumi.frutto, versata: versate++ });
  }
  if (b.tipo === 'pestello') mossa('pesta');
  if (ghiaccio) mossa('ghiaccio');
  if (b.k === 'espresso_martini') {
    cammina(CAFFE_Z);
    mossa('caffe', { x: BANCO.x, z: CAFFE_Z, giro: 90 });
    cammina(BANCO.z);
  }
  b.s
    .filter(nome => !(agrumi && nome === 'succo_lime'))
    .forEach((nome, i) => {
      const versa =
        b.tipo === 'bollicine' && i === 0
          ? 'stappa'
          : recipiente || ((b.tipo === 'build' || b.tipo === 'pestello') && i === 0)
            ? 'dosa'
            : 'versa';
      if (sottoBanco(nome)) {
        mossa('prendi_sotto', banco, { bott: nome });
        mossa(versa, banco, { bott: nome, versata: versate++ });
        mossa('prendi_sotto', banco, { bott: nome, indietro: true });
        return;
      }
      const zb = r2(BOTTIGLIE[nome][0] - 0.25);
      const qui = { x: BANCO.x, z: zb, giro: 90 };
      cammina(zb);
      mossa('prendi_bassa', qui, { bott: nome });
      cammina(BANCO.z);
      mossa(versa, banco, { bott: nome, versata: versate++ });
      cammina(zb);
      mossa('prendi_bassa', qui, { bott: nome, indietro: true });
      cammina(BANCO.z);
    });
  if (recipiente) {
    mossa(recipiente === 'shaker' ? 'shaker' : 'mescola', banco, { recipiente });
    if (freddo) mossa('svuota');
    mossa('filtra', banco, { recipiente });
  }
  if (SCORZA.has(b.k)) mossa('scorza' + dx);
  const fetta = b.u.find(u => u.startsWith('fetta_'));
  if (fetta && !agrumi) {
    cammina(TAGLIERE_Z);
    mossa('taglia', tagliere, { frutto: fetta.slice(6) });
    cammina(BANCO.z);
  }
  if (b.u.length) mossa('guarnisce' + dx);
  mossa('pronto' + dx);
  const r = { passi, durata: t, versate, freddo };
  sequenze.set(chiave, r);
  return r;
}

// ---------- la strada del barman ----------
const CORRIDOIO = { x: 3.32, z: 2.85 }; // in fondo al corridoio dietro il bancone (uscita verso le vetrate)
const USCITA = { x: 1.45, z: 2.85 }; // davanti al bancone, oltre il secchiello dello champagne
export const TAVOLO = { x: -1.075, z: 0.25 };
const GIRO = 1.95; // raggio della strada attorno al tavolo (poltroncine comprese)
const r2 = v => Math.round(v * 100) / 100;

// ---------- dove il barman appoggia il bicchiere (scelta del proprietario, 8 dicembre 2026) ----------
// Al bancone lo mette sul piano davanti allo sgabello k (posto «b<k>»); al tavolo toglie il bicchiere vuoto dal
// portabicchieri del posto k e ci mette il suo (posto «t<k>»). In piedi niente posto: passa in mano.
const sgabelloZ = k => r2(1.7 - 0.85 * k); // gli sgabelli del bar (sala-poker.js), z della stanza
const PIANO_BANCO = { x: 2.55, y: 1.101 }; // piano del bancone (1,10 m): ci arriva sporgendosi (porge_bancone)
const COPPA = { r: 0.625, da: 0.4, y: 0.7285 }; // portabicchieri del tavolo (blender/poker_build.py, COPPA)
const angoloPosto = k => -Math.PI / 2 + (Math.PI / 3) * k; // poltroncina k del tavolo
const numeroPosto = posto => {
  const k = Number(String(posto).slice(1));
  return Number.isInteger(k) && k >= 0 && k <= 5 ? k : null;
};
export function postoBicchiere(posto) {
  const k = numeroPosto(posto);
  if (k === null) return null;
  if (posto[0] === 'b') return { x: PIANO_BANCO.x, y: PIANO_BANCO.y, z: sgabelloZ(k) };
  if (posto[0] !== 't') return null;
  const a = angoloPosto(k) + COPPA.da;
  return { x: TAVOLO.x + COPPA.r * Math.cos(a), y: COPPA.y, z: TAVOLO.z - COPPA.r * Math.sin(a) };
}

// dove sta la bocca di chi siede al posto: a ogni sorso il bicchiere sale fin quasi lì (come al cinema)
export function boccaPosto(posto) {
  const k = numeroPosto(posto);
  if (k === null) return null;
  if (posto[0] === 'b') return { x: 1.98, y: 1.45, z: sgabelloZ(k) };
  if (posto[0] !== 't') return null;
  const a = angoloPosto(k);
  return { x: TAVOLO.x + 0.98 * Math.cos(a), y: 1.18, z: TAVOLO.z - 0.98 * Math.sin(a) };
}
export const SORSO = 1.2; // secondi del bicchiere che sale alla bocca e torna giù

// il posto di chi è seduto in p (coordinate della stanza): «b<k>» su uno sgabello del bar (x tra 1,4 e 2,3), «t<k>»
// su una poltroncina del tavolo; null se lì non c'è un posto
export function postoDi(p) {
  if (!p) return null;
  if (p.x > 1.4 && p.x < 2.3 && p.z > -3 && p.z < 3)
    return 'b' + Math.max(0, Math.min(5, Math.round((1.7 - p.z) / 0.85)));
  const dx = p.x - TAVOLO.x,
    dz = p.z - TAVOLO.z;
  if (Math.hypot(dx, dz) >= 1.5) return null;
  return 't' + ((((Math.round((Math.atan2(-dz, dx) - angoloPosto(0)) / (Math.PI / 3)) % 6) + 6) % 6) | 0);
}
// dove va il barman per un posto: al bancone nel corridoio dietro, davanti allo sgabello (lo appoggia sporgendosi);
// al tavolo tra la poltroncina e quella dopo, dalla parte del portabicchieri
export function versoPosto(posto) {
  const k = numeroPosto(posto);
  if (k === null) return null;
  if (posto[0] === 'b') return { x: BANCO.x, z: sgabelloZ(k), banco: true, posto };
  const a = angoloPosto(k) + 0.52;
  return { x: r2(TAVOLO.x + 1.2 * Math.cos(a)), z: r2(TAVOLO.z - 1.2 * Math.sin(a)), banco: false, posto };
}
// in piedi: mezzo metro prima della persona, dalla parte del bar
export function versoPersona(p) {
  const vx = USCITA.x - p.x,
    vz = USCITA.z - p.z,
    l = Math.hypot(vx, vz) || 1;
  return { x: r2(p.x + (vx / l) * 0.6), z: r2(p.z + (vz / l) * 0.6), banco: false };
}
// dove consegna a chi sta in p: seduto (seduto vero) al suo posto, se no in mano
export function consegna(p, seduto = true) {
  const posto = seduto ? postoDi(p) : null;
  return posto ? versoPosto(posto) : versoPersona(p);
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

// ---------- il giro del barman fuori dal posto di lavoro: fasi con i tempi (millisecondi del server) ----------
// fase: { tipo: 'via' (cammina lungo via) | 'mossa' (m, base, indietro) | 'porge' (in piedi, fermo verso di te), t0, t1,
//   mano: cosa tiene camminando: 'nuovo' (il bicchiere che porta, a destra), 'vecchio' (quello tolto dal tavolo, a
//   sinistra), 'vuoto' (quello ritirato dal bancone, a destra), null; ritiro: la mossa ritira invece di appoggiare }
const QUANDO_POSA = { banco: 22, tavolo: 36 }; // fotogramma in cui il bicchiere tocca il piano (porge, appoggia)
const QUANDO_PRENDE = { banco: 22, tavolo: 16 }; // fotogramma in cui prende quello che c'è (all'indietro al bancone)
const verso = (dx, dz) => Math.atan2(-dx, -dz);
function giro(t0) {
  const fasi = [];
  let t = t0;
  return {
    fasi,
    t: () => t,
    vai(via, mano) {
      const d = (lunghezza(via) / VELOCITA) * 1000;
      fasi.push({ tipo: 'via', via, t0: t, t1: t + d, mano });
      t += d;
    },
    fai(m, base, extra = {}) {
      const d = durata(m) * 1000;
      fasi.push({ tipo: 'mossa', m, base, t0: t, t1: t + d, ...extra });
      t += d;
    },
    fermo(d, base, mano) {
      fasi.push({ tipo: 'porge', base, t0: t, t1: t + d, mano });
      t += d;
    }
  };
}
// la mossa davanti a un posto: al bancone girato verso il bancone, al tavolo verso il centro del tavolo
const baseDi = d =>
  d.banco
    ? { x: d.x, z: d.z, giro: 90 }
    : { x: d.x, z: d.z, giro: (verso(TAVOLO.x - d.x, TAVOLO.z - d.z) * 180) / Math.PI };
const indietro = via => [...via].reverse();

// consegna: parte (partenza) col bicchiere, lo appoggia al posto o lo porge in mano, torna. d2: chi era in piedi se
// n'è andato prima di prenderlo (p2: quando il barman se ne accorge): lo riporta e lo mette al posto di ripiego.
function giroConsegna(o, partenza) {
  const g = giro(partenza);
  const via = strada(o.d);
  g.vai(via, 'nuovo');
  const arriva = g.t();
  let consegna, posto;
  const posa = d => {
    const t0 = g.t();
    g.fai(d.banco ? 'porge_bancone' : 'appoggia_tavolo', baseDi(d), { posto: d.posto });
    consegna = t0 + ((d.banco ? QUANDO_POSA.banco : QUANDO_POSA.tavolo) / FPS_MOSSE) * 1000;
    posto = d.posto;
    return d.banco ? null : 'vecchio';
  };
  if (o.d.posto) g.vai(indietro(via), posa(o.d));
  else {
    const prima = via[via.length - 2] || via[0];
    const base = { x: o.d.x, z: o.d.z, giro: (verso(o.d.x - prima.x, o.d.z - prima.z) * 180) / Math.PI };
    const d2 = o.d2 && versoPosto(o.d2);
    if (d2) {
      // aspetta un attimo dove eri, poi lo riporta al banco e lo mette al posto di ripiego
      g.fermo(Math.max(0, (o.p2 ?? arriva) - arriva) + 1500, base, 'nuovo');
      g.vai(indietro(via), 'nuovo');
      const via2 = strada(d2);
      g.vai(via2, 'nuovo');
      g.vai(indietro(via2), posa(d2));
    } else {
      g.fermo(DARE * 1000, base, 'nuovo');
      consegna = arriva + CONSEGNA * 1000;
      g.vai(indietro(via), null);
    }
  }
  return { arriva, consegna, posto, fine: g.t(), fasi: g.fasi, via };
}
// ritiro di un bicchiere vuoto (bic: quale) dal posto rit: ci va, lo prende, lo riporta al banco
function giroRitiro(o, start) {
  const d = versoPosto(o.rit);
  const g = giro(start);
  const via = strada(d);
  g.vai(via, null);
  const t0 = g.t();
  g.fai(d.banco ? 'porge_bancone' : 'appoggia_tavolo', baseDi(d), {
    posto: d.posto,
    ritiro: true,
    indietro: d.banco
  });
  const f = d.banco ? MOSSE.porge_bancone - QUANDO_PRENDE.banco : QUANDO_PRENDE.tavolo;
  const preso = t0 + (f / FPS_MOSSE) * 1000;
  g.vai(indietro(via), d.banco ? 'vuoto' : 'vecchio');
  return { arriva: t0, preso, fine: g.t(), fasi: g.fasi, via };
}

// i tempi di ogni voce della fila (millisecondi del server). Bevande: start (comincia), pronto (finito di preparare),
// arriva (al punto di consegna), consegna (appoggiato o passato in mano), fine (di nuovo al banco), posto (dove resta
// il bicchiere), fasi (il giro). Ritiri ({rit: posto, bic: id del bicchiere, bk e bg: la sua bevanda}): start, preso, fine, fasi. In fila per
// ordine. s: l'inizio fissato dal server; un ordine già cominciato (s ≤ adesso) tiene il suo inizio anche quando quelli
// prima sono finiti e tolti dalla fila, gli altri si ricalcolano (il telefono chiama senza «adesso» e usa sempre s).
// La consegna si decide quando la bevanda è pronta (scelta del proprietario, 12 dicembre 2026: d, p = quando parte):
// finché il server non l'ha decisa il barman aspetta col bicchiere in mano e chi viene dopo aspetta.
export function cronologia(ordini, adesso = Infinity) {
  let libero = 0;
  return ordini.map(o => {
    const start = Number.isFinite(o.s) && o.s <= adesso ? o.s : Math.max(o.at, libero);
    if (o.rit) {
      const r = { ...o, start, ...giroRitiro(o, start) };
      libero = r.fine;
      return r;
    }
    const b = BEVANDA.get(o.k);
    const pronto = start + (b ? sequenza(b, o.g).durata : 20) * 1000;
    if (!o.d || !Number.isFinite(pronto)) {
      libero = Infinity;
      return { ...o, start, pronto, arriva: Infinity, consegna: Infinity, fine: Infinity, fasi: [], via: [] };
    }
    const r = { ...o, start, pronto, ...giroConsegna(o, Math.max(pronto, o.p ?? pronto)) };
    libero = r.fine;
    return r;
  });
}
// quello che si salva della fila (server e pagina di prova)
export const daSalvare = ({ id, u, nome, k, g, at, d, p, d2, p2, rit, bic, bk, bg, start }) =>
  Object.fromEntries(
    Object.entries({ id, u, nome, k, g, at, d, p, d2, p2, rit, bic, bk, bg, s: start }).filter(
      ([, v]) => v !== undefined && v !== null && !(typeof v === 'number' && !Number.isFinite(v))
    )
  );

// i bicchieri rimasti ai posti (bancone e tavolo): per ogni posto l'ultimo appoggiato, per mezz'ora, finché il barman
// non lo ritira. vecchi: quelli già ricordati ({id, k, g, u, posto, t, r, ts}: r sorsi rimasti, ts l'ultimo sorso);
// ordini: la fila (anche quelli finiti, non ancora tolti). Lo usano il server (club-bar.js, chiave barPosati), il
// telefono e la pagina di prova.
export const DURATA_POSATO = 30 * 60 * 1000;
export function posatiDa(ordini, vecchi, adesso) {
  const per = new Map();
  const conti = cronologia(ordini, adesso);
  const ritirati = new Set(conti.filter(o => o.rit && o.preso <= adesso).map(o => o.bic));
  const nuovi = conti
    .filter(o => !o.rit && o.posto && o.consegna <= adesso)
    .map(o => ({
      id: o.id,
      k: o.k,
      g: o.g,
      u: o.u,
      posto: o.posto,
      t: o.consegna,
      r: BEVANDA.get(o.k)?.sorsi ?? 4,
      ts: 0
    }));
  for (const o of [...(vecchi || []), ...nuovi])
    if (adesso - o.t < DURATA_POSATO && !(per.get(o.posto)?.id >= o.id)) per.set(o.posto, o);
  return [...per.values()].filter(o => !ritirati.has(o.id));
}

// ---------- le decisioni del server (e della pagina di prova) ----------
// Quando una bevanda è pronta decide dove portarla (scelta del proprietario, 12 dicembre 2026): seduto al tavolo →
// sul tavolo davanti al suo posto; seduto al bar → sul bancone davanti al suo sgabello; in piedi → in mano. Se chi l'ha
// ordinata non è più nella sala: al suo posto al tavolo se è iscritto al torneo di poker, se no sul bancone davanti a
// uno sgabello libero (posto di ripiego). Se chi era in piedi se ne va mentre il barman arriva, lo riporta al ripiego.
// Il barman ritira i bicchieri vuoti (dal tavolo e dal bancone) quando non ha bevande da fare.
// info: dove(u) → {x, z, seduto} (coordinate della stanza) o null se non è nella sala; pokerPosto(u) → k o null;
// sgabelli: Set dei k degli sgabelli dove siede qualcuno. nuovoId(): il numero per un ritiro.
const RITARDO = 8000; // deciso più tardi di così (nessun telefono nella sala): la consegna si dà per già fatta
export function ripiego(u, info, posati) {
  const k = info.pokerPosto?.(u);
  if (Number.isInteger(k) && k >= 0 && k <= 5) return 't' + k;
  const pieni = new Set(posati.filter(p => p.r > 0).map(p => p.posto));
  const sgabelli = [0, 1, 2, 3, 4, 5].sort(
    (a, b) => Math.abs(sgabelloZ(a) - BANCO.z) - Math.abs(sgabelloZ(b) - BANCO.z)
  );
  const liberi = sgabelli.filter(k => !info.sgabelli?.has(k));
  return 'b' + (liberi.find(k => !pieni.has('b' + k)) ?? liberi[0] ?? sgabelli[0]);
}
export function decidi(ordini, posati, adesso, info, nuovoId) {
  let cambiato = false;
  const lista = ordini.map(o => ({ ...o }));
  cronologia(lista, adesso).forEach((c, i) => {
    const o = lista[i];
    if (o.rit) return;
    if (!o.d && c.pronto <= adesso) {
      const qui = info.dove(o.u);
      const posto = qui ? (qui.seduto ? postoDi(qui) : null) : ripiego(o.u, info, posati);
      o.d = posto ? versoPosto(posto) : versoPersona(qui);
      o.p = adesso - c.pronto < RITARDO ? adesso : c.pronto;
      cambiato = true;
    } else if (o.d && !o.d.posto && !o.d2 && c.arriva <= adesso && adesso < c.consegna && !info.dove(o.u)) {
      o.d2 = ripiego(o.u, info, posati);
      o.p2 = adesso;
      cambiato = true;
    }
  });
  // una bevanda che arriva a un posto toglie il ritiro (non ancora cominciato) di quel posto: il bicchiere vuoto lo
  // porta via lei
  const conti = cronologia(lista, adesso);
  const arrivano = new Set(conti.filter(o => !o.rit && o.fine > adesso).map(o => o.d?.posto || o.d2));
  let senza = lista.filter((o, i) => !(o.rit && conti[i].start > adesso && arrivano.has(o.rit)));
  if (senza.length !== lista.length) cambiato = true;
  // i bicchieri vuoti ancora ai posti: un ritiro in fondo alla fila (se non c'è già e non sta arrivando una bevanda)
  const inFila = new Set(senza.filter(o => o.rit).map(o => o.bic));
  for (const p of posati)
    if (p.r <= 0 && !inFila.has(p.id) && !arrivano.has(p.posto) && nuovoId) {
      senza.push({ id: nuovoId(), u: '', rit: p.posto, bic: p.id, bk: p.k, bg: p.g, at: adesso });
      cambiato = true;
    }
  return { ordini: senza, cambiato };
}
// una bevanda nuova va in fila prima dei ritiri non ancora cominciati
export function mettiInFila(lista, ordine, adesso) {
  const conti = cronologia(lista, adesso);
  const i = conti.findIndex(o => o.rit && o.start > adesso);
  if (i < 0) lista.push(ordine);
  else lista.splice(i, 0, ordine);
  return lista;
}
// i telefoni nella sala chiedono al server di decidere (azione «tempo») quando serve: una bevanda pronta senza
// consegna, il barman arrivato da chi era in piedi
export function serveDecidere(ordini, adesso) {
  return cronologia(ordini).some(
    o =>
      !o.rit &&
      ((!o.d && o.pronto <= adesso) ||
        (o.d && !o.d.posto && !o.d2 && o.arriva <= adesso && adesso < o.consegna))
  );
}
