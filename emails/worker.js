// Jurisplay: envio dos e-mails da conta (confirmação e nova senha) com a arte do jogo.
//
// Roda de graça num Worker do Cloudflare. Ele:
//  1. confere quem pediu (o token do Firebase, no caso da confirmação);
//  2. pede ao Firebase o código do link, com a conta de serviço do projeto;
//  3. monta o link para a página jurisplay.com.br/acao.html;
//  4. envia o e-mail pela Resend.
//
// Segredos (colocados por você no Cloudflare, nunca no código):
//  - RESEND_API_KEY: a chave da Resend.
//  - FIREBASE_SERVICE_ACCOUNT: o conteúdo inteiro do arquivo JSON da conta de serviço do Firebase.
// Opcional: um espaço KV chamado LIMITES, para segurar abusos entre servidores.

import { confirmacao, novaSenha } from './modelos.js';

const JWKS = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const ESPERA_SEGUNDOS = 60;        // um e-mail por endereço a cada minuto
const MAX_POR_IP_HORA = 8;         // pedidos por IP por hora

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const origem = req.headers.get('Origin') || '';
    const cors = cabecalhosCors(origem, env);

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return json({ erro: 'metodo' }, 405, cors);
    if (!origemPermitida(origem, env)) return json({ erro: 'origem' }, 403, cors);

    try {
      const ip = req.headers.get('CF-Connecting-IP') || 'sem-ip';
      if (!(await dentroDoLimite(env, `ip:${ip}`, MAX_POR_IP_HORA, 3600))) {
        return json({ erro: 'muitos-pedidos' }, 429, cors);
      }

      if (url.pathname === '/confirmacao') {
        const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
        const dados = await conferirToken(token, env.PROJECT_ID);
        if (!dados.email) return json({ erro: 'sem-email' }, 400, cors);
        if (dados.email_verified) return json({ ok: true, jaConfirmado: true }, 200, cors);
        if (!(await esperouOBastante(env, `conf:${dados.sub}`))) return json({ erro: 'espere' }, 429, cors);
        const codigo = await pedirCodigo(env, 'VERIFY_EMAIL', dados.email);
        const link = linkDaAcao(env, 'verifyEmail', codigo, origem);
        await enviar(env, dados.email, confirmacao({ link, imagens: imagens(url) }));
        return json({ ok: true }, 200, cors);
      }

      if (url.pathname === '/nova-senha') {
        const corpo = await req.json().catch(() => ({}));
        const email = String(corpo.email || '').trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
          return json({ erro: 'email-invalido' }, 400, cors);
        }
        // A resposta é sempre a mesma, exista a conta ou não, para não revelar quem joga.
        if (await esperouOBastante(env, `senha:${email}`)) {
          const codigo = await pedirCodigo(env, 'PASSWORD_RESET', email).catch((e) => {
            if (String(e.message).includes('EMAIL_NOT_FOUND')) return null;
            throw e;
          });
          if (codigo) {
            const link = linkDaAcao(env, 'resetPassword', codigo, origem);
            await enviar(env, email, novaSenha({ link, imagens: imagens(url) }));
          }
        }
        return json({ ok: true }, 200, cors);
      }

      return json({ erro: 'caminho' }, 404, cors);
    } catch (e) {
      console.log('falha', e && e.message);
      const status = e && e.status ? e.status : 500;
      return json({ erro: status === 401 ? 'login' : 'falha' }, status, cors);
    }
  },
};

// ---------- Endereços ----------

function imagens(url) {
  return `${url.origin}`;          // as imagens ficam no próprio Worker (pasta publico)
}

const PREVIA_VERCEL = /^https:\/\/cpc-arcade-[a-z0-9-]+-rafael-ordaninis-projects\.vercel\.app$/;

function linkDaAcao(env, modo, codigo, origem) {
  // Pedido feito numa prévia da Vercel: o link volta para a própria prévia,
  // assim dá para testar tudo antes de publicar. No resto, vai para o site oficial.
  const base = PREVIA_VERCEL.test(origem || '')
    ? origem
    : (env.SITE || 'https://jurisplay.com.br').replace(/\/$/, '');
  return `${base}/acao.html?mode=${modo}&oobCode=${encodeURIComponent(codigo)}`;
}

function origemPermitida(origem, env) {
  if (!origem) return false;
  const lista = String(env.ORIGENS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (lista.includes(origem)) return true;
  // Prévias da Vercel deste projeto.
  return PREVIA_VERCEL.test(origem);
}

function cabecalhosCors(origem, env) {
  const h = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (origemPermitida(origem, env)) h['Access-Control-Allow-Origin'] = origem;
  return h;
}

function json(dados, status, cabecalhos) {
  return new Response(JSON.stringify(dados), {
    status, headers: { ...cabecalhos, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

// ---------- Limites contra abuso ----------

const memoria = new Map();

async function lerLimite(env, chave) {
  if (env.LIMITES) return env.LIMITES.get(chave, 'json');
  const v = memoria.get(chave);
  return v && v.ate > Date.now() ? v.valor : null;
}
async function gravarLimite(env, chave, valor, segundos) {
  if (env.LIMITES) return env.LIMITES.put(chave, JSON.stringify(valor), { expirationTtl: Math.max(60, segundos) });
  memoria.set(chave, { valor, ate: Date.now() + segundos * 1000 });
}
async function esperouOBastante(env, chave) {
  if (await lerLimite(env, chave)) return false;
  await gravarLimite(env, chave, 1, ESPERA_SEGUNDOS);
  return true;
}
async function dentroDoLimite(env, chave, maximo, janela) {
  const n = (await lerLimite(env, chave)) || 0;
  if (n >= maximo) return false;
  await gravarLimite(env, chave, n + 1, janela);
  return true;
}

// ---------- Firebase ----------

const b64url = {
  dec(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  },
  enc(bytes) {
    let s = '';
    for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  texto(obj) { return b64url.enc(new TextEncoder().encode(JSON.stringify(obj))); },
};

function erro(status, msg) { const e = new Error(msg); e.status = status; return e; }

let chavesGoogle = { lista: null, ate: 0 };

async function conferirToken(token, projeto) {
  const partes = String(token).split('.');
  if (partes.length !== 3) throw erro(401, 'token');
  const cab = JSON.parse(new TextDecoder().decode(b64url.dec(partes[0])));
  const dados = JSON.parse(new TextDecoder().decode(b64url.dec(partes[1])));
  if (cab.alg !== 'RS256') throw erro(401, 'alg');

  if (!chavesGoogle.lista || chavesGoogle.ate < Date.now()) {
    const r = await fetch(JWKS);
    const idade = /max-age=(\d+)/.exec(r.headers.get('Cache-Control') || '');
    chavesGoogle = { lista: (await r.json()).keys, ate: Date.now() + (idade ? +idade[1] : 3600) * 1000 };
  }
  const jwk = chavesGoogle.lista.find((k) => k.kid === cab.kid);
  if (!jwk) throw erro(401, 'kid');
  const chave = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const valido = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', chave, b64url.dec(partes[2]),
    new TextEncoder().encode(`${partes[0]}.${partes[1]}`));
  const agora = Math.floor(Date.now() / 1000);
  if (!valido || dados.aud !== projeto || dados.iss !== `https://securetoken.google.com/${projeto}`
      || !dados.sub || dados.exp < agora || dados.iat > agora + 300) {
    throw erro(401, 'token');
  }
  return dados;
}

let acessoGoogle = { token: null, ate: 0 };

async function tokenDeAcesso(env) {
  if (acessoGoogle.token && acessoGoogle.ate > Date.now() + 60000) return acessoGoogle.token;
  const conta = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
  const pem = conta.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const chave = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const agora = Math.floor(Date.now() / 1000);
  const corpo = `${b64url.texto({ alg: 'RS256', typ: 'JWT' })}.${b64url.texto({
    iss: conta.client_email,
    scope: 'https://www.googleapis.com/auth/cloud-platform',
    aud: 'https://oauth2.googleapis.com/token',
    iat: agora, exp: agora + 3600,
  })}`;
  const assinatura = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', chave, new TextEncoder().encode(corpo));
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${corpo}.${b64url.enc(assinatura)}`,
    }),
  });
  const d = await r.json();
  if (!r.ok) throw new Error(`google-token ${r.status} ${d.error || ''}`);
  acessoGoogle = { token: d.access_token, ate: Date.now() + d.expires_in * 1000 };
  return acessoGoogle.token;
}

async function pedirCodigo(env, tipo, email) {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${env.PROJECT_ID}/accounts:sendOobCode`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await tokenDeAcesso(env)}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ requestType: tipo, email, returnOobLink: true }),
  });
  const d = await r.json();
  if (!r.ok) throw new Error(`firebase ${r.status} ${d.error && d.error.message}`);
  const codigo = new URL(d.oobLink).searchParams.get('oobCode');
  if (!codigo) throw new Error('firebase sem-codigo');
  return codigo;
}

// ---------- Resend ----------

async function enviar(env, para, { assunto, html, texto }) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.REMETENTE, to: [para], subject: assunto, html, text: texto }),
  });
  if (!r.ok) throw new Error(`resend ${r.status} ${await r.text()}`);
}
