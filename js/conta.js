// Conta do jogador: login por e-mail e senha (Firebase Authentication)
// e progresso sincronizado entre site e app (Firestore).
// Se js/firebase-config.js estiver vazio, nada disso liga e o jogo funciona como antes.
import { firebaseConfig, emailApi, appleLigado } from './firebase-config.js';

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
  'auth/weak-password': 'A senha precisa ter pelo menos 8 caracteres.',
  'auth/email-already-in-use': 'Já existe uma conta com esse e-mail. Use ENTRAR.',
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/wrong-password': 'E-mail ou senha incorretos.',
  'auth/user-not-found': 'E-mail ou senha incorretos.',
  'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos e tente de novo.',
  'auth/network-request-failed': 'Sem conexão. Verifique a internet e tente de novo.',
  'auth/popup-closed-by-user': 'A janela de login foi fechada antes de terminar.',
  'auth/cancelled-popup-request': 'A janela de login foi fechada antes de terminar.',
  'auth/account-exists-with-different-credential': 'Esse e-mail já tem conta com senha. Entre com e-mail e senha.',
  'auth/unauthorized-domain': 'O login com Google ainda não está liberado neste endereço.',
  'auth/operation-not-allowed': 'Esse tipo de login ainda não está ligado.',
  'auth/account-exists-with-different-credential': 'Esse e-mail já tem conta com outra forma de entrar. Entre do jeito que usou da primeira vez.',
};
const mensagemDeErro = (e) => ERROS[e && e.code] || 'Não deu certo. Tente de novo em instantes.';

function aviso(texto, tipo = 'erro', alvo = 'login-msg') {
  const el = $(alvo);
  if (!el) return;
  el.textContent = texto || '';
  el.className = 'login-msg ' + (tipo === 'ok' ? 'login-msg-ok' : 'login-msg-erro');
}

function ocupado(sim) {
  document.querySelectorAll('#s-login button, #s-verificar button').forEach((b) => { b.disabled = sim; });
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
    reauthenticateWithPopup, OAuthProvider, signInWithCredential,
  } = authMod;
  const { getFirestore, doc, getDoc, setDoc, deleteDoc, serverTimestamp } = fsMod;

  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  auth.useDeviceLanguage();
  const google = new GoogleAuthProvider();
  google.setCustomParameters({ prompt: 'select_account' });
  const apple = new OAuthProvider('apple.com');
  apple.addScope('email');
  apple.addScope('name');
  apple.setCustomParameters({ locale: 'pt_BR' });

  // No app (iPhone e Android), Google e Apple abrem pela tela nativa do aparelho,
  // com o plugin @capacitor-firebase/authentication. No site, pela janela do navegador.
  const nativo = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const pluginLogin = nativo && window.Capacitor.Plugins ? window.Capacitor.Plugins.FirebaseAuthentication : null;

  async function credencialNativa(provedor) {
    if (provedor === 'google') {
      const r = await pluginLogin.signInWithGoogle();
      return { cred: GoogleAuthProvider.credential(r.credential && r.credential.idToken, r.credential && r.credential.accessToken) };
    }
    const r = await pluginLogin.signInWithApple();
    const c = r.credential || {};
    return { cred: apple.credential({ idToken: c.idToken, rawNonce: c.nonce }), codigoApple: c.authorizationCode };
  }

  async function entrarCom(provedor) {
    if (pluginLogin) {
      const { cred } = await credencialNativa(provedor);
      await signInWithCredential(auth, cred);
      return;
    }
    const p = provedor === 'google' ? google : apple;
    try {
      await signInWithPopup(auth, p);
    } catch (e) {
      // Navegadores que bloqueiam janelas: vai e volta pela mesma aba.
      if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) {
        await signInWithRedirect(auth, p);
      } else { throw e; }
    }
  }

  // O botão da Apple só aparece onde o login com Apple está configurado:
  // sempre no app, e no site quando appleLigado for true em firebase-config.js.
  const botaoApple = document.getElementById('btn-apple');
  if (botaoApple) botaoApple.style.display = (nativo || appleLigado) ? '' : 'none';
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

  // Volta para o site depois de tocar no link do e-mail.
  const linkDeVolta = () => ({ url: window.location.origin + window.location.pathname });

  // Conta com senha só joga depois de confirmar o e-mail. Google já vem confirmado.
  const precisaConfirmar = (u) => u && !u.emailVerified
    && u.providerData.some((p) => p.providerId === 'password');

  async function entrarNoJogo() {
    aviso('');
    await sincronizar();
    mostrarConta();
    window.showScreen('s-menu');
    if (typeof window.updateManifestInfo === 'function') window.updateManifestInfo();
  }

  function pedirConfirmacao() {
    $('verif-email').textContent = usuario.email;
    aviso('', 'ok', 'verif-msg');
    window.showScreen('s-verificar');
  }

  // Confere de novo, sem alarde, quando a pessoa volta para a aba.
  async function conferirConfirmacao(silencioso) {
    if (!usuario) return false;
    await usuario.reload();
    usuario = auth.currentUser;
    if (usuario && usuario.emailVerified) {
      await usuario.getIdToken(true); // o banco passa a ver o e-mail como confirmado
      await entrarNoJogo();
      return true;
    }
    if (!silencioso) aviso('Ainda não vimos a confirmação. Toque no link do e-mail e tente de novo.', 'erro', 'verif-msg');
    return false;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && precisaConfirmar(usuario)) {
      conferirConfirmacao(true).catch(() => {});
    }
  });

  let ultimoEnvio = 0;
  // Pede um e-mail com a arte do Jurisplay ao nosso servidor de e-mails (pasta emails/).
  // Se ele não estiver ligado ou falhar, usa o e-mail simples do Firebase.
  async function pedirEmail(caminho, opcoes) {
    if (!emailApi) return false;
    try {
      const r = await fetch(`${emailApi.replace(/\/$/, '')}/${caminho}`, { method: 'POST', ...opcoes });
      if (r.status === 429) throw { code: 'auth/too-many-requests' };
      return r.ok;
    } catch (e) {
      if (e && e.code) throw e;
      return false;
    }
  }

  async function enviarConfirmacao() {
    const token = await usuario.getIdToken();
    const enviado = await pedirEmail('confirmacao', { headers: { Authorization: `Bearer ${token}` } });
    if (!enviado) await sendEmailVerification(usuario, linkDeVolta());
    ultimoEnvio = Date.now();
  }

  onAuthStateChanged(auth, async (u) => {
    usuario = u;
    ocupado(false);
    if (u && precisaConfirmar(u)) {
      aviso('');
      pedirConfirmacao();
    } else if (u) {
      await entrarNoJogo();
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
      const caixa = $('login-confirma-box');
      if (caixa.style.display === 'none') {
        caixa.style.display = 'block';
        $('login-senha').setAttribute('autocomplete', 'new-password');
        $('login-senha2').focus();
        aviso('Repita a senha e toque em CRIAR CONTA de novo.', 'ok');
        return;
      }
      if (!email) { aviso('Digite seu e-mail.'); return; }
      if (senha.length < 8) { aviso('A senha precisa ter pelo menos 8 caracteres.'); return; }
      if (senha !== $('login-senha2').value) { aviso('As duas senhas não são iguais.'); return; }
      const cred = await createUserWithEmailAndPassword(auth, email, senha);
      usuario = cred.user;
      try { await enviarConfirmacao(); } catch (e) { console.warn('[CONTA] e-mail de confirmação não enviado', e); }
      pedirConfirmacao();
    }),

    jaConfirmei: () => acao(async () => {
      try { await conferirConfirmacao(false); } catch (e) { aviso(mensagemDeErro(e), 'erro', 'verif-msg'); }
    }),

    reenviar: () => acao(async () => {
      const espera = Math.ceil((60000 - (Date.now() - ultimoEnvio)) / 1000);
      if (espera > 0) { aviso(`Espere ${espera} segundos para pedir outro e-mail.`, 'erro', 'verif-msg'); return; }
      try {
        await enviarConfirmacao();
        aviso('Enviamos um novo link. Pode levar alguns minutos.', 'ok', 'verif-msg');
      } catch (e) { aviso(mensagemDeErro(e), 'erro', 'verif-msg'); }
    }),

    entrarComGoogle: () => acao(() => entrarCom('google')),
    entrarComApple: () => acao(() => entrarCom('apple')),

    esqueciSenha: () => acao(async () => {
      const { email } = credenciais();
      if (!email) { aviso('Digite seu e-mail acima e toque em ESQUECI A SENHA.'); return; }
      const enviado = await pedirEmail('nova-senha', {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!enviado) await sendPasswordResetEmail(auth, email, linkDeVolta());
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
        const comApple = usuario.providerData.some((p) => p.providerId === 'apple.com');
        if (e && e.code === 'auth/requires-recent-login' && (comGoogle || comApple)) {
          try {
            const provedor = comApple ? 'apple' : 'google';
            if (pluginLogin) {
              const { cred, codigoApple } = await credencialNativa(provedor);
              await reauthenticateWithCredential(usuario, cred);
              // A Apple pede que o acesso seja revogado quando a conta é excluída.
              if (codigoApple && authMod.revokeAccessToken) await authMod.revokeAccessToken(auth, codigoApple).catch(() => {});
            } else {
              await reauthenticateWithPopup(usuario, provedor === 'apple' ? apple : google);
            }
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
