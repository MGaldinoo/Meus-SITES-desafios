// Troca de telas pelo endereço (#cardapio, #produto, #entrega, #pronto, #nota=...) e início do site.

const TELAS = ['cardapio', 'produto', 'entrega', 'pronto', 'nota'];
let telaAtual = '';
let alturaDoCardapio = 0; // onde a pessoa estava na lista, para voltar ao mesmo lugar

function escolheTela() {
  const pedida = location.hash.slice(1);
  if (pedida.startsWith('nota=')) return 'nota';
  if (pedida === 'pronto' && Pedido.problema()) return 'entrega';
  if (pedida === 'produto' && !estado.d) return 'cardapio';
  return TELAS.includes(pedida) && pedida !== 'nota' ? pedida : 'cardapio';
}

function mostraTela() {
  const tela = escolheTela();
  for (const nome of TELAS) $('v-' + nome).hidden = nome !== tela;
  document.body.dataset.tela = tela;
  Cardapio.fechaMenu();

  if (tela === 'produto') Produto.desenha();
  if (tela === 'pronto') Notinha.desenha();
  if (tela === 'nota') Notinha.abreRecebida(location.hash.slice('#nota='.length));

  Pedido.desenhaBarra();
  if (tela !== telaAtual || tela !== 'cardapio') scrollTo({ top: tela === 'cardapio' ? alturaDoCardapio : 0, behavior: 'instant' });
  telaAtual = tela;
  Cardapio.acompanhaRolagem();
  Vitrine.roda();
}

addEventListener('hashchange', mostraTela);
addEventListener('scroll', () => {
  if (telaAtual === 'cardapio' && !$('v-cardapio').hidden) alturaDoCardapio = scrollY;
}, { passive: true });

$('local').textContent = LOJA.local;
$('rodape-local').textContent = LOJA.local;
$('minimo').textContent = LOJA.minimo ? `Pedido mínimo ${reais(LOJA.minimo)}` : '';

carrega();
ligaRedes();
Vitrine.inicia();
Cardapio.inicia();
Produto.inicia();
Pedido.inicia();
Notinha.inicia();
mostraTela();
