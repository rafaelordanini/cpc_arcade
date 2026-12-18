# E-mails do Jurisplay

Esta pasta é um pequeno servidor (Worker do Cloudflare, grátis) que envia os e-mails
da conta com a arte do Jurisplay, pela Resend (grátis até 100 por dia e 3 mil por mês):

- **Confirmação de e-mail**, quando alguém cria conta com e-mail e senha.
- **Nova senha**, quando alguém toca em ESQUECI A SENHA.

Os links dos e-mails abrem a página `acao.html` do site, com o visual do jogo.
Enquanto o endereço do Worker não estiver em `js/firebase-config.js` (`emailApi`),
o jogo usa os e-mails simples do Firebase, então nada quebra.

## Passos (feitos pelo dono do projeto)

1. **Resend:** crie a conta em resend.com. Em *Domains*, adicione `jurisplay.com.br`.
   A Resend mostra alguns registros de DNS (TXT e MX). O DNS do domínio fica na Vercel:
   coloque os registros lá (ou peça ao Claude, passando a lista, que não é secreta).
   Espere o domínio ficar *Verified*.
2. **Chave da Resend:** em *API Keys*, crie uma chave com permissão *Sending access*
   só para `jurisplay.com.br`. Ela aparece uma vez só: copie para o passo 4.
3. **Conta de serviço do Firebase:** no console do Firebase, abra *Configurações do projeto*
   > *Contas de serviço* > *Gerar nova chave privada*. Baixa um arquivo `.json`.
   Esse arquivo dá acesso total ao projeto: não mande para ninguém e apague depois do passo 4.
4. **Cloudflare:** crie a conta grátis. Em *Workers e Pages* > *Criar* > *Importar um repositório*,
   escolha `cpc_arcade`, pasta raiz `emails`. Depois, em *Configurações* > *Variáveis e segredos*,
   adicione como **Segredo**:
   - `RESEND_API_KEY`: a chave do passo 2;
   - `FIREBASE_SERVICE_ACCOUNT`: o conteúdo inteiro do arquivo do passo 3.
5. Passe ao Claude o endereço do Worker (termina em `workers.dev`). Ele coloca em
   `emailApi` e testa os dois e-mails.

## Proteções

- A confirmação só sai para quem está logado (o Worker confere o token do Firebase).
- Um e-mail por endereço a cada minuto e no máximo 8 pedidos por IP por hora.
  Para valer entre todos os servidores do Cloudflare, crie um KV chamado `LIMITES`
  (veja o fim do `wrangler.toml`).
- O pedido de nova senha responde igual exista a conta ou não.
- Só o site, as prévias da Vercel deste projeto e o app podem pedir e-mails (`ORIGENS`).

## Ramo do build

Até o rascunho entrar no main, o Worker é publicado a partir do ramo `claude/login-firebase`
(Cloudflare: Settings, Build, Branch control). Depois do merge, volte a branch para `main`.
