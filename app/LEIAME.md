# App do Jurisplay (iPhone e Android)

O app é o próprio site do Jurisplay dentro de um aplicativo (Capacitor).
Mudou o site, o app recebe a mudança na próxima versão; mudou um caso, o app
recebe na hora, sem versão nova nas lojas.

## Casos novos toda semana, sem passar pelas lojas

1. Crie o caso em `cases/<area>/` a partir de `cases/_template.json`.
2. Acrescente o arquivo na lista da área em `cases/manifest.json`.
3. Publique o site como sempre.

No app, ao abrir, o jogo baixa a lista e os casos de `https://jurisplay.com.br/cases/`.
O que baixou fica guardado no aparelho para jogar sem internet. Sem internet
e sem nada guardado, usa os casos que já vêm dentro do app.

## Gerar o app

Precisa de Node 20+. Android: Android Studio. iPhone: um Mac com Xcode.

```
cd app
npm install
npm run android   # abre o projeto no Android Studio
npm run ios       # abre o projeto no Xcode (só no Mac)
```

`npm run montar` copia o site para `app/www`, que é o que vai dentro do app.

## Antes de mandar para as lojas

- Login com Google no app precisa do plugin nativo do Firebase (no app, a janela do Google do site não abre).
- No iPhone, quem oferece login com Google tem que oferecer também "Entrar com Apple".
- Ícone e tela de abertura ainda são os padrão do Capacitor.
- Venda dentro do app: pelas regras das lojas, conteúdo digital é vendido pela compra no próprio app (Apple e Google ficam com 15% no programa para pequenos desenvolvedores).

## Assinatura (decidida em 21/12/2026)

- No site tudo continua liberado. No app, o jogador testa 2 casos à escolha dele, de graça.
- O resto abre com a assinatura, mensal a R$ 9,90 (`br.com.jurisplay.mensal`) ou anual
  a R$ 79,90 (`br.com.jurisplay.anual`), a criar na App Store e no Google Play com esses nomes,
  no mesmo grupo de assinaturas.
- O código está em `js/acesso.js`. Falta ligar o plugin de compras do app
  (por exemplo `cordova-plugin-purchase`), que deve oferecer `window.JurisLoja`
  com `comprar(id)` e `restaurar()`, cada um devolvendo os produtos ATIVOS do jogador.
  Ao abrir, o app confere na loja se a assinatura continua ativa.
- Para vender outra coisa depois (pacote de casos, compra única): crie o produto na
  loja, acrescente em `PRODUTOS` e diga em `liberado()` o que ele abre.
- Hoje a assinatura vale no aparelho. Para valer também no site e em outro celular
  pela conta, falta conferir o recibo da loja num servidor (dá para fazer no mesmo
  Worker do Cloudflare, sem custo).

## Personagens (nomes aprovados em 21/12/2026)

Juiz Justino Prado, Dra. Helena Lins (juíza), Dr. Vicente Brecha (advogado da outra parte),
Dra. Clara Fontes (advogada do jogador). Clientes só com o primeiro nome, como Seu Antônio.
As imagens com 5 expressões de cada um estão na pasta de personagens do projeto.
