// Accesso con Telegram, token della sessione e richieste al server (docs/accesso.md). Il token si rinnova da solo
// quando manca meno di un'ora alla scadenza: prima di ogni richiesta e ogni minuto. Prova: tests/sessione.test.mjs.
import { MSG } from './messages.js?v=3be0dc6ab5';
import { trace } from './debug-log.js?v=16c37bf5dd';

export function createSession({ tg, room, playerToken, joinLeague, onError }) {
  let token = '';
  let refreshing = null;
  async function refreshSession() {
    if (!token) return;
    if (refreshing) return refreshing;
    const payload = JSON.parse(atob(token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')));
    if (payload.expires > Date.now() + 3600000) return;
    refreshing = (async () => {
      const r = await fetch('/api/session/refresh', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token }
      });
      const value = await r.json();
      if (!r.ok) throw Error(value.error);
      token = value.token;
    })().finally(() => (refreshing = null));
    return refreshing;
  }
  setInterval(() => refreshSession().catch(e => onError(e.message)), 60000);
  async function request(path, data, keepalive = false) {
    if (!token) throw Error(MSG.openFromTelegram);
    await refreshSession();
    const started = performance.now();
    trace('HTTP', (data ? 'POST ' : 'GET ') + path);
    try {
      const response = await fetch(path, {
        method: data ? 'POST' : 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token,
          'X-Player-Token': playerToken() || ''
        },
        ...(data ? { body: JSON.stringify(data) } : {}),
        keepalive,
        signal: AbortSignal.timeout(15000)
      });
      const result = await response.json();
      trace(
        response.ok ? 'OK' : 'ERROR',
        response.status + ' ' + path + ' · ' + Math.round(performance.now() - started) + ' ms'
      );
      // sala tavoli senza Lega Giochi: si chiede se iscriversi (1 BTN a settimana) e si riprova (docs/gettoni.md)
      if (response.status === 402 && result.league && path !== '/api/league' && (await joinLeague()))
        return request(path, data, keepalive);
      if (!response.ok)
        throw Object.assign(Error(result.error || 'Errore server'), { status: response.status });
      return result;
    } catch (error) {
      trace('ERROR', error.message);
      throw error;
    }
  }
  // richieste del tavolo aperto
  function api(action, data) {
    return request(action === 'create' ? '/api/create' : '/api/room/' + room() + '/' + action, data);
  }
  // accesso con i dati firmati da Telegram: restituisce chi sei
  async function signIn() {
    if (!tg?.initData) throw Error(MSG.openFromTelegram);
    const response = await fetch('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData: tg.initData })
    });
    const data = await response.json();
    if (!response.ok) throw Error(data.error || 'Accesso non riuscito.');
    token = data.token;
    return data.user;
  }
  return { token: () => token, request, api, refreshSession, signIn };
}
