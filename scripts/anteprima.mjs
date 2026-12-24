// Anteprima locale: piccolo server per la cartella public/ (il browser non apre le pagine file://).
//   node scripts/anteprima.mjs            -> http://localhost:8788
//   node scripts/anteprima.mjs 8791       -> su un'altra porta
// Nelle sessioni di Claude parte da .claude/launch.json («Anteprima Binottoland»).
import http from 'node:http';
import { existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../public', import.meta.url)));
const port = Number(process.argv[2]) || 8788;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
  '.mp3': 'audio/mpeg',
  '.wasm': 'application/wasm'
};

// Pagine di prova (/_prova-…): stanno in anteprima/, fuori da public/, così sono in git ma non finiscono mai online
// (analisi di Fable, area 15, V4). Si aprono come se fossero in public/: i loro percorsi (app.css, lobby3d/…)
// restano quelli. Quelle solo di questo computer (public/_prova-*, fuori da git) si aprono come prima.
const prove = resolve(fileURLToPath(new URL('../anteprima', import.meta.url)));

http
  .createServer(async (req, res) => {
    const path = decodeURIComponent(req.url.split('?')[0]);
    let file = join(root, path);
    if (/^\/_prova-[\w.-]+$/.test(path) && existsSync(join(prove, path))) file = join(prove, path);
    // le pagine di prova online fanno girare nella pagina il server vero (server/…, che chiama ../../public/…)
    else if (/^\/server\/[\w/-]+\.js$/.test(path)) file = join(root, '..', path);
    else if (/^\/public\/[\w./-]+\.js$/.test(path) && !path.includes('..')) file = join(root, '..', path);
    else if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(403);
      return res.end();
    }
    try {
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
      const data = await readFile(file);
      res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end('404');
    }
  })
  .listen(port, '127.0.0.1', () => console.log('Anteprima: http://localhost:' + port));
