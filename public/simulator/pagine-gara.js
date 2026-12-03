export function createRacePages(kit) {
  const {
    $,
    button,
    compounds,
    date,
    days,
    drafts,
    esc,
    formKey,
    isCompact,
    onboarding,
    options,
    pagePositions,
    paged,
    planSummary,
    presetPicker,
    ready,
    restoreDrafts,
    sponsorGoal,
    strategyFields
  } = kit;
  function strategies() {
    const t = kit.data.me;
    if (!t) return onboarding();
    const track = kit.data.tracks[Math.min(kit.data.round, 12)];
    return `<div class="eyebrow">PROSSIMO APPUNTAMENTO · ${track[0]}</div><h2>Box · assetto, strategia e telemetria.</h2>${sponsorGoal('box-goal')}<div class="notice">${track[1]} km · ${kit.data.laps} giri · ${kit.data.conditions?.forecast || 'Previsione in preparazione'}. Il piano offline usa giro pit, soglia gomme e riserva carburante. Se sei al muretto puoi cambiarlo durante la gara. Offline: velocità media −5%. Rischio per vettura e GP: danno 2%, foratura 2%, incidente 2% (estrazioni indipendenti).</div><div class="two">${t.strategies.map((st, i) => `<section class="card ${i ? 'purple' : 'accent'}"><div class="eyebrow">VETTURA 0${i + 1}</div><h3>${esc(t.drivers[i]?.name || 'Pilota da ingaggiare')}</h3>${presetPicker(i, st)}<form class="strategy-form" data-form="strategy" data-slot="${i}"><details class="advanced-fields"><summary>Impostazioni avanzate · <span>${esc(planSummary(st))}</span></summary>${strategyFields(st)}<small>Consumo iniziale stimato: ${(kit.data.engineering?.drivers?.[i]?.consumption || 0).toFixed(2)} kg/giro. Peso, motore, carico e ritmo modificano consumo e gomme. Il pit avviene al passaggio del traguardo; la riserva automatica interviene sotto 1,7 giri di carburante.</small></details><output data-save-status role="status">Salvataggio automatico attivo</output></form></section>`).join('')}</div>`;
  }
  const proposalSlots = p => p.slots || p.days.map(day => ({ day, times: p.times }));
  function qualifyingClock(time) {
    if (!/^\d{2}:\d{2}$/.test(time || '')) return '—';
    const [h, m] = time.split(':').map(Number),
      at = h * 60 + m;
    const fmt = n => {
      n = (n + 1440) % 1440;
      return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
    };
    return fmt(at - 30) + '–' + fmt(at - 10) + (at < 30 ? ' (inizio il giorno prima)' : '');
  }
  function availabilityForm(t) {
    const own = kit.data.proposals.find(p => p.author === t?.id),
      slots = own ? proposalSlots(own) : [],
      daily = own?.daily || Math.max(1, ...slots.map(s => s.times.length));
    return `<form data-form="proposal"><label>Disponibile a partire dal<input type="date" name="start" required value="${own?.start || new Date(Date.now() + 86400000).toISOString().slice(0, 10)}"></label><label>Gare per giornata selezionata<select name="daily">${options({ 1: '1 gara al giorno (standard)', 2: '2 gare al giorno' }, String(daily))}</select></label><p class="muted">Seleziona i giorni disponibili. Qualifiche: 30 minuti prima, durata 20 minuti.</p><div class="weekday-picker">${days.map((d, i) => `<label><input type="checkbox" name="day" value="${i}" ${slots.some(s => s.day === i) ? 'checked' : ''}><span>${d}</span></label>`).join('')}</div><div class="availability-week">${days
      .map((d, i) => {
        const chosen = slots.find(s => s.day === i);
        return `<div class="availability-day" data-day="${i}"><strong class="day-label">${d}</strong>${[0, 1].map(n => `<label data-race-slot="${n}">Gara ${n + 1}<input type="time" name="time-${i}-${n}" value="${chosen?.times[n] || (n ? '22:30' : '21:00')}" required><small data-qualifying>Qualifica ${qualifyingClock(chosen?.times[n] || (n ? '22:30' : '21:00'))}</small></label>`).join('')}</div>`;
      })
      .join(
        ''
      )}</div><p class="muted">Almeno 90 minuti tra due gare. Orari Italia/Malta. Riformulare sostituisce la tua proposta e richiede nuovi voti.</p><button class="primary" type="submit" ${!t?.enrolled || kit.data.approval?.allReady ? 'disabled' : ''}>Pubblica / riformula disponibilità</button><output data-save-status>Bozza conservata su questo dispositivo; pubblica per condividerla.</output></form>`;
  }
  function updateAvailability(form) {
    const daily = Number(form.elements.daily.value);
    for (const row of form.querySelectorAll('[data-day]')) {
      const active = form.querySelector('[name=day][value="' + row.dataset.day + '"]').checked;
      row.hidden = !active;
      row.classList.toggle('selected', active);
      for (const label of row.querySelectorAll('[data-race-slot]')) {
        const second = Number(label.dataset.raceSlot) === 1;
        label.hidden = second && daily === 1;
        const input = label.querySelector('input');
        input.disabled = !active || (second && daily === 1);
        label.querySelector('[data-qualifying]').textContent = 'Qualifica ' + qualifyingClock(input.value);
      }
    }
  }
  function calendarConfirmations() {
    const a = kit.data.approval || {},
      eligible = kit.data.me?.enrolled && kit.data.proposals.some(p => p.myVote);
    return `<div class="calendar-confirmations"><p>Puoi cambiare proposta o togliere il pronto finché non sono tutti pronti. La stagione parte solo con il Si parte!! di tutti.</p><div class="row">${button('calendar-ready', a.ready ? 'Togli Pronto!' : 'Pronto!', `${!eligible || a.allReady ? 'disabled' : ''}`, a.ready ? 'active' : 'primary')}<span>${a.readyCount || 0} / ${a.members?.length || 0} pronti</span>${a.allReady ? button('calendar-start', a.started ? 'Si parte!! ✓' : 'Si parte!!', a.started ? 'disabled' : '', 'primary') : ''}${a.allReady ? `<span>${a.startCount || 0} / ${a.members.length} conferme di partenza</span>` : ''}</div></div>`;
  }
  function championship() {
    const t = kit.data.me,
      registered = kit.data.teams.filter(t => t.enrolled),
      required = Math.max(2, registered.length),
      proposals = paged(kit.data.proposals, 'proposals', 1);
    return `<div class="championship-layout"><div class="row"><div><div class="eyebrow">STAGIONE ${kit.data.season} · ${registered.length} ISCRITTI</div><h2>Il vostro campionato.</h2></div>${kit.data.round >= 13 ? button('next-season', 'Apri la prossima stagione', '', 'primary') : !kit.data.schedule && t ? button('enroll', t.enrolled ? 'Ritira iscrizione' : 'Iscrivi la scuderia', `data-value="${!t.enrolled}" ${!ready(t) || kit.data.approval?.allReady ? 'disabled' : ''}`, 'primary') : ''}</div>${
      !kit.data.schedule
        ? `<div class="notice">Completa organico e motore per iscriverti. Servono i voti di tutti i ${required} iscritti (minimo due scuderie) sulla stessa proposta. Accettate una proposta, confermate Pronto! e infine Si parte!! Tutti devono confermare l’avvio. Gli orari sono italiani (Europe/Rome).</div><div class="two"><section class="card fit-panel"><h3>Quando puoi partecipare?</h3>${availabilityForm(t)} </section><section class="card fit-panel"><h3>Disponibilità e proposte del gruppo</h3><p class="muted">Confrontate gli orari, riformulate se serve, poi votate un unico calendario. Pubblicare una disponibilità non equivale a votare.</p>${
            kit.data.proposals.length
              ? proposals.items
                  .map(
                    p =>
                      `<article class="event-proposal"><b>${esc(p.name)}</b><small> · dal ${esc(p.start)}</small>${proposalSlots(
                        p
                      )
                        .map(
                          slot =>
                            `<p><strong>${days[slot.day]}</strong> ${slot.times.map(time => `<span class="availability-summary">Qualifica ${qualifyingClock(time)} · <b>Gara ${esc(time)}</b></span>`).join('')}</p>`
                        )
                        .join(
                          ''
                        )}<div class="row"><span class="tag">${p.votes} / ${required} VOTI</span>${button('vote', p.myVote ? 'Accetta proposta ✓' : 'Accetta proposta', `data-id="${p.id}" ${!t?.enrolled || kit.data.approval?.allReady ? 'disabled' : ''}`, p.myVote ? 'active' : '')}</div></article>`
                  )
                  .join('')
              : '<p class="muted">Nessuna disponibilità ancora pubblicata.</p>'
          }${proposals.controls}${calendarConfirmations()}</section></div>`
        : `<div class="notice">Calendario approvato · ${kit.data.schedule.participants.length} scuderie · Le gare partono automaticamente, anche se nessuno è collegato.</div><div class="calendar">${kit.data.tracks.map((tr, i) => `<article><img src="/simulator/assets/circuit-${i}.webp" alt=""><span class="eyebrow">${String(i + 1).padStart(2, '0')} ${i < kit.data.round ? '· CONCLUSA' : ''}</span><b>${tr[0]}</b><small>Gara ${date(kit.data.schedule.dates[i])}<br>Qualifiche ${date(kit.data.schedule.dates[i] - 1800000)} – ${date(kit.data.schedule.dates[i] - 600000)}</small></article>`).join('')}</div>`
    }<p class="muted championship-footnote">Classifiche, iscritti e risultati sono nella sezione Evento.</p></div>`;
  }
  function race() {
    const r = kit.data.race,
      i = r?.round ?? Math.min(kit.data.round, 12);
    return `<div class="race-toolbar"><h2>${kit.data.tracks[i][0]} <span class="tag">${r?.active ? '● LIVE' : r ? 'RISULTATI' : 'IN ATTESA'}</span></h2><div>${button('camera', kit.followCamera ? 'Vista circuito' : 'Segui pilota')}${button('camera-reset', 'Centra')} </div></div><div class="race-top"><div class="track-wrap"><canvas id="track" aria-label="Gara vista dall’alto"></canvas><div class="track-hud"><span id="lap-hud"></span><span>${r?.wet ? 'PIOGGIA' : 'ASCIUTTO'} · ${kit.data.tracks[i][1]} KM · ${r?.laps || kit.data.laps} GIRI · ${r?.conditions?.trackTemp?.toFixed(0) || kit.data.conditions?.trackTemp || '—'}°C PISTA</span></div><div class="track-help">SELEZIONA UN PILOTA · ROTELLA PER ZOOM · TRASCINA LA VISTA</div></div><div class="split vertical" role="separator" tabindex="0" aria-label="Larghezza classifica" aria-orientation="vertical" id="split-width"></div><aside class="card race-board fit-panel"><h3>CLASSIFICA LIVE</h3><div id="leaders"></div><div id="race-events" class="subtle"></div><div id="session-reports"></div></aside></div><div class="split horizontal" role="separator" tabindex="0" aria-label="Altezza pannelli piloti" aria-orientation="horizontal" id="split-height"></div><div class="driver-controls">${[0, 1].map(i => `<section class="card live-card" id="live-${i}"></section>`).join('')}</div>`;
  }
  function updateRace() {
    const r = kit.data.race;
    if (!$('leaders')) return;
    const cars = [...(r?.cars || [])].sort(
      (a, b) =>
        a.dnf - b.dnf || (a.finished && b.finished ? a.finished - b.finished : b.progress - a.progress)
    );
    $('lap-hud').textContent = r
      ? `GIRO ${Math.min(r.laps || kit.data.laps, 1 + Math.floor(cars[0]?.progress || 0))} / ${r.laps || kit.data.laps}`
      : 'NESSUNA GARA IN CORSO';
    const page = paged(cars, 'race-leaders', isCompact() ? 40 : 3);
    $('leaders').innerHTML = cars.length
      ? page.items
          .map(
            (c, i) =>
              `<button class="leader ${kit.follow === c.id ? 'selected' : ''}" data-action="follow" data-id="${c.id}"><span style="color:${c.colors[0]}">${pagePositions['race-leaders'] * (isCompact() ? 40 : 3) + i + 1}</span><span><b>${esc(c.name)}</b><small>${esc(c.teamName)} · ${c.compound.toUpperCase()}</small></span><span>${c.dnf ? 'RIT' : c.finished ? 'ARRIVO' : pagePositions['race-leaders'] * (isCompact() ? 40 : 3) + i ? '≈ +' + ((cars[0].progress - c.progress) * (c.lastLap || 90)).toFixed(1) + 's' : 'LEADER'}</span></button>`
          )
          .join('') + page.controls
      : '<p class="empty">La gara parte all’orario approvato.</p>';
    const debriefReady = r && !r.active && kit.data.me?.lastDebrief?.race === r.id;
    $('race-events').innerHTML =
      (debriefReady ? button('debrief', 'Il tuo resoconto della gara →', '', 'primary') : '') +
      (r?.events || [])
        .slice(0, debriefReady ? 1 : 4)
        .map(
          e =>
            `<div class="feed-item race-line" title="${esc(e.text)}">${e.lap ? `<span class="lap-tag">G${e.lap}</span>` : ''}${esc(e.text)}</div>`
        )
        .join('');
    for (let slot = 0; slot < 2; slot++) {
      const c = r?.cars.find(c => c.own && c.slot === slot),
        el = $('live-' + slot),
        type = c ? 'live' : 'strategy',
        st = c?.strategy || kit.data.me?.strategies?.[slot],
        key = (r?.id || 'pre') + ':' + type;
      if (el.dataset.formKey !== key) {
        el.dataset.formKey = key;
        el.innerHTML = `<div class="eyebrow">◉ MURETTO · VETTURA ${slot + 1}</div><div class="row"><h3>${esc(c?.name || kit.data.me?.drivers[slot]?.name || 'Pilota da ingaggiare')}</h3><span class="tag" data-race-status></span></div><div class="telemetry" data-race-telemetry></div><div class="live-actions" data-race-actions></div>${st ? `<form data-form="${type}" data-slot="${slot}">${strategyFields(st)}<output data-save-status>Salvataggio automatico attivo</output></form>` : ''}`;
        restoreDrafts();
      }
      el.querySelector('[data-race-status]').textContent = c
        ? c.finished
          ? 'ARRIVO'
          : c.dnf
            ? 'RITIRATO'
            : c.pitTime
              ? 'AI BOX'
              : 'IN PISTA'
        : 'PREPARAZIONE';
      const values = c
        ? [
            ['Carburante', c.fuel.toFixed(1) + ' kg'],
            ['Consumo/giro', (c.consumption || 0).toFixed(2) + ' kg'],
            ['Gomme', c.wear.toFixed(0) + '%'],
            ['Temperatura', (c.temperature ?? 90).toFixed(0) + '°C'],
            ['Autonomia', c.consumption ? (c.fuel / c.consumption).toFixed(1) + ' giri' : '—'],
            ['Velocità', Math.round(c.speed) + ' km/h']
          ]
        : [];
      el.querySelector('[data-race-telemetry]').innerHTML = values
        .map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`)
        .join('');
      el.querySelector('[data-race-actions]').innerHTML = c
        ? button(
            'pit',
            c.pitRequested ? 'Annulla rientro' : 'Rientra ai box',
            `data-slot="${slot}" ${!r.active || c.finished || c.dnf ? 'disabled' : ''}`,
            'primary'
          ) +
          `<small>${c.puncture ? '⚠ FORATURA · ' : c.damage ? '⚠ DANNO · ' : ''}Ritmo e freni subito; carico, gomme e rifornimento al prossimo ingresso ai box.</small>`
        : '<small>Piano iniziale: puoi prepararlo qui prima della gara.</small>';
      const form = el.querySelector('form');
      if (form) {
        if (!drafts.has(formKey(form)) && !form.contains(document.activeElement)) fillStrategyForm(form, st);
        for (const input of form.elements)
          if (input.name) {
            input.disabled = !!c && (!r.active || !!c.finished || !!c.dnf);
            if (input.name === 'fuel') input.readOnly = !!c;
          }
        const fuelLabel = form.elements.fuel?.parentElement;
        if (fuelLabel && c) fuelLabel.title = 'Quantità iniziale: per il prossimo pit modifica Rifornimento.';
      }
    }
    updateSessionReports(cars, 'race');
  }
  function fillStrategyForm(form, st) {
    for (const input of form.elements) {
      const k = input.name;
      if (!k) continue;
      const match = /^stop(Lap|Compound|Fuel)([0-2])$/.exec(k);
      if (match) {
        const stop = st.stops?.[Number(match[2])];
        input.value =
          match[1] === 'Lap'
            ? stop?.lap || 0
            : match[1] === 'Compound'
              ? stop?.compound || 'medium'
              : (stop?.refuel ?? 30);
      } else if (k in st) input.value = st[k];
    }
  }
  function updateSessionReports(cars, mode) {
    const el = $('session-reports');
    if (!el) return;
    el.innerHTML = [0, 1]
      .map(slot => {
        const c = cars.find(c => c.own && c.slot === slot),
          d = kit.data.engineering?.drivers?.[slot],
          st =
            mode === 'race'
              ? c?.strategy || kit.data.me?.strategies?.[slot]
              : kit.data.sessions?.setups?.[mode]?.[slot],
          wing = mode === 'race' ? (c?.appliedWing ?? st?.wing) : (c?.strategy?.wing ?? st?.wing),
          next =
            mode === 'race'
              ? st?.stops?.[c?.pits || 0] || { compound: st?.compound, refuel: st?.refuel, lap: st?.pitLap }
              : null;
        return `<section class="pit-report"><h4>Vettura ${slot + 1} · ${esc(c?.name || kit.data.me?.drivers?.[slot]?.name || 'Da ingaggiare')}</h4><p><b>Carico</b> ${wing ?? '—'} → ${st?.wing ?? '—'} <small>al box</small><br><b>Gomme</b> ${esc(compounds[c?.compound] || '—')} → ${esc(compounds[next?.compound || st?.compound] || '—')}<br><b>${mode === 'race' ? 'Rifornimento' : 'Benzina uscita'}</b> ${next?.refuel ?? st?.fuel ?? '—'} kg${mode === 'race' ? ` · pit giro ${next?.lap || '—'}` : ` · ${st?.stintLaps || '—'} giri lanciati`}</p>${c?.pendingSetup ? '<span class="tag">AL RIENTRO</span>' : ''}${c?.lastLap ? `<p>Ultimo giro <b>${kit.lapTime(c.lastLap)}</b></p>` : ''}${
          d
            ? `<p class="muted">Stima ${d.consumption.toFixed(2)} kg/giro · usura ${d.wearPerLap.toFixed(1)}%/giro</p>${(
                d.advice || []
              )
                .slice(0, 2)
                .map(a => `<p><b>${esc(a.role)}</b> · ${esc(a.text)}</p>`)
                .join('')}`
            : ''
        }</section>`;
      })
      .join('');
  }

  function updateCommunity() {
    const events = $('events');
    if (events) {
      const top = events.scrollTop;
      events.innerHTML = kit.data.events.length
        ? kit.data.events
            .map(e => `<div class="feed-item"><time>${date(e.at)}</time>${esc(e.text)}</div>`)
            .join('')
        : '<p class="muted">Benvenuto nel campionato della community.</p>';
      events.scrollTop = top;
    }
    const chat = $('chat');
    if (chat) {
      const top = chat.scrollTop,
        stick = !chat.dataset.loaded || chat.scrollHeight - chat.clientHeight - top < 40;
      chat.innerHTML = kit.data.chat.length
        ? kit.data.chat
            .map(
              m =>
                `<article class="chat-message"><b>${esc(m.name)} · ${esc(m.team)}</b><p>${esc(m.text)}</p></article>`
            )
            .join('')
        : '<p class="muted">Strategie e chiacchiere dal paddock.</p>';
      chat.scrollTop = stick ? chat.scrollHeight : top;
      chat.dataset.loaded = 'true';
    }
  }
  // qualifyingClock: la usa anche tests/simulator-ui.test.js (window.qa)
  return {
    qualifyingClock,
    championship,
    race,
    strategies,
    updateAvailability,
    updateCommunity,
    updateRace,
    updateSessionReports
  };
}
