// Configuração pública do app web do Firebase (projeto Jurisplay).
// Estes valores NÃO são senhas: o Firebase foi feito para que fiquem no site.
// Quem protege os dados são as regras do Firestore (firestore.rules).
// Para desligar o login, deixe apiKey vazio: o jogo volta a funcionar como antes.
export const firebaseConfig = {
  apiKey: "AIzaSyDLfwWsoUbq-lVpodfIIYFe_u9TEE79Mps",
  authDomain: "jurisplay-f86f0.firebaseapp.com",
  projectId: "jurisplay-f86f0",
  storageBucket: "jurisplay-f86f0.firebasestorage.app",
  messagingSenderId: "544121560102",
  appId: "1:544121560102:web:537f62a20bf8eeb74f1ae7",
};

// Endereço do servidor que envia os e-mails com a arte do Jurisplay (pasta emails/).
// Vazio: o jogo usa os e-mails simples do próprio Firebase.
export const emailApi = "https://jurisplay-emails.rafaelordanini.workers.dev";

// Login com Apple no SITE. No app ele sempre aparece. No site, deixe false até
// configurar o "Services ID" da Apple no Firebase (ver app/LEIAME.md).
export const appleLigado = false;
