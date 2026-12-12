// Misure della Lobby 3D (Debug → Misure): fotogrammi al secondo, disegni, triangoli, texture, luci accese.
// Prima in lobby3d.js (docs/pulizia-codice.md, tappa 14.14).
// Disegni e triangoli sono quelli di tutto il fotogramma (12 dicembre 2026): con la Alta il bagliore disegna in più
// passaggi e three.js contava solo l'ultimo (la tabella diceva «disegni 1»). Con la tabella accesa i conti di three.js
// non si azzerano a ogni disegno ma a ogni fotogramma (countStats), e c'è il tempo di lavoro del fotogramma.
export function createStats({ el, renderer, state }) {
  // Misure (Debug → Misure della Lobby 3D): fotogrammi al secondo, comandi di disegno, triangoli, texture
  let statsBox = null,
    statsFrames = 0,
    statsAt = 0,
    disegni = 0,
    triangoli = 0,
    lavoro = 0,
    lavoroMax = 0;
  try {
    if (localStorage.getItem('binottoland-3d-stats') === '1') setStats(true);
  } catch {}
  function setStats(on) {
    if (on && !statsBox) {
      statsBox = document.createElement('div');
      statsBox.style.cssText =
        'position:absolute;left:calc(var(--ui-safe-left,0px) + 8px);bottom:calc(var(--ui-safe-bottom,0px) + 160px);z-index:5;padding:5px 8px;border-radius:8px;background:rgba(0,0,0,.6);font:11px/1.35 ui-monospace,monospace;color:#bff5c8;white-space:pre;pointer-events:none';
      el.append(statsBox);
      statsFrames = disegni = triangoli = lavoro = lavoroMax = 0;
      statsAt = performance.now();
      renderer.info.autoReset = false;
      renderer.info.reset();
    } else if (!on && statsBox) {
      statsBox.remove();
      statsBox = null;
      renderer.info.autoReset = true;
    }
  }
  // a fine fotogramma; inizio: quando è cominciato (per il tempo di lavoro)
  function countStats(now, inizio = now) {
    if (!statsBox) return;
    statsFrames++;
    const i = renderer.info;
    disegni += i.render.calls;
    triangoli += i.render.triangles;
    i.reset();
    const ms = performance.now() - inizio;
    lavoro += ms;
    lavoroMax = Math.max(lavoroMax, ms);
    if (now - statsAt < 1000) return;
    const s = state(),
      n = statsFrames || 1,
      fps = Math.round((statsFrames * 1000) / (now - statsAt));
    statsBox.textContent = `${fps} fps · max ${Math.round(1000 / (s.frameGap || 16.7))}${s.slowPhone ? ' (telefono lento)' : ''}\nlavoro ${(lavoro / n).toFixed(1)} ms · peggiore ${lavoroMax.toFixed(0)} ms\ndisegni ${Math.round(disegni / n)} · triangoli ${Math.round(triangoli / n / 1000)}k\ntexture ${i.memory.textures} · geometrie ${i.memory.geometries} · programmi ${i.programs?.length ?? '?'}\nluci accese ${s.roomLights.filter(r => r.light.visible).length} · ${s.litRoom || '-'}\ngrafica ${s.grafica || '-'} · risoluzione ${renderer.getPixelRatio()}`;
    statsFrames = disegni = triangoli = lavoro = lavoroMax = 0;
    statsAt = now;
  }
  return { setStats, countStats };
}
