// Funções e dados usados por todas as telas.

const $ = (id) => document.getElementById(id);

const FOTO = (id) => `fotos/${id}.webp`;
const MINI = (id) => `fotos/mini-${id}.webp`; // a mesma foto, leve, para as listas

const CHAVE_SALVA = 'bella-marmita-2';

const TODOS = CARDAPIO.flatMap((categoria) => categoria.itens);

const CATEGORIAS = [
  { nome: 'Mais vendidos', itens: TODOS.filter((p) => p.top).sort((a, b) => a.top - b.top) },
  ...CARDAPIO,
];

// cart: itens da sacola; form: dados da entrega; pay: pagamento; d: prato aberto na tela
let estado = { cart: [], form: {}, pay: '', d: null };

const menosMovimento = matchMedia('(prefers-reduced-motion: reduce)');

const produtoDe = (id) => TODOS.find((p) => p.id === id);
const ehMarmita = (produto) => produto.tipo === 'monta' || produto.tipo === 'pronta';
const temOpcoes = (produto) => Boolean(produto.tipo);

const reais = (valor) => 'R$ ' + valor.toFixed(2).replace('.', ',');

const seguro = (texto) =>
  String(texto).replace(/[&<>"']/g, (letra) => '&#' + letra.charCodeAt(0) + ';');

const semAcento = (texto) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const icone = (nome) => `<svg class="icone"><use href="#i-${nome}"/></svg>`;

function novoItem(id) {
  return { id, q: 1, talher: '', feijao: '', acomp: [], acompTxt: '', obs: '', ed: -1 };
}

const separaTexto = (texto) => texto.split(/,|;|\n/).map((t) => t.trim()).filter(Boolean);

function acompanhamentosDe(item) {
  const produto = produtoDe(item.id);

  if (produto.tipo === 'pronta') return produto.vem;
  if (produto.tipo === 'feijao') return [item.feijao];
  if (produto.tipo !== 'monta') return [];

  const feijao = item.feijao.replace(/^feijão\s+/i, '');
  return ['Arroz', 'Feijão: ' + feijao, ...item.acomp, ...separaTexto(item.acompTxt)];
}

const precoDe = (item) => produtoDe(item.id).preco + (item.talher === 'sim' ? TALHER : 0);
const subtotal = () => estado.cart.reduce((soma, item) => soma + precoDe(item) * item.q, 0);
const total = () => subtotal() + LOJA.taxaEntrega;
const quantidade = () => estado.cart.reduce((soma, item) => soma + item.q, 0);

function salva() {
  try {
    localStorage.setItem(CHAVE_SALVA, JSON.stringify({ ...estado, d: null }));
  } catch (erro) {
    // navegador sem armazenamento: o site funciona, só não lembra da sacola
  }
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
      for (const campo of ['talher', 'feijao', 'acompTxt', 'obs']) {
        if (typeof item[campo] === 'string') limpo[campo] = item[campo];
      }
      if (Array.isArray(item.acomp)) limpo.acomp = item.acomp.map(String);
      limpo.q = Math.floor(item.q);
      return limpo;
    });
  estado.form = salvo.form || {};
  estado.pay = PAGAMENTOS.some((p) => p.id === salvo.pay) ? salvo.pay : '';
}

function formataCelular(texto) {
  let numeros = texto.replace(/\D/g, '');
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
      link.setAttribute('aria-label', rede.nome);
      if (texto) texto.textContent = rede.texto;
    } else {
      link.classList.add('em-breve');
      link.title = 'Em breve';
      if (texto) texto.textContent = 'Em breve';
    }
  });
}
