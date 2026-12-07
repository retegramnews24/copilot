// Misure della Lobby 3D (Debug → Misure): fotogrammi al secondo, disegni, triangoli, texture, luci accese.
// Prima in lobby3d.js (docs/pulizia-codice.md, tappa 14.14).
export function createStats({ el, renderer, state }) {
  // Misure (Debug → Misure della Lobby 3D): fotogrammi al secondo, comandi di disegno, triangoli, texture
  let statsBox = null,
    statsFrames = 0,
    statsAt = 0;
  try {
    if (localStorage.getItem('binottoland-3d-stats') === '1') setStats(true);
  } catch {}
  function setStats(on) {
    if (on && !statsBox) {
      statsBox = document.createElement('div');
      statsBox.style.cssText =
        'position:absolute;left:calc(var(--ui-safe-left,0px) + 8px);bottom:calc(var(--ui-safe-bottom,0px) + 160px);z-index:5;padding:5px 8px;border-radius:8px;background:rgba(0,0,0,.6);font:11px/1.35 ui-monospace,monospace;color:#bff5c8;white-space:pre;pointer-events:none';
      el.append(statsBox);
      statsFrames = 0;
      statsAt = performance.now();
    } else if (!on && statsBox) {
      statsBox.remove();
      statsBox = null;
    }
  }
  function countStats(now) {
    if (!statsBox) return;
    statsFrames++;
    if (now - statsAt < 1000) return;
    const s = state();
    const i = renderer.info,
      fps = Math.round((statsFrames * 1000) / (now - statsAt));
    statsFrames = 0;
    statsAt = now;
    statsBox.textContent = `${fps} fps · max ${Math.round(1000 / (s.frameGap || 16.7))}${s.slowPhone ? ' (telefono lento)' : ''}\ndisegni ${i.render.calls} · triangoli ${Math.round(i.render.triangles / 1000)}k\ntexture ${i.memory.textures} · geometrie ${i.memory.geometries} · programmi ${i.programs?.length ?? '?'}\nluci accese ${s.roomLights.filter(r => r.light.visible).length} · ${s.litRoom || '-'}\ngrafica ${s.grafica || '-'} · risoluzione ${renderer.getPixelRatio()}`;
  }
  return { setStats, countStats };
}
