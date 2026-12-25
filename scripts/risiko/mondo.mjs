// Mappe di Risiko (docs/risiko.md) fatte coi confini di Natural Earth: Mondo, Europa, Impero romano, Stati Uniti.
// zone: zona → territori. di(p): il territorio di una provincia o di uno stato {a3 paese, iso, n nome, x lon, y lat},
// null per lasciarla fuori (resta terra di sfondo). mare: le rotte tra territori che non si toccano.
const elenco = s => s.trim().split(/\s+/);
const di = tabella => {
  const m = new Map();
  for (const [t, s] of Object.entries(tabella)) for (const c of elenco(s)) m.set(c, t);
  return m;
};

const MONDO_PAESI = di({
  Groenlandia: 'GRL',
  Islanda: 'ISL',
  'Gran Bretagna': 'GBR IRL IMN',
  Scandinavia: 'NOR SWE FIN DNK ALD',
  'Europa Settentrionale': 'DEU POL CZE SVK AUT HUN CHE LIE',
  'Europa Occidentale': 'FRA ESP PRT BEL NLD LUX AND MCO',
  'Europa Meridionale': 'ITA SVN HRV BIH SRB MNE KOS ALB MKD GRC BGR ROU SMR VAT MLT',
  Ucraina: 'UKR BLR MDA EST LVA LTU',
  'Africa del Nord': 'MAR SAH DZA TUN MRT MLI NER SEN GMB GNB GIN SLE LBR CIV BFA GHA TGO BEN NGA CPV',
  Egitto: 'EGY LBY',
  Congo: 'COG COD CAF CMR GAB GNQ AGO STP',
  'Africa Orientale': 'SDN SDS ETH ERI DJI SOM SOL KEN UGA RWA BDI TZA TCD',
  'Africa del Sud': 'ZAF NAM BWA ZWE MOZ ZMB MWI SWZ LSO',
  Madagascar: 'MDG',
  'Medio Oriente': 'TUR CYP CYN SYR LBN ISR PSX JOR IRQ IRN SAU YEM OMN ARE QAT KWT BHR GEO ARM AZE',
  Afghanistan: 'AFG KAZ UZB TKM TJK KGZ KAB',
  India: 'IND PAK BGD NPL BTN LKA KAS',
  Siam: 'MMR THA LAO KHM VNM MYS SGP',
  Cina: 'CHN TWN HKG MAC KOR PRK',
  Mongolia: 'MNG',
  Giappone: 'JPN',
  Indonesia: 'IDN BRN TLS PHL',
  'Nuova Guinea': 'PNG',
  Venezuela: 'VEN COL GUY SUR ECU TTO',
  Perù: 'PER BOL',
  Brasile: 'BRA',
  Argentina: 'ARG CHL URY PRY FLK',
  'America Centrale': 'MEX GTM BLZ HND SLV NIC CRI PAN CUB HTI DOM JAM BHS PRI'
});
const RUSSIA = di({
  Jacuzia: 'RU-SA',
  Cita: 'RU-IRK RU-BU',
  Kamchatka: 'RU-CHU RU-KAM RU-MAG RU-KHA RU-PRI RU-SAK RU-AMU RU-YEV RU-ZAB',
  Siberia: 'RU-KYA RU-TY RU-KK RU-KEM RU-NVS RU-TOM RU-ALT RU-AL',
  Urali: 'RU-SVE RU-CHE RU-KGN RU-TYU RU-KHM RU-YAN RU-OMS RU-PER RU-BA'
});

// divisione di ogni territorio di Impero romano: la provincia moderna va alla città più vicina
const ROMA = {
  Italia: {
    'Gallia Cisalpina': [
      [9.2, 45.3],
      [11.8, 45.3]
    ],
    Etruria: [
      [11.4, 43.3],
      [12.9, 43.3]
    ],
    Latium: [
      [12.8, 41.8],
      [14.3, 41.4]
    ],
    Apulia: [
      [16.6, 40.8],
      [16.2, 39.3]
    ],
    Sicilia: [[14.1, 37.5]],
    'Sardinia et Corsica': [
      [9, 40.1],
      [9.1, 42.2]
    ]
  },
  Galliae: {
    Lugdunensis: [
      [-1, 48],
      [2.5, 47.6]
    ],
    Aquitania: [[0.3, 45]],
    Narbonensis: [
      [4.2, 43.9],
      [5.8, 44.6]
    ],
    Belgica: [[4, 50]],
    Germania: [[7.6, 49.5]],
    Britannia: [[-1.5, 52.4]]
  },
  Hispaniae: {
    Tarraconensis: [
      [-1, 41.3],
      [-4, 42.3],
      [-7.6, 42.8]
    ],
    Baetica: [[-4.8, 37.6]],
    Lusitania: [[-7.6, 39.6]]
  },
  Danubius: {
    'Raetia et Noricum': [
      [10.5, 47.5],
      [14, 47.6]
    ],
    Pannonia: [[17.6, 46.6]],
    Dalmatia: [
      [17, 44],
      [19.4, 42.8]
    ],
    Dacia: [[23.8, 46]],
    Moesia: [
      [21.6, 43.8],
      [26.5, 43.6]
    ]
  },
  Graecia: {
    Thracia: [[26, 41.9]],
    Macedonia: [
      [21.9, 40.9],
      [20, 41.2]
    ],
    Achaia: [[22.3, 38.4]],
    Creta: [[24.9, 35.2]]
  },
  Asia: {
    Asia: [[28.3, 38.5]],
    'Bithynia et Pontus': [
      [30.8, 40.6],
      [35.4, 41]
    ],
    Galatia: [[32.4, 39]],
    Cilicia: [[34, 36.9]],
    Cappadocia: [[37, 39.2]],
    Armenia: [[41.5, 39.6]]
  },
  Oriens: {
    Syria: [[37, 35.6]],
    Mesopotamia: [
      [41, 36.2],
      [43.6, 33.8]
    ],
    Iudaea: [[35.1, 32]],
    Arabia: [[36.2, 30.6]],
    Aegyptus: [
      [31, 30],
      [31.6, 26.6]
    ]
  },
  Africa: {
    Cyrenaica: [[22, 32.2]],
    Tripolitania: [[13.5, 32.4]],
    'Africa Proconsularis': [[9.6, 35.6]],
    Numidia: [[6, 35.8]],
    'Mauretania Caesariensis': [[1.4, 35.6]],
    'Mauretania Tingitana': [[-5.6, 34.4]]
  }
};
const PAESI_ROMA = new Set(
  elenco(
    'ITA SMR VAT FRA ESP PRT AND MCO BEL LUX NLD DEU CHE LIE AUT SVN HRV BIH HUN SRB MNE KOS ALB MKD GRC BGR ROU TUR SYR LBN ISR PSX JOR EGY LBY TUN DZA MAR GBR CYP CYN IRQ ARM SVK'
  )
);
const semiRoma = Object.values(ROMA).flatMap(z =>
  Object.entries(z).flatMap(([t, l]) => l.map(c => [t, ...c]))
);

const STATI = {
  Pacifico: { Washington: 'WA', Oregon: 'OR', California: 'CA', Nevada: 'NV' },
  Montagne: { Idaho: 'ID', Montana: 'MT', Wyoming: 'WY', Utah: 'UT', Colorado: 'CO' },
  'Sud-Ovest': { Arizona: 'AZ', 'New Mexico': 'NM', Texas: 'TX', Oklahoma: 'OK' },
  'Grandi Pianure': {
    'North Dakota': 'ND',
    'South Dakota': 'SD',
    Nebraska: 'NE',
    Kansas: 'KS',
    Minnesota: 'MN',
    Iowa: 'IA',
    Missouri: 'MO'
  },
  'Grandi Laghi': { Wisconsin: 'WI', Illinois: 'IL', Michigan: 'MI', Indiana: 'IN', Ohio: 'OH' },
  Sud: { Arkansas: 'AR', Louisiana: 'LA', Mississippi: 'MS', Alabama: 'AL', Tennessee: 'TN', Kentucky: 'KY' },
  'Sud-Est': {
    Florida: 'FL',
    Georgia: 'GA',
    'South Carolina': 'SC',
    'North Carolina': 'NC',
    Virginia: 'VA',
    'West Virginia': 'WV'
  },
  'Nord-Est': {
    Pennsylvania: 'PA',
    Maryland: 'MD DE DC',
    'New Jersey': 'NJ',
    'New York': 'NY',
    Connecticut: 'CT RI',
    Massachusetts: 'MA',
    Vermont: 'VT NH',
    Maine: 'ME'
  }
};
const statoDi = di(Object.assign({}, ...Object.values(STATI)));

export const MONDO = [
  {
    id: 'mondo',
    nome: 'Mondo',
    gruppo: 'Mondo',
    // proiezione larga con l'Europa un po' più alta; ruotata, così la Kamchatka non si taglia
    proiezione: 'miller',
    ruota: -11,
    riquadro: [-180, -57, 180, 84],
    // isole piccole via (punti della mappa)
    isole: 14,
    lato: 1900,
    giro: [['Alaska', 'Kamchatka']],
    // via le isole a cavallo del bordo della mappa (169° ovest) e le Aleutine dall'altra parte
    via: (a3, q) =>
      (a3 === 'USA' && q[0].some(v => v[0] < -168.6 || v[0] > 100)) ||
      (q[0].some(v => v[0] < -169) && q[0].some(v => v[0] >= -169 && v[0] < -160)),
    zone: {
      'Nord America': [
        'Alaska',
        'Territori del Nord Ovest',
        'Groenlandia',
        'Alberta',
        'Ontario',
        'Quebec',
        'Stati Uniti Occidentali',
        'Stati Uniti Orientali',
        'America Centrale'
      ],
      'Sud America': ['Venezuela', 'Perù', 'Brasile', 'Argentina'],
      Europa: [
        'Islanda',
        'Gran Bretagna',
        'Scandinavia',
        'Europa Settentrionale',
        'Europa Occidentale',
        'Europa Meridionale',
        'Ucraina'
      ],
      Africa: ['Africa del Nord', 'Egitto', 'Congo', 'Africa Orientale', 'Africa del Sud', 'Madagascar'],
      Asia: [
        'Urali',
        'Siberia',
        'Jacuzia',
        'Cita',
        'Kamchatka',
        'Giappone',
        'Mongolia',
        'Cina',
        'Afghanistan',
        'Medio Oriente',
        'India',
        'Siam'
      ],
      Oceania: ['Indonesia', 'Nuova Guinea', 'Australia Occidentale', 'Australia Orientale']
    },
    bonus: { 'Nord America': 5, 'Sud America': 2, Europa: 5, Africa: 3, Asia: 7, Oceania: 2 },
    di({ a3, iso, x, y }) {
      if (a3 === 'RUS') return iso === 'RU-KGD' ? 'Ucraina' : RUSSIA.get(iso) || 'Ucraina';
      if (a3 === 'USA')
        return iso === 'US-AK'
          ? 'Alaska'
          : iso === 'US-HI'
            ? null
            : x < -97
              ? 'Stati Uniti Occidentali'
              : 'Stati Uniti Orientali';
      if (a3 === 'CAN')
        return ['CA-YT', 'CA-NT', 'CA-NU'].includes(iso)
          ? 'Territori del Nord Ovest'
          : ['CA-BC', 'CA-AB'].includes(iso)
            ? 'Alberta'
            : ['CA-SK', 'CA-MB', 'CA-ON'].includes(iso)
              ? 'Ontario'
              : 'Quebec';
      if (a3 === 'AUS')
        return iso === 'AU-WA' || iso === 'AU-NT' || iso === 'AU-SA'
          ? 'Australia Occidentale'
          : 'Australia Orientale';
      if (a3 === 'NZL') return 'Australia Orientale';
      if (a3 === 'IDN' && x > 130) return 'Nuova Guinea';
      if (a3 === 'FRA' && (x < -20 || y < 30)) return x < -50 && y > 2 && y < 6 ? 'Venezuela' : null;
      if (a3 === 'ESP' && y < 30) return null;
      if (a3 === 'NOR' && y > 74) return 'Scandinavia';
      return MONDO_PAESI.get(a3) || null;
    },
    mare: [
      ['Alaska', 'Kamchatka'],
      ['Groenlandia', 'Territori del Nord Ovest'],
      ['Groenlandia', 'Ontario'],
      ['Groenlandia', 'Quebec'],
      ['Groenlandia', 'Islanda'],
      ['Islanda', 'Gran Bretagna'],
      ['Islanda', 'Scandinavia'],
      ['Gran Bretagna', 'Scandinavia'],
      ['Gran Bretagna', 'Europa Settentrionale'],
      ['Gran Bretagna', 'Europa Occidentale'],
      ['Scandinavia', 'Europa Settentrionale'],
      ['Europa Occidentale', 'Africa del Nord'],
      ['Europa Meridionale', 'Africa del Nord'],
      ['Europa Meridionale', 'Egitto'],
      ['Africa Orientale', 'Medio Oriente'],
      ['Africa Orientale', 'Madagascar'],
      ['Africa del Sud', 'Madagascar'],
      ['Brasile', 'Africa del Nord'],
      ['Giappone', 'Kamchatka'],
      ['Giappone', 'Cina'],
      ['Siam', 'Indonesia'],
      ['Indonesia', 'Australia Occidentale'],
      ['Nuova Guinea', 'Australia Orientale'],
      ['Nuova Guinea', 'Australia Occidentale']
    ]
  },
  {
    id: 'europa',
    nome: 'Europa',
    gruppo: 'Mondo',
    proiezione: 'conica',
    centro: [13, 50],
    riquadro: [-24.5, 34.5, 47, 71.3],
    isole: 16,
    zone: {
      'Isole del Nord': ['Islanda', 'Irlanda', 'Scozia', 'Inghilterra'],
      Scandinavia: ['Norvegia', 'Svezia', 'Finlandia', 'Danimarca'],
      Iberia: ['Portogallo', 'Castiglia', 'Andalusia', 'Catalogna'],
      Francia: ['Normandia', 'Parigi', 'Aquitania', 'Provenza', 'Benelux'],
      'Europa Centrale': ['Renania', 'Prussia', 'Baviera', 'Svizzera', 'Austria', 'Boemia'],
      Italia: ['Italia del Nord', 'Italia del Centro', 'Italia del Sud', 'Sicilia', 'Sardegna'],
      Balcani: ['Croazia', 'Ungheria', 'Serbia', 'Romania', 'Bulgaria', 'Grecia'],
      Oriente: ['Polonia', 'Baltico', 'Bielorussia', 'Galizia', 'Ucraina', 'Crimea'],
      Russia: ['San Pietroburgo', 'Arcangelo', 'Mosca', 'Volga', 'Caucaso'],
      Turchia: ['Costantinopoli', 'Anatolia', 'Cappadocia']
    },
    di({ a3, iso, x, y }) {
      if (x < -25 || y < 34 || (a3 === 'NOR' && (y > 72 || x < 0))) return null;
      if (a3 === 'RUS') {
        if (iso === 'RU-KGD') return 'Baltico';
        if (x > 47 && y > 55) return null;
        if (y > 60.5) return 'Arcangelo';
        if (x > 50) return null;
        if (y < 47.6) return 'Caucaso';
        if (y > 56.8 && x < 36.5) return 'San Pietroburgo';
        if (iso === 'RU-VLG' || iso === 'RU-KOS') return 'Arcangelo';
        return x > 41 || (y < 50.5 && x > 39) ? 'Volga' : 'Mosca';
      }
      if (a3 === 'GBR') return y > 55.2 ? 'Scozia' : x < -5.4 && y > 54 ? 'Irlanda' : 'Inghilterra';
      if (a3 === 'ESP')
        return y < 36 ? null : y < 39.3 && x < 0 ? 'Andalusia' : x > -1.7 ? 'Catalogna' : 'Castiglia';
      if (a3 === 'PRT') return x < -12 ? null : 'Portogallo';
      if (a3 === 'FRA')
        return y < 43 && x > 8
          ? 'Sardegna'
          : y > 47.2
            ? x < 1.2
              ? 'Normandia'
              : 'Parigi'
            : x < 2.7
              ? 'Aquitania'
              : 'Provenza';
      if (a3 === 'DEU')
        return y < 50 && x > 7.8 && !['DE-RP', 'DE-HE', 'DE-SL'].includes(iso)
          ? 'Baviera'
          : x > 10.8
            ? 'Prussia'
            : 'Renania';
      if (a3 === 'ITA' || a3 === 'SMR' || a3 === 'VAT') {
        if (x < 10 && y < 41.5) return 'Sardegna';
        if (y < 38.3 && x < 15.7) return 'Sicilia';
        return y > 44 ? 'Italia del Nord' : y > 41.4 && x < 14.4 ? 'Italia del Centro' : 'Italia del Sud';
      }
      if (a3 === 'UKR')
        return iso === 'UA-43' || iso === 'UA-40'
          ? 'Crimea'
          : x < 28.7
            ? 'Galizia'
            : y < 47.9
              ? 'Crimea'
              : 'Ucraina';
      if (a3 === 'TUR')
        return x < 29.9 || iso === 'TR-41' ? 'Costantinopoli' : x < 35.5 ? 'Anatolia' : 'Cappadocia';
      return EUROPA.get(a3) || null;
    },
    mare: [
      ['Islanda', 'Scozia'],
      ['Islanda', 'Norvegia'],
      ['Irlanda', 'Scozia'],
      ['Irlanda', 'Inghilterra'],
      ['Scozia', 'Norvegia'],
      ['Inghilterra', 'Normandia'],
      ['Inghilterra', 'Benelux'],
      ['Danimarca', 'Svezia'],
      ['Danimarca', 'Norvegia'],
      ['Svezia', 'Baltico'],
      ['Finlandia', 'Baltico'],
      ['Italia del Sud', 'Sicilia'],
      ['Sardegna', 'Italia del Centro'],
      ['Sardegna', 'Sicilia'],
      ['Sardegna', 'Catalogna'],
      ['Sardegna', 'Provenza'],
      ['Italia del Sud', 'Grecia'],
      ['Italia del Centro', 'Croazia'],
      ['Grecia', 'Costantinopoli'],
      ['Crimea', 'Anatolia'],
      ['Crimea', 'Caucaso'],
      ['Svezia', 'Prussia']
    ]
  },
  {
    id: 'impero',
    nome: 'Impero romano',
    gruppo: 'Mondo',
    proiezione: 'conica',
    centro: [18, 40],
    riquadro: [-10.5, 25.5, 46, 56],
    isole: 16,
    zone: Object.fromEntries(Object.entries(ROMA).map(([z, t]) => [z, Object.keys(t)])),
    di({ a3, iso, x, y }) {
      if (!PAESI_ROMA.has(a3) || x < -11 || y < 22.5) return null;
      if (a3 === 'GBR') return y > 55.1 || (x < -5.4 && y > 54) ? null : 'Britannia';
      if (a3 === 'DEU' && (y > 51.6 || (x > 9.7 && y > 50))) return null;
      if (a3 === 'NLD' && y > 52.2) return null;
      if (a3 === 'SVK' || (a3 === 'HUN' && x > 19.3)) return null;
      if (a3 === 'DZA' && y < 34.2) return null;
      if (a3 === 'MAR' && y < 32) return null;
      if (a3 === 'LBY' && y < 29.6) return null;
      if (a3 === 'TUN' && y < 32.4) return 'Tripolitania';
      if (a3 === 'IRQ' && y < 32) return null;
      if (a3 === 'EGY') return iso === 'EG-JS' || iso === 'EG-SIN' ? 'Arabia' : 'Aegyptus';
      if (a3 === 'GRC' && y < 35.8 && x < 27) return 'Creta';
      if (a3 === 'CYP' || a3 === 'CYN') return 'Cilicia';
      if (a3 === 'ITA' && x < 10 && y < 41.5) return 'Sardinia et Corsica';
      if (a3 === 'FRA' && x > 8 && y < 43) return 'Sardinia et Corsica';
      if (a3 === 'ITA' && y < 38.3 && x < 15.7) return 'Sicilia';
      let meglio = null,
        d = Infinity;
      const k = Math.cos((y * Math.PI) / 180);
      for (const [t, sx, sy] of semiRoma) {
        if (['Britannia', 'Creta', 'Sicilia', 'Sardinia et Corsica'].includes(t)) continue;
        const q = ((sx - x) * k) ** 2 + (sy - y) ** 2;
        if (q < d) {
          d = q;
          meglio = t;
        }
      }
      return meglio;
    },
    mare: [
      ['Britannia', 'Belgica'],
      ['Britannia', 'Lugdunensis'],
      ['Sicilia', 'Apulia'],
      ['Sicilia', 'Africa Proconsularis'],
      ['Sardinia et Corsica', 'Etruria'],
      ['Sardinia et Corsica', 'Latium'],
      ['Sardinia et Corsica', 'Numidia'],
      ['Baetica', 'Mauretania Tingitana'],
      ['Tarraconensis', 'Mauretania Caesariensis'],
      ['Apulia', 'Achaia'],
      ['Apulia', 'Dalmatia'],
      ['Creta', 'Achaia'],
      ['Creta', 'Cyrenaica'],
      ['Creta', 'Asia'],
      ['Achaia', 'Asia'],
      ['Thracia', 'Asia'],
      ['Thracia', 'Bithynia et Pontus'],
      ['Cilicia', 'Aegyptus'],
      ['Tripolitania', 'Sicilia'],
      ['Tripolitania', 'Cyrenaica']
    ]
  },
  {
    id: 'stati-uniti',
    nome: 'Stati Uniti',
    gruppo: 'Mondo',
    proiezione: 'usa',
    riquadro: [-125, 24, -66.5, 49.6],
    isole: 20,
    zone: Object.fromEntries(Object.entries(STATI).map(([z, t]) => [z, Object.keys(t)])),
    di: ({ a3, iso }) => (a3 === 'USA' ? statoDi.get(iso.slice(3)) || null : null),
    mare: [
      ['Michigan', 'Wisconsin'],
      ['Michigan', 'Illinois'],
      ['Louisiana', 'Florida']
    ]
  }
];
const EUROPA = di({
  Islanda: 'ISL',
  Irlanda: 'IRL',
  Inghilterra: 'IMN',
  Norvegia: 'NOR',
  Svezia: 'SWE ALD',
  Finlandia: 'FIN',
  Danimarca: 'DNK',
  Catalogna: 'AND',
  Provenza: 'MCO',
  Benelux: 'BEL NLD LUX',
  Svizzera: 'CHE LIE',
  Austria: 'AUT',
  Boemia: 'CZE SVK',
  Polonia: 'POL',
  Baltico: 'EST LVA LTU',
  Bielorussia: 'BLR',
  Croazia: 'HRV SVN BIH',
  Ungheria: 'HUN',
  Serbia: 'SRB MNE KOS ALB MKD',
  Romania: 'ROU MDA',
  Bulgaria: 'BGR',
  Grecia: 'GRC',
  Caucaso: 'GEO',
  Sicilia: 'MLT'
});
