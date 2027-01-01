// Lembrete: pergunta "Você já enviou o pedido?" quando o cliente volta do WhatsApp.
// O site não tem como saber se a mensagem saiu, então guarda a tentativa e confia na resposta.

const Lembrete = (() => {
  const CHAVE = 'bella-marmita-envio';
  const TELAS_COM_AVISO = ['cardapio', 'pronto'];

  /* ---------- Guarda a tentativa de envio no aparelho ---------- */

  // se a sacola mudar depois da tentativa, já é outro pedido e o aviso não vale mais
  const retratoDaSacola = () => JSON.stringify(estado.cart);

  function guarda(situacao) {
    try {
      localStorage.setItem(CHAVE, JSON.stringify({
        situacao,
        dia: new Date().toDateString(),
        sacola: retratoDaSacola(),
      }));
    } catch (erro) {
      // navegador sem armazenamento: o pedido funciona, só não aparece o aviso
    }
  }

  function esquece() {
    try {
      localStorage.removeItem(CHAVE);
    } catch (erro) {
      // nada guardado, nada a apagar
    }
  }

  // 'tentou' (abriu o WhatsApp), 'enviou' (o cliente confirmou) ou '' (sem pedido de hoje)
  function situacao() {
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE));
      const hoje = salvo.dia === new Date().toDateString();
      // a confirmação vale sempre, para o pedido enviado ontem não voltar na sacola hoje
      const vale = salvo.sacola === retratoDaSacola() && (hoje || salvo.situacao === 'enviou');
      return vale ? salvo.situacao : '';
    } catch (erro) {
      return '';
    }
  }

  const tentou = () => guarda('tentou');

  /* ---------- Pergunta e respostas ---------- */

  async function pergunta() {
    const podeMostrar = TELAS_COM_AVISO.includes(document.body.dataset.tela) && !$('lembrete').open;
    if (situacao() !== 'tentou' || !podeMostrar || Pedido.problema()) return;
    await Notinha.apontaWhatsapp();
    if (!$('lembrete').open) $('lembrete').showModal();
  }

  function confirma() {
    guarda('enviou');
    $('lembrete').close();
    vaiPara('obrigado');
  }

  // "Não enviei": volta a valer a tentativa, e o link abre o WhatsApp de novo
  function reabre() {
    tentou();
    $('lembrete').close();
    vaiPara('pronto');
  }

  /* ---------- Liga os botões e percebe a volta do cliente ---------- */

  function inicia() {
    $('lembrete-abrir').onclick = reabre;
    $('lembrete-enviei').onclick = confirma;
    $('obrigado-abrir').onclick = reabre;
    $('obrigado-cardapio').onclick = () => Pedido.recomeca();
    $('obrigado-pdf').onclick = () => Notinha.baixa();
    $('enviar-whatsapp').addEventListener('click', tentou);

    // pageshow: a página abriu ou voltou pelo histórico; visibilitychange: voltou de outro aplicativo
    addEventListener('pageshow', pergunta);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) pergunta(); });
  }

  return { inicia, tentou, esquece, situacao };
})();
