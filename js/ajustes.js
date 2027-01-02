// Ajustes da gestão: aplica sobre o config.js os preços, esgotados e horários que a loja mudou na página /gestao.
// AJUSTES chega pronto do servidor em js/loja.js, antes deste arquivo.

const ESGOTADAS = new Set(); // feijões, arrozes e acompanhamentos que acabaram

const Ajustes = (() => {
  const ULTIMOS = 'bella-marmita-ajustes';
  const ESPERA = 4000; // se a internet estiver lenta, o pedido não fica preso
  const itens = CARDAPIO.flatMap((categoria) => categoria.itens);

  // o que está escrito no config.js, para poder voltar atrás
  const original = { itens: Object.fromEntries(itens.map((p) => [p.id, { ...p }])), loja: { ...LOJA } };

  let versao = -1;

  /* ---------- Aplica ---------- */

  function aplica(ajustes) {
    versao = ajustes.versao;
    for (const p of itens) Object.assign(p, { esgotado: false }, original.itens[p.id], ajustes.itens[p.id]);
    Object.assign(LOJA, original.loja, ajustes.loja);
    ESGOTADAS.clear();
    ajustes.esgotadas.forEach((nome) => ESGOTADAS.add(nome));
    PAGAMENTOS.find((p) => p.id === 'pix').sub = LOJA.pixChave ? 'Paga agora' : 'A loja envia a chave';
  }

  /* ---------- Último cardápio que funcionou, guardado no aparelho ---------- */

  function lembra(ajustes) {
    try {
      localStorage.setItem(ULTIMOS, JSON.stringify(ajustes));
    } catch (erro) {
      // sem armazenamento: só não há cópia para uma emergência
    }
  }

  function ultimos() {
    try {
      return JSON.parse(localStorage.getItem(ULTIMOS));
    } catch (erro) {
      return null;
    }
  }

  /* ---------- Confere se a loja mudou algo com a página aberta ---------- */

  // devolve true quando havia novidade
  async function atualiza() {
    try {
      const resposta = await fetch('api/loja', { cache: 'no-store', signal: AbortSignal.timeout(ESPERA) });
      const ajustes = resposta.ok && await resposta.json();
      if (!ajustes || ajustes.versao === versao) return false;
      aplica(ajustes);
      lembra(ajustes);
      return true;
    } catch (erro) {
      return false;
    }
  }

  const doServidor = typeof AJUSTES === 'undefined' ? null : AJUSTES;
  const ajustes = doServidor || ultimos();
  if (ajustes) aplica(ajustes);
  if (doServidor) lembra(doServidor);

  return { aplica, atualiza, original };
})();
