// O que cada jogador pode jogar.
//
// No site: tudo liberado, como hoje.
// No app: o jogador testa 2 casos à escolha dele, de graça. O resto abre com
// a assinatura, mensal ou anual, feita pela loja (App Store ou Google Play).
//
// Cada compra é um "direito" com nome. Hoje o direito é "assinante", dado
// pelos dois planos. Para vender outra coisa depois (um pacote de casos, uma
// compra única), crie o produto na loja, acrescente em PRODUTOS e diga em
// liberado() o que ele abre.
(function () {
  const PRODUTOS = {
    // Preços aprovados em 21/12/2026. O valor cobrado de verdade é o que for
    // cadastrado em cada loja; estes servem só para o texto dos botões.
    mensal: { id: 'br.com.jurisplay.mensal', direito: 'assinante', preco: 'R$ 9,90/mês' },
    anual:  { id: 'br.com.jurisplay.anual',  direito: 'assinante', preco: 'R$ 79,90/ano' },
  };
  const CASOS_GRATIS = 2;

  const noApp = !!(window.JurisCasos && window.JurisCasos.noApp) || !!window.JurisTeste;

  function ler(chave, padrao) {
    try { const t = localStorage.getItem(chave); return t ? JSON.parse(t) : padrao; } catch (e) { return padrao; }
  }
  function gravar(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); } catch (e) { /* segue */ }
  }

  const direitos = () => ler('acesso:direitos', {});
  const usados = () => new Set(ler('acesso:gratisUsados', []));

  function assinante() { return !noApp || !!direitos().assinante; }
  function gratisRestantes() { return Math.max(0, CASOS_GRATIS - usados().size); }

  // Um caso abre se a pessoa assina, se já é um dos 2 grátis dela,
  // ou se ela ainda não usou os 2 grátis.
  function liberado(caso) {
    if (assinante()) return true;
    const u = usados();
    return u.has(caso) || u.size < CASOS_GRATIS;
  }

  // Chamado quando um caso é aberto: conta como um dos grátis.
  function marcarJogado(caso) {
    if (assinante()) return;
    const u = usados();
    if (u.has(caso) || u.size >= CASOS_GRATIS) return;
    u.add(caso);
    gravar('acesso:gratisUsados', [...u]);
  }

  // A loja de verdade entra por window.JurisLoja (plugin de compras do app).
  // Ela deve oferecer comprar(idDoProduto) e restaurar(), cada uma devolvendo
  // a lista de produtos ATIVOS do jogador (assinatura vencida não vem).
  async function assinar(plano) {
    const p = PRODUTOS[plano];
    if (!window.JurisLoja || !p) return false;
    return aplicar(await window.JurisLoja.comprar(p.id));
  }
  async function restaurar() {
    if (!window.JurisLoja) return false;
    return aplicar(await window.JurisLoja.restaurar());
  }
  function aplicar(ativos) {
    const d = {};
    Object.values(PRODUTOS).forEach((p) => { if ((ativos || []).includes(p.id)) d[p.direito] = true; });
    gravar('acesso:direitos', d); // substitui tudo: assinatura vencida deixa de valer
    return !!d.assinante;
  }

  window.JurisAcesso = {
    noApp, PRODUTOS, CASOS_GRATIS,
    assinante, gratisRestantes, liberado, marcarJogado, assinar, restaurar,
    lojaPronta: () => !!window.JurisLoja,
  };

  // Ao abrir o app, confere na loja se a assinatura continua ativa.
  if (noApp && window.JurisLoja) restaurar().catch(() => {});
})();
