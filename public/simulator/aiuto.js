export function createHelp(kit) {
  const { $, button, esc, money, restoreDrafts } = kit;
  const HELP = {
    wing: [
      'Carico aerodinamico',
      'Da 0 a 100. Più carico: più veloce in curva, più lento sui rettilinei, consumi e usura un po’ più alti. Ogni pista ha un valore ideale (sale con la pioggia): i tecnici nel Box ti danno l’intervallo.'
    ],
    brake: [
      'Ripartizione freno anteriore',
      'Da 45 a 65%. Ogni pista ha un valore ideale: allontanarsene fa perdere tempo e consuma di più le gomme. L’intervallo consigliato è nei consigli dei tecnici.'
    ],
    compound: [
      'Mescola',
      'Soft: la più veloce, dura poco. Medium: equilibrio. Hard: più lenta, dura a lungo. Intermedie: pista umida. Wet: pioggia forte. La gomma sbagliata per il meteo costa molti secondi al giro.'
    ],
    pace: [
      'Ritmo',
      'Conserva: più lento, risparmia benzina e gomme. Normale: via di mezzo. Spingi: più veloce, ma consuma e scalda le gomme di più.'
    ],
    pitLap: [
      'Pit singolo',
      'Il giro in cui la vettura si ferma ai box, usato solo se il piano soste è vuoto. La sosta avviene al passaggio sul traguardo.'
    ],
    wearAt: [
      'Rientro di sicurezza',
      'Se la gomma scende sotto questa percentuale la vettura rientra da sola, anche prima del giro previsto. Più è alta, più sei prudente.'
    ],
    fuel: [
      'Benzina alla partenza',
      'In kg. Più benzina = più peso: più lento e più usura, ma meno soste. Sotto 1,7 giri di autonomia la vettura rientra da sola a fare benzina.'
    ],
    refuel: [
      'Rifornimento al pit',
      'Kg aggiunti al pit singolo. Si rifornisce a 3,5 kg al secondo, insieme al cambio gomme: più benzina = sosta più lunga.'
    ],
    stintLaps: [
      'Giri lanciati',
      'Quanti giri cronometrati fare in questa uscita prima di rientrare ai box. Il giro di uscita non conta.'
    ],
    stopLap: [
      'Giro della sosta',
      '0 = sosta non usata. Se compili almeno una sosta, il piano sostituisce il pit singolo. I giri devono essere in ordine crescente.'
    ],
    stopCompound: ['Gomma della sosta', 'La mescola montata a questa sosta.'],
    stopFuel: ['Benzina della sosta', 'Kg aggiunti a questa sosta (3,5 kg al secondo).']
  };
  const helpKey = name => (HELP[name] ? name : (name || '').replace(/\d+$/, ''));
  function decorateHelp(root) {
    for (const field of root.querySelectorAll('label > input[name], label > select[name]')) {
      const key = helpKey(field.name),
        label = field.parentElement;
      if (!HELP[key] || label.querySelector('.help-btn')) continue;
      label.title = HELP[key][1];
      // Keep the label text and its "?" on one line, above the field.
      const caption = document.createElement('span'),
        help = Object.assign(document.createElement('button'), {
          type: 'button',
          className: 'help-btn',
          textContent: '?',
          title: 'Cos’è ' + HELP[key][0].toLowerCase() + '?'
        });
      help.dataset.action = 'help';
      help.dataset.help = key;
      caption.className = 'help-caption';
      while (label.firstChild && label.firstChild !== field) caption.append(label.firstChild);
      caption.append(help);
      label.insertBefore(caption, field);
    }
  }
  // Forms are rebuilt by render() and by the live session/race updates: decorate whatever appears.
  new MutationObserver(() => decorateHelp($('main'))).observe($('main'), { childList: true, subtree: true });
  // Positions lap by lap as a tiny line chart (1st at the top).
  function positionChart(positions, cars) {
    if (positions.length < 2) return '';
    const w = 220,
      h = 54,
      max = Math.max(cars, ...positions),
      x = i => (i / (positions.length - 1)) * (w - 8) + 4,
      y = p => ((p - 1) / Math.max(1, max - 1)) * (h - 12) + 6;
    const points = positions.map((p, i) => `${x(i).toFixed(1)},${y(p).toFixed(1)}`).join(' ');
    return `<svg class="pos-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Posizione giro per giro: dal ${positions[0]}° al ${positions.at(-1)}°"><line x1="4" x2="${w - 4}" y1="6" y2="6" class="pos-first"/><polyline points="${points}"/><circle cx="${x(positions.length - 1)}" cy="${y(positions.at(-1))}" r="3"/><text x="${w - 4}" y="${h - 1}" text-anchor="end">giro ${positions.length}</text><text x="4" y="${h - 1}">P${positions[0]}</text></svg>`;
  }
  function debriefHtml(d) {
    const cars = kit.data.results?.find(x => x.id === d.race)?.rows.length || 0;
    return `<div class="debrief"><div class="eyebrow">RESOCONTO · ${esc(d.track)}</div><h2>Com’è andata la tua gara</h2>${d.objective ? `<p class="sponsor-goal ${d.objective.met ? 'met' : 'missed'}"><b>Obiettivo sponsor ${d.objective.met ? 'centrato' : 'mancato'}</b> ${esc(d.objective.text)} <span>${d.objective.met ? '+' + money(d.objective.reward) : '0 €'}</span></p>` : ''}${d.cars
      .map(
        c =>
          `<section class="debrief-car"><div class="row"><h3>Vettura ${c.slot + 1} · ${esc(c.name)}</h3><span class="tag">${c.dnf ? 'RITIRATO' : 'P' + c.position} · DAL ${c.grid}°</span></div><p class="debrief-key"><b>Il punto chiave:</b> ${esc(c.key)}</p>${positionChart(c.positions, cars)}<ul>${c.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></section>`
      )
      .join(
        ''
      )}<p class="muted">Stime calcolate con lo stesso modello della gara. Solo tu vedi questo resoconto.</p></div>`;
  }
  function rulesHtml() {
    const section = (title, items) => `<h3>${title}</h3><ul>${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
    return `<div class="rules"><div class="eyebrow">REGOLAMENTO</div><h2>Come funziona Binotto Simulator</h2><p>Sei il Team Principal: non guidi, decidi. Costruisci la scuderia, prepari la strategia e la gara si corre da sola in tempo reale sul server, anche se chiudi l’app.</p>${section(
      'Per partire',
      [
        'Crea la scuderia: ricevi 10 milioni.',
        'Ingaggia 2 piloti, 3 tecnici (motorista, ingegnere aerodinamico, capo meccanico) e compra la power unit.',
        'Iscriviti nella scheda Campionato.',
        'Il calendario si decide insieme: ogni iscritto accetta la stessa proposta, preme Pronto! e poi Si parte!!. Servono almeno due scuderie.',
        'Se siete in pochi, alla pubblicazione del calendario entrano scuderie AI (nome con “AI”) fino a 10 vetture. Non votano, non comprano e lasciano il campionato a fine stagione.'
      ]
    )}${section('Il weekend di gara', [
      'Libere: 30 minuti per GP per provare assetti e consumi, senza costi.',
      'Qualifiche: da 30 a 10 minuti prima della gara. Fai uscire tu i piloti: il miglior giro decide la griglia.',
      'Gara: 13 GP a stagione. Puoi cambiare ritmo, piano e chiamare il pit dal muretto. Se sei offline la vettura segue il piano, al 95% della velocità.'
    ])}${section('Strategia', [
      'Ogni parametro ha un pulsante <b>?</b> che spiega cosa cambia.',
      'Gomme e benzina si consumano: decidi quante soste fare (fino a 3) e con quale mescola.',
      'I consigli dei tecnici nel Box diventano più precisi con tecnici bravi e con più giri fatti in libere.'
    ])}${section('Soldi, punti e livelli', [
      'Stipendi addebitati a ogni GP. Sponsor: 350.000 € a gara più 6.000 € per punto.',
      'Obiettivo sponsor: a ogni GP la tua scuderia ha un obiettivo (es. una vettura nei primi 4, gestire le gomme, battere un rivale). Se lo centri ricevi 400.000 €. Lo vedi nel Paddock e nel Box prima della gara.',
      'Punti: 25-18-15-12-10-8-6-4-2-1. A fine stagione premi in denaro per piloti e scuderie.',
      'Ogni GP dà esperienza: i livelli sbloccano contratti migliori nel mercato, che si rinnova ogni giorno.'
    ])}${section('Imprevisti', [
      'In ogni GP ogni vettura ha il 2% di probabilità di danno aerodinamico, 2% di foratura e 2% di incidente (ritiro).',
      'Senza benzina la vettura si ferma: tieni d’occhio l’autonomia.'
    ])}</div>`;
  }
  function openDialog(html) {
    $('modal').innerHTML = button('close', '×', '', 'close') + html;
    $('modal').showModal();
    restoreDrafts();
  }
  function getStrategy(form) {
    const fd = new FormData(form),
      s = {};
    for (const k of ['wing', 'brake', 'pitLap', 'wearAt', 'fuel', 'refuel']) s[k] = Number(fd.get(k));
    s.compound = fd.get('compound');
    s.pace = fd.get('pace');
    s.stops = [0, 1, 2]
      .map(i => ({
        lap: Number(fd.get('stopLap' + i) || 0),
        compound: fd.get('stopCompound' + i) || 'medium',
        refuel: Number(fd.get('stopFuel' + i) || 0)
      }))
      .filter(p => p.lap > 0);
    return s;
  }
  return { HELP, debriefHtml, getStrategy, openDialog, rulesHtml };
}
