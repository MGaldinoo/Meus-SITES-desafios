/* ============ CONFIGURAÇÃO DA LOJA ============
   Estes são os valores de partida. O que a loja muda na página /gestao vale por cima. */
const LOJA = {
  nome: 'Bella Marmita',
  local: 'Cajueiro Seco, Jaboatão dos Guararapes - PE',
  instagram: 'bellamarmita2026', // sem o @
  whatsapp: '5581995912524', // com 55 e DDD, só números. Ex.: '5581999998888'
  pixChave: '', // CPF/CNPJ só números, e-mail, telefone com +55, ou chave aleatória
  pixNome: 'BELLA MARMITA', // nome do titular da conta, sem acento, até 25 letras
  pixCidade: 'JABOATAO', // cidade do titular, sem acento, até 15 letras
  dias: [1, 2, 3, 4, 5], // dias que abre: 0 = domingo, 1 = segunda... 6 = sábado. Feriado nacional já fecha sozinho
  folgas: [], // outras datas fechadas, ano-mês-dia. Ex.: ['2027-02-08', '2027-02-09']
  abre: '10:00', // a partir desta hora o site envia pedidos
  fecha: '15:00', // a partir desta hora não envia mais
  talher: 1.5, // preço do talher
  minimo: 20, // pedido mínimo em produtos
  taxaEntrega: 0, // 0 = a loja informa a taxa de cada endereço. Ex.: 5 cobra R$ 5,00 de todos
  papel: 80, // largura da bobina: 80 ou 58 (mm)
};
// Opções das marmitas que o cliente monta. Mudou aqui, muda nos botões do site.
const SEM_FEIJAO = 'Sem feijão';
const FEIJOES = ['Mulatinho', 'Macassar', 'Preto', SEM_FEIJAO];
const ARROZES = ['Arroz carioca', 'Arroz com cenoura', 'Sem arroz'];
const ACOMPANHAMENTOS = [
  'Purê de batata',
  'Batata palha',
  'Vinagrete',
  'Macarrão',
  'Farofa especial da casa',
];
const MAX_ACOMP = 3;
const TEXTO_MONTA =
  'Marmita com feijão à sua escolha, arroz e até 3 acompanhamentos de sua preferência. Você monta sua combinação e recebe uma refeição preparada com carinho e sabor de comida caseira! ❤️';
const TEXTO_STROGONOFF =
  'Strogonoff de frango cremoso, preparado com muito sabor e carinho. Acompanha arroz soltinho e batata palha crocante. Uma deliciosa combinação para o seu almoço! ❤️';
const TEXTO_PARMEGIANA = 'Deliciosa parmegiana de frango, preparada com muito sabor.';
const TEXTO_PIRAO = 'Carne preparada com muito sabor, acompanhada de arroz.';
// tipo 'monta' = escolhe feijão, arroz e acompanhamentos; 'pronta' = prato fechado; vem = o que já acompanha
const CARDAPIO = [
  {
    nome: 'Marmitex P (390g)',
    itens: [
      { id: 'p-milanesa', nome: 'P FRANGO À MILANESA', preco: 25.9, tipo: 'monta', desc: TEXTO_MONTA },
      { id: 'p-calabresa', nome: 'P CALABRESA ACEBOLADA', preco: 25.9, tipo: 'monta', desc: TEXTO_MONTA },
      {
        id: 'p-strogonoff',
        nome: 'P STROGONOFF DE FRANGO',
        preco: 26.9,
        tipo: 'pronta',
        vem: ['Arroz', 'Batata palha'],
        desc: TEXTO_STROGONOFF,
      },
      {
        id: 'p-parmegiana',
        nome: 'P PARMEGIANA DE FRANGO',
        preco: 28.9,
        tipo: 'pronta',
        vem: [],
        desc: TEXTO_PARMEGIANA,
      },
      { id: 'p-peixe', nome: 'P FILÉ DE PEIXE EMPANADO', preco: 28.9, tipo: 'monta', desc: TEXTO_MONTA },
      {
        id: 'p-pirao',
        nome: 'P PIRÃO DE COSTELA',
        preco: 29.9,
        tipo: 'pronta',
        vem: ['Arroz'],
        desc: TEXTO_PIRAO,
      },
    ],
  },
  {
    nome: 'Marmitex M (470g)',
    itens: [
      {
        id: 'm-strogonoff',
        nome: 'M STROGONOFF DE FRANGO',
        preco: 33.9,
        tipo: 'pronta',
        vem: ['Arroz', 'Batata palha'],
        desc: TEXTO_STROGONOFF,
        top: 2,
      },
      {
        id: 'm-parmegiana',
        nome: 'M PARMEGIANA DE FRANGO',
        preco: 32.9,
        tipo: 'pronta',
        vem: [],
        desc: TEXTO_PARMEGIANA,
      },
      { id: 'm-calabresa', nome: 'M CALABRESA ACEBOLADA', preco: 28.9, tipo: 'monta', desc: TEXTO_MONTA },
      { id: 'm-milanesa', nome: 'M FRANGO À MILANESA', preco: 28.9, tipo: 'monta', desc: TEXTO_MONTA },
      {
        id: 'm-pirao',
        nome: 'M PIRÃO DE COSTELA',
        preco: 33.9,
        tipo: 'pronta',
        vem: ['Arroz'],
        desc: TEXTO_PIRAO,
      },
      {
        id: 'm-peixe',
        nome: 'M FILÉ DE PEIXE EMPANADO',
        preco: 32.9,
        tipo: 'monta',
        desc: TEXTO_MONTA,
        top: 1,
      },
    ],
  },
  {
    nome: 'Porção Extra',
    itens: [
      { id: 'arroz', nome: 'Arroz', preco: 8 },
      { id: 'macarrao', nome: 'Macarrão', preco: 10 },
      { id: 'pure', nome: 'Purê de batata', preco: 9 },
      { id: 'feijao', nome: 'Feijão', preco: 12, tipo: 'feijao' },
      { id: 'palha', nome: 'Batata Palha', preco: 5 },
      { id: 'fritas', nome: 'Batata Frita 150g', preco: 17 },
      { id: 'ovo', nome: 'Ovo frito (1 uni)', preco: 4 },
    ],
  },
  {
    nome: 'Bebidas',
    itens: [
      { id: 'coca', nome: 'COCA-COLA 350ml', preco: 10.5 },
      { id: 'zero', nome: 'Coca-Cola Zero LT 350ml', preco: 10.9 },
      { id: 'sprite', nome: 'Sprite Limão SA LT 350ml', preco: 9.99 },
    ],
  },
  { nome: 'Sobremesa', itens: [{ id: 'mousse', nome: 'Mousse de Limão 75g', preco: 5.9 }] },
];
const RECEBER = [
  { id: 'entrega', nome: 'Entrega', sub: 'No seu endereço' },
  { id: 'retirada', nome: 'Retirada no local', sub: 'Sem taxa de entrega' },
];
const PAGAMENTOS = [
  { id: 'pix', nome: 'Pix', sub: 'A loja envia a chave' },
  { id: 'dinheiro', nome: 'Dinheiro', sub: 'Ao receber' },
  { id: 'debito', nome: 'Cartão de débito', sub: 'Ao receber' },
  { id: 'credito', nome: 'Cartão de crédito', sub: 'Ao receber' },
];
/* ============ FIM DA CONFIGURAÇÃO ============ */
