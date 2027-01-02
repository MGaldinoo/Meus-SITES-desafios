// Atualiza o arquivos.json, a lista do que o servidor pode entregar.
// Rode na pasta do site sempre que criar ou apagar um arquivo: node servidor/lista.mjs
import { readdirSync, writeFileSync } from 'node:fs';

const PASTAS = ['css', 'js', 'fontes', 'fotos'];
const arquivos = PASTAS.flatMap((pasta) => readdirSync(pasta).sort().map((nome) => `${pasta}/${nome}`));

writeFileSync('arquivos.json', JSON.stringify(['index.html', 'gestao.html', ...arquivos], null, 2) + '\n');
