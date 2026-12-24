// The socket holds the reservation. Storage holds the last confirmed placement.
const start = Array.from({ length: 12 }, (_, i) =>
  i < 8
    ? // quello sud a x 17 sta a x 16,4: davanti al bersaglio delle freccette c'è la corsia di tiro (docs/freccette.md);
      // quello nord a x 15,4: a 17 finiva sotto il casco di Sbinno Kart (docs/kart.md)
      { x: i === 7 ? 16.4 : i === 6 ? 15.4 : [9, 11.6, 14.4, 17][i >> 1], z: i % 2 ? 5.6 : -5.6 }
    : // sala giochi, come public/lobby3d/sgabelli.js (posti scelti in blender/sala-giochi.blend, 6 dicembre 2026)
      [
        { x: -17.35, z: -3.72 },
        { x: -14.39, z: 1.12 },
        { x: -14.34, z: -3.98 },
        { x: -8.91, z: -3.45 }
      ][i - 8]
);
// App nascosta: lo sgabello resta tuo per STOOL_GRACE. Collegamento che non si fa sentire da STOOL_SILENT
// (telefono spento, galleria): la prenotazione non vale più e lo sgabello torna libero per gli altri.
export const STOOL_GRACE = 30000,
  STOOL_SILENT = 65000;
const person = a => a?.memberId || a?.user?.id || null;
export function holdsStool(owner, id, now = Date.now()) {
  if (owner?.stool?.id !== id) return false;
  if (owner.closed) return now - (owner.closedAt || 0) < STOOL_GRACE;
  return !!owner.inClub && now - (owner.seen || now) < STOOL_SILENT;
}
export async function changeStool(ctx, ws, { id, action, x, z, height }) {
  const a = ws.deserializeAttachment();
  if (!a.inClub || a.closed || !Number.isInteger(id) || !start[id]) return;
  const layout = (await ctx.storage.get('stools')) ?? {};
  const at = layout[id] ?? start[id],
    p = a.clubPose;
  const reply = ok => ws.send(JSON.stringify({ type: 'stool-result', ok, id, action }));
  if (action === 'carry' || action === 'sit') {
    const now = Date.now();
    const busy = ctx.getWebSockets().some(socket => {
      if (socket === ws) return false;
      const owner = socket.deserializeAttachment();
      if (!holdsStool(owner, id, now)) return false;
      // la stessa persona tornata con un collegamento nuovo si riprende il suo sgabello
      if (person(owner) && person(owner) === person(a)) {
        delete owner.stool;
        try {
          socket.serializeAttachment(owner);
        } catch {}
        return false;
      }
      return true;
    });
    if (a.stool || busy || p?.station !== 'walk' || Math.hypot(p.x - at.x, p.z - at.z) > 1.85)
      return reply(false);
    a.stool = { id, action };
  } else {
    if (a.stool?.id !== id) return reply(false);
    if (action === 'drop' && a.stool.action === 'carry') {
      if (!Number.isFinite(x) || !Number.isFinite(z) || !p || Math.hypot(x - p.x, z - p.z) > 2.6)
        return reply(false);
      if (!((Math.abs(x) < 6.8 && Math.abs(z) < 18.1) || (Math.abs(x) < 18.2 && Math.abs(z) < 6)))
        return reply(false);
      if (start.some((v, j) => j !== id && Math.hypot(x - (layout[j] ?? v).x, z - (layout[j] ?? v).z) < 0.48))
        return reply(false);
      layout[id] = { ...at, x, z };
    } else if (action === 'stand' && a.stool.action === 'sit') {
      layout[id] = {
        ...at,
        height: Number.isFinite(height) ? Math.max(-0.12, Math.min(0.26, height)) : (at.height ?? 0)
      };
    } else if (action !== 'cancel') return reply(false);
    if (action !== 'cancel') await ctx.storage.put('stools', layout);
    delete a.stool;
  }
  ws.serializeAttachment(a);
  reply(true);
}
