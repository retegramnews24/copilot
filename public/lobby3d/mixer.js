export function buildVolumes(kit) {
  const { dock, el, touch, unlockCinemaSound } = kit;
  // curva: come passare dal cursore (0-100) al volume vero (0-1) e indietro; senza, il volume è il cursore diviso 100
  function volumeControl(label, key, fallback, onInput, curva = null) {
    const daCursore = c => (curva ? curva().volumeDaCursore(c) : c / 100);
    const aCursore = v => (curva ? curva().cursoreDaVolume(v) : Math.round(v * 100));
    const wrap = document.createElement('label'),
      input = document.createElement('input'),
      out = document.createElement('span');
    // sul telefono senza riquadro scuro, giallo come i tasti
    wrap.style.cssText = touch
      ? 'display:flex;align-items:center;gap:6px;color:#ffd77a;text-shadow:0 0 3px #000,0 1px 2px #000;font:600 13px system-ui'
      : 'display:flex;align-items:center;gap:6px;padding:5px 9px;background:#18151ded;color:white;border-radius:8px;font:12px system-ui';
    if (touch) label = '🔊 ' + label;
    wrap.append(document.createTextNode(label), input, out);
    input.type = 'range';
    input.min = 0;
    input.max = 100;
    input.step = 1;
    input.style.width = '80px';
    function read() {
      if (!key) return fallback;
      try {
        const v = localStorage.getItem(key);
        return v === null ? fallback : Math.max(0, Math.min(1, Number(v)));
      } catch {
        return fallback;
      }
    }
    function sync() {
      input.value = String(aCursore(read()));
      out.textContent = input.value + '%';
    }
    input.oninput = () => {
      const v = daCursore(Number(input.value));
      try {
        if (key) localStorage.setItem(key, String(v));
      } catch {}
      out.textContent = input.value + '%';
      onInput(v);
    };
    sync();
    return { wrap, input, out, read, sync };
  }
  let cinemaLevel = 1,
    heard = 0,
    lastYT = -1;
  // volumi: sul telefono in cima alla colonna dei tasti, in basso a sinistra (compaiono solo vicino a chi suona)
  const mixPanel = document.createElement('div');
  mixPanel.style.cssText = touch
    ? 'display:grid;gap:4px;justify-items:start;order:1'
    : 'position:absolute;bottom:calc(var(--ui-safe-bottom,0px) + 48px);right:8px;display:grid;gap:4px';
  const cinemaVolume = volumeControl('Cinema', 'club3d-cinema-volume', 0.85, v => {
    cinemaLevel = v;
    unlockCinemaSound();
  });
  // la radio del bancone ha un volume solo, lo stesso del Lunapark (radio.js); il cursore va a passi dell'1% e il
  // volume vero sale piano all'inizio, preciso ai volumi bassi (la curva sta in radio.js)
  const curvaRadio = () =>
    window.binottolandClubRadio?.volumeDaCursore
      ? window.binottolandClubRadio
      : { volumeDaCursore: c => c / 100, cursoreDaVolume: v => Math.round(v * 100) };
  const radioVolume = volumeControl(
    'Radio',
    'club-radio-volume',
    0.5,
    v => window.binottolandClubRadio?.setClubVolume(v),
    curvaRadio
  );
  cinemaLevel = cinemaVolume.read();
  mixPanel.append(cinemaVolume.wrap, radioVolume.wrap);
  (touch ? dock : el).append(mixPanel);
  return {
    cinemaVolume,
    mixPanel,
    radioVolume,
    volumeControl,
    get cinemaLevel() {
      return cinemaLevel;
    },
    set cinemaLevel(v) {
      cinemaLevel = v;
    },
    get heard() {
      return heard;
    },
    set heard(v) {
      heard = v;
    },
    get lastYT() {
      return lastYT;
    },
    set lastYT(v) {
      lastYT = v;
    }
  };
}
