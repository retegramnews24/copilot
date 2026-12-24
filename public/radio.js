(() => {
  const $ = id => document.getElementById(id),
    plain = $('radio-audio'),
    screen = $('radio-panel'),
    toggle = $('radio-toggle'),
    play = $('radio-play'),
    bigPlay = $('radio-play-big'),
    label = $('radio-label'),
    status = $('radio-status'),
    star = $('radio-favorite'),
    volume = $('radio-volume'),
    list = $('radio-list'),
    search = $('radio-search'),
    more = $('radio-more');
  // Second player for stations that allow analysis (CORS): its sound goes through Web Audio, so the
  // equaliser follows the music. Other stations keep the plain player: routing them would mute them.
  const fx = document.createElement('audio');
  fx.preload = 'none';
  fx.setAttribute('playsinline', '');
  fx.crossOrigin = 'anonymous';
  plain.after(fx);
  let audio = plain,
    ctx = null,
    analyser = null,
    bins = null,
    bands = [],
    fxFailed = new Set();
  // iPhone: il volume di un elemento audio non si cambia da programma (resta sempre al massimo). Il lettore con CORS
  // (fx) passa da Web Audio: lì il volume è un regolatore (volumeNode) e funziona ovunque. Il lettore semplice non si può
  // far passare da Web Audio (resterebbe muto): quando il suo volume è quasi zero lo si mette in muto, che su iPhone vale.
  let volumeNode = null,
    fxLevel = 1,
    plainLevel = 1;
  function setFx(v) {
    fxLevel = v;
    if (volumeNode) {
      fx.volume = 1;
      volumeNode.gain.value = v;
    } else fx.volume = v;
  }
  function setPlain(v) {
    plainLevel = v;
    plain.volume = v;
    plain.muted = v < 0.02;
  }
  // HLS (.m3u8): the browser's own HLS player hands Web Audio only silence (desktop Chrome). Played through
  // hls.js (Media Source) the analyser receives the real sound. Loaded on demand; plain player if it fails.
  const isHls = url => /\.m3u8?($|[?#])/i.test(url);
  let hls = null,
    hlsLoader = null;
  function loadHls() {
    if (window.Hls) return Promise.resolve(window.Hls);
    if (!window.MediaSource) return Promise.reject(Error('no MSE'));
    hlsLoader ??= new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'vendor/hls.min.js?v=7c47cd97d7';
      s.async = true;
      s.onload = () => (window.Hls ? resolve(window.Hls) : reject(Error()));
      s.onerror = () => {
        hlsLoader = null;
        reject(Error());
      };
      document.head.append(s);
    });
    return hlsLoader;
  }
  function dropHls() {
    if (hls) {
      try {
        hls.destroy();
      } catch {}
      hls = null;
    }
  }
  const CENTERS = [31, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
  const hosts = [
    'https://de1.api.radio-browser.info',
    'https://nl1.api.radio-browser.info',
    'https://at1.api.radio-browser.info'
  ];
  function readLocal(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value ?? fallback;
    } catch {
      return fallback;
    }
  }
  function saveLocal(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }
  // Stazioni senza permesso CORS (docs/radio.md): il lettore con l'equalizzatore non le può suonare. Prima si scopriva a
  // ogni apertura dell'app (un tentativo a vuoto e un errore in Console, es. Rai Radio 1); ora il telefono se lo ricorda
  // per 30 giorni, solo quando il lettore semplice poi suona davvero (un errore di rete passeggero non conta).
  const NO_CORS_KEY = 'binottoland-radio-nocors',
    NO_CORS_DAYS = 30;
  {
    const now = Date.now(),
      list = readLocal(NO_CORS_KEY, {});
    for (const [url, at] of Object.entries(list && typeof list === 'object' ? list : {}))
      if (now - at < NO_CORS_DAYS * 86400000) fxFailed.add(url);
  }
  function rememberNoCors() {
    const url = current?.urls[streamIndex];
    if (audio !== plain || !url || !fxFailed.has(url)) return;
    const list = readLocal(NO_CORS_KEY, {}),
      now = Date.now(),
      kept = Object.entries(list && typeof list === 'object' ? list : {})
        .filter(([u, at]) => u !== url && now - at < NO_CORS_DAYS * 86400000)
        .slice(-49);
    saveLocal(NO_CORS_KEY, Object.fromEntries([...kept, [url, now]]));
  }
  function normalize(raw) {
    if (!raw || typeof raw.name !== 'string' || !raw.name.trim()) return null;
    // The page is HTTPS, so only HTTPS audio can play. Stations listed as http:// are tried as https://
    // on the same address: many servers answer both (Rai, 105, R101…). Real https URLs come first.
    const candidates = [...(Array.isArray(raw.urls) ? raw.urls : []), raw.url_resolved, raw.url].filter(
      x => typeof x === 'string' && x.length <= 2048
    );
    const secure = x => {
      try {
        const u = new URL(x);
        if (u.protocol === 'https:') return u.href;
        if (u.protocol === 'http:') {
          u.protocol = 'https:';
          return u.href;
        }
      } catch {}
      return null;
    };
    const urls = [
      ...new Set(
        [...candidates.filter(x => /^https:/i.test(x)), ...candidates.filter(x => /^http:/i.test(x))]
          .map(secure)
          .filter(Boolean)
      )
    ];
    if (!urls.length) return null;
    const tags = (
      typeof raw.tags === 'string' ? raw.tags.split(',') : Array.isArray(raw.tags) ? raw.tags : []
    )
      .map(t => String(t).trim())
      .filter(Boolean)
      .slice(0, 3);
    return {
      id: String(raw.id || raw.stationuuid || urls[0]),
      name: raw.name.trim().slice(0, 80),
      urls,
      country: String(raw.country || raw.countrycode || '').slice(0, 40),
      tags,
      // Radio Browser's last check failed: still listed (it may be back), marked in the list.
      down: raw.down === true || raw.lastcheckok === 0
    };
  }
  const stored = readLocal('binottoland-radio-favorites', []);
  let favorites = (Array.isArray(stored) ? stored : []).map(normalize).filter(Boolean),
    current = normalize(readLocal('binottoland-radio-last', null));
  // Lists: Italy and world loaded on demand; search results replace the list while the field has text.
  const lists = { it: [], world: [] },
    loadedList = { it: false, world: false };
  let tab = readLocal('binottoland-radio-tab', favorites.length ? 'fav' : 'it'),
    results = null,
    shown = 60,
    searchTimer = null,
    searchSerial = 0;
  let loading = false,
    streamIndex = 0,
    attempt = 0,
    watchdog,
    wantsPlay = false,
    pending = false,
    playbackMessage = '',
    directoryMessage = '';
  // il cursore del volume va da 0 a 100 a passi dell'1% e il volume vero sale piano all'inizio (preciso ai volumi bassi,
  // come la musica della sala poker: volumeDaCursore in lobby3d/sala-poker.js). Si ricorda il volume vero (0-1), così
  // chi l'aveva già scelto lo ritrova uguale; il cursore lo mostra in un altro punto.
  const volumeDaCursore = c => Math.pow(Math.max(0, Math.min(100, Number(c) || 0)) / 100, 2.6);
  const cursoreDaVolume = v => Math.round(100 * Math.pow(Math.max(0, Math.min(1, Number(v) || 0)), 1 / 2.6));
  const saved = Number(readLocal('binottoland-radio-volume', 0.7)),
    startVolume = Number.isFinite(saved) ? Math.min(1, Math.max(0, saved)) : 0.7;
  setPlain(startVolume);
  setFx(startVolume);
  volume.value = String(cursoreDaVolume(startVolume));
  let track = '',
    metadataEpoch = 0,
    metadataTimer = null,
    metadataPending = false,
    metadataMisses = 0;
  const trackBox = $('radio-now-playing'),
    trackLabel = $('radio-track'),
    nowName = $('radio-now-name'),
    nowTrack = $('radio-now-track');
  // Radio bar: one scrolling line with station · song · description · genre (whatever the stream sends).
  let streamInfo = null;
  function showTrack(data) {
    const title = typeof data === 'string' ? data : data?.title;
    track = typeof title === 'string' ? title.trim().slice(0, 240) : '';
    trackLabel.textContent = track;
    streamInfo = data && typeof data === 'object' ? data : null;
    nowTrack.textContent = [track, streamInfo?.description, streamInfo?.genre].filter(Boolean).join(' · ');
    trackBox.hidden = true;
    renderMarquee();
  }
  function renderMarquee() {
    const seen = new Set(),
      parts = [];
    // Catalogue info (country, genres) is always there, so the line has content even without a song.
    const catalogue = current
      ? [current.country, (current.tags || []).join(', ')].filter(Boolean).join(' · ')
      : '';
    for (const part of [
      current?.name || 'Radio',
      wantsPlay ? track : '',
      wantsPlay ? streamInfo?.name : '',
      wantsPlay ? streamInfo?.description : '',
      wantsPlay && streamInfo?.genre ? 'Genere: ' + streamInfo.genre : '',
      catalogue
    ])
      if (part && !seen.has(part.toLowerCase())) {
        seen.add(part.toLowerCase());
        parts.push(part);
      }
    const text = parts.join('   •   ');
    if (label.dataset.text === text) return;
    label.dataset.text = text;
    const inner = document.createElement('span');
    inner.className = 'marquee-inner';
    inner.textContent = text;
    label.replaceChildren(inner);
    // Scroll only when it does not fit; the text is doubled so the loop is seamless.
    const fit = () => {
      label.classList.remove('marquee');
      inner.textContent = text;
      const overflow = inner.scrollWidth > label.clientWidth + 2;
      label.classList.toggle('marquee', overflow);
      if (overflow) {
        inner.textContent = text + '   •   ' + text + '   •   ';
        label.style.setProperty('--marquee-duration', Math.max(10, text.length * 0.28) + 's');
      }
    };
    fit();
    requestAnimationFrame(fit);
  }
  function stopMetadata(clear = true) {
    metadataEpoch++;
    metadataMisses = 0;
    clearTimeout(metadataTimer);
    metadataTimer = null;
    metadataPending = false;
    if (clear) showTrack('');
  }
  async function loadMetadata() {
    clearTimeout(metadataTimer);
    metadataTimer = null;
    if (
      !wantsPlay ||
      document.hidden ||
      !allowed() ||
      !current ||
      metadataPending ||
      typeof window.binottolandRadioMetadata !== 'function'
    )
      return;
    const epoch = metadataEpoch,
      station = current.id;
    metadataPending = true;
    try {
      const data = await window.binottolandRadioMetadata(station);
      if (epoch === metadataEpoch && current?.id === station && wantsPlay) showTrack(data);
    } catch {
      if (epoch === metadataEpoch) showTrack('');
    } finally {
      // No song yet (just connected, or a request too close to the previous one): retry soon, then every minute.
      if (epoch === metadataEpoch) {
        metadataPending = false;
        metadataMisses = track ? 0 : metadataMisses + 1;
        if (wantsPlay && !document.hidden)
          metadataTimer = setTimeout(loadMetadata, !track && metadataMisses <= 4 ? 15000 : 60000);
      }
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopMetadata(false);
    else if (wantsPlay) {
      loadMetadata();
      startViz();
    }
  });
  const allowed = () => !$('app-shell').hidden;

  // Equaliser: 10 octave bands (bass left, treble right) in the character's shirt and shorts colours.
  const vizzes = [...document.querySelectorAll('.radio-viz')],
    bars = vizzes.map(v => [...v.children]);
  function applyColors() {
    const outfit = readLocal('labyrinth-appearance', null),
      hex = v => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : null);
    for (const v of vizzes) {
      v.style.setProperty('--viz-a', hex(outfit?.shirt) || '#66b8cf');
      v.style.setProperty('--viz-b', hex(outfit?.shorts) || '#3c62a3');
    }
  }
  applyColors();
  addEventListener('storage', applyColors);
  let frame = 0,
    tick = 0,
    silentFrames = 0;
  const peaks = CENTERS.map(() => 0.12),
    floors = CENTERS.map(() => 0);
  // (19 dicembre 2026: ogni cambio di stile costringe il browser a ricalcolare gli stili della pagina; col processore
  // rallentato 4 volte nei DevTools la pagina passava il 15% del tempo lì, e queste barre erano 18 cambi a fotogramma.
  // Ora al massimo 30 volte al secondo e solo le barre che cambiano davvero)
  const setBars = values => {
    for (const set of bars)
      set.forEach((bar, i) => {
        const t = `scaleY(${values[i]})`;
        if (bar.style.transform !== t) bar.style.transform = t;
      });
  };
  const setMode = mode => {
    for (const v of vizzes) if (v.dataset.mode !== mode) v.dataset.mode = mode;
  };
  let lastViz = 0;
  // When the sound cannot be analysed: a simulated spectrum shaped like music, a kick every beat (~120 bpm)
  // in the bass, a snare on the off-beat in the mids, lively treble; fast rise and slow fall like a real meter.
  const fake = CENTERS.map(() => 0.2);
  let beatAt = 0,
    nextBeat = 0,
    period = 500;
  function fakeBars(now) {
    if (now >= nextBeat) {
      beatAt = now;
      period = 480 + Math.random() * 60;
      nextBeat = now + period;
    }
    const since = now - beatAt,
      kick = Math.exp(-since / 120),
      snare = Math.exp(-Math.abs(since - period / 2) / 90);
    return fake.map((v, i) => {
      const low = Math.max(0, 1 - i / 4),
        mid = Math.max(0, 1 - Math.abs(i - 5) / 2.5),
        high = Math.max(0, (i - 5) / 4);
      const target = Math.min(
        1,
        0.16 +
          0.72 * low * kick +
          0.5 * mid * snare +
          Math.random() * (0.12 + 0.22 * mid + 0.3 * high) +
          0.1 * low * (1 - kick)
      );
      fake[i] = target > v ? v + (target - v) * 0.55 : v + (target - v) * 0.1;
      return fake[i].toFixed(3);
    });
  }
  function drawViz(now = performance.now()) {
    frame = 0;
    if (!vizzes.length) return;
    if (now - lastViz < 32) {
      frame = requestAnimationFrame(drawViz);
      return;
    }
    lastViz = now;
    if (++tick % 60 === 0) applyColors();
    const live = wantsPlay && !pending && !document.hidden;
    if (live && audio === fx && analyser) {
      analyser.getByteFrequencyData(bins);
      // Some streams (e.g. HLS on desktop Chrome) reach Web Audio as pure zeros: after ~2 s switch to the beat animation.
      let any = false;
      for (let k = 1; k < bins.length; k += 8)
        if (bins[k]) {
          any = true;
          break;
        }
      silentFrames = any ? 0 : silentFrames + 1;
    }
    if (live && audio === fx && analyser && silentFrames < 45) {
      // Each band is scaled to its own recent range (slow-falling peak, slow-rising floor), so mids and
      // treble move as much as the bass even on stations with little high-frequency energy.
      setBars(
        bands.map(([a, b], i) => {
          let sum = 0;
          for (let k = a; k <= b; k++) sum += bins[k];
          const v = sum / (b - a + 1) / 255;
          peaks[i] = Math.max(v, peaks[i] * 0.996, 0.12);
          floors[i] = v < floors[i] ? v : floors[i] + (v - floors[i]) * 0.003;
          const level = Math.max(0, Math.min(1, (v - floors[i]) / Math.max(0.08, peaks[i] - floors[i])));
          return (0.18 + 0.82 * Math.pow(level, 1.3)).toFixed(3);
        })
      );
      setMode('live');
    } else if (live) {
      setBars(fakeBars(performance.now()));
      setMode('beat');
    } else {
      setBars(CENTERS.map(() => 0.25));
      setMode('');
      return;
    }
    frame = requestAnimationFrame(drawViz);
  }
  function startViz() {
    applyColors();
    if (!frame) frame = requestAnimationFrame(drawViz);
  }
  window.binottolandRadioLevels = () =>
    audio === fx && analyser ? (analyser.getByteFrequencyData(bins), [...bins]) : null;
  // Radio del bancone: una sola per la Lobby 3D e il Lunapark. Suona diretta, uguale in tutte le sale e nel parco, con
  // un volume solo (scelta del proprietario, 3 dicembre 2026: prima nella Lobby usciva da 16 casse col volume che calava
  // con la distanza, e allontanandosi non si sentiva; nel parco aveva un volume suo). Al cinema la spegne la Lobby 3D
  // con setClubGain. Il volume parte da quello che il proprietario aveva tarato nel parco (0,5).
  const CLUB_VOLUME_KEY = 'club-radio-volume',
    CLUB_STATION_KEY = 'club-radio-stazione';
  try {
    const parco = localStorage.getItem('lunapark-radio-volume');
    if (localStorage.getItem(CLUB_VOLUME_KEY) === null && parco !== null)
      localStorage.setItem(CLUB_VOLUME_KEY, parco);
  } catch {}
  const savedClubVolume = () => {
    const v = Number(readLocal(CLUB_VOLUME_KEY, 0.5));
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.5;
  };
  function ensureGraph() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      const source = ctx.createMediaElementSource(fx);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);
      volumeNode = ctx.createGain();
      analyser.connect(volumeNode);
      volumeNode.connect(ctx.destination);
      setFx(fxLevel);
      bins = new Uint8Array(analyser.frequencyBinCount);
      const hz = ctx.sampleRate / analyser.fftSize;
      bands = CENTERS.map(c => {
        const a = Math.max(1, Math.floor(c / Math.SQRT2 / hz)),
          b = Math.min(bins.length - 1, Math.max(a, Math.ceil((c * Math.SQRT2) / hz)));
        return [a, b];
      });
      return true;
    } catch {
      ctx = null;
      analyser = null;
      return false;
    }
  }

  // Full-screen radio: search, tabs, station list with favourites. No pop-ups.
  const isFav = station => !!station && favorites.some(s => s.id === station.id);
  function toggleFav(station) {
    if (!station) return;
    favorites = isFav(station) ? favorites.filter(s => s.id !== station.id) : [...favorites, station];
    saveLocal('binottoland-radio-favorites', favorites);
    renderList();
    update();
  }
  function stationsInView() {
    if (results) return results;
    return tab === 'fav' ? favorites : lists[tab];
  }
  function renderList() {
    for (const b of document.querySelectorAll('[data-radio-tab]')) {
      const on = !results && b.dataset.radioTab === tab;
      b.setAttribute('aria-selected', String(on));
      b.classList.toggle('active', on);
    }
    const all = stationsInView(),
      page = all.slice(0, shown);
    list.replaceChildren(
      ...page.map(station => {
        const row = document.createElement('div');
        row.className = 'radio-row' + (current?.id === station.id ? ' playing' : '');
        row.setAttribute('role', 'listitem');
        const pick = document.createElement('button');
        pick.type = 'button';
        pick.className = 'radio-pick';
        const name = document.createElement('strong');
        name.textContent = station.name;
        const info = document.createElement('small');
        info.textContent =
          (station.down ? '⚠ ultimo controllo non riuscito · ' : '') +
          ([station.country, ...(station.tags || [])].filter(Boolean).join(' · ') || 'Radio');
        if (station.down) row.classList.add('down');
        pick.append(name, info);
        pick.onclick = () => {
          if (selector) {
            if (!selector(station.id)) {
              status.textContent = 'Radio condivisa scollegata.';
              return;
            }
            sharedCache.set(station.id, station);
            closeScreen();
            return;
          }
          current = station;
          saveLocal('binottoland-radio-last', current);
          streamIndex = 0;
          startStream();
          renderList();
        };
        const fav = document.createElement('button');
        fav.type = 'button';
        fav.className = 'radio-star';
        fav.textContent = isFav(station) ? '★' : '☆';
        fav.setAttribute(
          'aria-label',
          (isFav(station) ? 'Rimuovi dai' : 'Aggiungi ai') + ' preferiti: ' + station.name
        );
        fav.onclick = () => toggleFav(station);
        row.append(pick, fav);
        return row;
      })
    );
    // More is available while there are unseen stations loaded, or further pages on Radio Browser.
    const morePages = results
      ? !searchDone
      : tab !== 'fav' && !!paging[tab] && !paging[tab].done && loadedList[tab];
    more.hidden = all.length <= shown && !morePages;
    if (!all.length && !loading) {
      const p = document.createElement('p');
      p.className = 'hint';
      p.textContent = results
        ? 'Nessuna radio trovata.'
        : tab === 'fav'
          ? 'Nessun preferito: tocca ☆ accanto a una radio.'
          : 'Elenco vuoto: tocca Aggiorna elenco.';
      list.append(p);
    }
  }
  async function query(path) {
    for (const host of hosts) {
      try {
        const r = await fetch(host + path, { signal: AbortSignal.timeout(8000) });
        if (!r.ok) throw Error();
        const data = await r.json();
        if (!Array.isArray(data)) throw Error();
        const unique = new Map();
        for (const raw of data) {
          const s = normalize(raw);
          if (s && !unique.has(s.id)) unique.set(s.id, s);
        }
        return [...unique.values()];
      } catch {}
    }
    throw Error('Elenco non raggiungibile.');
  }
  // Pages of 500 from Radio Browser, most listened first; "Mostra altre" fetches the next page at the end.
  // Every station of the catalogue: http ones are upgraded to https, those failing the last check are marked.
  const PAGE = 500,
    base = 'order=clickcount&reverse=true&limit=' + PAGE;
  const QUERY = {
    it: offset => `/json/stations/search?countrycode=IT&${base}&offset=${offset}`,
    world: offset => `/json/stations/search?${base}&offset=${offset}`
  };
  const paging = { it: { offset: 0, done: false }, world: { offset: 0, done: false } };
  const addUnique = (into, items) => {
    const seen = new Set(into.map(s => s.id));
    for (const s of items)
      if (!seen.has(s.id)) {
        seen.add(s.id);
        into.push(s);
      }
    return into;
  };
  async function loadList(which, force = false) {
    if (which === 'fav' || (loadedList[which] && !force) || loading || !allowed()) return;
    if (force) {
      lists[which] = [];
      paging[which] = { offset: 0, done: false };
      shown = 60;
    }
    await nextPage(which);
    loadedList[which] = true;
  }
  async function nextPage(which) {
    const p = paging[which];
    if (!p || p.done || loading) return;
    loading = true;
    directoryMessage = 'Caricamento radio…';
    update();
    renderList();
    try {
      const page = await query(QUERY[which](p.offset));
      p.offset += PAGE;
      p.done = page.length === 0;
      addUnique(lists[which], page);
      directoryMessage = lists[which].length + ' radio';
    } catch (e) {
      directoryMessage = e.message + ' Riprova.';
    } finally {
      loading = false;
      update();
      renderList();
    }
  }
  // Search by name and by genre/tag, merged, also in pages.
  let searchQuery = '',
    searchOffset = 0,
    searchDone = false;
  async function searchPage(serial) {
    const enc = encodeURIComponent(searchQuery),
      off = searchOffset;
    const [byName, byTag] = await Promise.all([
      query(
        `/json/stations/search?name=${enc}&${base.replace('limit=' + PAGE, 'limit=300')}&offset=${off}`
      ).catch(() => []),
      query(
        `/json/stations/search?tag=${enc}&${base.replace('limit=' + PAGE, 'limit=300')}&offset=${off}`
      ).catch(() => [])
    ]);
    if (serial !== searchSerial) return;
    searchOffset += 300;
    searchDone = byName.length < 300 && byTag.length < 300;
    addUnique(results, [...byName, ...byTag]);
  }
  async function runSearch(text) {
    const serial = ++searchSerial,
      q = text.trim();
    if (q.length < 2) {
      results = null;
      directoryMessage = '';
      shown = 60;
      update();
      renderList();
      return;
    }
    searchQuery = q;
    searchOffset = 0;
    searchDone = false;
    results = [];
    shown = 60;
    directoryMessage = 'Ricerca…';
    update();
    renderList();
    try {
      await searchPage(serial);
    } catch {
      if (serial === searchSerial) directoryMessage = 'Ricerca non riuscita. Riprova.';
    }
    if (serial === searchSerial) {
      directoryMessage = results.length
        ? results.length + (searchDone ? '' : '+') + ' radio trovate'
        : 'Nessuna radio trovata.';
      update();
      renderList();
    }
  }
  // Quick genres: one tap searches by tag.
  for (const b of document.querySelectorAll('[data-radio-genre]'))
    b.onclick = () => {
      search.value = b.dataset.radioGenre;
      clearTimeout(searchTimer);
      runSearch(search.value);
    };
  search.oninput = () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => runSearch(search.value), 400);
  };
  search.onkeydown = e => {
    if (e.key === 'Enter') {
      clearTimeout(searchTimer);
      runSearch(search.value);
      search.blur();
    }
  };
  for (const b of document.querySelectorAll('[data-radio-tab]'))
    b.onclick = () => {
      tab = b.dataset.radioTab;
      saveLocal('binottoland-radio-tab', tab);
      search.value = '';
      results = null;
      shown = 60;
      directoryMessage = '';
      renderList();
      update();
      loadList(tab);
    };
  // Show 60 more; at the end of what is loaded, fetch the next page first.
  more.onclick = async () => {
    const all = stationsInView();
    if (shown >= all.length) {
      if (results && !searchDone) {
        const serial = searchSerial;
        directoryMessage = 'Ricerca…';
        update();
        await searchPage(serial);
        directoryMessage = results.length + (searchDone ? '' : '+') + ' radio trovate';
      } else if (!results && paging[tab]) await nextPage(tab);
    }
    shown += 60;
    renderList();
    update();
  };
  $('radio-reload').onclick = () => {
    if (results) runSearch(search.value);
    else loadList(tab, true);
  };
  function openScreen() {
    if (!allowed()) return;
    screen.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('radio-open');
    renderList();
    loadList(tab);
  }
  function closeScreen() {
    if (selector) {
      selector = null;
      dialog.close();
      panelAnchor.after(screen);
      screen.querySelector('h2').textContent = 'Radio';
    }
    screen.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('radio-open');
  }
  toggle.onclick = () => (screen.hidden ? openScreen() : closeScreen());
  $('radio-close').onclick = closeScreen;
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !screen.hidden) closeScreen();
  });

  function update() {
    renderMarquee();
    nowName.textContent = current ? current.name : 'Scegli una radio';
    const favorite = isFav(current);
    star.textContent = favorite ? '★' : '☆';
    star.setAttribute('aria-pressed', String(favorite));
    star.setAttribute('aria-label', favorite ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti');
    star.disabled = !current;
    for (const b of [play, bigPlay]) {
      b.textContent = wantsPlay ? 'Ⅱ' : '▶';
      b.setAttribute('aria-label', wantsPlay ? 'Pausa radio' : 'Avvia radio');
      b.setAttribute('aria-pressed', String(wantsPlay));
      b.setAttribute('aria-busy', String(pending));
    }
    status.textContent = playbackMessage || directoryMessage;
    trackBox.hidden = true;
    document.documentElement.classList.toggle('radio-playing', wantsPlay && !pending);
    if (wantsPlay && !pending) startViz();
    else if (!frame) drawViz();
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState =
          wantsPlay && !pending ? 'playing' : current ? 'paused' : 'none';
      } catch {}
    }
  }
  function silence(el) {
    if (el === fx) dropHls();
    el.pause();
    el.removeAttribute('src');
    el.load();
  }
  function stop(message = 'Radio in pausa.') {
    stopMetadata();
    wantsPlay = false;
    pending = false;
    attempt++;
    clearTimeout(watchdog);
    // non solo in pausa: con l'indirizzo ancora nel lettore il browser continua a riscaricare la stazione, e se è
    // spenta ci riprova all'infinito (centinaia di richieste viste nella Console, 5 dicembre 2026). Si riparte sempre
    // da startStream, che rimette l'indirizzo.
    silence(audio);
    if (hls) silence(fx);
    playbackMessage = message;
    update();
  }
  function nextStream(serial = attempt) {
    if (serial !== attempt || !wantsPlay) return;
    clearTimeout(watchdog);
    // The analysable player failed (often: no CORS). Retry the same stream on the plain player first.
    const url = current?.urls[streamIndex];
    if (audio === fx && url && !fxFailed.has(url)) {
      fxFailed.add(url);
      startStream();
      return;
    }
    if (current && streamIndex + 1 < current.urls.length) {
      streamIndex++;
      startStream();
      return;
    }
    stop('Radio non raggiungibile. Scegli un’altra stazione.');
  }
  function armWatchdog(serial) {
    clearTimeout(watchdog);
    watchdog = setTimeout(() => {
      if (serial === attempt && wantsPlay && pending) nextStream(serial);
    }, 12000);
  }
  async function startStream() {
    if (!current || !allowed()) return;
    stopMetadata();
    const serial = ++attempt;
    clearTimeout(watchdog);
    wantsPlay = true;
    pending = true;
    dropHls();
    silentFrames = 0;
    const url = current.urls[streamIndex];
    let useFx = !fxFailed.has(url) && ensureGraph(),
      Hls = null;
    peaks.fill(0.12);
    floors.fill(0);
    if (useFx) ctx.resume?.().catch(() => {});
    playbackMessage = 'Connessione…';
    update();
    armWatchdog(serial);
    // HLS on the analysable player only through hls.js; otherwise the browser's own player.
    if (useFx && isHls(url)) {
      try {
        Hls = await loadHls();
        if (!Hls.isSupported()) Hls = null;
      } catch {
        Hls = null;
      }
      if (serial !== attempt) return;
      if (!Hls) useFx = false;
    }
    const next = useFx ? fx : plain,
      other = useFx ? plain : fx;
    silence(other);
    audio = next;
    audio.pause();
    if (Hls) {
      hls = new Hls({ lowLatencyMode: false, backBufferLength: 30 });
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data?.fatal && serial === attempt && wantsPlay) nextStream(serial);
      });
      hls.loadSource(url);
      hls.attachMedia(fx);
    } else {
      audio.src = url;
      audio.load();
    }
    if ('mediaSession' in navigator && window.MediaMetadata) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: current.name,
          artist: 'Binottoland · Radio'
        });
      } catch {}
    }
    try {
      await audio.play();
      if (serial !== attempt) return;
      update();
    } catch (error) {
      if (serial !== attempt || !wantsPlay) return;
      if (error.name === 'NotAllowedError') stop('Tocca Play per avviare la radio.');
      else nextStream(serial);
    }
  }
  function resume() {
    if (!allowed() || !current) return;
    streamIndex = 0;
    startStream();
  }
  const playPause = () => {
    if (selector) {
      if (selector(null)) closeScreen();
      return;
    }
    if (!allowed()) return;
    if (wantsPlay) {
      stop();
      return;
    }
    if (!current) {
      openScreen();
      return;
    }
    resume();
  };
  play.onclick = playPause;
  bigPlay.onclick = playPause;
  star.onclick = () => {
    if (allowed()) toggleFav(current);
  };
  volume.oninput = () => {
    if (!Number.isFinite(Number(volume.value))) return;
    const value = volumeDaCursore(volume.value);
    if (sharedMode) setClubVolume(value);
    else {
      const v = Math.min(1, Math.max(0, value));
      setPlain(v);
      setFx(v);
    }
    if (sharedMode) {
      saveLocal(CLUB_VOLUME_KEY, clubVolume);
      window.dispatchEvent(new Event('club-volume-change'));
    } else saveLocal('binottoland-radio-volume', plainLevel);
  };
  // Events from the player that is not in use are ignored.
  for (const el of [plain, fx]) {
    const mine = fn => event => {
      if (event.target === audio) fn(event);
    };
    el.addEventListener(
      'playing',
      mine(() => {
        if (!wantsPlay) {
          audio.pause();
          return;
        }
        pending = false;
        clearTimeout(watchdog);
        rememberNoCors();
        playbackMessage = 'In ascolto · ' + current.name;
        update();
        renderList();
        if (!metadataTimer && !metadataPending) loadMetadata();
      })
    );
    el.addEventListener(
      'pause',
      mine(() => {
        if (!pending && wantsPlay) {
          wantsPlay = false;
          stopMetadata();
          playbackMessage = 'Radio in pausa.';
          clearTimeout(watchdog);
        }
        update();
      })
    );
    const buffering = mine(() => {
      if (!wantsPlay) return;
      pending = true;
      playbackMessage = 'Buffering…';
      update();
      armWatchdog(attempt);
    });
    el.addEventListener('waiting', buffering);
    el.addEventListener('stalled', buffering);
    el.addEventListener(
      'error',
      mine(() => {
        if (audio.getAttribute('src') && wantsPlay) nextStream();
      })
    );
    el.addEventListener(
      'ended',
      mine(() => {
        if (wantsPlay) nextStream();
      })
    );
  }
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('play', resume);
      navigator.mediaSession.setActionHandler('pause', () => stop());
      navigator.mediaSession.setActionHandler('stop', () => stop());
    } catch {}
  }
  let clubVolume = 0.7,
    clubGain = 1,
    roomGain = 1, // 0 nella sala poker: lì suona solo la sua musica (docs/poker.md)
    jukeGain = 1; // 0 mentre suona il jukebox (docs/jukebox.md)
  function setClubVolume(value) {
    clubVolume = Math.max(0, Math.min(1, value));
    volume.value = String(cursoreDaVolume(clubVolume));
    setFx(clubVolume * clubGain * roomGain * jukeGain);
    setPlain(fxLevel);
  }
  let selector = null,
    sharedMode = false,
    sharedId,
    savedPersonal,
    generation = 0;
  const sharedCache = new Map(),
    panelAnchor = document.createComment('radio'),
    dialog = document.createElement('dialog');
  screen.before(panelAnchor);
  document.body.append(dialog);
  dialog.style.cssText =
    'border:0;padding:0;background:transparent;color:inherit;max-width:none;max-height:none';
  // la radio del bancone lasciata accesa riparte da sola; se il telefono blocca l'avvio senza un tocco, parte al primo
  // tocco o tasto. Sul telefono il tocco vale solo quando il dito si alza (touchend, pointerup, click): con il solo
  // pointerdown sull'iPhone non ripartiva mai (8 dicembre 2026). Si ascolta prima della 3D (capture), che i tocchi li usa.
  const unlockShared = () => {
    if (sharedMode && current && sharedId === current.id && !wantsPlay && !selector) resume();
  };
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'])
    document.addEventListener(type, unlockShared, true);
  dialog.oncancel = e => {
    e.preventDefault();
    closeScreen();
  };
  window.binottolandClubRadio = {
    // il volume della radio del bancone: uno solo, ricordato, mosso dal cursore della Lobby 3D (mentre scegli la radio)
    // e da quello del Lunapark (in basso a destra); chi non l'ha mosso lo ritrova uguale dall'altra parte
    clubVolume: savedClubVolume,
    // il cursore (0-100, a passi dell'1%) e il volume vero (0-1): la Lobby 3D e il Lunapark mostrano il cursore
    volumeDaCursore,
    cursoreDaVolume,
    setClubVolume(value) {
      const v = Math.max(0, Math.min(1, Number(value) || 0));
      saveLocal(CLUB_VOLUME_KEY, v);
      if (sharedMode) setClubVolume(v);
      window.dispatchEvent(new Event('club-volume-change'));
    },
    // quanto della radio si sente dove sei: 1 dappertutto, la Lobby 3D lo porta a 0 entrando al cinema
    setClubGain(value) {
      if (value === clubGain) return;
      clubGain = value;
      if (sharedMode) {
        setFx(clubVolume * clubGain * roomGain * jukeGain);
        setPlain(fxLevel);
      }
    },
    // quanto della radio si sente per la stanza: la sala poker la porta a 0 entrando (lì suona la sua musica)
    setRoomGain(value) {
      if (value === roomGain) return;
      roomGain = value;
      if (sharedMode) {
        setFx(clubVolume * clubGain * roomGain * jukeGain);
        setPlain(fxLevel);
      }
    },
    // quanto della radio si sente mentre suona il jukebox (lobby3d/jukebox.js)
    // quanto si sente la musica del club dove sono: 0 al cinema e nella sala poker (la segue il jukebox)
    ambiente: () => clubGain * roomGain,
    setJukeGain(value) {
      if (value === jukeGain) return;
      jukeGain = value;
      if (sharedMode) {
        setFx(clubVolume * clubGain * roomGain * jukeGain);
        setPlain(fxLevel);
      }
    },
    // la scelta della radio del bancone è aperta (la Lobby 3D fa vedere il volume solo allora)
    choosing: () => !!selector,
    // titolo: la stessa lista serve anche alla musica della sala poker (sala-poker.js), con la sua stazione
    // preferiti: si apre sulla scheda dei preferiti della radio (la musica della sala poker, scelta del proprietario)
    choose(send, titolo = 'Radio del bancone', { preferiti = false } = {}) {
      if (!allowed() || !sharedMode || selector) return;
      selector = send;
      if (preferiti) {
        tab = 'fav';
        search.value = '';
        results = null;
        shown = 60;
        directoryMessage = '';
      }
      dialog.append(screen);
      dialog.showModal();
      openScreen();
      screen.querySelector('h2').textContent = titolo;
      volume.value = String(cursoreDaVolume(clubVolume));
      bigPlay.textContent = '■';
      bigPlay.setAttribute('aria-label', 'Spegni la radio condivisa');
    },
    // una stazione dalla sua id (nome e indirizzi https): la usa la musica della sala poker, che ha il suo lettore
    async stazione(id) {
      if (!id) return null;
      const station =
        sharedCache.get(id) ||
        favorites.find(s => s.id === id) ||
        (await query('/json/stations/byuuid/' + encodeURIComponent(id)))[0];
      if (station) sharedCache.set(id, station);
      return station ? { id, name: station.name, urls: station.urls } : null;
    },
    async sync(active, id) {
      if (active === sharedMode && (!active || id === sharedId)) return;
      const serial = ++generation;
      if (active && !sharedMode) {
        savedPersonal = { current, playing: wantsPlay, volume: plainLevel };
        stop();
        setClubVolume(savedClubVolume());
      }
      sharedMode = active;
      sharedId = id;
      if (!active) {
        if (selector) closeScreen();
        stop();
        const back = savedPersonal?.volume ?? startVolume;
        setPlain(back);
        setFx(back);
        volume.value = String(cursoreDaVolume(back));
        current = savedPersonal?.current ?? null;
        if (savedPersonal?.playing) resume();
        savedPersonal = null;
        update();
        return;
      }
      stop();
      current = null;
      update();
      if (!id) return;
      // la stazione del bancone si ricorda anche sul dispositivo (nome e indirizzi): riaprendo l'app parte subito, senza
      // aspettare l'elenco delle radio, e anche quando l'elenco non risponde (8 dicembre 2026)
      const ricordata = normalize(readLocal(CLUB_STATION_KEY, null));
      try {
        const station =
          sharedCache.get(id) ||
          (ricordata?.id === id ? ricordata : null) ||
          favorites.find(s => s.id === id) ||
          (await query('/json/stations/byuuid/' + encodeURIComponent(id)))[0];
        if (serial !== generation || !station) return;
        sharedCache.set(id, station);
        saveLocal(CLUB_STATION_KEY, station);
        current = station;
        resume();
      } catch {
        if (serial === generation) {
          sharedId = undefined;
          status.textContent = 'Stazione condivisa non raggiungibile.';
          // l'elenco delle radio non risponde: si riprova tra 15 secondi, finché la Lobby è aperta
          setTimeout(() => {
            if (serial === generation && sharedMode && sharedId === undefined)
              window.binottolandClubRadio.sync(true, id);
          }, 15000);
        }
      }
    },
    loadHls
  };
  update();
  renderList();
  // Last station is HLS: fetch hls.js now, so Play starts right away.
  if (current?.urls.some(isHls)) loadHls().catch(() => {});
})();
