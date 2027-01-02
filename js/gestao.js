// Página de gestão: entra com e-mail ou celular e senha, mostra o que está no site e salva as mudanças.

const Gestao = (() => {
  const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const VALORES = ['minimo', 'talher', 'taxaEntrega'];
  const PIX = ['pixChave', 'pixNome', 'pixCidade'];
  const PARTES = ['topo', 'aviso', 's-entrar', 'form-gestao', 's-senha', 'atalhos'];

  let salvo = null; // o que está no site agora
  let folgas = [];
  let primeiraVez = false; // ainda não existe acesso: o mesmo quadro cria

  /* ---------- Conversa com o servidor ---------- */

  async function pede(metodo, acao = '', corpo) {
    const resposta = await fetch('api/gestao' + acao, {
      method: metodo,
      headers: { 'x-gestao': '1', 'content-type': 'application/json' },
      body: corpo && JSON.stringify(corpo),
    }).catch(() => null);
    if (!resposta) throw new Error('Sem internet. Confira a conexão e tente de novo.');

    const dados = await resposta.json().catch(() => ({}));
    if (resposta.ok) return dados;
    const erro = new Error(dados.erro || 'Não deu certo. Tente de novo em instantes.');
    erro.status = resposta.status;
    throw erro;
  }

  /* ---------- Qual parte da página aparece ---------- */

  function mostra(...partes) {
    for (const id of PARTES) $(id).hidden = !partes.includes(id);
    document.body.classList.toggle('entrada', partes.includes('s-entrar'));
  }

  async function mostraEntrada() {
    const { temSenha } = await pede('GET', '/acesso').catch(() => ({ temSenha: true }));
    primeiraVez = !temSenha;
    $('titulo-entrar').textContent = primeiraVez ? 'Crie seu acesso' : 'Entrar';
    $('botao-entrar').textContent = primeiraVez ? 'Criar acesso e entrar' : 'Entrar';
    $('primeira-vez').hidden = $('linha-codigo').hidden = temSenha;
    $('codigo').required = primeiraVez;
    $('senha').autocomplete = primeiraVez ? 'new-password' : 'current-password';
    mostraSenha(false);
    mostra('topo', 's-entrar');
  }

  const mostraGestao = () => mostra('topo', 'form-gestao', 's-senha', 'atalhos');

  function mostraSenha(visivel) {
    $('senha').type = visivel ? 'text' : 'password';
    $('ver-senha').textContent = visivel ? 'Esconder' : 'Mostrar';
    $('ver-senha').setAttribute('aria-pressed', visivel);
  }

  /* ---------- Desenho dos campos ---------- */

  const emTexto = (valor) => valor.toFixed(2).replace('.', ',');

  const linhaItem = (p) => `
    <li class="produto-linha" data-item="${p.id}">
      <img src="${MINI(p.id)}" width="56" height="56" alt="" loading="lazy">
      <h4>${seguro(p.nome)}</h4>
      <label class="preco-campo">R$
        <input type="text" inputmode="decimal" name="preco" data-valor aria-label="Preço de ${seguro(p.nome)}" value="${emTexto(p.preco)}">
      </label>
      <label class="chave disponivel"><span></span>
        <input type="checkbox" role="switch" name="disponivel" aria-label="${seguro(p.nome)} disponível" ${p.esgotado ? '' : 'checked'}>
      </label>
      <details>
        <summary>Nome e descrição</summary>
        <label>Nome <input type="text" name="nome" maxlength="60" value="${seguro(p.nome)}"></label>
        <label>Descrição <textarea name="desc" maxlength="300" rows="3">${seguro(p.desc || '')}</textarea></label>
      </details>
    </li>`;

  const linhaOpcao = (nome) => `
    <li>
      <label class="chave">${seguro(nome)}
        <input type="checkbox" role="switch" data-opcao="${seguro(nome)}" ${ESGOTADAS.has(nome) ? '' : 'checked'}>
      </label>
    </li>`;

  const blocoOpcoes = (titulo, nomes) => `<h3>${titulo}</h3><ul>${nomes.map(linhaOpcao).join('')}</ul>`;

  function desenha() {
    $('itens').innerHTML = CARDAPIO
      .map((c) => `<h3>${seguro(c.nome)}</h3><ul>${c.itens.map(linhaItem).join('')}</ul>`)
      .join('');

    // "Sem feijão" e "Sem arroz" nunca acabam
    const acaba = (nome) => !nome.startsWith('Sem ');
    $('opcoes').innerHTML =
      blocoOpcoes('Feijão', FEIJOES.filter(acaba)) +
      blocoOpcoes('Arroz', ARROZES.filter(acaba)) +
      blocoOpcoes('Acompanhamentos', ACOMPANHAMENTOS);

    $('dias').innerHTML = DIAS
      .map((nome, dia) => `
        <li>
          <label class="opcao">
            <input type="checkbox" name="dia" value="${dia}" ${LOJA.dias.includes(dia) ? 'checked' : ''}>
            <span>${nome}</span>
          </label>
        </li>`)
      .join('');

    $('abre').value = LOJA.abre;
    $('fecha').value = LOJA.fecha;
    VALORES.forEach((campo) => { $(campo).value = emTexto(LOJA[campo]); });
    PIX.forEach((campo) => { $(campo).value = LOJA[campo]; });
    $('senha-pix').value = '';

    folgas = LOJA.folgas.filter((data) => data >= hoje());
    $('fechar-hoje').checked = folgas.includes(hoje());
    desenhaFolgas();
    aoMudar();
  }

  /* ---------- Datas fechadas ---------- */

  const hoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife' }).format(new Date());

  function desenhaFolgas() {
    $('folgas').innerHTML = folgas
      .filter((data) => data !== hoje())
      .map((data) => {
        const escrita = data.split('-').reverse().join('/');
        return `<li><button type="button" data-folga="${data}" aria-label="Tirar ${escrita}">${escrita} ✕</button></li>`;
      })
      .join('');
  }

  function trocaFolga(data, fechada) {
    folgas = folgas.filter((outra) => outra !== data);
    if (fechada) folgas.push(data);
    folgas.sort();
    desenhaFolgas();
    aoMudar();
  }

  /* ---------- Junta só o que está diferente do cardápio original ---------- */

  function junta() {
    const { original } = Ajustes;
    const itens = {};
    const esgotadas = [];

    document.querySelectorAll('[data-item]').forEach((linha) => {
      const campo = (nome) => linha.querySelector(`[name=${nome}]`);
      const padrao = original.itens[linha.dataset.item];
      const mudou = {};
      const preco = leValor(campo('preco').value);
      if (preco !== padrao.preco) mudou.preco = preco;
      const nome = campo('nome').value.trim();
      if (nome && nome !== padrao.nome) mudou.nome = nome;
      const desc = campo('desc').value.trim();
      if (desc !== (padrao.desc || '')) mudou.desc = desc;
      if (!campo('disponivel').checked) mudou.esgotado = true;
      if (Object.keys(mudou).length) itens[linha.dataset.item] = mudou;
    });
    document.querySelectorAll('[data-opcao]').forEach((chave) => {
      if (!chave.checked) esgotadas.push(chave.dataset.opcao);
    });

    const agora = {
      abre: $('abre').value,
      fecha: $('fecha').value,
      dias: [...document.querySelectorAll('[name=dia]:checked')].map((dia) => Number(dia.value)),
      folgas,
      ...Object.fromEntries(VALORES.map((campo) => [campo, leValor($(campo).value)])),
      ...Object.fromEntries(PIX.map((campo) => [campo, $(campo).value.trim()])),
    };
    const loja = Object.fromEntries(
      Object.entries(agora).filter(([campo, valor]) => JSON.stringify(valor) !== JSON.stringify(original.loja[campo])),
    );
    return { itens, esgotadas, loja };
  }

  /* ---------- Quantas coisas mudaram desde o último salvar ---------- */

  function conta(novo) {
    const diferentes = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])]
      .filter((chave) => JSON.stringify(a[chave]) !== JSON.stringify(b[chave])).length;
    const opcoes = new Set([...novo.esgotadas, ...salvo.esgotadas]);
    const trocadas = [...opcoes].filter((nome) => novo.esgotadas.includes(nome) !== salvo.esgotadas.includes(nome));
    const lojaAntes = { ...salvo.loja, folgas: salvo.loja.folgas?.filter((data) => data >= hoje()) };
    if (!lojaAntes.folgas?.length) delete lojaAntes.folgas;
    return diferentes(novo.itens, salvo.itens) + diferentes(novo.loja, lojaAntes) + trocadas.length;
  }

  const mudouPix = (novo) => PIX.some((campo) => (novo.loja[campo] ?? '') !== (salvo.loja[campo] ?? ''));

  function diz(texto, jeito = '') {
    $('situacao').textContent = texto;
    $('situacao').className = jeito;
  }

  function aoMudar() {
    const novo = junta();
    const quantas = conta(novo);
    $('linha-senha-pix').hidden = !mudouPix(novo);
    $('botao-salvar').disabled = !quantas;
    $('desfazer').hidden = !quantas;
    diz(quantas ? `${quantas} ${quantas > 1 ? 'mudanças' : 'mudança'} para salvar` : 'Tudo salvo no site');

    document.querySelectorAll('[data-item]').forEach((linha) => {
      const acabou = !linha.querySelector('[name=disponivel]').checked;
      linha.classList.toggle('acabou', acabou);
      linha.querySelector('.disponivel span').textContent = acabou ? 'Esgotado' : 'Disponível';
    });
  }

  /* ---------- Validação antes de salvar ---------- */

  // devolve [campo, mensagem] do primeiro problema
  function problema() {
    for (const campo of document.querySelectorAll('[data-item] [name=preco]')) {
      const valor = leValor(campo.value);
      if (!(valor > 0 && valor < 1000)) return [campo, 'Confira este preço.'];
    }
    for (const id of VALORES) {
      if (!/^[\d.,]+$/.test($(id).value.trim())) return [$(id), 'Confira este valor.'];
    }
    if (!document.querySelector('[name=dia]:checked')) {
      return [document.querySelector('[name=dia]'), 'Marque pelo menos um dia que a loja abre.'];
    }
    if (!$('abre').value || !$('fecha').value || $('abre').value >= $('fecha').value) {
      return [$('fecha'), 'A loja precisa fechar depois de abrir.'];
    }
    if (mudouPix(junta()) && !$('senha-pix').value) return [$('senha-pix'), 'Digite sua senha para confirmar o Pix.'];
    return null;
  }

  /* ---------- Salva e publica ---------- */

  async function aoSalvar(evento) {
    evento.preventDefault();
    const erro = problema();
    if (erro) {
      diz(erro[1], 'ruim');
      erro[0].focus();
      erro[0].scrollIntoView({ block: 'center' });
      return;
    }

    $('botao-salvar').disabled = true;
    diz('Salvando...');
    try {
      salvo = await pede('PUT', '', { versao: salvo.versao, dados: junta(), senha: $('senha-pix').value });
      Ajustes.aplica(salvo);
      desenha();
      diz('Pronto! O site já está atualizado.', 'bom');
    } catch (falha) {
      if (falha.status === 401) return mostraEntrada();
      $('botao-salvar').disabled = false;
      diz(falha.message, 'ruim');
    }
  }

  /* ---------- Entrar, sair e senha ---------- */

  async function abre() {
    mostra('aviso');
    try {
      const { login, ...dados } = await pede('GET');
      salvo = dados;
      $('troca-login').value = login;
      Ajustes.aplica(salvo);
      desenha();
      mostraGestao();
    } catch (falha) {
      if (falha.status === 401) return mostraEntrada();
      $('aviso').textContent = falha.message;
    }
  }

  // liga um formulário de acesso: mostra o erro embaixo e, se der certo, abre a gestão
  function ligaFormulario(nome, envia) {
    $('form-' + nome).onsubmit = async (evento) => {
      evento.preventDefault();
      const botao = evento.submitter;
      botao.disabled = true;
      $('erro-' + nome).textContent = '';
      try {
        await envia();
        evento.target.reset();
        await abre();
      } catch (falha) {
        $('erro-' + nome).textContent = falha.message;
      }
      botao.disabled = false;
    };
  }

  /* ---------- Liga os botões ---------- */

  function inicia() {
    ligaFormulario('entrar', () => pede('POST', primeiraVez ? '/criar' : '/entrar', {
      login: $('login').value,
      senha: $('senha').value,
      codigo: $('codigo').value,
    }));
    $('ver-senha').onclick = () => mostraSenha($('senha').type === 'password');
    ligaFormulario('senha', async () => {
      await pede('POST', '/senha', {
        login: $('troca-login').value,
        atual: $('troca-atual').value,
        nova: $('troca-nova').value,
      });
      document.querySelector('#s-senha details').open = false;
    });

    $('sair').onclick = async () => {
      await pede('POST', '/sair').catch(() => null);
      mostraEntrada();
    };
    $('form-gestao').addEventListener('input', aoMudar);
    $('form-gestao').addEventListener('submit', aoSalvar);
    $('desfazer').onclick = desenha;
    $('fechar-hoje').onchange = () => trocaFolga(hoje(), $('fechar-hoje').checked);
    $('folga-adiciona').onclick = () => {
      const data = $('folga-nova').value;
      if (data >= hoje()) trocaFolga(data, true);
      if (data === hoje()) $('fechar-hoje').checked = true;
      $('folga-nova').value = '';
    };
    $('folgas').onclick = (evento) => {
      const botao = evento.target.closest('[data-folga]');
      if (botao) trocaFolga(botao.dataset.folga, false);
    };
    // mudança sem salvar: o navegador pergunta antes de fechar
    addEventListener('beforeunload', (evento) => {
      if (!$('form-gestao').hidden && conta(junta())) evento.preventDefault();
    });

    abre();
  }

  return { inicia };
})();

Gestao.inicia();
