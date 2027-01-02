// Página de gestão: entrada com e-mail ou celular e senha, e gravação do que a loja mudou.
// O banco guarda tudo, com histórico. O site lê uma cópia pronta no armazenamento, então não depende do banco.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { armazenamento } from './armazenamento.mjs';

const COPIA = 'gestao/loja.json';
const COOKIE = '__Host-gestao';
const DIAS_LOGADO = 30;
const MAX_ERROS = 10; // tentativas de senha a cada 15 minutos
const MAX_CORPO = 60000;
const VAZIO = { versao: 0, itens: {}, esgotadas: [], loja: {} };

/* ---------- Banco: uma consulta por vez, pela porta HTTP do Neon ---------- */

async function sql(query, ...params) {
  const endereco = process.env.DATABASE_URL;
  const host = new URL(endereco).hostname.replace(/^[^.]+\./, 'api.');
  const resposta = await fetch(`https://${host}/sql`, {
    method: 'POST',
    headers: { 'Neon-Connection-String': endereco, 'content-type': 'application/json' },
    body: JSON.stringify({ query, params: params.map(String) }),
    signal: AbortSignal.timeout(15000),
  });
  if (!resposta.ok) throw new Error(`banco ${resposta.status}`);
  return (await resposta.json()).rows;
}

/* ---------- Cópia que o site lê ---------- */

let ultima = null; // se o armazenamento falhar, vale a última que deu certo
let lidaEm = 0;

export async function ajustes() {
  if (ultima && Date.now() - lidaEm < 3000) return ultima;
  try {
    const resposta = await armazenamento('GET', COPIA);
    if (resposta.ok) ultima = await resposta.json();
    else if (resposta.status === 404) ultima = VAZIO;
    else throw new Error(`armazenamento ${resposta.status}`);
    lidaEm = Date.now();
  } catch (erro) {
    console.error('ajustes', erro);
  }
  return ultima;
}

async function publica(dados) {
  const resposta = await armazenamento('PUT', COPIA, JSON.stringify(dados));
  if (!resposta.ok) throw new Error(`publicar ${resposta.status}`);
  ultima = dados;
  lidaEm = Date.now();
}

/* ---------- Senha: só o resumo fica no banco, nunca a senha ---------- */

// e-mail em minúsculas ou celular só com DDD e número, para entrar do jeito que a pessoa digitar
function limpaLogin(valor) {
  const escrito = typeof valor === 'string' ? valor.trim().toLowerCase().slice(0, 120) : '';
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(escrito)) return escrito;
  const numeros = escrito.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  return /^[\d\s()+.-]+$/.test(escrito) && /^\d{10,11}$/.test(numeros) ? numeros : '';
}

function exigeLogin(valor) {
  const login = limpaLogin(valor);
  if (!login) throw new Recusa('Confira o e-mail ou o celular com DDD.');
  return login;
}

const embaralha = promisify(scrypt);
const resumo = (texto) => createHash('sha256').update(texto).digest('hex');
const iguais = (a, b) => a.length === b.length && timingSafeEqual(a, b);

async function guardaSenha(senha) {
  const sal = randomBytes(16);
  return `${sal.toString('hex')}:${(await embaralha(senha, sal, 64)).toString('hex')}`;
}

async function senhaConfere(senha, guardada) {
  const [sal, chave] = (guardada || '').split(':').map((parte) => Buffer.from(parte, 'hex'));
  if (!chave || typeof senha !== 'string' || senha.length > 200) return false;
  return iguais(await embaralha(senha, sal, 64), chave);
}

// conta a tentativa antes de conferir, para várias ao mesmo tempo não escaparem do limite
async function muitasTentativas() {
  await sql('insert into gestao_tentativas default values');
  const [{ erros }] = await sql(
    "select count(*)::int as erros from gestao_tentativas where quando > now() - interval '15 minutes'",
  );
  return erros > MAX_ERROS;
}

const esqueceTentativas = () => sql('delete from gestao_tentativas');

/* ---------- Sessão: fica no aparelho por 30 dias, num cookie que o JavaScript não lê ---------- */

async function abreSessao() {
  const chave = randomBytes(32).toString('hex');
  await sql('delete from gestao_sessoes where ate < now()');
  await sql(
    "insert into gestao_sessoes (resumo, ate) values ($1, now() + $2::int * interval '1 day')",
    resumo(chave),
    DIAS_LOGADO,
  );
  return cookie(chave, DIAS_LOGADO * 86400);
}

const cookie = (valor, segundos) =>
  `${COOKIE}=${valor}; Path=/; Max-Age=${segundos}; HttpOnly; Secure; SameSite=Strict`;

const chaveDe = (pedido) =>
  (pedido.headers.get('cookie') || '').match(new RegExp(`(?:^|; )${COOKIE}=([0-9a-f]{64})(?:;|$)`))?.[1];

async function logado(pedido) {
  const chave = chaveDe(pedido);
  if (!chave) return false;
  return (await sql('select 1 from gestao_sessoes where resumo = $1 and ate > now()', resumo(chave))).length > 0;
}

/* ---------- Validação: só entra no site o que tem formato certo ---------- */

const numero = (valor, menor, maior) => {
  if (typeof valor !== 'number' || !(valor >= menor && valor <= maior)) throw new Recusa('Confira os valores.');
  return Math.round(valor * 100) / 100;
};
const texto = (valor, tamanho) => {
  if (typeof valor !== 'string' || valor.length > tamanho) throw new Recusa('Algum texto está grande demais.');
  return valor.trim();
};
const lista = (valor, tamanho) => {
  if (!Array.isArray(valor) || valor.length > tamanho) throw new Recusa('Lista inválida.');
  return [...new Set(valor)];
};
const hora = (valor) => {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(valor)) throw new Recusa('Confira o horário.');
  return valor;
};

class Recusa extends Error {
  constructor(mensagem, status = 400) {
    super(mensagem);
    this.status = status;
  }
}

// cada campo aceito e como ele é conferido; o que não está aqui é ignorado
const CAMPOS_ITEM = {
  preco: (v) => numero(v, 0.01, 999),
  nome: (v) => texto(v, 60) || undefined,
  desc: (v) => texto(v, 300),
  esgotado: (v) => v === true || undefined,
};
const CAMPOS_LOJA = {
  abre: hora,
  fecha: hora,
  dias: (v) => lista(v, 7).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort(),
  folgas: (v) => lista(v, 60).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)).sort(),
  minimo: (v) => numero(v, 0, 500),
  talher: (v) => numero(v, 0, 50),
  taxaEntrega: (v) => numero(v, 0, 200),
  pixChave: (v) => texto(v, 77),
  pixNome: (v) => texto(v, 25),
  pixCidade: (v) => texto(v, 15),
};

function confere(objeto, campos) {
  const limpo = {};
  for (const [campo, regra] of Object.entries(campos)) {
    if (objeto?.[campo] === undefined) continue;
    const valor = regra(objeto[campo]);
    if (valor !== undefined) limpo[campo] = valor;
  }
  return limpo;
}

function validaAjustes(dados) {
  const itens = {};
  for (const [id, item] of Object.entries(dados?.itens || {}).slice(0, 200)) {
    if (/^[a-z][a-z0-9-]{0,39}$/.test(id)) itens[id] = confere(item, CAMPOS_ITEM);
  }
  const loja = confere(dados?.loja, CAMPOS_LOJA);
  if (loja.dias && !loja.dias.length) throw new Recusa('Marque pelo menos um dia de funcionamento.');
  if (loja.abre && loja.fecha && loja.abre >= loja.fecha) throw new Recusa('A loja precisa fechar depois de abrir.');
  return { itens, esgotadas: lista(dados?.esgotadas || [], 50).map((nome) => texto(nome, 60)), loja };
}

/* ---------- Ações ---------- */

const responde = (dados, status = 200, mais = {}) =>
  new Response(JSON.stringify(dados), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...mais },
  });

const acesso = async () => (await sql('select login, senha, codigo, codigo_ate > now() as vale from gestao_acesso'))[0] || {};
const atual = async () => {
  const [linha] = await sql('select id::int as versao, dados from gestao_ajustes order by id desc limit 1');
  return linha ? { versao: linha.versao, ...linha.dados } : VAZIO;
};

function exigeSenhaBoa(senha) {
  if (typeof senha !== 'string' || senha.length < 8 || senha.length > 200) {
    throw new Recusa('A senha precisa ter pelo menos 8 caracteres.');
  }
}

async function guardaAcesso(login, senha) {
  await sql(
    'update gestao_acesso set login = $1, senha = $2, codigo = null, codigo_ate = null where id = 1',
    login,
    await guardaSenha(senha),
  );
  await sql('delete from gestao_sessoes'); // quem estava dentro com o acesso antigo sai
  await esqueceTentativas();
  return responde({ ok: true }, 200, { 'set-cookie': await abreSessao() });
}

const ACOES = {
  __proto__: null,

  // a tela de entrada pergunta se o acesso já foi criado
  'GET /acesso': async () => responde({ temSenha: Boolean((await acesso()).senha) }),

  // primeiro acesso: o código vale uma vez e tem prazo
  'POST /criar': async ({ login, senha, codigo }) => {
    const novo = exigeLogin(login);
    exigeSenhaBoa(senha);
    if (await muitasTentativas()) throw new Recusa('Muitas tentativas. Espere 15 minutos.', 429);
    const { codigo: guardado, vale } = await acesso();
    const escrito = typeof codigo === 'string' ? codigo.toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
    const certo = vale && iguais(Buffer.from(resumo(escrito)), Buffer.from(guardado || ''));
    if (!certo) throw new Recusa('Código errado ou vencido.', 403);
    return guardaAcesso(novo, senha);
  },

  'POST /entrar': async ({ login, senha }) => {
    if (await muitasTentativas()) throw new Recusa('Muitas tentativas. Espere 15 minutos.', 429);
    const dono = await acesso();
    // confere a senha sempre, para a demora não entregar qual dos dois está errado
    const senhaCerta = await senhaConfere(senha, dono.senha);
    if (!senhaCerta || limpaLogin(login) !== dono.login) {
      throw new Recusa('E-mail, celular ou senha não confere.', 403);
    }
    await esqueceTentativas();
    return responde({ ok: true }, 200, { 'set-cookie': await abreSessao() });
  },
};

const ACOES_LOGADO = {
  __proto__: null,

  'GET ': async () => {
    const dados = await atual();
    // se a cópia do site ficou para trás, publica de novo
    if ((await ajustes())?.versao !== dados.versao) await publica(dados);
    return responde({ ...dados, login: (await acesso()).login });
  },

  'POST /sair': async (corpo, pedido) => {
    await sql('delete from gestao_sessoes where resumo = $1', resumo(chaveDe(pedido)));
    return responde({ ok: true }, 200, { 'set-cookie': cookie('', 0) });
  },

  'POST /senha': async ({ login, atual: antiga, nova }) => {
    const novo = exigeLogin(login);
    if (nova) exigeSenhaBoa(nova);
    if (await muitasTentativas()) throw new Recusa('Muitas tentativas. Espere 15 minutos.', 429);
    if (!(await senhaConfere(antiga, (await acesso()).senha))) throw new Recusa('A senha atual está errada.', 403);
    return guardaAcesso(novo, nova || antiga);
  },

  // grava no banco e publica a cópia que o site lê
  'PUT ': async ({ versao, dados, senha }) => {
    const limpo = validaAjustes(dados);
    const antes = await atual();
    if (antes.versao !== versao) throw new Recusa('O cardápio mudou em outro aparelho. Recarregue a página.', 409);

    // a chave Pix decide para quem vai o dinheiro: mudar pede a senha de novo
    const mudouPix = ['pixChave', 'pixNome', 'pixCidade'].some((c) => (antes.loja[c] || '') !== (limpo.loja[c] || ''));
    if (mudouPix) {
      if (await muitasTentativas()) throw new Recusa('Muitas tentativas. Espere 15 minutos.', 429);
      if (!(await senhaConfere(senha, (await acesso()).senha))) throw new Recusa('Para mudar o Pix, digite sua senha certa.', 403);
      await esqueceTentativas();
    }

    const [nova] = await sql(
      `insert into gestao_ajustes (dados) select $1::jsonb
       where (select coalesce(max(id), 0) from gestao_ajustes) = $2::int returning id::int as versao`,
      JSON.stringify(limpo),
      versao,
    );
    if (!nova) throw new Recusa('O cardápio mudou em outro aparelho. Recarregue a página.', 409);
    const publicado = { versao: nova.versao, ...limpo };
    try {
      await publica(publicado);
    } catch (erro) {
      // não chegou ao site: desfaz no banco, para a loja poder salvar de novo
      await sql('delete from gestao_ajustes where id = $1::int', nova.versao);
      throw erro;
    }
    return responde(publicado);
  },
};

async function leCorpo(pedido) {
  if (pedido.method === 'GET') return {};
  const conteudo = await pedido.text();
  if (conteudo.length > MAX_CORPO) throw new Recusa('Pedido grande demais.', 413);
  try {
    return JSON.parse(conteudo || '{}') || {};
  } catch {
    throw new Recusa('Pedido inválido.');
  }
}

export async function gestao(pedido, acao) {
  try {
    // só a própria página consegue mandar este cabeçalho; outro site não age em nome da loja
    if (pedido.headers.get('x-gestao') !== '1') throw new Recusa('Não permitido.', 403);
    const nome = `${pedido.method} ${acao}`;
    if (ACOES[nome]) return await ACOES[nome](await leCorpo(pedido));
    if (!ACOES_LOGADO[nome]) throw new Recusa('Não encontrado.', 404);
    if (!(await logado(pedido))) throw new Recusa('Entre de novo.', 401);
    return await ACOES_LOGADO[nome](await leCorpo(pedido), pedido);
  } catch (erro) {
    if (erro instanceof Recusa) return responde({ erro: erro.message }, erro.status);
    console.error('gestão', erro);
    return responde({ erro: 'Não deu para concluir agora. Tente de novo em instantes.' }, 503);
  }
}
