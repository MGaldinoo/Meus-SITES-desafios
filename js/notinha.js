// Notinha: as mesmas linhas vão para a tela, o PDF e a mensagem do WhatsApp.

const Notinha = (() => {
  const COLUNAS = LOJA.papel === 58 ? 28 : 37;
  let recebida = null; // notinha que a loja abriu pelo link

  /* ---------- Bibliotecas de PDF e QR Code ---------- */

  // o gerador de PDF e o de QR Code são pesados: só carregam quando o cliente chega na entrega
  let bibliotecas = null;

  function carregaBibliotecas() {
    const carrega = (arquivo) => new Promise((pronto) => {
      const script = document.createElement('script');
      script.src = arquivo;
      script.onload = pronto;
      script.onerror = pronto; // sem ela o pedido segue, só o botão não aparece
      document.head.append(script);
    });
    bibliotecas ||= Promise.all(['js/lib-jspdf.js', 'js/lib-qrcode.js'].map(carrega));
    return bibliotecas;
  }

  /* ---------- Linhas da notinha, na largura da bobina ---------- */

  // a impressora térmica só entende letras comuns; o que ela não conhece vira ? para a loja perceber
  const limpa = (texto) =>
    String(texto)
      .normalize('NFC')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201c\u201d]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\s+/g, ' ')
      .replace(/\u200b|\u200c|\u200d|\ufe0f/g, '')
      .replace(/[^\x20-\x7e\xa0-\xff]/gu, '?')
      .trim();

  function quebra(texto) {
    const linhas = [];
    let linha = '';
    // o R$ fica sempre na mesma linha do valor
    for (let palavra of limpa(texto).replace(/R\$ /g, 'R$\xa0').split(' ')) {
      while (palavra.length > COLUNAS) {
        if (linha) linhas.push(linha);
        linha = '';
        linhas.push(palavra.slice(0, COLUNAS));
        palavra = palavra.slice(COLUNAS);
      }
      const junto = (linha + ' ' + palavra).trim();
      if (junto.length > COLUNAS) {
        linhas.push(linha);
        linha = palavra;
      } else {
        linha = junto;
      }
    }
    linhas.push(linha);
    return linhas.map((pronta) => pronta.replace(/\xa0/g, ' '));
  }

  function textoPagamento() {
    const forma = PAGAMENTOS.find((p) => p.id === estado.pay);
    const troco = leValor(estado.form.troco);
    const quando = forma.id === 'pix' ? '' : ` na ${estado.modo}`;
    let texto = `${forma.nome}${quando} - ${reais(total())}`;
    if (taxaAConsultar()) texto += ' + taxa de entrega';
    if (forma.id === 'dinheiro' && troco > total()) texto += ` (troco para ${reais(troco)})`;
    return texto;
  }

  // preço ao lado de cada item, para a loja ver na hora se a soma bate com o total
  const comPreco = (texto, valor) => `${texto} - ${reais(valor)}`;

  // t: texto da linha; b: negrito
  function linhas() {
    if (recebida) return recebida;

    const saida = [];
    const dados = estado.form;
    const texto = (t) => quebra(t).forEach((parte) => saida.push({ t: parte }));
    const titulo = (t) => saida.push({ t, b: 1 });
    const campo = (nome, valor) => { titulo(nome); texto(valor || '-'); };
    const risco = () => saida.push({ t: '-'.repeat(COLUNAS) });

    const nome = limpa(LOJA.nome).toUpperCase();
    titulo(' '.repeat(Math.max(0, (COLUNAS - nome.length) >> 1)) + nome);
    risco();
    campo('NOME DO CLIENTE', dados.nome);
    campo('CELULAR', dados.cel);
    if (estado.modo === 'retirada') {
      campo('RETIRADA NO LOCAL', 'O cliente vem buscar');
    } else {
      campo('ENTREGA', taxa() ? 'Taxa de ' + reais(taxa()) : 'Consultar a taxa para este endereço');
      campo('ENDEREÇO', dados.end);
      campo('NÚMERO DA CASA', dados.num);
      campo('PONTO DE REFERÊNCIA', dados.ref);
    }
    campo('FORMA DE PAGAMENTO', textoPagamento());

    const marmitas = estado.cart.filter((item) => ehMarmita(produtoDe(item.id)));
    const outros = estado.cart.filter((item) => !ehMarmita(produtoDe(item.id)));

    for (const item of marmitas) {
      risco();
      const produto = produtoDe(item.id);
      campo('MARMITA', comPreco(`${item.q}x ${produto.nome}`, produto.preco * item.q));
      titulo('ACOMPANHA');
      acompanhamentosDe(item)
        .concat(item.talher === 'sim' ? comPreco('Com talher', LOJA.talher * item.q) : 'Sem talher')
        .forEach((a) => texto('- ' + a));
      campo('OBSERVAÇÃO', item.obs.trim() || 'Nenhuma');
    }
    if (outros.length) {
      risco();
      titulo('OUTROS ITENS');
      for (const item of outros) {
        const nomeItem = `${item.q}x ${produtoDe(item.id).nome}${item.feijao ? ` (${item.feijao})` : ''}`;
        texto(comPreco(nomeItem, precoDe(item) * item.q));
        if (item.obs.trim()) texto('Obs.: ' + item.obs);
      }
    }
    risco();
    return saida;
  }

  /* ---------- As mesmas linhas em três formatos: tela, WhatsApp e PDF ---------- */

  const emHtml = () => linhas().map((l) => (l.b ? `<b>${seguro(l.t)}</b>` : seguro(l.t))).join('\n');
  const emTexto = () => linhas().map((l) => (l.b ? `*${l.t.trim()}*` : l.t)).join('\n');

  function emPdf() {
    const PONTO = 0.3528; // um ponto em milímetros
    const largura = LOJA.papel;
    const letra = largura === 58 ? 8 : 9;
    const altura = letra * PONTO * 1.25;
    const margem = (largura - COLUNAS * letra * 0.6 * PONTO) / 2;
    const conteudo = linhas();

    const pdf = new window.jspdf.jsPDF({
      unit: 'mm',
      format: [largura, Math.max(largura + 1, conteudo.length * altura + 14)],
      orientation: 'portrait',
    });
    pdf.setFontSize(letra);
    conteudo.forEach((l, i) => {
      pdf.setFont('courier', l.b ? 'bold' : 'normal');
      pdf.text(l.t, margem, 8 + i * altura);
    });
    return pdf.output('blob');
  }

  function nomeArquivo() {
    const cliente = limpa(estado.form.nome || '').replace(/[^\p{L}\d ]/gu, '').trim();
    return `Pedido ${cliente || 'Bella Marmita'}.pdf`;
  }

  /* ---------- link da notinha: o pedido viaja no próprio endereço, depois do # ---------- */

  async function passaPor(bytes, Conversor) {
    const fluxo = new Blob([bytes]).stream().pipeThrough(new Conversor('deflate-raw'));
    return new Uint8Array(await new Response(fluxo).arrayBuffer());
  }

  async function link() {
    if (!/^https?:$/.test(location.protocol)) return '';
    let bytes = new TextEncoder().encode(linhas().map((l) => (l.b ? '*' : ' ') + l.t).join('\n'));
    let tipo = '0';
    try {
      bytes = await passaPor(bytes, CompressionStream);
      tipo = '1';
    } catch (erro) {
      // navegador antigo: vai sem comprimir
    }
    const codigo = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return `${location.origin}${location.pathname}#nota=${tipo}${codigo}`;
  }

  async function le(codigo) {
    const base = codigo.slice(1).replace(/-/g, '+').replace(/_/g, '/');
    let bytes = Uint8Array.from(atob(base), (letra) => letra.charCodeAt(0));
    if (bytes.length > 9000) throw new Error('notinha grande demais');
    if (codigo[0] === '1') bytes = await passaPor(bytes, DecompressionStream);
    if (bytes.length > 40000) throw new Error('notinha grande demais');
    return new TextDecoder()
      .decode(bytes)
      .split('\n')
      .map((l) => (l[0] === '*' ? { t: l.slice(1), b: 1 } : { t: l.slice(1) }));
  }

  /* ---------- Loja abre a notinha pelo link ---------- */

  async function abreRecebida(codigo) {
    mostraBotoesDePdf();
    carregaBibliotecas().then(mostraBotoesDePdf);
    let certo = true;
    try {
      const lida = await le(codigo);
      if (!location.hash.endsWith(codigo)) return; // a pessoa já saiu desta notinha
      const i = lida.findIndex((l) => l.t === 'NOME DO CLIENTE');
      if (i < 0) throw new Error('não é uma notinha');
      recebida = lida;
      $('nota-titulo').textContent = 'Pedido de ' + (recebida[i + 1]?.t || 'cliente');
      $('nota-papel').innerHTML = emHtml();
    } catch (erro) {
      certo = false;
      recebida = null;
      $('nota-titulo').textContent = 'Não consegui abrir esta notinha';
    }
    $('nota-erro').textContent = certo ? '' : 'O link chegou incompleto. O pedido está escrito na mensagem do WhatsApp.';
    $('nota-acoes').hidden = !certo;
    $('nota-papel').closest('figure').hidden = !certo;
  }

  /* ---------- Mensagem do WhatsApp ---------- */

  function enderecoWhatsapp(linkDaNota) {
    const fim = linkDaNota ? '\n\nNotinha em PDF para imprimir:\n' + linkDaNota : '';
    const mensagem = 'Olá! Quero fazer este pedido:\n\n' + emTexto() + fim;
    return `https://wa.me/${LOJA.whatsapp}?text=${encodeURIComponent(mensagem)}`;
  }

  let ultimoEnvio = {};

  // deixa todos os botões de WhatsApp da página com o pedido e o link da notinha
  async function apontaWhatsapp() {
    recebida = null;
    const aponta = (endereco) =>
      document.querySelectorAll('[data-enviar]').forEach((botao) => { botao.href = endereco; });

    // mesmo pedido de antes: o endereço já está pronto, com o link da notinha
    const pedido = emTexto();
    if (pedido !== ultimoEnvio.pedido) {
      aponta(enderecoWhatsapp('')); // já funciona enquanto o link é montado
      ultimoEnvio = { pedido, endereco: enderecoWhatsapp(await link()) };
    }
    aponta(ultimoEnvio.endereco);
    return ultimoEnvio.endereco;
  }

  /* ---------- Pix copia e cola (padrão BR Code do Banco Central) ---------- */

  function codigoPix(valor) {
    const campo = (id, texto) => id + String(texto.length).padStart(2, '0') + texto;
    const simples = (texto, max) => texto.normalize('NFD').replace(/[^\x20-\x7e]/g, '').slice(0, max);
    const codigo =
      campo('00', '01') +
      campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', LOJA.pixChave)) +
      campo('52', '0000') +
      campo('53', '986') +
      campo('54', valor.toFixed(2)) +
      campo('58', 'BR') +
      campo('59', simples(LOJA.pixNome, 25)) +
      campo('60', simples(LOJA.pixCidade, 15)) +
      campo('62', campo('05', '***')) +
      '6304';

    let crc = 0xffff;
    for (const letra of codigo) {
      crc ^= letra.charCodeAt(0) << 8;
      for (let i = 0; i < 8; i++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
    }
    return codigo + crc.toString(16).toUpperCase().padStart(4, '0');
  }

  function desenhaPix() {
    const ehPix = estado.pay === 'pix';
    const temChave = ehPix && Boolean(LOJA.pixChave) && !taxaAConsultar();
    $('pix').hidden = !ehPix;
    $('pix-codigo').hidden = !temChave;
    $('pix-copiar').hidden = !temChave;
    $('pix-qr').hidden = !temChave || !window.qrcode;

    if (!temChave) {
      $('pix-aviso').textContent = taxaAConsultar()
        ? `Valor: ${reais(total())} mais a taxa de entrega. Espere a loja confirmar a taxa pelo WhatsApp antes de pagar.`
        : `Valor: ${reais(total())}. A loja envia a chave Pix pelo WhatsApp.`;
      return;
    }
    const codigo = codigoPix(total());
    $('pix-codigo').textContent = codigo;
    $('pix-aviso').textContent = 'Depois de pagar, envie o comprovante na mesma conversa.';
    if (window.qrcode) {
      const qr = qrcode(0, 'M');
      qr.addData(codigo);
      qr.make();
      $('pix-qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 4, scalable: true });
    }
  }

  /* ---------- tela do pedido pronto ---------- */

  const arquivo = () => new File([emPdf()], nomeArquivo(), { type: 'application/pdf' });

  function podeMandarArquivo() {
    try {
      const teste = new File(['a'], 'a.pdf', { type: 'application/pdf' });
      return Boolean(window.jspdf) && navigator.canShare({ files: [teste] });
    } catch (erro) {
      return false;
    }
  }

  async function copia(texto) {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch (erro) {
      return false;
    }
  }

  function desenha() {
    recebida = null;
    $('papel').innerHTML = emHtml();
    $('aviso-envio').textContent = '';
    $('pix-copiar').textContent = 'Copiar código Pix';
    $('como-enviar').textContent = 'O WhatsApp abre com o pedido completo e a notinha em PDF. É só tocar em enviar.';
    apontaWhatsapp();
    desenhaPix();
    mostraBotoesDePdf();
    carregaBibliotecas().then(() => {
      mostraBotoesDePdf();
      desenhaPix();
    });
  }

  function mostraBotoesDePdf() {
    const temPdf = Boolean(window.jspdf);
    $('enviar-arquivo').hidden = !podeMandarArquivo();
    $('baixar-pdf').hidden = !temPdf;
    $('obrigado-pdf').hidden = !temPdf;
    $('nota-pdf').disabled = !temPdf;
  }

  // baixa = true salva o arquivo; false abre em outra aba
  function abrePdf(baixar) {
    const endereco = URL.createObjectURL(emPdf());
    const atalho = document.createElement('a');
    atalho.href = endereco;
    if (baixar) {
      atalho.download = nomeArquivo();
    } else {
      atalho.target = '_blank';
      atalho.rel = 'noopener';
    }
    atalho.click();
    setTimeout(() => URL.revokeObjectURL(endereco), 600000);
  }

  /* ---------- Liga os botões ---------- */

  function inicia() {
    $('baixar-pdf').onclick = () => {
      abrePdf(true);
      $('aviso-envio').textContent = 'PDF baixado. A loja já recebe a notinha pelo link da mensagem.';
    };
    $('enviar-arquivo').onclick = async () => {
      try {
        await navigator.share({ files: [arquivo()] });
      } catch (erro) {
        if (erro.name !== 'AbortError') {
          $('aviso-envio').textContent = 'Este navegador não deixou anexar. Use o botão do WhatsApp.';
        }
      }
    };
    $('copiar-pedido').onclick = async () => {
      const certo = await copia(emTexto());
      $('aviso-envio').textContent = certo ? 'Pedido copiado.' : 'Não deu para copiar. Selecione o texto e copie.';
    };
    $('pix-copiar').onclick = async () => {
      const certo = await copia($('pix-codigo').textContent);
      $('pix-copiar').textContent = certo ? 'Código copiado' : 'Selecione o código acima';
    };
    $('nota-pdf').onclick = () => abrePdf(false);
    $('nota-imprimir').onclick = () => print();
  }

  const baixa = () => abrePdf(true);

  return { inicia, limpa, desenha, carregaBibliotecas, apontaWhatsapp, abreRecebida, baixa };
})();
