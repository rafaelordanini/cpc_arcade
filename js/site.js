// Página de divulgação: modo dia e noite, e a lista de espera do lançamento.
import { firebaseConfig } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1';

// ── Modo dia e modo noite (a mesma escolha vale no jogo) ──
const LUA = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
const SOL = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const botaoTema = document.getElementById('tema');
function desenharTema() {
  const noite = document.documentElement.dataset.tema === 'grafite';
  botaoTema.innerHTML = (noite ? SOL : LUA) + '<span>' + (noite ? 'Modo dia' : 'Modo noite') + '</span>';
}
botaoTema.addEventListener('click', () => {
  const novo = document.documentElement.dataset.tema === 'grafite' ? 'clara' : 'grafite';
  document.documentElement.dataset.tema = novo;
  try { localStorage.setItem('jp:tema', novo); } catch (e) { /* segue */ }
  desenharTema();
});
desenharTema();

// ── Lista de espera ──
// Cada e-mail vira um documento em listaEspera/{email}. As regras do Firestore
// só deixam criar (ninguém lê a lista pelo site).
const form = document.getElementById('form-lista');
const campo = document.getElementById('lista-email');
const msg = document.getElementById('lista-msg');
const aviso = (texto, tipo) => { msg.textContent = texto; msg.className = 'msg ' + (tipo || ''); };
let banco = null;

async function abrirBanco() {
  if (banco) return banco;
  const [{ initializeApp }, fs] = await Promise.all([
    import(`${SDK}/firebase-app.js`), import(`${SDK}/firebase-firestore.js`),
  ]);
  const app = initializeApp(firebaseConfig);
  banco = { db: fs.getFirestore(app), ...fs };
  return banco;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = campo.value.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) {
    aviso('Confira o e-mail digitado.', 'erro');
    campo.focus();
    return;
  }
  const botao = form.querySelector('button');
  botao.disabled = true;
  aviso('Salvando...');
  try {
    const b = await abrirBanco();
    await b.setDoc(b.doc(b.db, 'listaEspera', email), {
      email, criadoEm: b.serverTimestamp(), origem: 'site',
    });
    aviso('Pronto! Avisamos você no lançamento.', 'ok');
    form.reset();
  } catch (err) {
    aviso('Não conseguimos salvar agora. Tente de novo em instantes.', 'erro');
    console.error('[LISTA]', err);
  } finally {
    botao.disabled = false;
  }
});
