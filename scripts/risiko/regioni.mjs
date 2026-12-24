// Mappe di Risiko (docs/risiko.md): le 20 regioni italiane e l'Italia intera, scritte a parole.
// Una regione: zona → città che danno il nome ai territori («Nome=Comune» se il nome sulla mappa è diverso dal
// comune). scripts/risiko/mappe.mjs dà ogni comune alla città più vicina della stessa provincia.
export const REGIONI = [
  {
    id: 'piemonte',
    nome: 'Piemonte',
    cod: 1,
    zone: {
      Torinese: 'Torino, Pinerolo, Val di Susa=Susa, Lanzo=Lanzo Torinese, Chieri',
      Canavese: 'Ivrea, Chivasso, Ciriè, Gran Paradiso=Locana',
      Cuneese: 'Cuneo, Saluzzo, Mondovì, Savigliano, Ceva',
      'Langhe e Astigiano': 'Alba, Bra, Asti, Nizza=Nizza Monferrato',
      Alessandrino: 'Alessandria, Casale=Casale Monferrato, Tortona, Acqui=Acqui Terme, Novi=Novi Ligure',
      'Biella e Vercelli': 'Biella, Cossato, Vercelli, Valsesia=Varallo',
      'Novara e Ossola': 'Novara, Borgomanero, Verbania, Domodossola'
    }
  },
  {
    id: 'valle-aosta',
    nome: 'Valle d’Aosta',
    cod: 2,
    zone: {
      'Monte Bianco': 'Courmayeur, La Thuile, Valgrisenche',
      'Gran Paradiso': 'Cogne, Valsavarenche, Rhêmes=Rhêmes-Notre-Dame',
      'Gran San Bernardo': 'San Bernardo=Saint-Rhémy-en-Bosses, Valpelline, Bionaz',
      'Valle centrale': 'Aosta, Nus, Fénis, Saint-Vincent',
      'Cervino e Rosa': 'Cervino=Valtournenche, Ayas, Gressoney=Gressoney-Saint-Jean',
      'Bassa Valle': 'Verrès, Champorcher, Pont-Saint-Martin'
    }
  },
  {
    id: 'lombardia',
    nome: 'Lombardia',
    cod: 3,
    zone: {
      'Varese e Como': 'Varese, Luino, Busto Arsizio, Como, Cantù, Menaggio',
      Valtellina: 'Sondrio, Chiavenna, Morbegno, Tirano, Bormio',
      'Lecco e Brianza': 'Lecco, Valsassina=Casargo, Merate, Monza, Desio',
      Milanese: 'Milano, Legnano, Abbiategrasso, Melegnano',
      Bergamasca: 'Bergamo, Treviglio, Clusone, San Pellegrino=San Pellegrino Terme',
      Bresciano: 'Brescia, Chiari, Desenzano=Desenzano del Garda, Salò, Val Camonica=Breno, Manerbio',
      'Pavia e Lodi': 'Pavia, Vigevano, Voghera, Lodi, Codogno',
      'Cremona e Mantova':
        'Cremona, Crema, Casalmaggiore, Mantova, Castiglione=Castiglione delle Stiviere, Suzzara, Ostiglia'
    }
  },
  {
    id: 'trentino',
    nome: 'Trentino-Alto Adige',
    cod: 4,
    zone: {
      'Trento e Valsugana': 'Trento, Borgo Valsugana, Pergine=Pergine Valsugana, Rovereto',
      'Fiemme e Fassa': 'Cavalese, Val di Fassa=Canazei, Primiero=Primiero San Martino di Castrozza',
      'Trentino occidentale': 'Riva del Garda, Tione=Tione di Trento, Cles, Val di Sole=Malè',
      'Bolzano e Merano': 'Bolzano, Merano, Egna, Val Sarentino=Sarentino',
      'Val Venosta': 'Silandro, Malles=Malles Venosta, Stelvio',
      'Isarco e Pusteria': 'Bressanone, Vipiteno, Brunico, San Candido, Val Gardena=Ortisei, Campo Tures'
    }
  },
  {
    id: 'veneto',
    nome: 'Veneto',
    cod: 5,
    zone: {
      Veronese: 'Verona, Legnago, Villafranca=Villafranca di Verona, San Bonifacio, Garda=Caprino Veronese',
      Vicentino: 'Vicenza, Bassano=Bassano del Grappa, Schio, Asiago, Lonigo',
      Bellunese: 'Belluno, Feltre, Cortina=Cortina d’Ampezzo, Agordo, Cadore=Auronzo di Cadore',
      Trevigiano: 'Treviso, Conegliano, Castelfranco=Castelfranco Veneto, Oderzo, Montebelluna',
      Veneziano: 'Venezia, Chioggia, San Donà=San Donà di Piave, Portogruaro, Mirano',
      Padovano: 'Padova, Cittadella, Este, Piove di Sacco',
      Polesine: 'Rovigo, Adria, Badia=Badia Polesine, Delta del Po=Porto Tolle'
    }
  },
  {
    id: 'friuli',
    nome: 'Friuli-Venezia Giulia',
    cod: 6,
    mare: [['Grado', 'Trieste']],
    zone: {
      Carnia: 'Tolmezzo, Sappada=Forni Avoltri, Ampezzo, Paluzza',
      'Canal del Ferro': 'Tarvisio, Pontebba, Gemona=Gemona del Friuli',
      Udinese: 'Udine, Cividale=Cividale del Friuli, San Daniele=San Daniele del Friuli, Codroipo',
      'Bassa friulana': 'Palmanova, Latisana, Cervignano=Cervignano del Friuli',
      Pordenonese:
        'Pordenone, Sacile, Maniago, Spilimbergo, San Vito=San Vito al Tagliamento, Valcellina=Claut',
      'Isonzo e Trieste': 'Gorizia, Monfalcone, Grado, Duino=Duino Aurisina, Trieste'
    }
  },
  {
    id: 'liguria',
    nome: 'Liguria',
    cod: 7,
    zone: {
      Imperiese: 'Imperia, Sanremo, Ventimiglia, Pieve di Teco, Triora',
      Savonese: 'Savona, Albenga, Finale=Finale Ligure, Cairo=Cairo Montenotte, Varazze',
      Genovese: 'Genova, Busalla, Voltri=Mele, Val Trebbia=Montebruno, Recco',
      Tigullio: 'Rapallo, Chiavari, Sestri Levante, Val d’Aveto=Santo Stefano d’Aveto',
      Spezzino: 'La Spezia, Sarzana, Cinque Terre=Monterosso al Mare, Varese Ligure, Brugnato'
    }
  },
  {
    id: 'emilia',
    nome: 'Emilia-Romagna',
    cod: 8,
    zone: {
      'Piacenza e Parma':
        'Piacenza, Bobbio, Fiorenzuola=Fiorenzuola d’Arda, Parma, Fidenza, Val di Taro=Borgo Val di Taro, Langhirano',
      Reggiano: 'Reggio=Reggio nell’Emilia, Guastalla, Castelnovo=Castelnovo ne’ Monti',
      Modenese: 'Modena, Carpi, Mirandola, Sassuolo, Pavullo=Pavullo nel Frignano',
      Bolognese: 'Bologna, Imola, Persiceto=San Giovanni in Persiceto, Porretta=Alto Reno Terme, Budrio',
      Ferrarese: 'Ferrara, Cento, Comacchio, Argenta, Copparo',
      Romagna: 'Ravenna, Faenza, Lugo, Forlì, Cesena, Bagno di Romagna, Rimini, Montefeltro=Novafeltria'
    }
  },
  {
    id: 'toscana',
    nome: 'Toscana',
    cod: 9,
    zone: {
      'Lunigiana e Lucchesia': 'Pontremoli, Massa, Garfagnana=Castelnuovo di Garfagnana, Viareggio, Lucca',
      'Pistoia e Prato': 'Pistoia, Montecatini=Montecatini Terme, Prato',
      Fiorentino:
        'Firenze, Mugello=Borgo San Lorenzo, Empoli, Valdarno=Figline e Incisa Valdarno, Firenzuola',
      'Pisa e Livorno': 'Pisa, Pontedera, Volterra, Livorno, Cecina, Piombino, Elba=Portoferraio',
      Senese: 'Siena, Poggibonsi, Montalcino, Montepulciano',
      Aretino: 'Arezzo, Montevarchi, Cortona, Casentino=Bibbiena, Sansepolcro',
      Maremma: 'Grosseto, Follonica, Argentario=Orbetello, Amiata=Arcidosso, Pitigliano'
    }
  },
  {
    id: 'umbria',
    nome: 'Umbria',
    cod: 10,
    zone: {
      'Alta Umbria': 'Città di Castello, Umbertide, Gubbio, Gualdo Tadino',
      'Perugia e Trasimeno': 'Perugia, Trasimeno=Castiglione del Lago, Città della Pieve, Marsciano',
      'Valle Umbra': 'Assisi, Foligno, Spoleto, Todi',
      Valnerina: 'Norcia, Cascia, Sellano',
      Ternano: 'Terni, Narni, Amelia, Orvieto'
    }
  },
  {
    id: 'marche',
    nome: 'Marche',
    cod: 11,
    zone: {
      Pesarese: 'Pesaro, Fano, Urbino, Cagli, Montefeltro=Macerata Feltria',
      Anconetano: 'Ancona, Senigallia, Jesi, Fabriano, Osimo',
      Maceratese:
        'Macerata, Civitanova=Civitanova Marche, San Severino=San Severino Marche, Camerino, Tolentino, Visso',
      'Fermo e Ascoli':
        'Fermo, Amandola, Montegiorgio, Ascoli=Ascoli Piceno, San Benedetto=San Benedetto del Tronto, Offida'
    }
  },
  {
    id: 'lazio',
    nome: 'Lazio',
    cod: 12,
    zone: {
      Tuscia: 'Viterbo, Tarquinia, Civita Castellana, Acquapendente, Sutri',
      Sabina: 'Rieti, Poggio Mirteto, Amatrice, Cicolano=Borgorose',
      Roma: 'Roma, Civitavecchia, Bracciano, Monterotondo, Fiumicino',
      'Castelli e Aniene': 'Tivoli, Subiaco, Velletri, Palestrina, Anzio',
      'Agro Pontino': 'Latina, Aprilia, Terracina, Formia, Ponza',
      Ciociaria: 'Frosinone, Anagni, Sora, Cassino'
    }
  },
  {
    id: 'abruzzo',
    nome: 'Abruzzo',
    cod: 13,
    zone: {
      Aquilano: 'L’Aquila, Montereale, Castel del Monte',
      Marsica: 'Avezzano, Carsoli, Pescasseroli, Sulmona, Castel di Sangro',
      Teramano: 'Teramo, Giulianova, Atri, Gran Sasso=Isola del Gran Sasso d’Italia',
      Pescarese: 'Pescara, Penne, Popoli',
      Chietino: 'Chieti, Ortona, Lanciano, Vasto, Maiella=Torricella Peligna'
    }
  },
  {
    id: 'molise',
    nome: 'Molise',
    cod: 14,
    zone: {
      'Basso Molise': 'Termoli, Larino, Montenero=Montenero di Bisaccia, Santa Croce=Santa Croce di Magliano',
      Campobasso: 'Campobasso, Riccia, Bojano, Trivento, Sant’Elia=Sant’Elia a Pianisi, Casacalenda',
      Isernia: 'Isernia, Venafro, Agnone, Frosolone, Mainarde=Castel San Vincenzo, Carovilli'
    }
  },
  {
    id: 'campania',
    nome: 'Campania',
    cod: 15,
    zone: {
      'Golfo di Napoli': 'Napoli, Campi Flegrei=Pozzuoli, Nola, Vesuvio=Torre del Greco, Sorrento, Ischia',
      Casertano: 'Caserta, Aversa, Capua, Sessa Aurunca, Matese=Piedimonte Matese, Mondragone',
      Sannio: 'Benevento, Telese=Telese Terme, Fortore=San Bartolomeo in Galdo',
      Irpinia: 'Avellino, Ariano=Ariano Irpino, Sant’Angelo=Sant’Angelo dei Lombardi',
      Salernitano: 'Salerno, Amalfi, Nocera=Nocera Inferiore, Battipaglia, Alburni=Sicignano degli Alburni',
      Cilento: 'Agropoli, Vallo=Vallo della Lucania, Vallo di Diano=Sala Consilina, Sapri'
    }
  },
  {
    id: 'puglia',
    nome: 'Puglia',
    cod: 16,
    zone: {
      Capitanata: 'Foggia, San Severo, Lucera, Cerignola, Subappennino=Bovino',
      Gargano: 'Manfredonia, Vieste, Rodi=Rodi Garganico, San Giovanni Rotondo',
      'Terra di Bari':
        'Barletta, Andria, Minervino=Minervino Murge, Molfetta, Bari, Altamura, Gioia=Gioia del Colle, Monopoli',
      Tarantino: 'Taranto, Martina Franca, Manduria, Ginosa',
      Brindisino: 'Brindisi, Ostuni, Francavilla=Francavilla Fontana',
      Salento: 'Lecce, Nardò, Gallipoli, Maglie, Otranto, Leuca=Castrignano del Capo'
    }
  },
  {
    id: 'basilicata',
    nome: 'Basilicata',
    cod: 17,
    zone: {
      Vulture: 'Melfi, Venosa, Acerenza, Muro Lucano',
      Potentino: 'Potenza, Avigliano, Laurenzana',
      'Val d’Agri': 'Marsico Nuovo, Viggiano, Sant’Arcangelo',
      Pollino: 'Lagonegro, Maratea, Senise, Rotonda',
      Materano: 'Matera, Irsina, Tricarico, Stigliano, Pisticci, Policoro'
    }
  },
  {
    id: 'calabria',
    nome: 'Calabria',
    cod: 18,
    zone: {
      Pollino: 'Castrovillari, Praia a Mare, Trebisacce',
      Cosentino: 'Cosenza, Paola, Amantea, Acri, Rossano, San Giovanni in Fiore',
      Crotonese: 'Crotone, Cirò Marina, Petilia=Petilia Policastro',
      Catanzarese: 'Catanzaro, Lamezia=Lamezia Terme, Soverato, Sersale',
      Vibonese: 'Vibo=Vibo Valentia, Tropea, Serra San Bruno',
      Reggino: 'Reggio=Reggio di Calabria, Palmi, Polistena, Locri, Aspromonte=Bova'
    }
  },
  {
    id: 'sicilia',
    nome: 'Sicilia',
    cod: 19,
    // isole lontane avvicinate (gradi est, gradi nord), se no la mappa sarebbe quasi tutta mare
    sposta: { Pantelleria: [0.05, 0.42], 'Lampedusa e Linosa': [0.35, 1.25], Ustica: [0, -0.18] },
    zone: {
      Trapanese: 'Trapani, Marsala, Castelvetrano, Alcamo, Pantelleria',
      Palermitano:
        'Palermo, Partinico, Corleone, Bagheria, Termini=Termini Imerese, Cefalù, Madonie=Petralia Sottana',
      Messinese: 'Messina, Milazzo, Patti, Nebrodi=Sant’Agata di Militello, Taormina, Eolie=Lipari',
      Agrigentino: 'Agrigento, Sciacca, Canicattì, Licata, Bivona, Lampedusa=Lampedusa e Linosa',
      'Centro Sicilia': 'Caltanissetta, Gela, Mussomeli, Enna, Nicosia, Piazza Armerina',
      Catanese: 'Catania, Acireale, Etna=Bronte, Paternò, Caltagirone',
      'Val di Noto': 'Ragusa, Vittoria, Modica, Siracusa, Augusta, Noto'
    }
  },
  {
    id: 'sardegna',
    nome: 'Sardegna',
    cod: 20,
    mare: [['Sant’Antioco', 'Teulada']],
    zone: {
      Logudoro: 'Sassari, Alghero, Ozieri, Castelsardo, Bonorva',
      Gallura: 'Olbia, Tempio=Tempio Pausania, La Maddalena, Budoni=San Teodoro',
      Barbagia: 'Nuoro, Siniscola, Macomer, Dorgali, Sorgono',
      Ogliastra: 'Tortolì, Lanusei, Jerzu',
      Oristanese: 'Oristano, Bosa, Ghilarza, Ales',
      Campidano: 'Cagliari, Sanluri, Villacidro, Sarrabus=Muravera, Isili, Senorbì',
      Sulcis: 'Iglesias, Carbonia, Sant’Antioco, Teulada'
    }
  }
];

// Italia: territori = province unite (sigle)
export const ITALIA = {
  id: 'italia',
  nome: 'Italia',
  mare: [
    ['Cagliari', 'Palermo'],
    ['Salento', 'Cosenza']
  ],
  zone: {
    'Piemonte e Liguria': {
      'Alto Piemonte': 'AO BI VC VB NO',
      Torino: 'TO',
      Cuneo: 'CN',
      Monferrato: 'AT AL',
      'Riviera di Ponente': 'IM SV',
      'Riviera di Levante': 'GE SP'
    },
    Lombardia: {
      Insubria: 'VA CO LC',
      Valtellina: 'SO',
      Milano: 'MI MB LO PV',
      Bergamo: 'BG',
      Brescia: 'BS',
      'Bassa Lombarda': 'CR MN'
    },
    'Nord-Est': {
      'Alto Adige': 'BZ',
      Trentino: 'TN',
      Verona: 'VR VI',
      Venezia: 'VE PD RO',
      Dolomiti: 'BL TV',
      Friuli: 'UD PN GO TS'
    },
    'Emilia-Romagna': { Emilia: 'PC PR RE', Bologna: 'MO BO', Ferrara: 'FE', Romagna: 'RA FC RN' },
    Toscana: { Versilia: 'MS LU PT', Firenze: 'FI PO', Pisa: 'PI LI', Siena: 'SI AR', Maremma: 'GR' },
    'Umbria e Marche': { Umbria: 'PG TR', 'Marche del Nord': 'PU AN', 'Marche del Sud': 'MC FM AP' },
    'Lazio e Abruzzo': {
      Tuscia: 'VT RI',
      Roma: 'RM',
      'Agro Pontino': 'FR LT',
      'L’Aquila': 'AQ',
      'Costa abruzzese': 'TE PE CH'
    },
    'Campania e Molise': {
      Molise: 'CB IS',
      'Terra di Lavoro': 'CE',
      Napoli: 'NA',
      Irpinia: 'AV BN',
      Cilento: 'SA'
    },
    'Puglia e Basilicata': { Daunia: 'FG BT', Bari: 'BA', Taranto: 'TA BR', Salento: 'LE', Lucania: 'PZ MT' },
    Calabria: { Cosenza: 'CS', Catanzaro: 'CZ KR VV', Reggio: 'RC' },
    Sicilia: {
      Palermo: 'TP PA',
      Agrigento: 'AG CL EN',
      Messina: 'ME',
      Catania: 'CT',
      'Val di Noto': 'SR RG'
    },
    Sardegna: { Sassari: 'SS', Nuoro: 'NU OR', Cagliari: 'CA SU' }
  }
};
// Italia delle province: ogni provincia un territorio, zona = regione (le più piccole a coppie)
export const PROVINCE = {
  id: 'province',
  nome: 'Italia delle province',
  mare: [['Cagliari', 'Trapani']],
  zone: {
    'Piemonte e Aosta': [1, 2],
    Lombardia: [3],
    'Trentino e Friuli': [4, 6],
    Veneto: [5],
    Liguria: [7],
    'Emilia-Romagna': [8],
    Toscana: [9],
    'Umbria e Marche': [10, 11],
    Lazio: [12],
    'Abruzzo e Molise': [13, 14],
    Campania: [15],
    Puglia: [16],
    'Basilicata e Calabria': [17, 18],
    Sicilia: [19],
    Sardegna: [20]
  }
};
