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

## Compra única (escolhida em 21/12/2026)

- No site tudo continua liberado. No app, os 2 primeiros casos de cada área são grátis.
- O resto abre com uma compra única dentro do app, produto `br.com.jurisplay.completo`
  (não consumível), a ser criado na App Store e no Google Play com o mesmo nome.
- O código está em `js/acesso.js`. Falta ligar o plugin de compras do app
  (por exemplo `cordova-plugin-purchase`), que deve oferecer `window.JurisLoja`
  com `comprar(id)` e `restaurar()`, cada um devolvendo os produtos que o jogador tem.
- Para vender assinatura ou pacotes de casos depois: crie o produto na loja,
  acrescente em `PRODUTOS` e diga em `liberado()` o que ele abre.
- Hoje a compra fica guardada no aparelho. Para valer também no site e em outro
  celular pela conta, falta conferir o recibo da loja num servidor (dá para fazer
  no mesmo Worker do Cloudflare, sem custo).
