// Visual novo do Jurisplay: personagens desenhados no lugar do pixel art,
// e, no modo de teste, a faixa de aviso e a tela de assinatura.
(function () {
  const HUMOR = { neutral: 'neutro', happy: 'feliz', angry: 'bravo', worried: 'preocupado', surprised: 'surpreso' };
  const MULHERES = ['cliente_19', 'cliente_24', 'cliente_42', 'cliente_53', 'cliente_76'];
  const HOMENS = ['cliente_21', 'cliente_28', 'cliente_35', 'cliente_58', 'cliente_70'];
  const INSTITUICAO = /^(fazenda|empresa|confer|confedera|partido|sindicato|presidente|munic|uni[aã]o|estado|associa|minist|banco|governador|procurador|nome)/i;

  function hash(t) { let h = 0; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
  function casoAtual() { try { return currentCase; } catch (e) { return null; } }

  // Um cliente fixo para cada caso, escolhido pelo nome da parte autora.
  function cliente() {
    const c = casoAtual();
    const nome = ((c && c.plaintiff) || '').trim();
    const primeira = nome.split(/\s+/)[0] || '';
    let lista;
    if (/^dona$/i.test(primeira)) lista = ['cliente_53', 'cliente_76'];
    else if (/^seu$/i.test(primeira)) lista = ['cliente_58', 'cliente_70'];
    else if (!primeira || INSTITUICAO.test(primeira)) lista = MULHERES.concat(HOMENS);
    else lista = /a$/i.test(primeira) ? MULHERES : HOMENS;
    return lista[hash(nome) % lista.length];
  }

  window.renderCharacter = function (canvas, tipo, humor) {
    if (!canvas) return;
    const quem = tipo === 'judge' ? 'juiz' : tipo === 'defendant' ? 'advogado' : cliente();
    let img = canvas.nextElementSibling;
    if (!img || !img.classList.contains('char-img')) {
      img = document.createElement('img');
      img.className = 'char-img';
      img.decoding = 'async';
      canvas.after(img);
    }
    canvas.style.display = 'none';
    img.src = 'img/personagens/' + quem + '/' + (HUMOR[humor] || 'neutro') + '.webp';
    img.alt = quem === 'juiz' ? 'Juiz Justino Prado' : quem === 'advogado' ? 'Dr. Vicente Brecha' : 'Cliente';
  };
  window.renderJudge = function (canvas, humor) { window.renderCharacter(canvas, 'judge', humor); };

  function trocarPixel() {
    const m = document.getElementById('menu-jc');
    if (m) window.renderCharacter(m, 'judge', 'neutral');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', trocarPixel);
  else trocarPixel();



  // ── Modo dia e modo noite ──
  // Começa no modo dia (paleta clara). A escolha fica guardada no aparelho.
  const LUA = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  const SOL = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  window.JurisTema = {
    atual: () => document.documentElement.dataset.tema === 'grafite' ? 'grafite' : 'clara',
    trocar() {
      const novo = this.atual() === 'clara' ? 'grafite' : 'clara';
      document.documentElement.dataset.tema = novo;
      try { localStorage.setItem('jp:tema', novo); } catch (e) { /* segue */ }
      this.desenhar();
      this.corDaBarra();
    },
    // No app instalado, a barra do topo acompanha o modo dia ou noite.
    corDaBarra() {
      const m = document.querySelector('meta[name="theme-color"]');
      if (m) m.content = this.atual() === 'grafite' ? '#12151C' : '#1C2541';
    },
    desenhar() {
      const noite = this.atual() === 'grafite';
      document.querySelectorAll('.jp-tema').forEach((b) => {
        b.innerHTML = (noite ? SOL : LUA) + '<span>' + (noite ? 'Modo dia' : 'Modo noite') + '</span>';
        b.setAttribute('aria-label', noite ? 'Mudar para o modo dia' : 'Mudar para o modo noite');
      });
    },
  };
  window.JurisTema.desenhar();
  window.JurisTema.corDaBarra();

  // ── Faixa de áreas: arrastar para o lado (dedo ou mouse) ──
  function faixaDeAreas() {
    const f = document.getElementById('area-filter-buttons');
    if (!f || f.dataset.pronta) return;
    f.dataset.pronta = '1';
    const dica = document.querySelector('.jp-areas-dica');
    function sombras() {
      const max = f.scrollWidth - f.clientWidth;
      f.classList.toggle('mais-esq', f.scrollLeft > 4);
      f.classList.toggle('mais-dir', f.scrollLeft < max - 4);
      if (dica) dica.style.visibility = max > 4 ? 'visible' : 'hidden';
    }
    f.addEventListener('scroll', sombras, { passive: true });
    window.addEventListener('resize', sombras);
    sombras();
    // Mouse: segurar e arrastar. No celular o dedo já rola sozinho.
    let x0 = 0, s0 = 0, ativo = false, moveu = false;
    f.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      ativo = true; moveu = false; x0 = e.clientX; s0 = f.scrollLeft;
    });
    window.addEventListener('pointermove', (e) => {
      if (!ativo) return;
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 5) { moveu = true; f.classList.add('arrastando'); }
      if (moveu) f.scrollLeft = s0 - dx;
    });
    window.addEventListener('pointerup', () => { ativo = false; f.classList.remove('arrastando'); });
    // Depois de arrastar, o soltar do mouse não conta como toque na área.
    f.addEventListener('click', (e) => { if (moveu) { e.stopPropagation(); e.preventDefault(); moveu = false; } }, true);
    // Roda do mouse também rola para o lado.
    f.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { f.scrollLeft += e.deltaY; e.preventDefault(); }
    }, { passive: false });
    // A área escolhida fica à vista.
    f.addEventListener('click', (e) => {
      const b = e.target.closest('.filter-btn');
      if (b) b.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', faixaDeAreas);
  else faixaDeAreas();
  document.addEventListener('click', () => setTimeout(() => { const f = document.getElementById('area-filter-buttons'); if (f) f.dispatchEvent(new Event('scroll')); }, 50));

  if (!window.JurisTeste) return;

  // ── Modo de teste: faixa de aviso ──
  const faixa = document.createElement('div');
  faixa.id = 'teste-faixa';
  faixa.innerHTML = '<span class="txt">Teste · nada é cobrado</span><button type="button" class="zerar">Recomeçar teste</button>';
  faixa.querySelector('.zerar').onclick = () => window.JurisTesteZerar();
  document.body.prepend(faixa);

  // ── Atalho de teste: ver o jogo sem entrar na conta ──
  const form = document.querySelector('#s-login .jp-form');
  if (form) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'login-link'; b.style.cssText = 'display:block;margin:14px auto 0;text-decoration:underline';
    b.textContent = 'Testar sem entrar na conta';
    b.onclick = () => { showScreen('s-menu'); try { updateManifestInfo(); } catch (e) { /* segue */ } };
    form.appendChild(b);
  }

  // ── Tela de assinatura ──
  const pw = document.createElement('div');
  pw.id = 'paywall';
  pw.innerHTML = `
    <div class="pw" role="dialog" aria-modal="true">
      <img class="char-img" src="img/personagens/juiz/feliz.webp" alt="Juiz Justino Prado">
      <h2>Continue estudando</h2>
      <p id="pw-msg"></p>
      <button type="button" class="plano sel" data-plano="anual">
        <span>Anual<span class="selo">33% mais barato</span><small>R$ 6,66 por mês</small></span>
        <span class="preco">R$ 79,90</span>
      </button>
      <button type="button" class="plano" data-plano="mensal">
        <span>Mensal<small>cancele quando quiser</small></span>
        <span class="preco">R$ 9,90</span>
      </button>
      <button type="button" class="acao"></button>
      <div class="aviso">Teste: nenhuma cobrança é feita.</div>
      <button type="button" class="fechar">Agora não</button>
    </div>`;
  document.body.appendChild(pw);

  let plano = 'anual';
  const precos = { anual: 'R$ 79,90/ano', mensal: 'R$ 9,90/mês' };
  function marcar(p) {
    plano = p;
    pw.querySelectorAll('.plano').forEach((b) => b.classList.toggle('sel', b.dataset.plano === p));
    pw.querySelector('.acao').textContent = 'Assinar por ' + precos[p];
  }
  pw.querySelectorAll('.plano').forEach((b) => { b.onclick = () => marcar(b.dataset.plano); });
  pw.querySelector('.fechar').onclick = () => pw.classList.remove('aberto');
  pw.querySelector('.acao').onclick = async () => {
    const ok = await JurisAcesso.assinar(plano);
    pw.classList.remove('aberto');
    if (ok) {
      try { applyAreaFilter(); updateManifestInfo(); } catch (e) { /* segue */ }
      faixa.querySelector('.txt').textContent = 'Assinatura de teste ativa';
    }
  };

  function abrirPaywall(p) {
    const acabou = JurisAcesso.gratisRestantes() === 0;
    pw.querySelector('#pw-msg').textContent = acabou
      ? 'Você já jogou seus 2 casos grátis. Assine para liberar todos os casos e os novos de toda semana.'
      : 'Assine para liberar todos os casos e os novos de toda semana.';
    marcar(p || 'anual');
    pw.classList.add('aberto');
  }
  window.abrirPaywall = abrirPaywall;
  window.assinar = (p) => abrirPaywall(p);

  // Depois dos 2 grátis, um caso novo pede a assinatura.
  function bloqueado() { return !JurisAcesso.assinante() && JurisAcesso.gratisRestantes() === 0; }
  const abrirOriginal = window.openCase, trocarOriginal = window.changeCase;
  window.openCase = async function () { if (bloqueado()) return abrirPaywall(); return abrirOriginal.apply(this, arguments); };
  window.changeCase = async function () { if (bloqueado()) return abrirPaywall(); return trocarOriginal.apply(this, arguments); };
})();
