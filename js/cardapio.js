// Lista de pratos, abas, busca e menu horizontal.

const Cardapio = (() => {
  let abaAtiva = -1;

  /* ---------- Lista de pratos e busca ---------- */

  const linha = (p) => `
    <li>
      <article class="item${p.esgotado ? ' esgotado' : ''}">
        <header>
          ${p.top ? `<p class="chamada">${p.top}º mais vendido</p>` : ''}
          <h3>${seguro(p.nome)}</h3>
          ${p.desc ? `<p class="descricao">${seguro(p.desc)}</p>` : ''}
          <p class="preco">${temOpcoes(p) ? '<small>a partir de</small> ' : ''}${reais(p.preco).replace(' ', '&nbsp;')}</p>
        </header>
        <figure>
          <img src="${MINI(p.id)}" width="150" height="150" alt="${seguro(p.nome)}" loading="lazy">
          <figcaption class="ilustrativa">${SELO}</figcaption>
        </figure>
        <button type="button" class="abre" data-ver="${p.id}" aria-label="Ver ${seguro(p.nome)}"></button>
        ${p.esgotado
          ? '<strong class="tarja">Esgotado</strong>'
          : `<button type="button" class="mais" data-mais="${p.id}" aria-label="+ Adicionar ${seguro(p.nome)}">+</button>`}
      </article>
    </li>`;

  // todas as palavras precisam aparecer no nome, na descrição ou na categoria, em qualquer ordem
  function combina(p, palavras) {
    const categoria = CARDAPIO.find((c) => c.itens.includes(p)).nome;
    const texto = semAcento(`${p.nome} ${p.desc || ''} ${categoria}`).replace(/-/g, ' ');
    return palavras.every((palavra) => texto.includes(palavra));
  }

  function desenhaLista() {
    const palavras = semAcento($('campo-busca').value).split(/[\s-]+/).filter(Boolean);
    const grupos = palavras.length
      ? [{ nome: 'Resultado da busca', itens: TODOS.filter((p) => combina(p, palavras)) }]
      : CATEGORIAS;

    $('lista').innerHTML = grupos
      .map((grupo, i) => `
        <section class="categoria" id="categoria-${i}">
          <h2>${seguro(grupo.nome)}</h2>
          ${grupo.itens.length ? `<ul>${grupo.itens.map(linha).join('')}</ul>` : '<p>Nenhum item com esse nome.</p>'}
        </section>`)
      .join('');
    atualizaContadores();
  }

  /* ---------- Abas de categoria e painel com todos os pratos ---------- */

  function desenhaMenu() {
    $('abas').innerHTML = CATEGORIAS
      .map((c, i) => `<li><button type="button" data-categoria="${i}">${seguro(c.nome)}</button></li>`)
      .join('');

    $('trilho').innerHTML = CARDAPIO
      .map((c, i) => `
        <li>
          <h2><button type="button" data-categoria="${i + 1}">${seguro(c.nome)}</button></h2>
          <ul>
            ${c.itens.map((p) => `
              <li>
                <button type="button" data-ver="${p.id}">
                  <img src="${MINI(p.id)}" width="112" height="112" alt="" loading="lazy">
                  <span>${seguro(p.nome)}</span>
                  <strong>${p.esgotado ? 'Esgotado' : reais(p.preco)}</strong>
                </button>
              </li>`).join('')}
          </ul>
        </li>`)
      .join('');
  }

  // o botão de mais mostra quantos daquele item já estão na sacola
  function atualizaContadores() {
    document.querySelectorAll('.mais').forEach((botao) => {
      const quantos = estado.cart
        .filter((item) => item.id === botao.dataset.mais)
        .reduce((soma, item) => soma + item.q, 0);
      const nome = produtoDe(botao.dataset.mais).nome;
      botao.textContent = quantos || '+';
      botao.setAttribute('aria-label', quantos ? `${quantos} na sacola. Adicionar ${nome}` : `+ Adicionar ${nome}`);
    });
  }

  /* ---------- Abrir e fechar o painel e a busca ---------- */

  function alterna(botao, alvo, abrir) {
    $(alvo).hidden = !abrir;
    $(botao).setAttribute('aria-expanded', abrir);
  }

  function menuAberto(abrir) {
    alterna('abre-menu', 'painel', abrir);
    $('abre-menu').innerHTML = icone(abrir ? 'fechar' : 'menu');
    $('abre-menu').setAttribute('aria-label', abrir ? 'Fechar o menu de pratos' : 'Abrir o menu de pratos');
    if (!abrir) return;

    atualizaSetas();
    // se o painel não couber na tela, a página sobe até ele aparecer inteiro
    const sobra = $('painel').getBoundingClientRect().bottom - innerHeight;
    if (sobra > 0) scrollBy({ top: sobra, behavior: suave() });
  }

  function buscaAberta(abrir) {
    alterna('abre-busca', 'busca', abrir);
    if (abrir) {
      $('campo-busca').focus();
    } else if ($('campo-busca').value) {
      $('campo-busca').value = '';
      desenhaLista();
    }
  }

  function atualizaSetas() {
    const trilho = $('trilho');
    $('painel-volta').disabled = trilho.scrollLeft < 8;
    $('painel-avanca').disabled = trilho.scrollLeft + trilho.clientWidth > trilho.scrollWidth - 8;
  }

  /* ---------- Rolagem ---------- */

  const suave = () => (menosMovimento.matches ? 'auto' : 'smooth');

  function vaiParaCategoria(i) {
    menuAberto(false);
    if ($('campo-busca').value) buscaAberta(false);
    $('menu').classList.add('grudado'); // mede o menu na altura que ele terá na chegada
    const topo = $('categoria-' + i).getBoundingClientRect().top + scrollY;
    scrollTo({ top: topo - $('menu').offsetHeight, behavior: suave() });
  }

  // marca a aba da categoria que está na tela e mostra a marca quando o menu gruda no topo
  function acompanhaRolagem() {
    if ($('v-cardapio').hidden) return;
    $('menu').classList.toggle('grudado', $('menu').getBoundingClientRect().top <= 0);
    if ($('campo-busca').value) return;

    let i = 0;
    CATEGORIAS.forEach((c, n) => {
      if ($('categoria-' + n).getBoundingClientRect().top < 140) i = n;
    });
    const noFim = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    if (noFim && scrollY > 50) i = CATEGORIAS.length - 1;
    if (i === abaAtiva) return;

    abaAtiva = i;
    const abas = [...$('abas').querySelectorAll('button')];
    abas.forEach((aba, n) => aba.setAttribute('aria-current', n === i));
    const folga = innerWidth > 700 ? 40 : 0; // no celular a aba da vez encosta na esquerda
    $('abas').scrollTo({ left: abas[i].offsetLeft - folga, behavior: suave() });
  }

  /* ---------- Colocar na sacola: item com opções abre a tela do prato ---------- */

  function adiciona(id) {
    if (temOpcoes(produtoDe(id))) return abreProduto(id);
    const igual = estado.cart.find((item) => item.id === id && !item.obs);
    if (igual) igual.q = Math.min(MAX_UNIDADES, igual.q + 1);
    else estado.cart.push(novoItem(id));
    Pedido.desenhaSacola();
  }

  /* ---------- Liga os botões ---------- */

  function inicia() {
    desenhaMenu();
    desenhaLista();

    $('campo-busca').oninput = desenhaLista;
    $('abre-busca').onclick = () => {
      menuAberto(false);
      buscaAberta($('busca').hidden);
    };
    $('abre-menu').onclick = () => {
      const abrir = $('painel').hidden;
      buscaAberta(false);
      menuAberto(abrir);
    };

    $('menu').addEventListener('click', (evento) => {
      const categoria = evento.target.closest('[data-categoria]');
      const prato = evento.target.closest('[data-ver]');
      if (categoria) vaiParaCategoria(Number(categoria.dataset.categoria));
      if (prato) abreProduto(prato.dataset.ver);
    });
    document.querySelector('.menu-marca').onclick = (evento) => {
      evento.preventDefault();
      scrollTo({ top: 0, behavior: suave() });
    };

    const desliza = (lado) => $('trilho').scrollBy({ left: lado * $('trilho').clientWidth * 0.8, behavior: suave() });
    $('painel-volta').onclick = () => desliza(-1);
    $('painel-avanca').onclick = () => desliza(1);
    $('trilho').addEventListener('scroll', atualizaSetas, { passive: true });

    // quem sai do painel pelo teclado não fica com ele por cima da lista
    $('menu').addEventListener('focusout', ({ relatedTarget: destino }) => {
      if (destino && !$('menu').contains(destino)) menuAberto(false);
    });
    document.addEventListener('keydown', (evento) => {
      if (evento.key !== 'Escape' || $('painel').hidden) return;
      menuAberto(false);
      $('abre-menu').focus();
    });
    document.addEventListener('click', (evento) => {
      if (!$('painel').hidden && !evento.composedPath().includes($('menu'))) menuAberto(false);
    });

    $('lista').onclick = (evento) => {
      const ver = evento.target.closest('[data-ver]');
      const mais = evento.target.closest('[data-mais]');
      if (ver) abreProduto(ver.dataset.ver);
      if (mais) adiciona(mais.dataset.mais);
    };
    addEventListener('scroll', acompanhaRolagem, { passive: true });
  }

  // a loja mudou algo com a página aberta
  function redesenha() {
    desenhaMenu();
    desenhaLista();
    abaAtiva = -1;
    acompanhaRolagem();
  }

  return { inicia, redesenha, atualizaContadores, acompanhaRolagem, fechaMenu: () => menuAberto(false) };
})();
