// Copia o site (pasta acima) para app/www, que é o que vai dentro do app.
// Fica de fora o que só serve ao site ou ao servidor de e-mails.
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = join(app, '..');
const www = join(app, 'www');

const levar = ['index.html', 'acao.html', 'favicon.png', 'capa.png', 'js', 'cases'];

rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });
for (const item of levar) {
  const de = join(site, item);
  if (!existsSync(de)) { console.warn('faltou:', item); continue; }
  cpSync(de, join(www, item), { recursive: true });
}
console.log('app/www pronto com:', levar.join(', '));
