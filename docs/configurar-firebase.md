# Configurar o login (Firebase)

O login e o progresso sincronizado só ligam quando `js/firebase-config.js` estiver preenchido.
Enquanto ele estiver vazio, o jogo funciona como antes, sem login.

1. Em https://console.firebase.google.com, crie o projeto **Jurisplay** (o Google Analytics pode ficar desligado). O plano grátis é o Spark.
2. **Authentication > Começar > Método de login > E-mail/senha**: ative e salve.
3. **Authentication > Configurações > Domínios autorizados**: adicione `jurisplay.com.br`, `www.jurisplay.com.br`, `cpc-arcade.vercel.app` e, quando existir, o endereço `.pages.dev` da Cloudflare.
4. **Firestore Database > Criar banco de dados**: escolha a região `southamerica-east1 (São Paulo)` e o modo de produção.
5. **Firestore Database > Regras**: apague o que estiver lá, cole o conteúdo de `firestore.rules` e clique em Publicar.
6. **Configurações do projeto (engrenagem) > Seus apps > ícone `</>` (Web)**: registre o app "Jurisplay site" (sem Firebase Hosting). Copie os valores de `firebaseConfig` para `js/firebase-config.js`.

Os valores de `firebaseConfig` não são senhas: o Firebase foi feito para que fiquem no código do site.
A proteção dos dados vem das regras do passo 5. Nunca coloque no repositório uma "chave de conta de serviço" (arquivo JSON de service account).
