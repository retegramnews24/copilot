# Ambiente di prova (staging)

Un secondo Worker, **binottoland-motore-staging**, con dati suoi (tavoli, chat, classifiche separati da quelli veri).
Serve a provare una modifica dentro Telegram prima di pubblicarla per tutti.

## Come si usa
1. In GitHub Desktop crea il ramo `staging` (o passaci sopra), fai le modifiche, commit e **Push origin**.
2. Cloudflare pubblica il ramo `staging` sul Worker di prova, **senza test** (l'app è completa come main: stesso `worker.js`).

**Test e pubblicazione.** Su `main` i test girano su GitHub a ogni push (azione "Test") e `scripts/deploy-gate.mjs` pubblica solo se sono verdi (se sono ancora in corso aspetta fino a 8 minuti; se GitHub non risponde o non ha finito esegue lui tutte le prove senza browser, poi chiede ancora a GitHub, sempre dentro i 20 minuti di Cloudflare). Su `staging` l'azione "Test" non parte e `deploy-gate` pubblica subito: è un posto per provare, i test si fanno quando la modifica si riporta su main.

**Differenze con main:** dopo ogni rilascio i due rami sono uguali, tranne i file dell'ambiente di prova. Per vedere cosa resta da portare: `node scripts/branch-diff.mjs` (lascia fuori numero di versione e timbri `?v=`).
3. Apri l'app di prova da Telegram: `https://t.me/checkmategame_bot/prova`. In cima c'è una riga rossa e accanto al nome la scritta **PROVA**. Prima di portare su main fai i controlli a mano di `docs/controlli-prima-del-rilascio.md` (circa 10 minuti).
4. Se va bene, la modifica si riporta a mano su `main`, con un commit a parte. **`staging` non si unisce mai in `main`**: la riga rossa e la scritta PROVA non devono finire nell'app vera.

Dopo ogni rilascio su `main`, `staging` prende lo stesso numero di versione (`npm run release -- 1.0.xx` su staging): così il confronto tra i rami resta pulito.

Se il Worker di prova mostra la versione di `main`, in Cloudflare → binottoland-motore-staging → Deployments i build hanno accanto la scritta **main**: in Settings → Build → Branch control il ramo di produzione deve essere `staging`. Dopo la correzione serve un nuovo push su `staging`.

## Cosa fa diversamente
- Dati separati: è un altro Worker con i suoi Durable Objects.
- Il bot non scrive a nessuno (`TURN_NOTIFY=false`) e non fa backup (nessun cron).
- Stesso bot e stesso gruppo: l'accesso è riservato ai membri come nell'app vera.
- Non configurare mai il webhook del bot dall'ambiente di prova (`SETUP_ENABLED` resta spento): il bot deve continuare a rispondere al Worker vero.

## Da fare una volta sola (pannelli Cloudflare e Telegram)
1. **Telegram → @BotFather:** `/newapp`, scegli `@checkmategame_bot`, titolo "Binottoland prova", descrizione a piacere, foto qualsiasi, URL `https://binottoland-motore-staging.glauscat78.workers.dev`, nome breve `prova`.
2. **Cloudflare → Workers & Pages → Create → Import a repository:** repository `retegramnews24/copilot`, nome del Worker `binottoland-motore-staging`, ramo di produzione `staging`, comando di deploy `npx wrangler deploy --env staging`.
3. **Cloudflare → binottoland-motore-staging → Settings → Variables and Secrets:** aggiungi il secret `BOT_TOKEN` con lo **stesso valore** del Worker vero (serve a riconoscere l'accesso da Telegram).
4. **GitHub Desktop:** crea il ramo `staging` da main e fai Push.
