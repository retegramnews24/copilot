export function createTeamPages(kit) {
  const {
    button,
    car,
    compounds,
    date,
    esc,
    marketStamp,
    money,
    options,
    paged,
    ready,
    roles,
    salary,
    toast
  } = kit;
  function onboarding() {
    return `<div class="notice"><b>Il tuo primo campionato inizia qui.</b> Crea la scuderia con 10 milioni, ingaggia due piloti e tre tecnici, acquista il motore e iscriviti.${button('create', 'Crea la mia scuderia', '', 'primary')}</div>`;
  }
  // First-season path: one clear next step, derived only from the state the server already sends.
  function guideSteps() {
    const t = kit.data.me,
      a = kit.data.approval || {},
      crewMissing = t ? Object.keys(t.crew).find(r => !t.crew[r]) : null,
      members = a.members?.length || 0;
    let calendarText =
        'Proponete giorni e orari nella scheda Campionato, poi accettate tutti la stessa proposta.',
      calendarButton = button('tab', 'Apri Campionato', 'data-tab="Campionato"', 'primary');
    if (t?.enrolled) {
      if (members < 2)
        calendarText = 'Serve almeno un’altra scuderia iscritta: invita qualcuno del gruppo a iscriversi.';
      else if (!kit.data.proposals.length)
        calendarText = 'Nessuna proposta: scegli giorni e orari delle gare e pubblicala.';
      else if (!kit.data.proposals.some(p => p.myVote))
        calendarText = 'Leggi le proposte e premi Accetta proposta su quella che ti va bene.';
      else if (!a.ready) calendarText = 'Hai accettato una proposta: premi Pronto! per confermare.';
      else if (!a.allReady)
        calendarText = `Sei pronto. Aspettiamo gli altri: ${a.readyCount || 0} / ${members} pronti sulla stessa proposta.`;
      else if (!a.started) calendarText = 'Tutti pronti: premi Si parte!! per chiudere le iscrizioni.';
      else
        calendarText = `Hai confermato. Mancano gli altri: ${a.startCount || 0} / ${members} hanno premuto Si parte!!.`;
    }
    return [
      {
        title: 'Crea la scuderia',
        text: 'Ricevi 10 milioni di budget. Sei il Team Principal: non guidi, decidi.',
        done: !!t,
        action: button('create', 'Crea la mia scuderia', '', 'primary')
      },
      {
        title: 'Ingaggia due piloti',
        text: 'Uno per vettura. Competenza = velocità, costanza = giri regolari, gomma = quanto le fa durare.',
        done: !!t && t.drivers.every(Boolean),
        action: button('market-role', 'Cerca piloti', 'data-role="driver"', 'primary')
      },
      {
        title: 'Ingaggia tre tecnici',
        text: 'Motorista (consumi), ingegnere aerodinamico (velocità e consigli di assetto), capo meccanico (soste).',
        done: !!t && !crewMissing,
        action: button(
          'market-role',
          'Cerca ' + (roles[crewMissing] || 'tecnici').toLowerCase(),
          `data-role="${crewMissing || 'motor'}"`,
          'primary'
        )
      },
      {
        title: 'Acquista la power unit',
        text: 'Il motore: si paga una volta, nessuno stipendio. Più potente = più veloce e meno consumi.',
        done: !!t?.engine,
        action: button('market-role', 'Scegli il motore', 'data-role="engine"', 'primary')
      },
      {
        title: 'Iscrivi la scuderia',
        text:
          t && ready(t) && t.cash < salary(t)
            ? 'Budget insufficiente per gli stipendi del primo GP: sostituisci un contratto più caro.'
            : 'Con cinque persone e il motore puoi iscriverti alla stagione.',
        done: !!t?.enrolled || !!kit.data.schedule?.participants?.includes(t?.id),
        action: button('tab', 'Vai all’iscrizione', 'data-tab="Campionato"', 'primary')
      },
      {
        title: 'Decidete il calendario',
        text: calendarText,
        done: !!kit.data.schedule,
        action: calendarButton
      }
    ];
  }
  function guide() {
    if (kit.data.schedule) return '';
    const steps = guideSteps(),
      current = steps.findIndex(s => !s.done);
    if (current < 0) return '';
    const step = steps[current];
    return `<section class="guide" aria-label="Percorso del primo campionato"><div class="guide-head"><span class="eyebrow">Primo campionato · passo ${current + 1} di ${steps.length}</span><ol class="guide-steps">${steps.map((s, i) => `<li class="${s.done ? 'done' : i === current ? 'current' : ''}" title="${esc(s.title)}">${s.done ? '✓' : i + 1}</li>`).join('')}</ol></div><div class="guide-body"><div><b>${esc(step.title)}</b><p>${esc(step.text)}</p></div>${step.action}</div></section>`;
  }
  function sponsorGoal(cls = '') {
    const o = kit.data.objective;
    if (!o) return '';
    return `<p class="sponsor-goal ${cls}"><b>Obiettivo sponsor</b> ${esc(o.text)} <span>+${money(o.reward)}</span></p>`;
  }
  function debriefButton() {
    const d = kit.data.me?.lastDebrief;
    if (!d) return '';
    let seen = '';
    try {
      seen = localStorage.getItem('simulator-debrief-seen:' + kit.data.viewer.id) || '';
    } catch {}
    return button(
      'debrief',
      'Resoconto · ' + esc(d.track) + (seen === d.race ? '' : ' ●'),
      '',
      seen === d.race ? '' : 'primary'
    );
  }
  function paddock() {
    const t = kit.data.me,
      i = Math.min(kit.data.round, 12),
      track = kit.data.tracks[i],
      when = kit.data.schedule?.dates[kit.data.round],
      guideHtml = guide();
    return `${guideHtml}<div class="paddock" ${guideHtml ? 'style="height:calc(100% - 112px)"' : ''}><section class="hero-card"><img src="/simulator/assets/circuit-${i}.webp" alt="Panorama di ${track[0]}"><div class="hero-top"><span class="tag">STAGIONE ${kit.data.season} / ROUND ${Math.min(kit.data.round + 1, 13)}</span><span class="tag">${kit.data.race?.active ? '● IN DIRETTA' : 'IL PROSSIMO GRAN PREMIO'}</span></div><div class="eyebrow">${kit.data.round >= 13 ? 'Stagione conclusa' : when ? date(when) + ' · ORA ITALIANA' : 'Il calendario lo decidete voi'}</div><h2>${track[0]}</h2><p>${track[1].toFixed(3)} km &nbsp; / &nbsp; ${kit.data.laps} giri &nbsp; / &nbsp; ${kit.data.conditions?.forecast || 'Previsione in preparazione'}</p>${sponsorGoal()}<div class="row">${button('tab', kit.data.race?.active ? 'Vai al muretto →' : 'Prepara la tua gara →', `data-tab="${kit.data.race?.active ? 'Gara' : 'Box'}"`, 'primary')}${debriefButton()}<span class="tag">${kit.data.teams.filter(t => t.enrolled).length} SCUDERIE ISCRITTE</span></div></section><section class="card scroll-card community-panel"><div class="row"><h3>Bacheca eventi</h3>${button('tab', 'Calendario ↗', 'data-tab="Campionato"', 'quiet')}</div><div class="scroll-body" id="events"></div></section><section class="card team-summary fit-panel"><div class="eyebrow">TEAM PRINCIPAL · ${esc(t?.principal || 'Il tuo nome')}</div><h3>${esc(t?.name || 'Una scuderia da costruire')}</h3><div class="car-stage">${car(t || { colors: ['#f14e58', '#ffd475', '#fff'], count: 2 })}</div>${(t?.drivers || [null, null]).map((d, i) => `<div class="driver-mini"><span><small>VETTURA 0${i + 1}</small><br><b>${esc(d?.name || 'Pilota da ingaggiare')}</b></span><strong>${d?.points || 0} <small>PT</small></strong></div>`).join('')}<div class="subtle row"><small>${t ? `Stipendi / GP · ${money(salary(t))}` : 'Due piloti. Tre tecnici. Un obiettivo.'}</small>${button('tab', 'Gestisci', 'data-tab="Team"')}</div></section><section class="card scroll-card purple community-panel"><div class="row"><h3>Radio paddock</h3><span class="tag">CHAT DI GRUPPO</span></div><div class="scroll-body" id="chat"></div><form class="chat-form" data-form="chat"><input name="text" aria-label="Messaggio al paddock" maxlength="500" required placeholder="Scrivi alla community…"><button type="submit">Invia ↗</button></form></section></div>`;
  }
  function teamPage() {
    if (!kit.data.me) return onboarding();
    return `<div class="team-layout"><section class="team-management fit-panel">${team()}</section><section class="team-market">${market()}</section></div>`;
  }
  function team() {
    const t = kit.data.me;
    if (!t) return onboarding();
    const contracts = [
      ...t.drivers.map((d, i) => ({ role: 'driver', label: 'Pilota ' + (i + 1), person: d })),
      ...Object.entries(t.crew).map(([role, person]) => ({ role, label: roles[role], person }))
    ];
    return `<div class="row"><div><div class="eyebrow">${esc(t.principal)} · TEAM PRINCIPAL</div><h2>Team</h2></div><span class="tag">SALVATAGGIO PERSONALE ONLINE</span></div><div class="two"><section class="card"><h3>Design studio</h3><form data-form="identity"><label>Nome scuderia<input name="name" maxlength="32" required value="${esc(t.name)}"></label><div class="car-stage" id="livery">${car(t)}</div><div class="row"><label>Livrea<select name="count">${options({ 1: '1 colore', 2: '2 colori', 3: '3 colori' }, String(t.count))}</select></label>${t.colors.map((c, i) => `<label>${['Base', 'Inserti', 'Dettagli'][i]}<input type="color" name="color${i}" value="${c}"></label>`).join('')}</div><output data-save-status role="status">Salvataggio automatico attivo</output></form></section><section class="card accent"><h3>Reparto sviluppo</h3><div class="stats"><div><small>POWER UNIT</small><b>${t.engine?.skill || '—'}</b></div><div><small>AERODINAMICA</small><b>LV ${t.aero}</b></div><div><small>TELAIO</small><b>LV ${t.chassis}</b></div></div><p class="muted">${esc(t.engine?.name || 'Nessun motore: acquistalo nel mercato.')}</p>${['aero', 'chassis'].map((k, i) => `<div class="row subtle"><span>${i ? 'Telaio' : 'Aerodinamica'} · LV ${t[k]}</span>${button('upgrade', money(t[k] * 350000), `data-part="${k}" ${kit.data.race?.active ? 'disabled' : ''}`)}</div>`).join('')}<div class="subtle"><small>Monte stipendi per GP</small><div class="metric">${money(salary(t))}</div><small>Addebitati alla partenza. Sponsorizzazione: 350.000 € a gara più 6.000 € per punto. Le modifiche sono bloccate durante la tua gara.</small></div></section></div><h3 class="subtle">Le cinque figure della scuderia</h3><div class="grid">${contracts.map(({ role, label, person: p }) => `<article class="card contract"><span class="role">${label}</span><h3>${esc(p?.name || 'Posizione aperta')}</h3><p class="muted">${p ? `Competenza ${p.skill} · ${money(p.salary)} / GP` : 'Scegli e ingaggia un professionista nel mercato condiviso.'}</p>${button('market-role', p ? 'Sostituisci' : 'Cerca nel mercato', `data-role="${role}"`)}</article>`).join('')}</div>`;
  }
  function market() {
    kit.lastMarketStamp = marketStamp();
    const t = kit.data.me;
    if (!t) return onboarding();
    const level = 1 + Math.floor(t.xp / 300),
      page = paged(
        kit.data.market.filter(o => o.role === kit.marketRole),
        'market-' + kit.marketRole,
        innerWidth <= 700 ? 2 : innerHeight < 650 ? 3 : 6
      );
    return `<div class="market-header"><div><div class="eyebrow">CONTRATTI CONDIVISI · RINNOVO ${date(kit.data.marketRefresh)}</div><h2>Mercato</h2></div><span class="tag">IL TUO LIVELLO ${level}</span></div><div class="filters">${Object.entries(
      roles
    )
      .map(([r, n]) => button('market-role', n, `data-role="${r}"`, r === kit.marketRole ? 'active' : ''))
      .join(
        ''
      )}</div><p class="muted subtle">Un livello ogni 4 gare, oppure 3 gare in presenza (almeno metà gara collegato). Progressione: ${t.xp % 300} / 300 XP. Ogni contratto è esclusivo; rinnovo giornaliero.</p><div class="grid market-grid" data-no-resize="true">${page.items.map(o => `<article class="card contract market-offer ${o.sold ? 'sold' : ''}"><div class="row"><span class="role">${roles[o.role]}</span><span class="tag">LV ${o.tier}</span></div><h3>${esc(o.name)}</h3><div class="stats"><div title="${o.role === 'driver' ? 'Velocità del pilota.' : o.role === 'engine' ? 'Potenza: più alta, più veloce e meno consumi.' : 'Qualità del lavoro del tecnico e precisione dei suoi consigli.'}"><small>COMPETENZA</small><b>${o.skill}</b></div>${o.role === 'driver' ? `<div title="Regolarità: più alta, meno variazioni da un giro all’altro."><small>COSTANZA</small><b>${o.consistency}</b></div><div title="Quanto il pilota fa durare le gomme: più alto, meno usura."><small>GESTIONE GOMME</small><b>${o.tyres}</b></div>` : ''}</div><p><b>${money(o.fee)}</b><br><small>${o.salary ? money(o.salary) + ' / GP' : 'Acquisto motore · nessuno stipendio'}</small></p>${button('hire', o.sold ? 'Contratto assegnato' : o.tier > level ? 'Sbloccato al livello ' + o.tier : 'Ingaggia →', `data-id="${o.id}" ${o.sold || o.tier > level || kit.data.race?.active ? 'disabled' : ''}`, o.sold ? '' : 'primary')}</article>`).join('')}</div>${page.controls}`;
  }
  function strategyFields(st) {
    return `<div class="form-grid"><label>Carico aerodinamico<input type="number" name="wing" min="0" max="100" value="${st.wing}" required></label><label>Ripartizione freno anteriore %<input type="number" name="brake" min="45" max="65" value="${st.brake}" required></label><label>Mescola iniziale / pit singolo<select name="compound">${options(compounds, st.compound)}</select></label><label>Ritmo<select name="pace">${options({ save: 'Conserva', normal: 'Normale', push: 'Spingi' }, st.pace)}</select></label><label>Pit singolo · giro (se piano vuoto)<input type="number" name="pitLap" min="1" max="${kit.data.laps || 60}" value="${st.pitLap}" required></label><label>Pit di riserva · gomme residue %<input type="number" name="wearAt" min="10" max="80" value="${st.wearAt}" required></label><label>Carburante iniziale · kg<input type="number" name="fuel" min="10" max="110" value="${st.fuel}" required></label><label>Rifornimento al pit · kg<input type="number" name="refuel" min="0" max="110" value="${st.refuel}" required></label></div><details class="stint-plans" open><summary>Piano fino a 3 soste · giro 0 = non utilizzata</summary><small>Se compilato sostituisce il pit singolo. I rientri di sicurezza restano attivi; ogni sosta usa la prossima mescola e quantità del piano.</small>${[
      0, 1, 2
    ]
      .map(i => {
        const p = st.stops?.[i];
        return `<div class="stint-row"><label>Sosta ${i + 1} · giro<input name="stopLap${i}" type="number" min="0" max="${kit.data.laps || 60}" value="${p?.lap || 0}"></label><label>Mescola<select name="stopCompound${i}">${options(compounds, p?.compound || 'medium')}</select></label><label>Kg da aggiungere<input name="stopFuel${i}" type="number" min="0" max="110" value="${p?.refuel ?? 30}"></label></div>`;
      })
      .join('')}</details>`;
  }
  function boxPage() {
    return `<div class="box-workspace"><section class="fit-panel">${kit.strategies()}</section><section class="fit-panel">${kit.telemetryPage()}</section></div>`;
  }
  const PLAN_KEYS = ['wing', 'brake', 'compound', 'pace', 'pitLap', 'wearAt', 'fuel', 'refuel'];
  const samePlan = (a, b) =>
    PLAN_KEYS.every(k => a?.[k] === b?.[k]) &&
    JSON.stringify((a?.stops || []).map(x => [x.lap, x.compound, x.refuel])) ===
      JSON.stringify((b?.stops || []).map(x => [x.lap, x.compound, x.refuel]));
  function planSummary(st) {
    const stops = st.stops?.length ? st.stops : [{ lap: st.pitLap, compound: st.compound }];
    const tyres = [st.compound, ...(st.stops || []).map(p => p.compound)].map(c => compounds[c]).join(' → ');
    return `${tyres} · ${stops.length} ${stops.length === 1 ? 'sosta' : 'soste'} (giro ${stops.map(p => p.lap).join(', ')}) · ${st.fuel} kg · ${{ save: 'Conserva', normal: 'Normale', push: 'Spingi' }[st.pace]}`;
  }
  // Three ready-made plans computed by the server with the race model.
  function presetPicker(slot, st) {
    const list = kit.data.engineering?.drivers?.[slot]?.presets;
    if (!list) return '';
    return `<div class="presets" role="group" aria-label="Strategie pronte">${list
      .map(
        p =>
          `<button type="button" class="preset ${samePlan(p.strategy, st) ? 'active' : ''}" data-action="preset" data-slot="${slot}" data-key="${p.key}" title="${esc(p.text)} Arrivo stimato con ${Math.round(p.finishFuel)} kg di benzina."><b>${esc(p.name)}${samePlan(p.strategy, st) ? ' ✓' : ''}</b><small>≈ ${p.minutes.toFixed(1).replace('.', ',')} min · ${p.stops} ${p.stops === 1 ? 'sosta' : 'soste'}</small></button>`
      )
      .join(
        ''
      )}</div><p class="preset-note">${esc(list.find(p => samePlan(p.strategy, st))?.text || 'Scegli una strategia pronta oppure apri le impostazioni avanzate.')}</p>`;
  }
  function applyPreset(slot, key) {
    const p = kit.data.engineering?.drivers?.[slot]?.presets?.find(x => x.key === key),
      form = document.querySelector(`[data-form="strategy"][data-slot="${slot}"]`);
    if (!p || !form) return;
    const plan = p.strategy,
      set = (name, value) => form.elements[name] && (form.elements[name].value = String(value));
    for (const k of PLAN_KEYS) set(k, plan[k]);
    for (let i = 0; i < 3; i++) {
      const stop = plan.stops[i];
      set('stopLap' + i, stop ? stop.lap : 0);
      if (stop) {
        set('stopCompound' + i, stop.compound);
        set('stopFuel' + i, stop.refuel);
      }
    }
    // Same path as a manual edit: local draft, then the serialized autosave.
    form.elements.wing.dispatchEvent(new Event('input', { bubbles: true }));
    toast(p.name + ' applicata a ' + (kit.data.me?.drivers?.[slot]?.name || 'vettura ' + (slot + 1)) + '.');
  }
  // Keep the preset highlight, summary and note in step with the fields, without re-rendering the form.
  function refreshPresetState(form) {
    const slot = Number(form.dataset.slot),
      plan = kit.getStrategy(form),
      list = kit.data.engineering?.drivers?.[slot]?.presets || [],
      match = list.find(p => samePlan(p.strategy, plan));
    for (const b of document.querySelectorAll(`.preset[data-slot="${slot}"]`)) {
      const on = b.dataset.key === match?.key,
        name = b.querySelector('b');
      b.classList.toggle('active', on);
      name.textContent = name.textContent.replace(/ ✓$/, '') + (on ? ' ✓' : '');
    }
    const summary = form.querySelector('.advanced-fields > summary span'),
      note = form.closest('section')?.querySelector('.preset-note');
    if (summary) summary.textContent = planSummary(plan);
    if (note)
      note.textContent =
        match?.text || 'Piano personalizzato. Le strategie pronte sopra lo sostituiscono con un clic.';
  }
  document.addEventListener('input', e => {
    const form = e.target.closest('[data-form="strategy"]');
    if (form) refreshPresetState(form);
  });
  return {
    applyPreset,
    boxPage,
    market,
    onboarding,
    paddock,
    planSummary,
    presetPicker,
    sponsorGoal,
    strategyFields,
    teamPage
  };
}
