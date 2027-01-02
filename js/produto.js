// Tela de um prato: talher, feijão, acompanhamentos, observação e quantidade.

function abreProduto(id) {
  estado.d = novoItem(id);
  vaiPara('produto');
}

const Produto = (() => {
  // só estes dois têm foto grande
  const FOTO_GRANDE = { 'm-strogonoff': 'h-strogonoff', 'm-peixe': 'h-peixe' };

  /* ---------- Partes do formulário ---------- */

  const grupo = (id, titulo, ajuda, obrigatorio, conteudo) => `
    <fieldset class="opcoes" id="grupo-${id}">
      <legend>
        <span>${titulo}<small>${ajuda}</small></span>
        ${obrigatorio ? '<em>Obrigatório</em>' : ''}
      </legend>
      ${conteudo}
      <p class="erro" id="erro-${id}" role="alert"></p>
    </fieldset>`;

  const opcao = (tipo, nome, valor, texto, extra = '') => `
    <label class="opcao">
      <input type="${tipo}" name="${nome}" value="${seguro(valor)}" ${ESGOTADAS.has(valor) ? 'disabled' : ''}>
      <span>${seguro(texto)}${ESGOTADAS.has(valor) ? '<small>Esgotado</small>' : extra && `<small>+ ${extra}</small>`}</span>
    </label>`;

  function opcoesTalher() {
    return grupo('talher', 'Deseja talher?', 'Selecione 1', true,
      opcao('radio', 'talher', 'nao', 'Não, obrigado!') +
      opcao('radio', 'talher', 'sim', 'Sim, obrigado!', reais(LOJA.talher)));
  }

  const umaDe = (id, titulo, lista) =>
    grupo(id, titulo, 'Selecione 1', true, lista.map((nome) => opcao('radio', id, nome, nome)).join(''));

  // a porção extra de feijão não tem a opção "Sem feijão"
  const opcoesFeijao = (p) =>
    umaDe('feijao', 'Escolha seu feijão', p.tipo === 'monta' ? FEIJOES : FEIJOES.filter((f) => f !== SEM_FEIJAO));

  const opcoesArroz = () => umaDe('arroz', 'Escolha seu arroz', ARROZES);

  const opcoesAcompanhamento = () =>
    grupo('acomp', 'Escolha os acompanhamentos', `Até ${MAX_ACOMP}`, false,
      ACOMPANHAMENTOS.map((nome) => opcao('checkbox', 'acomp', nome, nome)).join(''));

  /* ---------- Desenha a tela e preenche com o que já foi escolhido ---------- */

  function desenha() {
    const item = estado.d;
    const p = produtoDe(item.id);

    // o que acabou sai da escolha, para o cliente escolher de novo
    if (ESGOTADAS.has(item.feijao)) item.feijao = '';
    if (ESGOTADAS.has(item.arroz)) item.arroz = '';
    item.acomp = item.acomp.filter((nome) => !ESGOTADAS.has(nome));

    $('form-produto').innerHTML = `
      <figure class="${ehMarmita(p) ? '' : 'inteira'}">
        <img src="${FOTO(FOTO_GRANDE[p.id] || p.id)}" alt="${seguro(p.nome)}">
        <button type="button" class="redondo" id="produto-volta" aria-label="Voltar">${icone('esquerda')}</button>
        <figcaption class="ilustrativa">${SELO}</figcaption>
      </figure>
      <header>
        <h1>${seguro(p.nome)}</h1>
        ${p.desc ? `<p>${seguro(p.desc)}</p>` : ''}
        <strong>${reais(p.preco)}</strong>
      </header>
      ${ehMarmita(p) ? opcoesTalher() : ''}
      ${p.tipo === 'monta' || p.tipo === 'feijao' ? opcoesFeijao(p) : ''}
      ${p.tipo === 'monta' ? opcoesArroz() : ''}
      ${p.tipo === 'monta' ? opcoesAcompanhamento() : ''}
      <label class="observacao" for="obs">Observação
        <textarea id="obs" name="obs" maxlength="200" placeholder="Quer tirar algo? Tem alergia? Escreva aqui."></textarea>
      </label>
      <footer>
        <span class="quantidade">
          <button type="button" id="q-menos" aria-label="Diminuir">−</button>
          <output id="q-valor"></output>
          <button type="button" id="q-mais" aria-label="Aumentar">+</button>
        </span>
        <button type="submit" class="principal" id="produto-adiciona"></button>
      </footer>`;

    for (const campo of $('form-produto').elements) {
      if (campo.type === 'radio') campo.checked = item[campo.name] === campo.value;
      else if (campo.type === 'checkbox') campo.checked = item.acomp.includes(campo.value);
      else if (campo.name) campo.value = item[campo.name];
    }

    $('produto-volta').onclick = () => {
      const editando = item.ed >= 0;
      estado.d = null;
      vaiPara(editando ? 'entrega' : 'cardapio');
    };
    $('q-menos').onclick = () => { item.q = Math.max(1, item.q - 1); atualiza(); };
    $('q-mais').onclick = () => { item.q = Math.min(MAX_UNIDADES, item.q + 1); atualiza(); };
    atualiza();
  }

  function atualiza() {
    const item = estado.d;
    $('q-valor').textContent = item.q;
    $('q-menos').disabled = item.q < 2;
    const { esgotado } = produtoDe(item.id);
    $('produto-adiciona').disabled = esgotado;
    $('produto-adiciona').textContent = esgotado ? 'Esgotado' : (item.ed >= 0 ? 'Salvar ' : 'Adicionar ') + reais(precoDe(item) * item.q);
    document.querySelectorAll('[name=acomp]').forEach((campo) => {
      campo.disabled = ESGOTADAS.has(campo.value) || (!campo.checked && item.acomp.length >= MAX_ACOMP);
    });
  }

  /* ---------- Guarda cada escolha do cliente ---------- */

  function aoMudar({ target: campo }) {
    const item = estado.d;
    if (!item || !campo.name) return;

    if (campo.type === 'checkbox') {
      item.acomp = campo.checked ? [...item.acomp, campo.value] : item.acomp.filter((a) => a !== campo.value);
    } else {
      item[campo.name] = campo.value;
    }
    const erro = campo.closest('fieldset')?.querySelector('.erro');
    if (erro) erro.textContent = '';
    atualiza();
  }

  /* ---------- Validação: o que falta escolher ---------- */

  function problema(item) {
    const p = produtoDe(item.id);
    if (ehMarmita(p) && !item.talher) return ['talher', 'Escolha se quer talher.'];
    if ($('grupo-feijao') && !item.feijao) return ['feijao', 'Escolha o feijão.'];
    if ($('grupo-arroz') && !item.arroz) return ['arroz', 'Escolha o arroz.'];
    return null;
  }

  /* ---------- Coloca na sacola; item igual só aumenta a quantidade ---------- */

  function aoEnviar(evento) {
    evento.preventDefault();
    if (!estado.d || produtoDe(estado.d.id).esgotado) return; // toque duplo no botão, ou acabou
    const erro = problema(estado.d);
    if (erro) {
      const [id, texto] = erro;
      $('erro-' + id).textContent = texto;
      $('grupo-' + id).scrollIntoView({ block: 'center' });
      $('grupo-' + id).querySelector('input').focus({ preventScroll: true });
      return;
    }

    const lugar = estado.d.ed;
    const item = { ...estado.d, ed: -1 };
    const chave = (i) => JSON.stringify({ ...i, q: 0 });
    const igual = estado.cart.find((outro) => chave(outro) === chave(item));

    if (lugar >= 0 && estado.cart[lugar]) estado.cart[lugar] = item;
    else if (igual) igual.q = Math.min(MAX_UNIDADES, igual.q + item.q);
    else estado.cart.push(item);

    estado.d = null;
    Pedido.desenhaSacola();
    vaiPara(lugar >= 0 ? 'entrega' : 'cardapio');
  }

  /* ---------- Liga o formulário ---------- */

  function inicia() {
    $('form-produto').addEventListener('input', aoMudar);
    $('form-produto').addEventListener('submit', aoEnviar);
  }

  return { inicia, desenha };
})();
