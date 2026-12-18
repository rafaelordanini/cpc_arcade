// Modelos dos e-mails do Jurisplay, no visual de fliperama do jogo.
// Feitos com tabelas e estilos na própria tag, que é o que Gmail, Outlook e
// Apple Mail entendem. A fonte de pixel aparece onde o leitor de e-mail aceita
// fontes da web (Apple Mail, iPhone); nos outros, cai para uma fonte mono.

const COR = {
  fundo: '#000000', painel: '#05050f', verde: '#00ff41', amarelo: '#ffff00',
  ciano: '#00ffff', branco: '#f0f0e8', cinza: '#888888', borda: '#1d1d33',
};
const PIXEL = "'Press Start 2P','Courier New',Courier,monospace";
const TEXTO = "Verdana,Arial,Helvetica,sans-serif";

function escapar(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function moldura({ imagens, previa, rotulo, titulo, paragrafos, botao, link, aviso }) {
  const ps = paragrafos.map((p) => `
            <p style="margin:0 0 16px;font-family:${TEXTO};font-size:16px;line-height:1.6;color:${COR.branco};">${p}</p>`).join('');
  const l = escapar(link);
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${escapar(titulo)}</title>
<link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap" rel="stylesheet">
<style>
  body{margin:0;padding:0;background:${COR.fundo};}
  a{color:${COR.ciano};}
  @media (max-width:620px){ .caixa{width:100% !important;} .miolo{padding:28px 20px !important;} }
</style>
</head>
<body style="margin:0;padding:0;background:${COR.fundo};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${COR.fundo};">${escapar(previa)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COR.fundo}" style="background:${COR.fundo};">
  <tr><td align="center" style="padding:24px 12px;">
    <table role="presentation" class="caixa" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;margin:0 auto;">

      <tr><td align="center" style="padding:0 0 18px;text-align:center;">
        <img src="${imagens}/balanca.png" width="48" height="48" alt="" style="display:block;width:48px;height:48px;border:0;margin:0 auto 10px;">
        <div style="font-family:${PIXEL};font-size:18px;letter-spacing:2px;color:${COR.amarelo};">JURISPLAY</div>
        <div style="font-family:${PIXEL};font-size:9px;letter-spacing:1px;color:${COR.ciano};padding-top:8px;">GAMIFICANDO O ENSINO DO DIREITO</div>
      </td></tr>

      <tr><td style="border:3px solid ${COR.verde};background:${COR.painel};" bgcolor="${COR.painel}">
        <img src="${imagens}/topo.jpg" width="594" alt="Tribunal do Jurisplay: seu cliente, o juiz e o adversário" style="display:block;width:100%;max-width:594px;height:auto;border:0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr><td class="miolo" style="padding:32px 36px;">
            <div style="font-family:${PIXEL};font-size:10px;letter-spacing:2px;color:${COR.verde};padding-bottom:14px;">&#9654; ${escapar(rotulo)}</div>
            <h1 style="margin:0 0 22px;font-family:${PIXEL};font-size:20px;line-height:1.5;font-weight:normal;color:${COR.amarelo};">${escapar(titulo)}</h1>
            ${ps}
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:10px 0 26px;">
              <tr><td bgcolor="${COR.verde}" style="background:${COR.verde};border-bottom:4px solid #00a82b;">
                <a href="${l}" target="_blank" style="display:inline-block;padding:16px 26px;font-family:${PIXEL};font-size:13px;letter-spacing:1px;color:#000000;text-decoration:none;">${escapar(botao)} &#9654;</a>
              </td></tr>
            </table>
            <p style="margin:0 0 8px;font-family:${TEXTO};font-size:13px;line-height:1.6;color:${COR.cinza};">${aviso}</p>
            <p style="margin:0;font-family:${TEXTO};font-size:12px;line-height:1.6;color:${COR.cinza};">Se o botão não abrir, copie este endereço no navegador:<br><a href="${l}" target="_blank" style="color:${COR.ciano};word-break:break-all;">${l}</a></p>
          </td></tr>
        </table>
      </td></tr>

      <tr><td align="center" style="padding:22px 12px 0;text-align:center;">
        <div style="font-family:${PIXEL};font-size:8px;letter-spacing:1px;color:${COR.cinza};line-height:2;">INSERT COIN &middot; APRENDA JOGANDO</div>
        <div style="font-family:${TEXTO};font-size:12px;color:${COR.cinza};line-height:1.6;padding-top:6px;">Jurisplay &middot; <a href="https://jurisplay.com.br" style="color:${COR.cinza};">jurisplay.com.br</a><br>Este e-mail foi enviado porque alguém usou este endereço no Jurisplay.</div>
      </td></tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;
}

export function confirmacao({ link, imagens }) {
  return {
    assunto: 'Confirme seu e-mail para começar a jogar',
    html: moldura({
      imagens, link,
      previa: 'Falta um passo para entrar no Jurisplay.',
      rotulo: 'NOVO JOGADOR',
      titulo: 'FALTA UM PASSO',
      paragrafos: [
        'Olá! Recebemos o seu cadastro no Jurisplay.',
        'Toque no botão abaixo para confirmar o seu e-mail. Depois é só voltar ao jogo e começar os casos.',
      ],
      botao: 'CONFIRMAR E-MAIL',
      aviso: 'O link vale por tempo limitado. Se você não criou esta conta, é só ignorar este e-mail.',
    }),
    texto: `Jurisplay\n\nOlá! Recebemos o seu cadastro no Jurisplay.\nPara confirmar o seu e-mail, abra este link:\n${link}\n\nSe você não criou esta conta, é só ignorar este e-mail.`,
  };
}

export function novaSenha({ link, imagens }) {
  return {
    assunto: 'Crie uma nova senha no Jurisplay',
    html: moldura({
      imagens, link,
      previa: 'Use o link para criar uma nova senha.',
      rotulo: 'CONTINUAR JOGO',
      titulo: 'NOVA SENHA',
      paragrafos: [
        'Recebemos um pedido para trocar a senha da sua conta no Jurisplay.',
        'Toque no botão abaixo para criar uma nova senha e voltar de onde parou.',
      ],
      botao: 'CRIAR NOVA SENHA',
      aviso: 'Se não foi você, ignore este e-mail: a sua senha continua a mesma.',
    }),
    texto: `Jurisplay\n\nRecebemos um pedido para trocar a senha da sua conta.\nPara criar uma nova senha, abra este link:\n${link}\n\nSe não foi você, ignore este e-mail: a sua senha continua a mesma.`,
  };
}
