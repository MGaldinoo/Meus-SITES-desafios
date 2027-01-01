// Servidor do site, publicado como função no Neon.
// Busca no GitHub a versão indicada em PUBLICACAO, guarda uma cópia no Neon e entrega ao cliente.
// Só entrega o que está em arquivos.json. Nenhum dado de cliente passa por aqui.
import { createHash, createHmac } from 'node:crypto';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

const { env } = process;
const VERSAO = env.PUBLICACAO;
const SITE = 'https://br-snowy-credit-blzflvh7-bellamarmita.compute.c-17.us-east-1.aws.neon.tech';
const GITHUB = 'https://raw.githubusercontent.com/MGaldinoo/Meus-SITES-desafios/';
const MINUTO = 60;
const DIA = 1440 * MINUTO;
const ESPERA = 8000; // milissegundos até desistir de uma busca travada

// tipo do arquivo, tempo que o navegador guarda (em segundos) e se vale a pena comprimir
const TIPOS = {
  __proto__: null,
  html: ['text/html; charset=utf-8', 0, true],
  css: ['text/css; charset=utf-8', 0, true],
  js: ['text/javascript; charset=utf-8', 0, true],
  webp: ['image/webp', DIA],
  jpg: ['image/jpeg', DIA],
  woff2: ['font/woff2', 365 * DIA],
  txt: ['text/plain; charset=utf-8', DIA],
  xml: ['application/xml; charset=utf-8', DIA],
};

const SEGURANCA = {
  'content-security-policy': [
    "default-src 'self'",
    "img-src 'self' data: blob:",
    "object-src 'self' blob:",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; '),
  'strict-transport-security': 'max-age=31536000',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()',
};

/* ---------- cópia guardada no Neon (armazenamento compatível com S3) ---------- */

const hmac = (chave, texto) => createHmac('sha256', chave).update(texto).digest();

function armazenamento(method, caminho, body) {
  const url = new URL(`${env.AWS_ENDPOINT_URL_S3.replace(/\/$/, '')}/site/${caminho}`);
  const hora = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const dia = hora.slice(0, 8);
  const regiao = env.AWS_REGION || 'us-east-1';
  const escopo = `${dia}/${regiao}/s3/aws4_request`;
  const nomes = 'host;x-amz-content-sha256;x-amz-date';
  const corpo = 'UNSIGNED-PAYLOAD';
  const pedido = `${method}\n${url.pathname}\n\nhost:${url.host}\nx-amz-content-sha256:${corpo}\nx-amz-date:${hora}\n\n${nomes}\n${corpo}`;
  const resumo = createHash('sha256').update(pedido).digest('hex');
  const chave = ['s3', 'aws4_request'].reduce(hmac, hmac(hmac('AWS4' + env.AWS_SECRET_ACCESS_KEY, dia), regiao));
  const assinatura = hmac(chave, `AWS4-HMAC-SHA256\n${hora}\n${escopo}\n${resumo}`).toString('hex');
  return fetch(url, {
    method,
    body,
    signal: AbortSignal.timeout(ESPERA),
    headers: {
      'x-amz-date': hora,
      'x-amz-content-sha256': corpo,
      authorization: `AWS4-HMAC-SHA256 Credential=${env.AWS_ACCESS_KEY_ID}/${escopo}, SignedHeaders=${nomes}, Signature=${assinatura}`,
    },
  });
}

/* ---------- arquivos do site ---------- */

const memoria = new Map();

async function busca(nome) {
  const caminho = `${VERSAO}/${nome}`;
  const copia = await armazenamento('GET', caminho).catch(() => null);
  if (copia?.ok) return Buffer.from(await copia.arrayBuffer());

  const original = await fetch(GITHUB + caminho, { signal: AbortSignal.timeout(ESPERA) });
  if (!original.ok) throw new Error(`github ${original.status} ${nome}`);
  const conteudo = Buffer.from(await original.arrayBuffer());
  await armazenamento('PUT', caminho, conteudo)
    .then((r) => r.ok || console.error('guardar', r.status))
    .catch(console.error);
  return conteudo;
}

// guarda a promessa: várias visitas ao mesmo tempo fazem uma busca só
function umaVez(chave, faz) {
  if (!memoria.has(chave)) {
    memoria.set(chave, faz().catch((erro) => {
      memoria.delete(chave);
      throw erro;
    }));
  }
  return memoria.get(chave);
}

const pega = (nome) => umaVez(nome, () => busca(nome));

const comprime = (nome, forma) => umaVez(`${nome} ${forma}`, async () => {
  const conteudo = await pega(nome);
  return forma === 'br'
    ? brotliCompressSync(conteudo, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } })
    : gzipSync(conteudo);
});

// robots.txt e sitemap.xml: dizem ao Google o que pode visitar e onde está a página
function paraBuscador(nome) {
  if (nome === 'robots.txt') return `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`;
  if (nome !== 'sitemap.xml') return null;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${SITE}/</loc></url></urlset>\n`;
}

/* ---------- resposta ---------- */

const aviso = (texto, status, mais) =>
  new Response(texto, { status, headers: { ...SEGURANCA, 'content-type': 'text/plain; charset=utf-8', ...mais } });

async function responde(pedido) {
  if (!['GET', 'HEAD'].includes(pedido.method)) return aviso('Não permitido', 405, { allow: 'GET, HEAD' });

  const { pathname } = new URL(pedido.url);
  const nome = pathname.slice(1) || 'index.html';
  const [tipo, tempo, comprimivel] = TIPOS[nome.split('.').pop()] || [];
  const headers = {
    ...SEGURANCA,
    'content-type': tipo,
    'cache-control': tempo ? `public, max-age=${tempo}` : 'no-cache',
    vary: 'accept-encoding',
  };

  const texto = paraBuscador(nome);
  if (texto) return new Response(texto, { headers });

  const lista = JSON.parse(await pega('arquivos.json'));
  if (!lista.includes(nome)) return aviso('Página não encontrada', 404);

  headers.etag = `W/"${VERSAO}"`;
  if (pedido.headers.get('if-none-match')?.includes(VERSAO)) return new Response(null, { status: 304, headers });

  const aceita = (pedido.headers.get('accept-encoding') || '').replace(/[\w*]+\s*;\s*q=0(\.0*)?(?=\s*(,|$))/g, '');
  const forma = comprimivel && ['br', 'gzip'].find((f) => aceita.includes(f));
  if (forma) headers['content-encoding'] = forma;
  const conteudo = await (forma ? comprime(nome, forma) : pega(nome));
  return new Response(pedido.method === 'HEAD' ? null : conteudo, { headers });
}

export default {
  async fetch(pedido) {
    try {
      return await responde(pedido);
    } catch (erro) {
      console.error(erro);
      return aviso('O site volta em instantes.', 503, { 'retry-after': '30' });
    }
  },
};
