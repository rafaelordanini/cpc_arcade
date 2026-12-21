// O que cada jogador pode jogar.
//
// No site: tudo liberado, como hoje.
// No app: alguns casos de cada área são grátis; o resto abre com a compra
// única "jogo completo", feita pela loja (App Store ou Google Play).
//
// Cada compra é um "direito" com nome próprio. Hoje só existe "completo".
// Para vender assinatura ou pacotes de casos depois, basta criar o produto
// na loja, acrescentar em PRODUTOS e dizer em liberado() o que ele abre.
(function () {
  const PRODUTOS = {
    completo: 'br.com.jurisplay.completo', // compra única, não consumível
  };
  const GRATIS_POR_AREA = 2;

  const noApp = !!(window.JurisCasos && window.JurisCasos.noApp);
  let gratis = null;

  function direitos() {
    try { return JSON.parse(localStorage.getItem('acesso:direitos') || '{}'); } catch (e) { return {}; }
  }
  function guardar(nome) {
    const d = direitos(); d[nome] = true;
    try { localStorage.setItem('acesso:direitos', JSON.stringify(d)); } catch (e) { /* segue */ }
  }

  function temCompleto() { return !noApp || !!direitos().completo; }

  // Recebe as áreas do manifest.json e separa os casos grátis de cada uma.
  function definirIndice(areas) {
    if (!Array.isArray(areas)) { gratis = null; return; }
    gratis = new Set();
    areas.forEach((a) => (a.casos || []).slice(0, GRATIS_POR_AREA).forEach((c) => gratis.add(c)));
  }

  function liberado(caso) { return temCompleto() || !gratis || gratis.has(caso); }

  // A loja de verdade entra por window.JurisLoja (plugin de compras do app).
  // Ela deve oferecer comprar(idDoProduto) e restaurar(), cada uma devolvendo
  // a lista de produtos que o jogador possui.
  async function comprar(nome) {
    const id = PRODUTOS[nome || 'completo'];
    if (!window.JurisLoja || !id) return false;
    const possuidos = await window.JurisLoja.comprar(id);
    return aplicar(possuidos);
  }
  async function restaurar() {
    if (!window.JurisLoja) return false;
    return aplicar(await window.JurisLoja.restaurar());
  }
  function aplicar(possuidos) {
    let algum = false;
    Object.keys(PRODUTOS).forEach((nome) => {
      if ((possuidos || []).includes(PRODUTOS[nome])) { guardar(nome); algum = true; }
    });
    return algum;
  }

  window.JurisAcesso = { noApp, PRODUTOS, temCompleto, definirIndice, liberado, comprar, restaurar, lojaPronta: () => !!window.JurisLoja };
})();
