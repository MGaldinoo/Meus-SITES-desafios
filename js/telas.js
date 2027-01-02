// Troca de telas pelo endereço (#cardapio, #produto, #entrega, #pronto, #obrigado, #nota=...) e início do site.

const TELAS = ['cardapio', 'produto', 'entrega', 'pronto', 'obrigado', 'nota'];
let telaAtual = '';
let alturaDoCardapio = 0; // onde a pessoa estava na lista, para voltar ao mesmo lugar

/* ---------- Qual tela o endereço pede, e se ela pode abrir ---------- */

function escolheTela() {
  const pedida = location.hash.slice(1);
  if (pedida.startsWith('nota=')) return 'nota';
  if (pedida === 'pronto' && Pedido.problema()) return 'entrega';
  // fora do horário só fica no pedido pronto quem já tinha tentado enviar
  if (pedida === 'pronto' && !Horario.aberto() && Lembrete.situacao() !== 'tentou') return 'entrega';
  if (pedida === 'obrigado' && Lembrete.situacao() !== 'enviou') return 'cardapio';
  if (pedida === 'produto' && !estado.d) return 'cardapio';
  return TELAS.includes(pedida) && pedida !== 'nota' ? pedida : 'cardapio';
}

/* ---------- Troca de tela ---------- */

function mostraTela() {
  const tela = escolheTela();

  // pedido já enviado: quem sai do agradecimento começa com a sacola vazia
  const saiu = tela !== 'obrigado' && tela !== 'nota' && Lembrete.situacao() === 'enviou';
  if (saiu) return Pedido.recomeca();

  for (const nome of TELAS) $('v-' + nome).hidden = nome !== tela;
  document.body.dataset.tela = tela;
  Cardapio.fechaMenu();

  if (tela === 'produto') Produto.desenha();
  if (tela === 'entrega') Notinha.carregaBibliotecas();
  if (tela === 'pronto' || tela === 'obrigado') Notinha.desenha();
  if (tela === 'nota') Notinha.abreRecebida(location.hash.slice('#nota='.length));

  Pedido.desenhaBarra();
  if (tela !== telaAtual || tela !== 'cardapio') {
    scrollTo({ top: tela === 'cardapio' ? alturaDoCardapio : 0, behavior: 'instant' });
  }
  // o leitor de tela acompanha a troca; na primeira abertura o foco fica onde está
  if (telaAtual && tela !== telaAtual) {
    $('lembrete').close();
    const titulo = $('v-' + tela).querySelector('h1');
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
  }
  telaAtual = tela;
  Cardapio.acompanhaRolagem();
  Vitrine.roda();
}

/* ---------- Novidades da gestão com a página aberta ---------- */

function mostraMinimo() {
  $('minimo').textContent = LOJA.minimo ? `Pedido mínimo ${reais(LOJA.minimo)}` : '';
}

// redesenha preços, esgotados e horário quando algo mudou
async function confereLoja() {
  const antes = subtotal();
  if (!(await Ajustes.atualiza())) return;
  mostraMinimo();
  Vitrine.redesenha();
  Cardapio.redesenha();
  Pedido.mostraPagamentos();
  Pedido.desenhaSacola();
  if (telaAtual === 'produto' && estado.d) Produto.desenha();
  Pedido.avisaPreco(antes);
  Horario.confere();
}

document.addEventListener('visibilitychange', () => { if (!document.hidden) confereLoja(); });

addEventListener('hashchange', mostraTela);
addEventListener('scroll', () => {
  if (telaAtual === 'cardapio' && !$('v-cardapio').hidden) alturaDoCardapio = scrollY;
}, { passive: true });

/* ---------- Início do site ---------- */

$('local').textContent = LOJA.local;
$('rodape-local').textContent = LOJA.local;

mostraMinimo();

carrega();
ligaRedes();
Vitrine.inicia();
Cardapio.inicia();
Produto.inicia();
Pedido.inicia();
Notinha.inicia();
Lembrete.inicia();
mostraTela();
Horario.inicia();
