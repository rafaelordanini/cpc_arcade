// Onde o jogo busca os casos.
//
// No site: na própria pasta cases/ do site.
// No app (iPhone e Android): primeiro no site oficial, para que casos novos
// apareçam sem precisar de versão nova nas lojas. O que vier fica guardado no
// aparelho, para jogar sem internet. Se não houver internet nem nada guardado,
// usa os casos que já vêm dentro do app.
(function () {
  const SITE = 'https://jurisplay.com.br/cases/';
  const LOCAL = 'cases/';
  const ESPERA_MS = 6000;

  const noApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

  function guardar(caminho, dados) {
    try { localStorage.setItem('casos:' + caminho, JSON.stringify(dados)); } catch (e) { /* sem espaço: segue */ }
  }
  function guardado(caminho) {
    try { const t = localStorage.getItem('casos:' + caminho); return t ? JSON.parse(t) : null; } catch (e) { return null; }
  }

  async function baixar(url, semCache) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), ESPERA_MS);
    try {
      const res = await fetch(url, { signal: ctrl.signal, cache: semCache ? 'no-store' : 'default' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } finally {
      clearTimeout(t);
    }
  }

  async function ler(caminho, semCache) {
    if (!noApp) {
      return baixar(LOCAL + caminho + (semCache ? '?cb=' + Date.now() : ''), semCache);
    }
    try {
      const dados = await baixar(SITE + caminho + (semCache ? '?cb=' + Date.now() : ''), semCache);
      guardar(caminho, dados);
      return dados;
    } catch (e) {
      const salvo = guardado(caminho);
      if (salvo) return salvo;
      return baixar(LOCAL + caminho, false);
    }
  }

  window.JurisCasos = {
    noApp,
    indice: () => ler('manifest.json', true),
    caso: (arquivo) => ler(arquivo, false),
  };
})();
