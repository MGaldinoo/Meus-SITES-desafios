// Sacola, dados da entrega e forma de pagamento.

const Pedido = (() => {
  const CAMPOS = ['nome', 'cel', 'end', 'num', 'ref', 'troco'];
  const OBRIGATORIOS = {
    nome: 'seu nome',
    cel: 'o celular com DDD',
    end: 'o endereço',
    num: 'o número da casa',
  };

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
      : `<span>Total</span> <strong>${reais(total())}</strong>`;
    $('total').classList.toggle('vazia', vazia);
    $('taxa').hidden = vazia || !LOJA.taxaEntrega;
    $('taxa').textContent = 'Entrega: ' + reais(LOJA.taxaEntrega);

    desenhaBarra();
    Cardapio.atualizaContadores();
    salva();
  }

  // esconde ou mostra a barra da sacola; o que foi tocado passa o foco para o outro botão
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

  function aoTocarNaSacola(evento) {
    const botao = evento.target.closest('[data-acao]');
    if (!botao) return;
    const i = Number(botao.dataset.i);
    const item = estado.cart[i];

    switch (botao.dataset.acao) {
      case 'mais':
        item.q++;
        break;
      case 'menos':
        item.q--;
        if (item.q < 1) estado.cart.splice(i, 1);
        break;
      case 'remover':
        estado.cart.splice(i, 1);
        break;
      case 'editar':
        estado.d = { ...item, acomp: [...item.acomp], ed: i };
        vaiPara('produto');
        return;
    }
    $('erro-entrega').textContent = '';
    desenhaSacola();
  }

  function mostraTroco() {
    $('linha-troco').hidden = estado.pay !== 'dinheiro';
    if (estado.pay) $('pg-' + estado.pay).checked = true;
  }

  // devolve [campo, mensagem] do primeiro problema, ou null se está tudo certo
  function problema() {
    if (!estado.cart.length) return ['', 'A sacola está vazia. Escolha algo no cardápio.'];
    if (subtotal() < LOJA.minimo) {
      return ['', `O pedido mínimo é ${reais(LOJA.minimo)}. Faltam ${reais(LOJA.minimo - subtotal())}.`];
    }
    for (const [campo, nome] of Object.entries(OBRIGATORIOS)) {
      const valor = (estado.form[campo] || '').trim();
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

  function aoPreencher({ target: campo }) {
    campo.classList.remove('invalido');
    if (campo.name === 'pagamento') {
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

  async function aoFinalizar(evento) {
    evento.preventDefault();
    const erro = problema();
    if (erro) {
      const [campo, texto] = erro;
      $('erro-entrega').textContent = texto;
      if (campo) {
        $(campo).classList.add('invalido');
        $(campo).focus();
      }
      return;
    }

    vaiPara('pronto');
    // no Pix com chave, o cliente paga primeiro; nos outros, o WhatsApp já abre
    const pagaAntes = estado.pay === 'pix' && LOJA.pixChave;
    if (!pagaAntes) location.href = Notinha.enderecoWhatsapp(await Notinha.link());
  }

  function recomeca() {
    estado.cart = [];
    estado.d = null;
    estado.pay = '';
    estado.form.troco = '';
    $('troco').value = '';
    document.querySelectorAll('[name=pagamento]').forEach((campo) => { campo.checked = false; });
    mostraTroco();
    desenhaSacola();
    vaiPara('cardapio');
  }

  function inicia() {
    $('pagamentos').innerHTML = PAGAMENTOS
      .map((p) => `
        <li>
          <label class="opcao">
            <input type="radio" name="pagamento" id="pg-${p.id}" value="${p.id}">
            <span>${p.nome}<small>${p.sub}</small></span>
          </label>
        </li>`)
      .join('');
    CAMPOS.forEach((campo) => { $(campo).value = estado.form[campo] || ''; });

    $('sacola').onclick = aoTocarNaSacola;
    $('desce-sacola').onclick = () => { recolheBarra(true); $('sobe-sacola').focus(); };
    $('sobe-sacola').onclick = () => { recolheBarra(false); $('desce-sacola').focus(); };
    $('form-entrega').addEventListener('input', aoPreencher);
    $('form-entrega').addEventListener('submit', aoFinalizar);
    $('novo-pedido').onclick = recomeca;
    mostraTroco();
    desenhaSacola();
  }

  return { inicia, desenhaSacola, desenhaBarra, problema };
})();
