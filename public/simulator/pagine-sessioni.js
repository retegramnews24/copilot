import { replacePanelContent } from './layout.js?v=d4df0bf7f8';

export function createSessionPages(kit) {
  const {
    $,
    button,
    compounds,
    date,
    drafts,
    esc,
    formKey,
    isCompact,
    money,
    options,
    pagePositions,
    paged,
    restoreDrafts,
    updateSessionReports
  } = kit;
  const lapTime = n => (n ? Math.floor(n / 60) + ':' + (n % 60).toFixed(3).padStart(6, '0') : '—');
  const clock = n =>
    Math.floor(Math.max(0, n) / 60000) +
    ':' +
    String(Math.floor(Math.max(0, n) / 1000) % 60).padStart(2, '0');
  function testingMode() {
    return kit.tab === 'Libere' ? 'practice' : 'qualifying';
  }
  function testingData() {
    const ss = kit.data.sessions,
      mode = testingMode(),
      v = ss?.[mode];
    return {
      ...kit.data,
      race: {
        round: kit.data.round,
        active: mode === 'practice' ? v?.cars.some(c => c.onTrack && c.speed > 0) : v?.active,
        cars: (v?.cars || []).map(c => ({ ...c, pitTime: c.onTrack ? 0 : 1 }))
      }
    };
  }
  function sessionsPage() {
    return `<div class="session-layout" data-no-resize="true"><div class="row session-heading"><div><div class="eyebrow">${esc(kit.data.tracks[Math.min(kit.data.round, 12)][0])} · ${kit.tab === 'Libere' ? 'LIBERE DEL CAMPIONATO' : 'SESSIONE CONDIVISA'}</div><h2>${kit.tab === 'Libere' ? 'Prove libere' : 'Qualifiche'}</h2></div><strong class="metric" id="session-clock"></strong><small id="session-state"></small><p id="session-info" class="session-hint"></p></div><div class="session-stage"><section class="track-wrap"><canvas id="track" aria-label="Circuito della sessione"></canvas><div class="track-overlay">${button('camera-reset', 'Centra pista')} ${button('tab', 'Box', 'data-tab="Box"')}</div></section><div class="split vertical" role="separator" tabindex="0" aria-label="Larghezza pannello informazioni" aria-orientation="vertical" id="split-width"></div><aside class="card scroll-card fit-panel"><h3>Tempi sul giro</h3><div class="scroll-body" id="session-leaders"></div><div id="session-reports"></div></aside></div><div class="split horizontal" role="separator" tabindex="0" aria-label="Altezza muretto" aria-orientation="horizontal" id="split-height"></div><div class="two session-drivers" id="session-drivers"></div></div>`;
  }
  function updateSessions() {
    if (!$('session-clock') || !kit.data.sessions) return;
    const ss = kit.data.sessions,
      mode = testingMode(),
      v = ss[mode],
      available = ss.eligible && (mode === 'practice' ? v.available && v.remaining > 0 : v.active);
    $('session-clock').textContent =
      mode === 'qualifying' && ss.start > kit.data.now
        ? 'Tra ' + clock(ss.start - kit.data.now)
        : clock(v.remaining);
    $('session-info').textContent =
      mode === 'practice'
        ? ss.raceDay
          ? 'Libere chiuse oggi: è giorno di gara.'
          : !ss.eligible
            ? 'Libere disponibili dopo la chiusura delle iscrizioni e la pubblicazione del calendario.'
            : `30 minuti totali per Gran Premio, senza rinnovo giornaliero. ${v.running ? 'Tempo in corso' : 'Tempo fermo'}. Alla chiusura il tempo si ferma; interruzione di rete rilevata entro 10 s. Giro di uscita non cronometrato.`
        : v.active
          ? 'Qualifiche in corso: tutti girano insieme. Dopo 10 s senza connessione la vettura torna ai box; il giro incompleto è annullato.'
          : ss.at
            ? `${v.finished ? 'Qualifiche concluse' : 'Qualifiche programmate'}: ${date(ss.start)} – ${date(ss.end)}. Gara ${date(ss.at)}. Chi non registra un tempo parte dietro.`
            : 'Il calendario deve essere approvato. Le qualifiche iniziano 30 minuti prima della gara e durano 20 minuti.';
    $('session-info').hidden = !!kit.data.schedule && kit.data.now >= kit.data.schedule.dates[0];
    $('session-state').textContent =
      mode === 'practice'
        ? ss.raceDay
          ? 'Libere chiuse nel giorno di gara'
          : v.running
            ? 'Libere in corso'
            : 'Libere in pausa'
        : v.active
          ? 'Qualifiche LIVE'
          : v.finished
            ? 'Qualifiche concluse'
            : 'In attesa delle qualifiche';
    const cars = [...v.cars].sort((a, b) => (a.best || Infinity) - (b.best || Infinity));
    const page = paged(cars, 'session-leaders', isCompact() ? 40 : 3);
    $('session-leaders').innerHTML = cars.length
      ? page.items
          .map(
            (c, i) =>
              `<button class="leader" data-action="session-follow" data-id="${esc(c.id)}"><span>${pagePositions['session-leaders'] * (isCompact() ? 40 : 3) + i + 1}</span><span><b>${esc(c.name)}</b><small>${c.onTrack ? 'IN PISTA' : 'AI BOX'} · ${esc(c.teamName)}</small></span><span>${lapTime(c.best)}</span></button>`
          )
          .join('') + page.controls
      : '<p class="empty">Nessun giro registrato.</p>';
    updatePitwall(v, mode, available);
    updateSessionReports(v.cars, mode);
  }
  function getSessionSetup(f) {
    const n = k => Number(f.elements[k].value);
    return {
      wing: n('wing'),
      brake: n('brake'),
      fuel: n('fuel'),
      stintLaps: n('stintLaps'),
      compound: f.elements.compound.value,
      pace: f.elements.pace.value
    };
  }
  function sessionFields(st) {
    return `<div class="session-settings"><label>Carico aero<input name="wing" type="number" min="0" max="100" required value="${st.wing}"></label><label>Freni ant. %<input name="brake" type="number" min="45" max="65" required value="${st.brake}"></label><label>Benzina · kg<input name="fuel" type="number" min="10" max="110" required value="${st.fuel}"></label><label>Giri lanciati<input name="stintLaps" type="number" min="1" max="20" required value="${st.stintLaps}"></label><label>Mescola<select name="compound">${options(compounds, st.compound)}</select></label><label>Ritmo<select name="pace">${options({ save: 'Conserva', normal: 'Normale', push: 'Spingi' }, st.pace)}</select></label></div><output data-save-status role="status">Assetto · autosalvataggio</output>`;
  }
  function updatePitwall(v, mode, available) {
    const root = $('session-drivers'),
      key = mode + ':' + kit.data.sessions.event;
    if (root.dataset.session !== key) {
      root.dataset.session = key;
      replacePanelContent(
        root,
        [0, 1]
          .map(
            slot =>
              `<section class="card session-car" data-car-slot="${slot}"><div class="eyebrow">◉ MURETTO · VETTURA ${slot + 1}</div><div class="row"><h3>${esc(kit.data.me?.drivers[slot]?.name || 'Pilota ' + (slot + 1))}</h3><span class="tag" data-session-status></span></div><div class="telemetry" data-session-telemetry></div><div class="row session-actions" data-session-actions></div><p class="muted" data-session-reason></p><form data-form="session-setup" data-mode="${mode}" data-event="${kit.data.sessions.event}" data-slot="${slot}">${sessionFields(kit.data.sessions.setups?.[mode]?.[slot] || { wing: 50, brake: 55, fuel: 30, stintLaps: 3, compound: 'medium', pace: 'normal' })}</form><details><summary>Giri registrati in questa sessione</summary><div data-session-history></div></details></section>`
          )
          .join('')
      );
      restoreDrafts();
    }
    for (const card of root.querySelectorAll('[data-car-slot]')) {
      const slot = Number(card.dataset.carSlot),
        c = v.cars.find(c => c.own && c.slot === slot),
        f = card.querySelector('form'),
        st = kit.data.sessions.setups?.[mode]?.[slot];
      card.querySelector('[data-session-status]').textContent = c?.onTrack
        ? c.pitRequested
          ? 'RIENTRO A FINE GIRO'
          : c.outLap
            ? 'GIRO DI USCITA'
            : `GIRO LANCIATO ${(c.runLaps || 0) + 1} / ${c.targetLaps || '—'}`
        : 'AI BOX';
      const values = [
        ['Migliore', lapTime(c?.best)],
        ['Ultimo giro', lapTime(c?.lastLap)],
        ['Velocità', c ? Math.round(c.speed) + ' km/h' : '—'],
        ['Carburante', c ? c.fuel.toFixed(1) + ' kg' : '—'],
        ['Consumo/giro', c ? (c.consumption || 0).toFixed(2) + ' kg' : '—'],
        ['Autonomia', c?.consumption ? (c.fuel / c.consumption).toFixed(1) + ' giri' : '—'],
        ['Gomma residua', c ? c.wear.toFixed(0) + '%' : '—'],
        ['Temperatura', c?.temperature ? c.temperature.toFixed(0) + ' °C' : '—'],
        ['Grip', c?.grip ? c.grip.toFixed(0) + '%' : '—']
      ];
      card.querySelector('[data-session-telemetry]').innerHTML = values
        .map(([label, value]) => `<div><small>${label}</small><b>${value}</b></div>`)
        .join('');
      card.querySelector('[data-session-actions]').innerHTML =
        button(
          c?.onTrack ? 'session-pit' : 'session-start',
          c?.onTrack ? 'Rientra' : 'Esci in pista',
          `data-slot="${slot}" ${!available || c?.pitRequested ? 'disabled' : ''}`,
          'primary'
        ) +
        (c?.onTrack
          ? button('session-extend', 'Allunga +1', `data-slot="${slot}" ${!available ? 'disabled' : ''}`)
          : '') +
        (mode === 'practice'
          ? button(
              v.running ? 'session-pause' : 'session-resume',
              v.running ? 'Pausa libere' : 'Riprendi libere',
              !available ? 'disabled' : ''
            )
          : '');
      card.querySelector('[data-session-reason]').textContent =
        (c?.pendingSetup ? '● Modifiche programmate al rientro. ' : '') +
        (c?.reason ? c.reason + '. ' : '') +
        (c?.onTrack
          ? 'Ritmo e freni subito. Gli altri valori sono programmati per il rientro.'
          : 'Uscita dai box + giri lanciati impostati.');
      if (st && !drafts.has(formKey(f)) && !f.contains(document.activeElement))
        for (const [name, value] of Object.entries(st)) if (f.elements[name]) f.elements[name].value = value;
      for (const el of f.elements) if (el.name) el.disabled = !available;
      card.querySelector('[data-session-history]').innerHTML =
        (c?.history || [])
          .slice(0, 5)
          .map(
            h =>
              `<p>${lapTime(h.time)} · ${h.consumption.toFixed(2)} kg/giro · usura ${h.wearPerLap.toFixed(1)}% · carico ${h.wing} · freni ${h.brake}% · ${esc(h.compound)}</p>`
          )
          .join('') || '<p>Nessun giro lanciato completato.</p>';
    }
  }

  function telemetryPage() {
    const report = kit.data.engineering;
    if (!report || report.drivers.every(d => !d))
      return '<div class="notice">Completa piloti, tecnici e motore per ricevere le previsioni.</div>';
    return `<div class="row"><h2>Telemetria e reparto tecnico</h2>${button('tab', 'Vai alle libere', 'data-tab="Libere"')}</div><div class="notice">Obiettivo durata 35–45 minuti in condizioni normali · Gara: ${report.laps} giri · ${report.distance.toFixed(1)} km · limite massimo ${report.maxMinutes} minuti. Le durate e i consumi sotto sono stime del modello, non risultati garantiti. I dati registrati sono disponibili dopo i giri delle libere ufficiali.</div><div class="two">${report.drivers.map((d, i) => (d ? `<section class="card"><div class="eyebrow">VETTURA ${i + 1}</div><h3>${esc(d.name)}</h3><div class="stats"><div><small>CONSUMO / GIRO</small><b>${d.consumption.toFixed(2)} kg</b></div><div><small>USURA / GIRO</small><b>${d.wearPerLap.toFixed(1)}%</b></div><div><small>DURATA GARA STIMATA</small><b>≈ ${d.raceMinutes.toFixed(0)} min</b></div></div><p>Giro stimato ${lapTime(d.lapEstimate)} · autonomia iniziale ${d.fuelRange} giri · circa ${d.stops} soste.</p><p class="muted">${esc(d.confidence || 'Stima preliminare')} · margine indicativo ±${((d.uncertainty || 0.1) * 100).toFixed(0)}% · senza traffico. ${d.dnf ? '⚠ Piano insufficiente per terminare.' : `Carburante previsto all’arrivo: ${(d.finishFuel || 0).toFixed(1)} kg.`}</p><div class="projection-comparison">${(d.alternatives || []).map(a => `<span>${esc(a.label)}<br><b>${a.dnf ? 'Non termina' : (a.seconds / 60).toFixed(1) + ' min'}</b> · soste effettive ${a.stops}</span>`).join('')}</div><details open><summary>Consigli dei tecnici</summary>${d.advice.map(a => `<article class="feed-item"><b>${esc(a.role)}${a.name ? ' · ' + esc(a.name) : ''}</b><p>${esc(a.text)}</p></article>`).join('')}</details><details><summary>Giri registrati</summary>${d.measured.length ? `<table><thead><tr><th>Tempo</th><th>kg/giro</th><th>Usura/giro</th><th>Carico</th></tr></thead><tbody>${d.measured.map(h => `<tr><td>${lapTime(h.time)}</td><td>${h.consumption.toFixed(2)}</td><td>${h.wearPerLap.toFixed(1)}%</td><td>${h.wing}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Nessun giro registrato: stime preliminari dei tecnici.</p>'}</details></section>` : '')).join('')}</div>`;
  }
  function standingsTable(rows, drivers = false, key = drivers ? 'driver-table' : 'team-table') {
    const page = paged(rows, key, 4);
    return `<table><thead><tr><th>Pos.</th><th>${drivers ? 'Pilota / Scuderia' : 'Scuderia'}</th><th>Punti</th><th>Premio</th></tr></thead><tbody>${page.items.map(r => `<tr><td>${r.position}</td><td>${esc(r.name)}${drivers ? '<br><small>' + esc(r.teamName) + '</small>' : ''}</td><td><b>${r.points}</b>${r.points !== r.confirmed ? '<small> (' + r.confirmed + ' confermati)</small>' : ''}</td><td>${r.reward ? money(r.reward) : '—'}</td></tr>`).join('')}</tbody></table>${page.controls}`;
  }
  function eventPage() {
    const archive = paged(kit.data.archives || [], 'archives', 1);
    return `<div class="event-workspace"><div id="event-live"></div><aside class="event-extra"><section class="card fit-panel"><h3>Premi · cassa unica</h3><p class="muted">Piloti e costruttori: entrambi nella cassa della scuderia.</p><table><thead><tr><th>Pos.</th><th>Team</th><th>Pilota</th></tr></thead><tbody>${(kit.data.prizes?.teams || []).map((n, i) => `<tr><td>${i + 1}</td><td>${money(n)}</td><td>${money(kit.data.prizes.drivers[i])}</td></tr>`).join('')}</tbody></table></section><section class="card fit-panel"><h3>Archivio campionati</h3>${
      archive.items
        .map(
          a =>
            `<details><summary>Stagione ${a.season} · ${date(a.ended)}</summary><h3>Costruttori</h3>${standingsTable(a.standings.teams, false, 'archive-team')}<h3>Piloti</h3>${standingsTable(a.standings.drivers, true, 'archive-driver')}<h3>Gare archiviate</h3>${a.results
              .map(
                r =>
                  `<details><summary>${esc(kit.data.tracks[r.round][0])} · ${date(r.at)}</summary>${standingsTable(
                    r.rows.map(c => ({ ...c, confirmed: c.points, reward: 0 })),
                    false,
                    'archive-race-' + r.round
                  )}</details>`
              )
              .join('')}</details>`
        )
        .join('') || '<p class="muted">Archivio disponibile dopo la tredicesima gara.</p>'
    }${archive.controls}</section></aside></div>`;
  }
  function updateEventBoard() {
    const el = $('event-live');
    if (!el) return;
    const t = kit.data.championship || { drivers: [], teams: [] },
      entrants = paged(
        kit.data.teams.filter(t =>
          kit.data.schedule ? kit.data.schedule.participants.includes(t.id) : t.enrolled
        ),
        'entrants',
        4
      ),
      calendar = paged(
        (kit.data.schedule?.dates || []).map((at, i) => ({ at, i })),
        'event-calendar',
        4
      );
    el.innerHTML = `<div class="row"><h2>Stagione ${kit.data.season}</h2><span class="tag">${kit.data.schedule ? 'ISCRIZIONI CHIUSE' : 'ISCRIZIONI APERTE'}</span></div><small>${t.provisional ? 'Classifica LIVE provvisoria' : 'Classifica ufficiale'} · Punti: 25–18–15–12–10–8–6–4–2–1</small><div class="event-panels"><section class="card fit-panel"><h3>Scuderie iscritte</h3>${entrants.items.map(t => `<div class="feed-item"><b>${esc(t.name)}</b><small> · ${esc(t.principal)}</small><p>${t.drivers.map(d => esc(d?.name || 'Posto libero')).join(' / ')}</p></div>`).join('') || 'Nessun iscritto.'}${entrants.controls}</section><section class="card fit-panel"><h3>Calendario ufficiale</h3>${kit.data.schedule ? `<table><thead><tr><th>GP</th><th>Qualifiche</th><th>Gara</th></tr></thead><tbody>${calendar.items.map(({ at, i }) => `<tr><td>${esc(kit.data.tracks[i][0])}</td><td>${date(at - 1800000)}</td><td>${date(at)}<br>${kit.data.trackLaps?.[i] || kit.data.laps} giri · ${i < kit.data.round ? 'Conclusa' : i === kit.data.round && kit.data.race?.active ? 'LIVE' : 'In programma'}</td></tr>`).join('')}</tbody></table>${calendar.controls}` : '<p>Accetta proposta → Pronto! → Si parte!!</p>' + button('tab', 'Vai alla votazione', 'data-tab="Campionato"')}</section><section class="card fit-panel"><h3>Classifica piloti</h3>${standingsTable(t.drivers, true)}</section><section class="card fit-panel"><h3>Classifica scuderie</h3>${standingsTable(t.teams)}</section></div>`;
  }

  return {
    eventPage,
    getSessionSetup,
    lapTime,
    sessionsPage,
    telemetryPage,
    testingData,
    testingMode,
    updateEventBoard,
    updateSessions
  };
}
