// Cancello prima di ogni pubblicazione: lo lancia Wrangler (wrangler.jsonc → build.command).
// Sulle macchine di Cloudflare (Workers Builds mette WORKERS_CI=1) non rifà le prove: chiede a GitHub com'è andata
// l'azione «Test» sullo stesso commit.
// - verde: si pubblica; rossa: ci si ferma e non si pubblica niente; in corso: si aspetta fino a 8 minuti (di solito ne
//   bastano 6);
// - GitHub non risponde, o non ha ancora finito: si fanno qui TUTTE le prove che non hanno bisogno di un browser
//   (prima solo test e test:ui: una giornata lenta di GitHub poteva far passare un guasto). Quelle nel browser
//   (test:pagine) qui non si possono fare, quindi alla fine si chiede ancora a GitHub: se è rosso non si pubblica, se
//   lavora ancora si aspetta fin dove c'è tempo. Finito il tempo, basta una parte già rossa per fermarsi.
// Tempi: Cloudflare ferma una pubblicazione dopo 20 minuti, compresi scaricare il repo, installare e caricare. Qui se
// ne usano al massimo 16: 8 di attesa, circa 7 di prove (misurate con 2 processori, la macchina più piccola), il resto di attesa.
// In locale (wrangler dev, i pacchetti fatti dalle prove) non fa niente. Prova: tests/deploy-gate.test.mjs.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const WORKFLOW = 'Test';
const MINUTO = 60 * 1000;
export const ATTESA_MS = 8 * MINUTO;
export const TETTO_MS = 16 * MINUTO;
const GIRO_MS = 20 * 1000;
// Tutti i passi di .github/workflows/tests.yml tranne test:pagine
export const PROVE_QUI = [
  'release:check',
  'format:check',
  'test',
  'test:ui',
  'test:simulator',
  'test:access',
  'test:table-runtime',
  'test:multiplayer-runtime'
];

// Senza WORKERS_CI: le prove di runtime impacchettano il Worker con Wrangler, che rilancia questo cancello. Con la
// variabile accesa ricomincerebbe tutto da capo, senza fine.
function lanciaDavvero(script, env) {
  const pulito = { ...env };
  delete pulito.WORKERS_CI;
  return spawnSync('npm', ['run', script], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: pulito
  }).status;
}

// Dà 0 (si pubblica) o 1 (ci si ferma). Le parti che toccano il mondo fuori si possono cambiare: servono alla prova.
export async function cancello({
  env = process.env,
  chiedi = fetch,
  lancia = lanciaDavvero,
  ora = Date.now,
  dormi = ms => new Promise(fatto => setTimeout(fatto, ms)),
  scrivi = testo => console.log('deploy-gate: ' + testo)
} = {}) {
  // L'ambiente di prova (staging) pubblica senza prove.
  if (env.WORKERS_CI_BRANCH === 'staging') {
    scrivi('prova (staging), niente test.');
    return 0;
  }
  if (!env.WORKERS_CI) {
    scrivi('locale, controllo saltato (i test girano su GitHub).');
    return 0;
  }
  const inizio = ora();
  const repo = env.GATE_REPO || 'retegramnews24/copilot';
  const sha = env.WORKERS_CI_COMMIT_SHA || '';
  const conosciuto = /^[0-9a-f]{40}$/.test(sha);

  // L'ultima azione «Test» di questo commit; null se non c'è ancora; errore se GitHub non è utilizzabile.
  async function giroSuGitHub() {
    const risposta = await chiedi(
      `https://api.github.com/repos/${repo}/actions/runs?head_sha=${sha}&per_page=20`,
      {
        headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'binottoland-deploy-gate' },
        signal: AbortSignal.timeout(15000)
      }
    );
    if (!risposta.ok) throw Error('GitHub ha risposto ' + risposta.status + '.');
    const { workflow_runs: giri = [] } = await risposta.json();
    return giri.find(giro => giro.name === WORKFLOW) || null;
  }
  // Una parte già caduta di un giro ancora in corso (le partite lunghe non bloccano: lo dice il loro nome in tests.yml)
  async function parteCaduta(giro) {
    try {
      const risposta = await chiedi(
        `https://api.github.com/repos/${repo}/actions/runs/${giro.id}/jobs?per_page=100`,
        {
          headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'binottoland-deploy-gate' },
          signal: AbortSignal.timeout(15000)
        }
      );
      if (!risposta.ok) return null;
      const { jobs = [] } = await risposta.json();
      return (
        jobs.find(j => ['failure', 'timed_out'].includes(j.conclusion) && !/non blocca/.test(j.name))?.name ??
        null
      );
    } catch {
      return null;
    }
  }
  const finito = giro => giro?.status === 'completed';
  function esito(giro) {
    if (giro.conclusion === 'success') {
      scrivi('test verdi su GitHub per ' + sha.slice(0, 7) + ', si pubblica.');
      return 0;
    }
    scrivi(`test su GitHub "${giro.conclusion}" (${giro.html_url}). Pubblicazione annullata.`);
    return 1;
  }

  let motivo = 'commit sconosciuto.';
  while (conosciuto) {
    let giro;
    try {
      giro = await giroSuGitHub();
    } catch (e) {
      motivo = 'GitHub non disponibile (' + e.message + ')';
      break;
    }
    if (finito(giro)) return esito(giro);
    if (ora() - inizio >= ATTESA_MS) {
      motivo = giro ? 'test su GitHub ancora in corso.' : 'nessun test su GitHub per questo commit.';
      break;
    }
    scrivi((giro ? 'test su GitHub in corso' : 'test su GitHub non ancora partiti') + ', attendo…');
    await dormi(GIRO_MS);
  }

  scrivi(motivo + ' Eseguo i test qui.');
  for (const script of PROVE_QUI) {
    scrivi('npm run ' + script);
    if (lancia(script, env) !== 0) {
      scrivi(`"npm run ${script}" non è passato. Pubblicazione annullata.`);
      return 1;
    }
  }

  // Intanto GitHub può aver finito, anche con le prove nel browser che qui mancano.
  // Se non risponde si richiede ogni minuto finché c'è tempo: di solito sono finite le domande dell'ora, e tornano.
  while (conosciuto) {
    let giro,
      muto = false;
    try {
      giro = await giroSuGitHub();
    } catch {
      muto = true;
    }
    if (finito(giro)) return esito(giro);
    const pausa = muto ? MINUTO : GIRO_MS;
    if ((!giro && !muto) || ora() - inizio + pausa > TETTO_MS) {
      const caduta = giro && (await parteCaduta(giro));
      if (caduta) {
        scrivi(`su GitHub è già caduta «${caduta}» (${giro.html_url}). Pubblicazione annullata.`);
        return 1;
      }
      break;
    }
    scrivi(
      muto
        ? 'i test qui passano, GitHub non risponde: riprovo…'
        : 'i test qui passano, aspetto le pagine nel browser su GitHub…'
    );
    await dormi(pausa);
  }
  scrivi('i test qui sono passati (senza le pagine nel browser), si pubblica.');
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]))
  process.exitCode = await cancello();
