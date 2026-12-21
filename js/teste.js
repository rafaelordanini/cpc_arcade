// Modo de teste da prévia: simula o app no navegador.
// Liga sozinho nas prévias da Vercel (nunca no site oficial) ou com ?teste=app.
// Nele valem as regras do app (2 casos grátis, depois assinatura) e a "loja"
// é de mentira: nada é cobrado, a assinatura fica só neste navegador.
(function () {
  const h = location.hostname;
  const previa = h.endsWith('.vercel.app') && h !== 'cpc-arcade.vercel.app';
  const pediu = /[?&]teste=app\b/.test(location.search);
  if (!previa && !pediu) return;
  window.JurisTeste = true;
  document.documentElement.dataset.tema = localStorage.getItem('teste:tema') || 'clara';

  const ler = () => { try { return JSON.parse(localStorage.getItem('teste:ativos') || '[]'); } catch (e) { return []; } };
  window.JurisLoja = {
    // A tela de assinatura (js/visual-novo.js) já pediu a confirmação.
    comprar: async (id) => { const a = [...new Set([...ler(), id])]; localStorage.setItem('teste:ativos', JSON.stringify(a)); return a; },
    restaurar: async () => ler(),
  };
  window.JurisTesteZerar = function () {
    ['teste:ativos', 'acesso:direitos', 'acesso:gratisUsados'].forEach((k) => localStorage.removeItem(k));
    location.reload();
  };
})();
