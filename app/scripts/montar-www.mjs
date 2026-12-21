// Copia o jogo (pasta acima) para app/www, que é o que vai dentro do app.
// O jogo fica em jogo.html; o index.html do site é a página de divulgação.
// Fica de fora o que só serve ao site ou ao servidor de e-mails.
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = join(app, '..');
const www = join(app, 'www');

const levar = ['jogo.html', 'acao.html', 'favicon.png', 'capa.png', 'js', 'css', 'img', 'cases'];

rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });
for (const item of levar) {
  const de = join(site, item);
  if (!existsSync(de)) { console.warn('faltou:', item); continue; }
  cpSync(de, join(www, item), { recursive: true });
}
// No app, o jogo é a primeira tela.
cpSync(join(www, 'jogo.html'), join(www, 'index.html'));
console.log('app/www pronto com:', levar.join(', '));
