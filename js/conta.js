// Conta do jogador: login por e-mail e senha (Firebase Authentication)
// e progresso sincronizado entre site e app (Firestore).
// Se js/firebase-config.js estiver vazio, nada disso liga e o jogo funciona como antes.
import { firebaseConfig } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1';
const CHAVE_LOCAL = 'jp_progresso';

const $ = (id) => document.getElementById(id);

// ── Progresso local (vale também sem internet) ─────────────────────────
function progressoVazio() { return { hiScore: 0, jogados: {} }; }

function lerLocal() {
  try {
    const p = JSON.parse(localStorage.getItem(CHAVE_LOCAL) || 'null') || progressoVazio();
    const hiAntigo = parseInt(localStorage.getItem('tdp_hi') || '0', 10) || 0;
    p.hiScore = Math.max(p.hiScore || 0, hiAntigo);
    p.jogados = p.jogados || {};
    return p;
  } catch (e) { return progressoVazio(); }
}

function gravarLocal(p) {
  try {
    localStorage.setItem(CHAVE_LOCAL, JSON.stringify(p));
    localStorage.setItem('tdp_hi', String(p.hiScore));
  } catch (e) { /* armazenamento indisponível: segue só em memória */ }
}

// Junta dois progressos sem perder nada: fica o melhor de cada um.
function juntar(a, b) {
  const r = { hiScore: Math.max(a.hiScore || 0, b.hiScore || 0), jogados: { ...(a.jogados || {}) } };
  for (const [k, v] of Object.entries(b.jogados || {})) {
    const atual = r.jogados[k];
    r.jogados[k] = atual ? {
      arquivo: v.arquivo || atual.arquivo,
      melhor: Math.max(atual.melhor || 0, v.melhor || 0),
      vezes: Math.max(atual.vezes || 0, v.vezes || 0),
      ultima: Math.max(atual.ultima || 0, v.ultima || 0),
    } : v;
  }
  return r;
}

// Nomes de arquivo viram chaves seguras para o banco.
const chaveDoCaso = (arquivo) => String(arquivo).replace(/[^a-zA-Z0-9_-]/g, '_');

// ── Mensagens de erro em português ─────────────────────────────────────
const ERROS = {
  'auth/invalid-email': 'Esse e-mail não parece válido.',
  'auth/missing-password': 'Digite a senha.',
  'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
  'auth/email-already-in-use': 'Já existe uma conta com esse e-mail. Use ENTRAR.',
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/wrong-password': 'E-mail ou senha incorretos.',
  'auth/user-not-found': 'E-mail ou senha incorretos.',
  'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos e tente de novo.',
  'auth/network-request-failed': 'Sem conexão. Verifique a internet e tente de novo.',
  'auth/popup-closed-by-user': 'A janela do Google foi fechada antes de terminar.',
  'auth/cancelled-popup-request': 'A janela do Google foi fechada antes de terminar.',
  'auth/account-exists-with-different-credential': 'Esse e-mail já tem conta com senha. Entre com e-mail e senha.',
  'auth/unauthorized-domain': 'O login com Google ainda não está liberado neste endereço.',
  'auth/operation-not-allowed': 'O login com Google ainda não está ligado.',
};
const mensagemDeErro = (e) => ERROS[e && e.code] || 'Não deu certo. Tente de novo em instantes.';

function aviso(texto, tipo = 'erro') {
  const el = $('login-msg');
  if (!el) return;
  el.textContent = texto || '';
  el.className = 'login-msg ' + (tipo === 'ok' ? 'login-msg-ok' : 'login-msg-erro');
}

function ocupado(sim) {
  document.querySelectorAll('#s-login button').forEach((b) => { b.disabled = sim; });
}

// ── Liga a conta só se o projeto do Firebase estiver configurado ───────
const configurado = Boolean(firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId);

if (!configurado) {
  window.JurisConta = { ativo: false, registrarResultado() {} };
} else {
  iniciar().catch((e) => {
    console.error('[CONTA]', e);
    aviso('Não foi possível carregar o login. Recarregue a página.');
  });
}

async function iniciar() {
  window.showScreen('s-login');
  aviso('Verificando sua conta...', 'ok');
  ocupado(true);

  const [{ initializeApp }, authMod, fsMod] = await Promise.all([
    import(`${SDK}/firebase-app.js`),
    import(`${SDK}/firebase-auth.js`),
    import(`${SDK}/firebase-firestore.js`),
  ]);
  const {
    getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
    sendPasswordResetEmail, sendEmailVerification, signOut, deleteUser,
    EmailAuthProvider, reauthenticateWithCredential,
    GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult,
    reauthenticateWithPopup,
  } = authMod;
  const { getFirestore, doc, getDoc, setDoc, deleteDoc, serverTimestamp } = fsMod;

  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  auth.useDeviceLanguage();
  const google = new GoogleAuthProvider();
  google.setCustomParameters({ prompt: 'select_account' });
  // Se o login com Google voltou por redirecionamento, mostra um erro, se houver.
  getRedirectResult(auth).catch((e) => aviso(mensagemDeErro(e)));
  const db = getFirestore(app);

  let usuario = null;
  let progresso = lerLocal();

  const refDoUsuario = () => doc(db, 'usuarios', usuario.uid);

  async function enviarParaNuvem() {
    if (!usuario) return;
    try {
      await setDoc(refDoUsuario(), {
        hiScore: progresso.hiScore,
        jogados: progresso.jogados,
        atualizadoEm: serverTimestamp(),
      }, { merge: true });
    } catch (e) {
      // Sem internet: o progresso fica guardado no aparelho e sobe na próxima vez.
      console.warn('[CONTA] progresso não sincronizado agora', e);
    }
  }

  async function sincronizar() {
    try {
      const snap = await getDoc(refDoUsuario());
      if (snap.exists()) {
        const d = snap.data();
        progresso = juntar(progresso, { hiScore: d.hiScore || 0, jogados: d.jogados || {} });
      }
    } catch (e) {
      console.warn('[CONTA] não consegui ler o progresso da nuvem', e);
    }
    gravarLocal(progresso);
    if (typeof window.aplicarProgresso === 'function') window.aplicarProgresso(progresso);
    await enviarParaNuvem();
  }

  function mostrarConta() {
    $('conta-email').textContent = usuario ? usuario.email : '';
    const n = Object.keys(progresso.jogados).length;
    $('conta-jogados').textContent = n ? `${n} caso${n > 1 ? 's' : ''} já jogado${n > 1 ? 's' : ''}` : '';
    $('conta-bar').style.display = usuario ? 'block' : 'none';
  }

  onAuthStateChanged(auth, async (u) => {
    usuario = u;
    ocupado(false);
    if (u) {
      aviso('');
      await sincronizar();
      mostrarConta();
      window.showScreen('s-menu');
      if (typeof window.updateManifestInfo === 'function') window.updateManifestInfo();
    } else {
      progresso = lerLocal();
      mostrarConta();
      aviso('');
      window.showScreen('s-login');
    }
  });

  const credenciais = () => ({
    email: ($('login-email').value || '').trim(),
    senha: $('login-senha').value || '',
  });

  async function acao(fn) {
    ocupado(true);
    try { await fn(); } catch (e) { aviso(mensagemDeErro(e)); } finally { ocupado(false); }
  }

  window.JurisConta = {
    ativo: true,

    entrar: () => acao(async () => {
      const { email, senha } = credenciais();
      await signInWithEmailAndPassword(auth, email, senha);
    }),

    criarConta: () => acao(async () => {
      const { email, senha } = credenciais();
      const cred = await createUserWithEmailAndPassword(auth, email, senha);
      try { await sendEmailVerification(cred.user); } catch (e) { /* não impede o jogo */ }
    }),

    entrarComGoogle: () => acao(async () => {
      try {
        await signInWithPopup(auth, google);
      } catch (e) {
        // Navegadores que bloqueiam janelas: vai e volta pela mesma aba.
        if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) {
          await signInWithRedirect(auth, google);
        } else { throw e; }
      }
    }),

    esqueciSenha: () => acao(async () => {
      const { email } = credenciais();
      if (!email) { aviso('Digite seu e-mail acima e toque em ESQUECI A SENHA.'); return; }
      await sendPasswordResetEmail(auth, email);
      aviso('Se houver uma conta com esse e-mail, enviamos um link para criar uma nova senha.', 'ok');
    }),

    sair: async () => {
      await enviarParaNuvem();
      await signOut(auth);
    },

    // Exigido pela Apple: excluir a conta e os dados de dentro do app.
    excluirConta: async () => {
      if (!usuario) return;
      const ok = window.confirm('Excluir sua conta e todo o seu progresso? Isso não pode ser desfeito.');
      if (!ok) return;
      try {
        await deleteDoc(refDoUsuario());
        await deleteUser(usuario);
      } catch (e) {
        const comGoogle = usuario.providerData.some((p) => p.providerId === 'google.com');
        if (e && e.code === 'auth/requires-recent-login' && comGoogle) {
          try {
            await reauthenticateWithPopup(usuario, google);
            await deleteDoc(refDoUsuario());
            await deleteUser(usuario);
          } catch (e2) { window.alert(mensagemDeErro(e2)); return; }
        } else if (e && e.code === 'auth/requires-recent-login') {
          const senha = window.prompt('Por segurança, digite sua senha para confirmar a exclusão:');
          if (!senha) return;
          try {
            await reauthenticateWithCredential(usuario, EmailAuthProvider.credential(usuario.email, senha));
            await deleteDoc(refDoUsuario());
            await deleteUser(usuario);
          } catch (e2) { window.alert(mensagemDeErro(e2)); return; }
        } else { window.alert(mensagemDeErro(e)); return; }
      }
      try { localStorage.removeItem(CHAVE_LOCAL); localStorage.removeItem('tdp_hi'); } catch (e) { /* ok */ }
      progresso = progressoVazio();
      if (typeof window.aplicarProgresso === 'function') window.aplicarProgresso(progresso);
      window.alert('Sua conta foi excluída.');
    },

    // Chamado pelo jogo ao fim de cada caso.
    registrarResultado(arquivo, pct, pontos) {
      const k = chaveDoCaso(arquivo);
      const atual = progresso.jogados[k] || { arquivo, melhor: 0, vezes: 0, ultima: 0 };
      progresso.jogados[k] = {
        arquivo,
        melhor: Math.max(atual.melhor || 0, Math.round(pct)),
        vezes: (atual.vezes || 0) + 1,
        ultima: Date.now(),
      };
      progresso.hiScore = Math.max(progresso.hiScore || 0, pontos || 0);
      gravarLocal(progresso);
      mostrarConta();
      enviarParaNuvem();
    },
  };

  // Enter no campo de senha entra direto.
  $('login-senha').addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') window.JurisConta.entrar();
  });
}
