// Sacola, dados da entrega e forma de pagamento.

const Pedido = (() => {
  const CAMPOS = ['nome', 'cel', 'end', 'num', 'ref', 'troco'];
  const OBRIGATORIOS = {
    nome: 'seu nome',
    cel: 'o celular com DDD',
    end: 'o endereço',
    num: 'o número da casa',
  };
  const SO_ENTREGA = ['end', 'num'];

  /* ---------- Sacola: desenho dos itens e do total ---------- */

  function linha(item, i) {
    const p = produtoDe(item.id);
    const detalhes = acompanhamentosDe(item);
    if (ehMarmita(p)) detalhes.push(item.talher === 'sim' ? 'Com talher' : 'Sem talher');

    return `
      <li>
        <img src="${MINI(p.id)}" width="84" height="84" alt="">
        <article>
          <h3>${seguro(p.nome)}</h3>
          ${detalhes.length ? `<p>${seguro(detalhes.join(', '))}</p>` : ''}
          ${acabou(item) ? `<p class="erro">${seguro(acabou(item))}: esgotado</p>` : ''}
          ${item.obs.trim() ? `<p><b>Obs.:</b> ${seguro(item.obs)}</p>` : ''}
          <footer>
            <span class="quantidade">
              <button type="button" data-acao="menos" data-i="${i}" aria-label="Tirar um">−</button>
              <output>${item.q}</output>
              <button type="button" data-acao="mais" data-i="${i}" aria-label="Mais um">+</button>
            </span>
            <strong>${reais(precoDe(item) * item.q)}</strong>
          </footer>
          <button type="button" class="discreto" data-acao="editar" data-i="${i}">Editar</button>
          <button type="button" class="discreto" data-acao="remover" data-i="${i}">Remover</button>
        </article>
      </li>`;
  }

  function desenhaSacola() {
    const vazia = !estado.cart.length;
    $('sacola').innerHTML = estado.cart.map(linha).join('');
    $('total').innerHTML = vazia
      ? 'A sacola está vazia. Escolha algo no cardápio.'
      : `<span>Total${taxaAConsultar() ? '<small>sem a taxa de entrega</small>' : ''}</span> <strong>${reais(total())}</strong>`;
    $('total').classList.toggle('vazia', vazia);
    $('taxa').hidden = vazia || !taxa();
    $('taxa').textContent = 'Entrega: ' + reais(taxa());

    desenhaBarra();
    Cardapio.atualizaContadores();
    salva();
  }

  /* ---------- Barra da sacola, fixa embaixo ---------- */

  // esconde ou mostra a barra da sacola
  function recolheBarra(recolhe) {
    $('barra-sacola').classList.toggle('recolhida', recolhe);
  }

  let quantosAntes = 0;

  function desenhaBarra() {
    const quantos = quantidade();
    if (quantos > quantosAntes) recolheBarra(false); // item novo: a sacola volta a aparecer
    quantosAntes = quantos;
    $('barra-sacola').hidden = !quantos || $('v-cardapio').hidden;
    $('barra-itens').textContent = quantos + (quantos > 1 ? ' itens' : ' item');
    $('sobe-itens').textContent = $('barra-itens').textContent;
    $('barra-total').textContent = reais(subtotal());
  }

  /* ---------- Botões da sacola: mais, menos, editar e remover ---------- */

  // tirar um item muda a posição dos outros, então uma edição aberta deixa de valer
  function tira(i) {
    estado.cart.splice(i, 1);
    estado.d = null;
  }

  function aoTocarNaSacola(evento) {
    const botao = evento.target.closest('[data-acao]');
    if (!botao) return;
    const i = Number(botao.dataset.i);
    const item = estado.cart[i];

    switch (botao.dataset.acao) {
      case 'mais':
        item.q = Math.min(MAX_UNIDADES, item.q + 1);
        break;
      case 'menos':
        item.q--;
        if (item.q < 1) tira(i);
        break;
      case 'remover':
        tira(i);
        break;
      case 'editar':
        estado.d = { ...item, acomp: [...item.acomp], ed: i };
        vaiPara('produto');
        return;
    }
    $('erro-entrega').textContent = '';
    desenhaSacola();
    // a lista foi redesenhada: devolve o foco ao mesmo botão, para quem usa teclado
    const mesmo = $('sacola').querySelector(`[data-acao=${botao.dataset.acao}][data-i="${i}"]`);
    (mesmo || $('titulo-sacola')).focus();
  }

  /* ---------- Entrega ou retirada ---------- */

  // na retirada o endereço some; na entrega sem valor fixo aparece o aviso da taxa
  function mostraModo() {
    $('so-entrega').hidden = estado.modo === 'retirada';
    $('aviso-taxa').hidden = !taxaAConsultar();
    if (estado.modo) $('rc-' + estado.modo).checked = true;
  }

  /* ---------- Pagamento ---------- */

  // o campo de troco só aparece no dinheiro
  function mostraTroco() {
    $('linha-troco').hidden = estado.pay !== 'dinheiro';
    if (estado.pay) $('pg-' + estado.pay).checked = true;
  }

  /* ---------- Validação: nada vai para a loja sem passar por aqui ---------- */

  // devolve [campo, mensagem] do primeiro problema, ou null se está tudo certo
  function problema() {
    if (!estado.cart.length) return ['', 'A sacola está vazia. Escolha algo no cardápio.'];
    const falta = estado.cart.map(acabou).find(Boolean);
    if (falta) return ['', `${falta} esgotou. Edite ou remova da sacola para continuar.`];
    if (subtotal() < LOJA.minimo) {
      return ['', `O pedido mínimo é ${reais(LOJA.minimo)}. Faltam ${reais(LOJA.minimo - subtotal())}.`];
    }
    if (!estado.modo) return ['rc-entrega', 'Escolha entrega ou retirada no local.'];
    for (const [campo, nome] of Object.entries(OBRIGATORIOS)) {
      if (estado.modo === 'retirada' && SO_ENTREGA.includes(campo)) continue;
      // confere o texto como ele sai na notinha: só desenhos ou letras que não imprimem não valem
      const valor = Notinha.limpa(estado.form[campo] || '').replace(/^[?\s]+$/, '');
      const curto = campo === 'cel' && valor.replace(/\D/g, '').length < 10;
      if (!valor || curto) return [campo, `Preencha ${nome}.`];
    }
    if (!estado.pay) return ['', 'Escolha a forma de pagamento.'];

    const troco = (estado.form.troco || '').trim();
    if (estado.pay === 'dinheiro' && troco && leValor(troco) < total()) {
      return ['troco', `O troco precisa ser para um valor a partir de ${reais(total())}.`];
    }
    return null;
  }

  /* ---------- Guarda os dados enquanto o cliente digita ---------- */

  function aoPreencher({ target: campo }) {
    campo.classList.remove('invalido');
    campo.removeAttribute('aria-invalid');
    if (campo.name === 'receber') {
      estado.modo = campo.value;
      mostraModo();
      desenhaSacola();
    } else if (campo.name === 'pagamento') {
      estado.pay = campo.value;
      mostraTroco();
    } else {
      if (campo.id === 'cel' && campo.selectionStart === campo.value.length) {
        campo.value = formataCelular(campo.value);
      }
      estado.form[campo.id] = campo.value;
    }
    $('erro-entrega').textContent = '';
    salva();
  }

  /* ---------- Libera o pedido: valida, mostra a notinha e abre o WhatsApp ---------- */

  async function aoFinalizar(evento) {
    evento.preventDefault();

    // confere se a loja mudou preço ou se algo acabou enquanto o cliente montava o pedido
    const antes = subtotal();
    await confereLoja();
    if (subtotal() !== antes && !estado.cart.some(acabou)) return; // o aviso do valor novo já está na tela

    const erro = problema();
    if (erro) {
      const [campo, texto] = erro;
      $('erro-entrega').textContent = texto;
      if (campo) {
        $(campo).classList.add('invalido');
        $(campo).setAttribute('aria-invalid', 'true');
        $(campo).focus();
      }
      return;
    }

    if (!Horario.aberto()) return Horario.mostraPopup();

    vaiPara('pronto');
    // no Pix com valor fechado, o cliente paga primeiro; nos outros, o WhatsApp já abre
    const pagaAntes = estado.pay === 'pix' && LOJA.pixChave && !taxaAConsultar();
    if (pagaAntes) return;
    const endereco = await Notinha.apontaWhatsapp();
    Lembrete.tentou();
    location.href = endereco;
  }

  // esvazia o pedido, guarda os dados de entrega e volta ao cardápio
  function recomeca() {
    Lembrete.esquece();
    estado.cart = [];
    estado.d = null;
    estado.pay = '';
    estado.modo = '';
    estado.form.troco = '';
    $('troco').value = '';
    document.querySelectorAll('[name=pagamento], [name=receber]').forEach((campo) => { campo.checked = false; });
    mostraModo();
    mostraTroco();
    desenhaSacola();
    vaiPara('cardapio');
  }

  /* ---------- Liga os campos e os botões ---------- */

  const opcoes = (lista, nome, prefixo) => lista
    .map((opcao) => `
      <li>
        <label class="opcao">
          <input type="radio" name="${nome}" id="${prefixo}-${opcao.id}" value="${opcao.id}">
          <span>${opcao.nome}<small>${opcao.sub}</small></span>
        </label>
      </li>`)
    .join('');

  // a loja mudou o preço de algo que já está na sacola
  function avisaPreco(antes) {
    if (!estado.cart.length || subtotal() === antes) return;
    $('erro-entrega').textContent = `A loja atualizou os preços: sua sacola passou de ${reais(antes)} para ${reais(subtotal())}. Se estiver tudo certo, toque em Finalizar pedido.`;
  }

  function mostraPagamentos() {
    $('pagamentos').innerHTML = opcoes(PAGAMENTOS, 'pagamento', 'pg');
    mostraTroco();
  }

  function inicia() {
    $('receber').innerHTML = opcoes(RECEBER, 'receber', 'rc');
    mostraPagamentos();
    CAMPOS.forEach((campo) => { $(campo).value = estado.form[campo] || ''; });

    $('sacola').onclick = aoTocarNaSacola;
    $('desce-sacola').onclick = () => { recolheBarra(true); $('sobe-sacola').focus(); };
    $('sobe-sacola').onclick = () => { recolheBarra(false); $('desce-sacola').focus(); };
    $('form-entrega').addEventListener('input', aoPreencher);
    $('form-entrega').addEventListener('submit', aoFinalizar);
    $('novo-pedido').onclick = recomeca;
    mostraModo();
    mostraTroco();
    desenhaSacola();
  }

  return { inicia, desenhaSacola, desenhaBarra, problema, recomeca, mostraPagamentos, avisaPreco };
})();
