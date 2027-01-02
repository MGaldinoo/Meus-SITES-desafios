// Funções e dados usados por todas as telas.

/* ---------- Atalhos e dados do cardápio ---------- */

const $ = (id) => document.getElementById(id);

const VERSAO_FOTOS = 2; // trocou alguma foto? some 1, para o navegador buscar a nova
const FOTO = (id) => `fotos/${id}.webp?v=${VERSAO_FOTOS}`;
const SELO = 'Imagem ilustrativa'; // aparece sobre as fotos da lista e da página do item
const MINI = (id) => `fotos/mini-${id}.webp?v=${VERSAO_FOTOS}`; // a mesma foto, leve, para as listas

const CHAVE_SALVA = 'bella-marmita-2';

const TODOS = CARDAPIO.flatMap((categoria) => categoria.itens);

const CATEGORIAS = [
  { nome: 'Mais vendidos', itens: TODOS.filter((p) => p.top).sort((a, b) => a.top - b.top) },
  ...CARDAPIO,
];

/* ---------- Pedido em andamento ---------- */

// cart: itens da sacola; form: dados da entrega; modo: entrega ou retirada; pay: pagamento; d: prato aberto na tela
let estado = { cart: [], form: {}, modo: '', pay: '', d: null };

const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');

const produtoDe = (id) => TODOS.find((p) => p.id === id);
const ehMarmita = (produto) => produto.tipo === 'monta' || produto.tipo === 'pronta';
const temOpcoes = (produto) => Boolean(produto.tipo);

/* ---------- Textos: preço, proteção contra código malicioso e busca sem acento ---------- */

const reais = (valor) => 'R$ ' + valor.toFixed(2).replace('.', ',');

// tudo que o cliente digita passa por aqui antes de aparecer na página
const seguro = (texto) =>
  String(texto).replace(/[&<>"']/g, (letra) => '&#' + letra.charCodeAt(0) + ';');

const semAcento = (texto) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const icone = (nome) => `<svg class="icone"><use href="#i-${nome}"/></svg>`;

/* ---------- Itens da sacola e contas ---------- */

function novoItem(id) {
  return { id, q: 1, talher: '', feijao: '', arroz: '', acomp: [], obs: '', ed: -1 };
}

function acompanhamentosDe(item) {
  const produto = produtoDe(item.id);

  if (produto.tipo === 'pronta') return [...produto.vem]; // cópia, para ninguém alterar o cardápio
  const feijao = item.feijao === SEM_FEIJAO ? SEM_FEIJAO : 'Feijão ' + item.feijao.toLowerCase();
  if (produto.tipo === 'feijao') return [feijao];
  if (produto.tipo !== 'monta') return [];
  return [feijao, item.arroz, ...item.acomp];
}

// evita sobras como 29,990000000000002, que recusavam o dinheiro trocado
const emCentavos = (valor) => Math.round(valor * 100) / 100;
const MAX_UNIDADES = 50;

const precoDe = (item) => produtoDe(item.id).preco + (item.talher === 'sim' ? LOJA.talher : 0);
const subtotal = () => emCentavos(estado.cart.reduce((soma, item) => soma + precoDe(item) * item.q, 0));
const taxa = () => (estado.modo === 'entrega' ? LOJA.taxaEntrega : 0);
const total = () => emCentavos(subtotal() + taxa());
// entrega sem valor fixo: a loja olha o endereço e responde a taxa pelo WhatsApp
const taxaAConsultar = () => estado.modo === 'entrega' && !LOJA.taxaEntrega;
const quantidade = () => estado.cart.reduce((soma, item) => soma + item.q, 0);

// nome do que acabou neste item da sacola, ou vazio se está tudo disponível
function acabou(item) {
  const produto = produtoDe(item.id);
  if (produto.esgotado) return produto.nome;
  return [item.feijao, item.arroz, ...item.acomp].find((nome) => ESGOTADAS.has(nome)) || '';
}

/* ---------- Guardar o pedido no aparelho do cliente ---------- */

function salva() {
  try {
    localStorage.setItem(CHAVE_SALVA, JSON.stringify({ ...estado, d: null }));
  } catch (erro) {
    // navegador sem armazenamento: o site funciona, só não lembra da sacola
  }
}

// item guardado antes de uma mudança nas opções sai da sacola, para não chegar errado na cozinha
function escolhasValem(item) {
  const { tipo } = produtoDe(item.id);
  const feijaoVale = FEIJOES.includes(item.feijao);
  if (tipo === 'feijao') return feijaoVale;
  return tipo !== 'monta' || (feijaoVale && ARROZES.includes(item.arroz));
}

function carrega() {
  let salvo = null;
  try {
    salvo = JSON.parse(localStorage.getItem(CHAVE_SALVA));
  } catch (erro) {
    return;
  }
  if (!salvo) return;

  const itens = Array.isArray(salvo.cart) ? salvo.cart : [];
  estado.cart = itens
    .filter((item) => item && produtoDe(item.id) && item.q >= 1)
    .map((item) => {
      const limpo = novoItem(item.id);
      for (const campo of ['talher', 'feijao', 'arroz', 'obs']) {
        if (typeof item[campo] === 'string') limpo[campo] = item[campo];
      }
      if (Array.isArray(item.acomp)) limpo.acomp = item.acomp.filter((a) => ACOMPANHAMENTOS.includes(a)).slice(0, MAX_ACOMP);
      limpo.q = Math.min(MAX_UNIDADES, Math.floor(item.q));
      return limpo;
    })
    .filter(escolhasValem);
  estado.form = Object.fromEntries(
    Object.entries(salvo.form || {}).filter(([, valor]) => typeof valor === 'string'),
  );
  estado.modo = RECEBER.some((r) => r.id === salvo.modo) ? salvo.modo : '';
  estado.pay = PAGAMENTOS.some((p) => p.id === salvo.pay) ? salvo.pay : '';
}

/* ---------- Campos do formulário ---------- */

function formataCelular(texto) {
  let numeros = texto.replace(/\D/g, '').replace(/^0+/, '');
  if (numeros.length > 11 && numeros.startsWith('55')) numeros = numeros.slice(2);
  numeros = numeros.slice(0, 11);
  if (numeros.length < 3) return numeros;

  const meio = numeros.length > 10 ? 7 : 6;
  const fim = numeros.length > 6 ? '-' + numeros.slice(meio) : '';
  return `(${numeros.slice(0, 2)}) ${numeros.slice(2, meio)}${fim}`;
}

function leValor(texto) {
  let valor = String(texto || '').replace(/[^\d.,]/g, '');
  if (valor.includes(',')) valor = valor.replace(/\./g, '').replace(',', '.');
  return parseFloat(valor) || 0;
}

/* ---------- Navegação e redes sociais ---------- */

function vaiPara(tela) {
  if (location.hash === '#' + tela) mostraTela();
  else location.hash = tela;
}

// Instagram e WhatsApp: aparecem no topo, no menu e no rodapé
function ligaRedes() {
  const redes = {
    instagram: LOJA.instagram && {
      endereco: 'https://www.instagram.com/' + LOJA.instagram + '/',
      texto: '@' + LOJA.instagram,
      nome: 'Instagram da Bella Marmita',
    },
    whatsapp: LOJA.whatsapp && {
      endereco: 'https://wa.me/' + LOJA.whatsapp,
      texto: 'WhatsApp',
      nome: 'WhatsApp da Bella Marmita',
    },
  };

  document.querySelectorAll('[data-rede]').forEach((link) => {
    const rede = redes[link.dataset.rede];
    const texto = link.querySelector('span');
    if (rede) {
      link.href = rede.endereco;
      link.target = '_blank';
      link.rel = 'noopener';
      link.setAttribute('aria-label', `${rede.nome}: ${rede.texto}`);
      if (texto) texto.textContent = rede.texto;
    } else {
      link.classList.add('em-breve');
      link.title = 'Em breve';
      if (texto) texto.textContent = 'Em breve';
    }
  });
}
