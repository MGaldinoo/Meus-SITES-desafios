// Armazenamento de arquivos do Neon, compatível com S3. Cada pedido vai assinado com a chave que o próprio Neon entrega.
import { createHash, createHmac } from 'node:crypto';

const { env } = process;
const ESPERA = 8000; // milissegundos até desistir de uma busca travada

const hmac = (chave, texto) => createHmac('sha256', chave).update(texto).digest();

export function armazenamento(method, caminho, body) {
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
