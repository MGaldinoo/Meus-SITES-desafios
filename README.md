# Bella Marmita

Site de pedidos da Bella Marmita, em HTML, CSS e JavaScript puros. O cliente monta a marmita, preenche a entrega e o pedido vai para o WhatsApp da loja já escrito, com o link da notinha para a impressora térmica.

## Gestão

A loja muda preço, nome, descrição, esgotado, dias, horário, pedido mínimo, talher, taxa e Pix em `/gestao`, com e-mail ou celular e senha. Salvou, o site atualiza.

- `gestao.html`, `css/gestao.css` e `js/gestao.js`: a página
- `js/ajustes.js`: aplica as mudanças sobre o `config.js`, no site e na gestão
- `servidor/gestao.mjs`: senha, validação e gravação (tabelas em `servidor/tabelas.sql`)

O que foi mudado na gestão vale mais que o `config.js`. Prato novo, foto e lista de opções ainda se mudam nos arquivos.

## Onde mexer

| Quero mudar | Arquivo |
| --- | --- |
| Dias e horário (`dias`, `folgas`, `abre` e `fecha`), WhatsApp, Pix, pratos, preços e textos dos pratos | `js/config.js` |
| Cores e aparência | `css/estilo.css` (cores em `:root`) |
| Textos e seções da página | `index.html` |
| Fotos | `fotos/` (`nome.webp` é a grande, `mini-nome.webp` é a da lista) |

Trocou uma foto? Some 1 em `VERSAO_FOTOS`, no `js/base.js`.
Trocou o WhatsApp? Troque também no `<noscript>` do `index.html`.
Trocou o endereço do site? Troque nas linhas `canonical` e `og:` do `index.html`.

## O que cada script faz

- `base.js`: funções e dados usados por todas as telas
- `vitrine.js`: pilha de fotos do topo
- `cardapio.js`: lista, busca, abas e menu de pratos
- `produto.js`: tela de um prato
- `pedido.js`: sacola, entrega e pagamento
- `notinha.js`: notinha na tela, em PDF e no WhatsApp; código Pix
- `lembrete.js`: pergunta se o pedido foi enviado e tela de obrigado
- `horario.js`: janela de boas-vindas, dias de funcionamento, feriados nacionais e liberação do envio
- `telas.js`: troca de telas e início do site
- `google.js`: dados da loja e do cardápio para o buscador
- `lib-jspdf.js` (2.5.1) e `lib-qrcode.js` (1.4.4): bibliotecas prontas, não editar

## Servidor

`servidor/index.mjs` é a função que roda no Neon. Ela entrega só os arquivos listados em `arquivos.json`. Criou ou apagou arquivo: `node servidor/lista.mjs`.

Os dados do cliente ficam no aparelho dele e na mensagem do WhatsApp. O servidor não guarda pedidos.
