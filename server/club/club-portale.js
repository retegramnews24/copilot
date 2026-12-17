// Portale e scivolo della Lobby 3D (docs/portale.md): il server dice solo chi entra per primo. Quando e dove si apre il
// portale lo calcolano i telefoni dall'ora (public/portale-orario.js); qui si controlla che il portale di quel turno
// sia aperto davvero (con un margine per gli orologi dei telefoni) e che nessuno ci sia già entrato. A chi entra
// risponde «tuo», a tutti gli altri nel club che il portale si è chiuso.
import { evento } from '../../public/portale-orario.js';

const MARGINE = 30000;

export async function portaleMessage(ctx, a, b, { send, altri }) {
  if (!Number.isInteger(b.k)) return;
  const now = Date.now();
  const e = evento(b.k);
  const preso = (await ctx.storage.get('portale'))?.k === b.k;
  if (preso || now < e.inizio - MARGINE || now > e.fine + MARGINE)
    return send({ type: 'portale', k: b.k, tuo: false });
  await ctx.storage.put('portale', { k: b.k, id: String(a.user?.id ?? '') });
  send({ type: 'portale', k: b.k, tuo: true });
  altri({ type: 'portale', k: b.k, tuo: false });
}
