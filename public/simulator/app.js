import { creaRitmo } from '../binotto-gt/ritmo.js?v=6490502050';
import { installCockpit } from './cockpit.js?v=931ac51e4d';
import { attachCanvas, draw, resetCamera, getCamera, setCamera } from './renderer.js?v=5fba4a81e4';
import { installPanelLayouts, saveView, readView, replacePanelContent } from './layout.js?v=d4df0bf7f8';
import { createSessionPages } from './pagine-sessioni.js?v=4a8078151f';
import { createHelp } from './aiuto.js?v=5cb281edb1';
import { createRacePages } from './pagine-gara.js?v=5cba67b740';
import { createTeamPages } from './pagine-squadra.js?v=7733f9aa35';
import { createDrafts } from './bozze.js?v=99dd10149f';
const $ = id => document.getElementById(id),
  esc = v =>
    String(v ?? '').replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
const money = n =>
  new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(
    n || 0
  );
const date = n =>
  new Intl.DateTimeFormat('it-IT', {
    timeZone: 'Europe/Rome',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  }).format(n);
const days = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'],
  roles = {
    driver: 'Pilota',
    motor: 'Motorista',
    aero: 'Ingegnere aerodinamico',
    mechanic: 'Capo meccanico',
    engine: 'Power unit'
  },
  compounds = { soft: 'Soft', medium: 'Medium', hard: 'Hard', inter: 'Intermedie', wet: 'Wet' };
let renderedRaceKey = '',
  lastMarketStamp = '';
const raceKey = r => (r ? String(r.id) + ':' + r.active : '');
const marketStamp = () =>
  data?.me
    ? data.me.xp +
      ':' +
      data.marketRefresh +
      ':' +
      !!data.race?.active +
      ':' +
      data.market.map(o => o.id + o.sold).join('|')
    : '';
let token = '',
  data = null,
  tab = 'Paddock',
  marketRole = 'driver',
  follow = null,
  followCamera = false,
  received = 0,
  polling = false,
  busy = false,
  opened = false,
  identityDirty = false;
const lastView = readView();
if (['Telemetria', 'Strategia'].includes(lastView.tab)) lastView.tab = 'Box';
if (['Scuderia', 'Mercato'].includes(lastView.tab)) lastView.tab = 'Team';
if (['Paddock', 'Team', 'Evento', 'Campionato', 'Box', 'Libere', 'Qualifiche', 'Gara'].includes(lastView.tab))
  tab = lastView.tab;
follow = typeof lastView.follow === 'string' ? lastView.follow : null;
followCamera = lastView.followCamera === true;
if (lastView.layoutVersion === 3) setCamera(lastView.camera);
else resetCamera();
let disposePanels = () => {},
  disposeCockpit = () => {};
function persistView() {
  saveView({ tab, follow, followCamera, camera: getCamera(), layoutVersion: 3 });
}
const started = performance.now();
function toast(message) {
  $('toast').textContent = message;
  $('toast').style.display = 'block';
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => ($('toast').style.display = 'none'), 4500);
}
function salary(t) {
  return [...t.drivers, ...Object.values(t.crew)].reduce((n, d) => n + (d?.salary || 0), 0);
}
function ready(t) {
  return !!t && t.drivers.every(Boolean) && Object.values(t.crew).every(Boolean) && !!t.engine;
}
function options(values, selected) {
  return Object.entries(values)
    .map(([v, label]) => `<option value="${v}" ${v === selected ? 'selected' : ''}>${esc(label)}</option>`)
    .join('');
}
function button(action, label, extra = '', cls = '') {
  return `<button class="${cls}" data-action="${action}" ${extra}>${label}</button>`;
}
async function api(body, { keepalive = false } = {}) {
  if (!token) throw Error('Apri Binotto Simulator da Binottoland.');
  const r = await fetch('/api/simulator/' + (body ? 'action' : 'state'), {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
    keepalive,
    signal: AbortSignal.timeout(15000)
  });
  const result = await r.json();
  if (!r.ok) {
    if (r.status === 401) {
      token = '';
      parent.postMessage({ type: 'simulator:ready' }, location.origin);
    }
    throw Error(result.error || 'Connessione interrotta.');
  }
  return result;
}
function accept(next) {
  if (data && next.revision < data.revision) return false;
  data = next;
  loadAutoDrafts();
  received = performance.now();
  $('sync').textContent = '● ONLINE';
  $('sync').style.color = 'var(--teal)';
  if (tab === 'Gara' && (!follow || !data.race?.cars.some(c => c.id === follow)))
    follow = data.race?.cars.find(c => c.own)?.id || data.race?.cars[0]?.id;
  updateHeader();
}
const bozze = createDrafts({
  $,
  accept,
  api,
  car,
  render,
  toast,
  get busy() {
    return busy;
  },
  set busy(v) {
    busy = v;
  },
  get data() {
    return data;
  },
  set data(v) {
    data = v;
  },
  get getSessionSetup() {
    return getSessionSetup;
  },
  get getStrategy() {
    return getStrategy;
  },
  get identityDirty() {
    return identityDirty;
  },
  set identityDirty(v) {
    identityDirty = v;
  },
  get token() {
    return token;
  },
  set token(v) {
    token = v;
  }
});
const {
  autoJobs,
  command,
  drafts,
  flushAutoSaves,
  formKey,
  formNotice,
  loadAutoDrafts,
  persistAutoDrafts,
  rememberDraft,
  restoreChatDraft,
  restoreDrafts,
  saveChatDraft
} = bozze;
window.addEventListener('online', flushAutoSaves);
setInterval(() => {
  if (!document.hidden && autoJobs.size) flushAutoSaves();
}, 10000);

let lastPoll = 0,
  lastPresence = 0;
// withPresence: the presence answer is the full view, so one request both refreshes and keeps the team online.
async function poll(withPresence = false) {
  if (polling || busy || !token || document.hidden) return;
  polling = true;
  try {
    const next = await api(withPresence ? { action: 'presence', visible: true } : undefined);
    lastPoll = Date.now();
    if (withPresence) lastPresence = lastPoll;
    const changed = next.revision !== data?.revision;
    const raceChanged = raceKey(next.race) !== renderedRaceKey;
    accept(next);
    if (!opened) {
      const delay = Math.max(0, 2000 - (performance.now() - started));
      setTimeout(() => {
        $('splash').hidden = true;
        $('app').hidden = false;
        opened = true;
        render();
        presence();
      }, delay);
    } else if (
      (raceChanged && !document.body.classList.contains('panel-dragging') && !identityDirty) ||
      (changed &&
        !document.body.classList.contains('panel-dragging') &&
        !identityDirty &&
        !['Gara', 'Libere', 'Qualifiche'].includes(tab) &&
        !$('modal').open &&
        (!$('main').contains(document.activeElement) ||
          (tab === 'Campionato' && !document.activeElement?.closest('[data-form=proposal]'))))
    )
      render();
    else if (tab === 'Gara') updateRace();
    else if (['Libere', 'Qualifiche'].includes(tab)) updateSessions();
    else {
      updateCommunity();
      updateEventBoard();
    }
  } catch (e) {
    $('sync').textContent = '● RICONNESSIONE';
    $('sync').style.color = '#ffad85';
    if (!opened) {
      $('connection').textContent = e.message;
      $('retry').hidden = false;
    }
  } finally {
    polling = false;
  }
}
async function presence() {
  if ((busy && !document.hidden) || !data?.me || !token) return;
  try {
    const next = await api(
      { action: 'presence', visible: !document.hidden && opened },
      { keepalive: document.hidden }
    );
    if (!document.hidden) lastPresence = Date.now();
    accept(next);
  } catch {}
}
// Every 3 s only while it matters: live pages, a race, or an own practice/qualifying run (10 s disconnect rule).
// Otherwise a refresh every 15 s and presence every 20 s (online window 25 s). Nothing while hidden.
function liveNeeded() {
  return (
    ['Gara', 'Libere', 'Qualifiche', 'Paddock'].includes(tab) ||
    !!data?.race?.active ||
    !!data?.sessions?.practice?.running ||
    !!data?.sessions?.qualifying?.cars?.some(c => c.own && c.onTrack)
  );
}
setInterval(() => {
  if (document.hidden) return;
  const live = liveNeeded(),
    now = Date.now();
  if (data?.me && opened && (live || now - lastPresence >= 20000)) poll(true);
  else if (live || now - lastPoll >= 15000) poll();
}, 3000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    persistView();
    flushAutoSaves();
  }
  presence();
  if (!document.hidden) poll();
});
window.addEventListener('message', e => {
  if (e.origin !== location.origin || e.source !== parent) return;
  if (e.data?.type === 'simulator:session' && typeof e.data.token === 'string') {
    token = e.data.token;
    poll();
  }
  if (e.data?.type === 'simulator:back') {
    navigateBack();
    return;
  }
  if (e.data?.type === 'arcade:insets') {
    applySimulatorInsets(e.data.insets);
    fitSimulatorViewport();
  }
});
parent.postMessage({ type: 'arcade:ready' }, location.origin);
parent.postMessage({ type: 'simulator:ready' }, location.origin);
$('retry').onclick = () => {
  parent.postMessage({ type: 'simulator:ready' }, location.origin);
  poll();
};
if (parent === window) {
  $('connection').textContent = 'Apri Binotto Simulator dal catalogo di Binottoland su Telegram.';
  $('retry').hidden = false;
}
function updateHeader() {
  if (!data) return;
  const marketPanel = document.querySelector('.team-market');
  if (marketPanel && marketStamp() !== lastMarketStamp) marketPanel.innerHTML = market();
  const t = data.me;
  $('team-name').textContent = t ? `${t.name} · LV ${1 + Math.floor(t.xp / 300)}` : 'Il tuo posto al muretto';
  $('balance').textContent = t ? money(t.cash) : '';
  if ($('connected-names')) {
    $('connected-names').textContent = (data.online || []).map(u => u.name).join(' · ') || 'Nessuno';
    $('connected-count').textContent = '● Connessi ' + (data.online || []).length;
  }
}
function car(t) {
  const c = t.colors,
    a = c[0],
    b = t.count > 1 ? c[1] : a,
    d = t.count > 2 ? c[2] : b;
  return `<svg viewBox="0 0 500 170" aria-label="Livrea scuderia" role="img"><defs><linearGradient id="body-light" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".3"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs><g fill="#080d15" stroke="#556171" stroke-width="2"><rect x="85" y="25" width="55" height="33" rx="8"/><rect x="85" y="115" width="55" height="33" rx="8"/><rect x="350" y="20" width="62" height="39" rx="8"/><rect x="350" y="114" width="62" height="39" rx="8"/></g><g stroke="#a6b3c3" stroke-width="3"><path d="M115 45L175 85 115 130M380 40L315 85 380 135"/></g><path d="M50 85L155 70 225 45 360 50 395 85 360 120 225 125 155 100Z" fill="${a}"/><path d="M55 81L235 75 360 65 360 100 235 95 55 89Z" fill="${b}"/><rect x="62" y="43" width="17" height="86" rx="3" fill="${d}"/><rect x="404" y="37" width="22" height="97" rx="3" fill="${d}"/><ellipse cx="253" cy="85" rx="26" ry="17" fill="#11151b" stroke="${d}" stroke-width="4"/><circle cx="255" cy="85" r="9" fill="#e6e5e1"/><path d="M282 60L350 60 374 85 350 111 282 111" fill="none" stroke="${d}" stroke-width="4"/><path d="M50 85L155 70 225 45 360 50 395 85 360 120 225 125 155 100Z" fill="url(#body-light)"/></svg>`;
}
const pagePositions = {};
function paged(items, key, size) {
  const total = Math.max(1, Math.ceil(items.length / size)),
    page = Math.max(0, Math.min(pagePositions[key] || 0, total - 1));
  pagePositions[key] = page;
  return {
    items: items.slice(page * size, (page + 1) * size),
    controls:
      total > 1
        ? `<div class="pager">${button('list-page', '‹', `data-key="${key}" data-step="-1" aria-label="Pagina precedente" ${page === 0 ? 'disabled' : ''}`)}<span>${page + 1} / ${total}</span>${button('list-page', '›', `data-key="${key}" data-step="1" aria-label="Pagina successiva" ${page === total - 1 ? 'disabled' : ''}`)}</div>`
        : ''
  };
}
function render() {
  if (!data) return;
  const feedScroll =
    $('main').dataset.page === 'Paddock' && tab === 'Paddock'
      ? ['events', 'chat']
          .map(id => {
            const e = $(id);
            return e
              ? { id, top: e.scrollTop, bottom: e.scrollHeight - e.clientHeight - e.scrollTop < 40 }
              : null;
          })
          .filter(Boolean)
      : [];
  const openDetails =
    $('main').dataset.page === tab
      ? [...$('main').querySelectorAll('details')].map((d, i) => (d.open ? i : -1))
      : [];
  renderedRaceKey = raceKey(data.race);
  for (const el of document.querySelectorAll('.split')) el._releaseDrag?.();
  disposePanels();
  disposeCockpit();
  updateHeader();
  $('navigation').innerHTML = [
    'Paddock',
    'Team',
    'Evento',
    'Campionato',
    'Box',
    'Libere',
    'Qualifiche',
    'Gara'
  ]
    .map(t => button('tab', t, `data-tab="${t}"`, t === tab ? 'active' : ''))
    .join('');
  $('main').className = ['Gara', 'Libere', 'Qualifiche'].includes(tab)
    ? tab === 'Gara'
      ? 'racing'
      : 'racing sessions'
    : '';
  $('main').dataset.page = tab;
  const pages = {
    Paddock: paddock,
    Team: teamPage,
    Scuderia: teamPage,
    Mercato: teamPage,
    Box: boxPage,
    Strategia: () => strategies() + telemetryPage(),
    Campionato: championship,
    Evento: eventPage,
    Telemetria: telemetryPage,
    Libere: sessionsPage,
    Qualifiche: sessionsPage,
    Gara: race
  };
  $('main').innerHTML = pages[tab]();
  [...$('main').querySelectorAll('details')].forEach((d, i) => {
    if (openDetails.includes(i)) d.open = true;
  });
  restoreDrafts();
  restoreChatDraft();
  const availability = document.querySelector('[data-form=proposal]');
  if (availability) updateAvailability(availability);
  const compact = isCompact();
  document.documentElement.classList.toggle('compact', compact);
  if (tab === 'Gara') {
    attachCanvas($('track'));
    if (!compact) installSplitters();
    updateRace();
  } else if (['Libere', 'Qualifiche'].includes(tab)) {
    attachCanvas($('track'));
    if (!compact) installSplitters();
    updateSessions();
  }
  updateCommunity();
  for (const saved of feedScroll) {
    const e = $(saved.id);
    if (e) e.scrollTop = saved.id === 'chat' && saved.bottom ? e.scrollHeight : saved.top;
  }
  updateEventBoard();
  // Phone: natural sizes and page scroll, no scaling and no drag handles; a sub-menu per section.
  disposePanels =
    compact || ['Gara', 'Libere', 'Qualifiche'].includes(tab)
      ? () => {}
      : installPanelLayouts($('main'), tab);
  disposeCockpit = compact ? () => {} : installCockpit($('main'));
  if (compact) installSubnav(tab);
  persistView();
}
// Compact layout for phones (portrait, or landscape with little height).
function isCompact() {
  return !!globalThis.matchMedia?.('(max-width: 760px), (max-height: 520px)').matches;
}
const SUBPANELS = {
  Paddock: [
    ['GP', '.paddock > .hero-card'],
    ['Scuderia', '.paddock > .team-summary'],
    ['Bacheca', '.paddock > .community-panel:not(.purple)'],
    ['Chat', '.paddock > .community-panel.purple']
  ],
  Team: [
    ['Scuderia', '.team-management'],
    ['Mercato', '.team-market']
  ],
  Box: [
    ['Strategia', '.box-workspace > section:nth-of-type(1)'],
    ['Telemetria', '.box-workspace > section:nth-of-type(2)']
  ],
  Libere: [
    ['Muretto', '.session-drivers'],
    ['Pista', '.track-wrap'],
    ['Classifica', '.session-stage > aside']
  ],
  Gara: [
    ['Muretto', '.driver-controls'],
    ['Pista', '.race-top > .track-wrap'],
    ['Classifica', '.race-board']
  ]
};
SUBPANELS.Qualifiche = SUBPANELS.Libere;
SUBPANELS.Evento = [
  ['Classifiche', '#event-live'],
  ['Premi e archivio', '.event-extra']
];
const subTabs = {};
function installSubnav(page) {
  const panels = SUBPANELS[page]
    ?.map(([label, sel]) => [label, $('main').querySelector(sel)])
    .filter(p => p[1]);
  if (!panels || panels.length < 2) return;
  const current = panels.some(p => p[0] === subTabs[page]) ? subTabs[page] : panels[0][0];
  const nav = document.createElement('div');
  nav.className = 'subnav';
  nav.setAttribute('role', 'tablist');
  const show = label => {
    subTabs[page] = label;
    for (const [name, el] of panels) el.classList.toggle('sub-hidden', name !== label);
    for (const b of nav.children) b.setAttribute('aria-selected', String(b.dataset.sub === label));
    $('main').dataset.sub = label;
    // The track fills the space left on screen, then the canvas re-measures itself.
    if (label === 'Pista') requestAnimationFrame(fitTrack);
  };
  for (const [label] of panels) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.dataset.sub = label;
    b.textContent = label;
    b.onclick = () => show(label);
    nav.append(b);
  }
  $('main').prepend(nav);
  show(current);
}
function fitTrack() {
  const main = $('main'),
    wrap = main?.querySelector('.track-wrap');
  if (!isCompact() || !wrap || wrap.closest('.sub-hidden')) return;
  main.scrollTop = 0;
  wrap.style.height = '';
  const top = wrap.getBoundingClientRect().top - main.getBoundingClientRect().top,
    bottom = parseFloat(getComputedStyle(main).paddingBottom) || 16;
  wrap.style.height = Math.max(240, Math.floor(main.clientHeight - top - bottom)) + 'px';
}
window.addEventListener('resize', () => {
  if ($('main')?.dataset.sub === 'Pista') fitTrack();
});
let wasCompact = isCompact();
window.addEventListener('resize', () => {
  if (isCompact() !== wasCompact && opened) {
    wasCompact = isCompact();
    render();
  }
});
const {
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
} = createTeamPages({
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
  toast,
  get data() {
    return data;
  },
  set data(v) {
    data = v;
  },
  get getStrategy() {
    return getStrategy;
  },
  get lastMarketStamp() {
    return lastMarketStamp;
  },
  set lastMarketStamp(v) {
    lastMarketStamp = v;
  },
  get marketRole() {
    return marketRole;
  },
  set marketRole(v) {
    marketRole = v;
  },
  get strategies() {
    return strategies;
  },
  get telemetryPage() {
    return telemetryPage;
  }
});
const {
  qualifyingClock,
  championship,
  race,
  strategies,
  updateAvailability,
  updateCommunity,
  updateRace,
  updateSessionReports
} = createRacePages({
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
  strategyFields,
  get data() {
    return data;
  },
  set data(v) {
    data = v;
  },
  get follow() {
    return follow;
  },
  set follow(v) {
    follow = v;
  },
  get followCamera() {
    return followCamera;
  },
  set followCamera(v) {
    followCamera = v;
  },
  get lapTime() {
    return lapTime;
  }
});

// One-line explanations for every strategy/setup field, keyed by the input name.
const { HELP, debriefHtml, getStrategy, openDialog, rulesHtml } = createHelp({
  $,
  button,
  esc,
  money,
  restoreDrafts,
  get data() {
    return data;
  },
  set data(v) {
    data = v;
  }
});
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-action]');
  if (!b || b.disabled) return;
  const a = b.dataset.action;
  if (a.startsWith('session-')) {
    if (a === 'session-follow') {
      follow = b.dataset.id;
      followCamera = true;
      return;
    }
    await flushAutoSaves();
    await bozze.commandTail;
    if (
      [...autoJobs.values()].some(j => j.body.action === 'session-setup' && j.body.mode === testingMode())
    ) {
      toast('Attendi il salvataggio dell’assetto prima di inviare il comando.');
      return;
    }
    await command({ action: a, mode: testingMode(), slot: Number(b.dataset.slot || 0) }, { quiet: true });
    updateSessions();
    return;
  }
  if (a === 'list-page') {
    pagePositions[b.dataset.key] = Math.max(0, (pagePositions[b.dataset.key] || 0) + Number(b.dataset.step));
    if (tab === 'Gara') updateRace();
    else if (['Libere', 'Qualifiche'].includes(tab)) updateSessions();
    else if (tab === 'Paddock') updateCommunity();
    else {
      await flushAutoSaves();
      render();
    }
    return;
  }
  if (a === 'exit') {
    await exitGame();
    return;
  }
  if (a === 'rules') return openDialog(rulesHtml());
  if (a === 'debrief' && data.me?.lastDebrief) {
    try {
      localStorage.setItem('simulator-debrief-seen:' + data.viewer.id, data.me.lastDebrief.race);
    } catch {}
    b.classList.remove('primary');
    return openDialog(debriefHtml(data.me.lastDebrief));
  }
  if (a === 'preset') return applyPreset(Number(b.dataset.slot), b.dataset.key);
  if (a === 'help') {
    e.preventDefault();
    const [title, text] = HELP[b.dataset.help];
    return openDialog(
      `<div class="eyebrow">COME FUNZIONA</div><h2>${esc(title)}</h2><p>${esc(text)}</p>${button('rules', 'Apri il regolamento')}`
    );
  }
  if (a === 'fullscreen') {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else
      document.documentElement
        .requestFullscreen?.()
        .catch(() => toast('Usa lo schermo intero di Telegram o F11.'));
    return;
  }
  if (a === 'close') {
    await flushAutoSaves();
    return $('modal').close();
  }
  if (a === 'tab') {
    await flushAutoSaves();
    tab = b.dataset.tab;
    render();
    presence();
    return;
  }
  if (a === 'market-role') {
    tab = 'Team';
    marketRole = b.dataset.role;
    render();
    return;
  }
  if (a === 'create') return command({ action: 'create' });
  if (a === 'upgrade') return command({ action: 'upgrade', part: b.dataset.part });
  if (a === 'enroll') return command({ action: 'enroll', enrolled: b.dataset.value === 'true' });
  if (a === 'calendar-ready') return command({ action: a, ready: !data.approval?.ready });
  if (a === 'calendar-start') return command({ action: a });
  if (a === 'vote') return command({ action: 'vote', proposal: b.dataset.id });
  if (a === 'next-season') return command({ action: 'next-season' });
  if (a === 'hire') {
    const o = data.market.find(o => o.id === b.dataset.id);
    openDialog(
      `<div class="eyebrow">NUOVO CONTRATTO</div><h2>${esc(o.name)}</h2><p>Ingaggio ${money(o.fee)}${o.salary ? ' · stipendio ' + money(o.salary) + ' / GP' : ''}.</p>${o.role === 'driver' ? `<p class="muted">Scegli il posto. L’eventuale contratto precedente termina senza rimborso.</p><div class="two">${[0, 1].map(i => button('confirm-hire', 'Vettura ' + (i + 1) + ' · ' + esc(data.me.drivers[i]?.name || 'Libera'), `data-id="${o.id}" data-slot="${i}"`, 'primary')).join('')}</div>` : button('confirm-hire', 'Conferma ingaggio', `data-id="${o.id}" data-slot="0"`, 'primary')}`
    );
    return;
  }
  if (a === 'confirm-hire') {
    $('modal').close();
    return command({ action: 'hire', offer: b.dataset.id, slot: Number(b.dataset.slot) });
  }
  if (a === 'follow') {
    follow = b.dataset.id;
    followCamera = true;
    resetCamera();
    render();
    return;
  }
  if (a === 'camera') {
    followCamera = !followCamera;
    resetCamera();
    render();
    return;
  }
  if (a === 'camera-reset') {
    resetCamera();
    return;
  }
  if (a === 'live-plan') {
    const slot = Number(b.dataset.slot),
      c = data.race.cars.find(c => c.own && c.slot === slot);
    openDialog(
      `<h2>${esc(c.name)} · Piano live</h2><form data-form="live" data-slot="${slot}">${strategyFields(c.strategy)}<p class="muted">Ritmo e freni cambiano subito. Carico, mescola e rifornimento vengono applicati al prossimo ingresso ai box.</p><output data-save-status role="status">Le modifiche vengono trasmesse automaticamente</output></form>`
    );
    return;
  }
  if (a === 'pit') {
    await flushAutoSaves();
    await bozze.commandTail;
    if (autoJobs.size) {
      toast('Attendi il salvataggio del piano prima del rientro.');
      return;
    }
    const slot = Number(b.dataset.slot),
      c = data.race.cars.find(c => c.own && c.slot === slot);
    return command({ action: 'live', slot, strategy: c.strategy, pit: !c.pitRequested }, { quiet: true });
  }
});
document.addEventListener('submit', async e => {
  const f = e.target.closest('[data-form]');
  if (!f) return;
  e.preventDefault();
  const fd = new FormData(f),
    type = f.dataset.form;
  if (type === 'chat') {
    if (bozze.chatSending) return;
    const text = String(fd.get('text') || '').trim();
    if (!text) return;
    bozze.chatSending = true;
    const submit = f.querySelector('button');
    submit.disabled = true;
    const requestId = bozze.chatPending?.text === text ? bozze.chatPending.id : crypto.randomUUID();
    bozze.chatPending = { text, id: requestId };
    saveChatDraft(text);
    const ok = await command({ action: 'chat', text, requestId }, { quiet: true });
    bozze.chatSending = false;
    if (submit.isConnected) submit.disabled = false;
    if (ok) {
      bozze.chatPending = null;
      const input = document.querySelector('[data-form=chat] input');
      if (input?.value.trim() === text) {
        input.value = '';
        saveChatDraft('');
      }
      updateCommunity();
      formNotice(document.querySelector('[data-form=chat]'), 'Messaggio inviato e salvato ✓');
      toast('Messaggio inviato e salvato ✓');
    }
    return;
  }
  if (type === 'identity')
    return command({
      action: 'identity',
      name: fd.get('name'),
      count: Number(fd.get('count')),
      colors: [0, 1, 2].map(i => fd.get('color' + i))
    });
  if (type === 'strategy')
    return command({ action: 'strategy', slot: Number(f.dataset.slot), strategy: getStrategy(f) });
  if (type === 'live') {
    const slot = Number(f.dataset.slot),
      strategy = getStrategy(f),
      c = data.race.cars.find(c => c.own && c.slot === slot);
    return command({ action: 'live', slot, strategy }, { quiet: true });
  }
  if (type === 'session-setup') {
    rememberDraft(f);
    return flushAutoSaves();
  }
  if (type === 'proposal')
    return command({
      action: 'proposal',
      slots: fd
        .getAll('day')
        .map(Number)
        .map(day => ({
          day,
          times: [0, 1].slice(0, Number(fd.get('daily'))).map(n => fd.get('time-' + day + '-' + n))
        })),
      start: fd.get('start')
    });
});
for (const event of ['input', 'change'])
  document.addEventListener(event, e => {
    const form = e.target.closest('[data-form]');
    if (form) {
      if (form.dataset.form === 'proposal') updateAvailability(form);
      rememberDraft(form);
    }
  });
document.addEventListener('input', e => {
  const form = e.target.closest('[data-form="identity"]');
  if (!form) return;
  identityDirty = true;
  const fd = new FormData(form);
  $('livery').innerHTML = car({
    count: Number(fd.get('count')),
    colors: [0, 1, 2].map(i => fd.get('color' + i))
  });
});
function installSplitters() {
  const root = document.documentElement,
    mode = innerWidth <= 700 ? 'phone' : innerWidth <= 850 ? 'tablet' : 'desktop';
  for (const [id, key, axis] of [
    ['split-width', 'side', 'clientX'],
    ['split-height', 'bottom', 'clientY']
  ]) {
    const el = $(id);
    if (!el) continue;
    el._releaseDrag?.();
    const bounds = () => {
      const container =
        key === 'side'
          ? document.querySelector('.race-top,.session-stage')
          : document.querySelector('.session-layout') || $('main');
      const available =
        (key === 'side' ? container?.clientWidth : container?.clientHeight) ||
        (key === 'side' ? innerWidth : innerHeight - 100);
      return {
        min: Math.min(key === 'side' ? 110 : 120, available * 0.3),
        max: Math.max(
          60,
          Math.min(key === 'side' ? 600 : available * 0.6, available - (key === 'side' ? 150 : 100))
        )
      };
    };
    const storage = 'simulator-cockpit-v4-' + tab + '-' + mode + '-' + key;
    const current = () =>
      parseFloat(getComputedStyle(root).getPropertyValue('--' + key)) || (key === 'side' ? 220 : 180);
    const change = value => {
      const b = bounds(),
        n = Math.round(Math.max(b.min, Math.min(b.max, value)));
      root.style.setProperty('--' + key, n + 'px');
      el.setAttribute('aria-valuenow', n);
      el.setAttribute('aria-valuemin', Math.round(b.min));
      el.setAttribute('aria-valuemax', Math.round(b.max));
      try {
        localStorage.setItem(storage, n);
      } catch {}
    };
    let initial =
      key === 'bottom'
        ? Math.round((document.querySelector('.session-layout') || $('main')).clientHeight * 0.54)
        : current();
    try {
      initial = Number(localStorage.getItem(storage)) || initial;
    } catch {}
    change(initial);
    let drag = null;
    const move = e => {
      if (drag && e.pointerId === drag.pointer) change(drag.size + drag.at - e[axis]);
    };
    const end = () => {
      drag = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      document.body.classList.remove('panel-dragging');
    };
    el._releaseDrag = end;
    el.onpointerdown = e => {
      if (e.button !== 0) return;
      e.preventDefault();
      el.focus({ preventScroll: true });
      drag = { at: e[axis], size: current(), pointer: e.pointerId };
      try {
        el.setPointerCapture(e.pointerId);
      } catch {}
      document.body.classList.add('panel-dragging');
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', end);
    };
    el.onlostpointercapture = end;
    el.onkeydown = e => {
      const keys = key === 'side' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
      if (keys.includes(e.key)) {
        e.preventDefault();
        change(current() + (e.key === keys[0] ? 10 : -10));
      }
    };
  }
}
window.addEventListener('pagehide', () => {
  persistView();
  persistAutoDrafts();
  if (token) api({ action: 'presence', visible: false }, { keepalive: true }).catch(() => {});
});
// non più di 60 disegni al secondo sugli schermi veloci (docs/prestazioni.md, «Giro 6 dell'Area 16»)
const ritmo = creaRitmo();
function frame(ora) {
  requestAnimationFrame(frame);
  if (!ritmo(ora)) return;
  if (opened && !document.hidden) {
    if (tab === 'Gara') draw(data, follow, followCamera, received);
    else if (['Libere', 'Qualifiche'].includes(tab)) draw(testingData(), follow, followCamera, received);
  }
}
requestAnimationFrame(frame);

const {
  eventPage,
  getSessionSetup,
  lapTime,
  sessionsPage,
  telemetryPage,
  testingData,
  testingMode,
  updateEventBoard,
  updateSessions
} = createSessionPages({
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
  updateSessionReports,
  get data() {
    return data;
  },
  set data(v) {
    data = v;
  },
  get tab() {
    return tab;
  },
  set tab(v) {
    tab = v;
  }
});
window.addEventListener('resize', () => {
  if (['Gara', 'Libere', 'Qualifiche'].includes(tab) && $('split-height') && !isCompact()) installSplitters();
});

// The host sends {system, content} objects, not a numeric inset. Keep both layers.
function applySimulatorInsets(insets = {}) {
  for (const side of ['top', 'bottom', 'left', 'right']) {
    const value = insets[side],
      valid = n => (Number.isFinite(n) ? Math.max(0, Math.min(180, n)) : 0);
    const n = typeof value === 'number' ? valid(value) : valid(value?.system) + valid(value?.content);
    document.documentElement.style.setProperty('--safe-' + side, n + 'px');
  }
}
function fitSimulatorViewport() {
  const height = Math.min(innerHeight, window.visualViewport?.height || innerHeight);
  document.documentElement.style.setProperty('--simulator-height', Math.max(1, height) + 'px');
}
let navigatingBack = false;
async function exitGame() {
  persistView();
  persistAutoDrafts();
  await flushAutoSaves();
  await bozze.commandTail;
  persistAutoDrafts();
  if (token) api({ action: 'presence', visible: false }, { keepalive: true }).catch(() => {});
  parent.postMessage({ type: 'arcade:exit' }, location.origin);
}
async function navigateBack() {
  if (navigatingBack) return;
  navigatingBack = true;
  try {
    if ($('modal').open) {
      await flushAutoSaves();
      $('modal').close();
      return;
    }
    const connected = document.querySelector('.connected[open]');
    if (connected) {
      connected.open = false;
      return;
    }
    if (opened && tab !== 'Paddock') {
      await flushAutoSaves();
      tab = 'Paddock';
      render();
      return;
    }
    await exitGame();
  } finally {
    navigatingBack = false;
  }
}
$('modal').addEventListener('cancel', e => {
  e.preventDefault();
  navigateBack();
});
window.visualViewport?.addEventListener('resize', fitSimulatorViewport);
window.addEventListener('resize', fitSimulatorViewport);
fitSimulatorViewport();
