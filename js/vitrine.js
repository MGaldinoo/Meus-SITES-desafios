// Vitrine: pilha de fotos em pé. A da frente sai de lado e a de trás assume o lugar.

const Vitrine = (() => {
  const TEMPO = 5000; // o mesmo tempo da linha laranja no css

  // junta o P e o M do mesmo prato; os mais vendidos vêm primeiro
  const pratos = TODOS.filter((p) => p.id.startsWith('m-'))
    .map((medio) => ({ medio, pequeno: produtoDe('p-' + medio.id.slice(2)) }))
    .sort((a, b) => (a.medio.top || 9) - (b.medio.top || 9));

  let atual = 0;
  let relogio = null;
  let pausado = menosMovimento.matches;
  const comMouse = matchMedia('(hover: hover)');

  const nomeDe = (prato) => prato.medio.nome.replace(/^M /, '');

  /* ---------- Desenho das fotos e do prato da vez ---------- */

  function desenha() {
    $('prato-lista').innerHTML = pratos
      .map((prato, i) => `
        <li>
          <button type="button" data-prato="${i}" aria-label="Ver ${seguro(nomeDe(prato))}">
            <img src="${FOTO(prato.medio.id)}" width="1000" height="1000" alt="" decoding="async">
          </button>
        </li>`)
      .join('');
  }

  function mostra(proximo) {
    atual = proximo;

    const prato = pratos[atual];
    [...$('prato-lista').children].forEach((foto, i) => {
      const lugar = (i - atual + pratos.length) % pratos.length;
      foto.dataset.lugar = lugar === pratos.length - 1 ? 'saiu' : lugar;
      foto.firstElementChild.setAttribute('aria-current', lugar === 0);
      foto.firstElementChild.tabIndex = lugar < 3 ? 0 : -1;
    });

    $('prato-chamada').textContent = prato.medio.top ? `${prato.medio.top}º mais vendido` : 'Feito com carinho';
    $('prato-nome').textContent = nomeDe(prato);
    $('prato-texto').textContent = prato.medio.desc;
    $('prato-tamanhos').innerHTML = [prato.pequeno, prato.medio]
      .filter(Boolean)
      .map((p) => `
        <button type="button" class="principal" data-ver="${p.id}" ${p.esgotado ? 'disabled' : ''}>
          <span>${p.esgotado ? '' : 'Pedir '}${p.id[0].toUpperCase()}</span> ${p.esgotado ? 'Esgotado' : reais(p.preco)}
        </button>`)
      .join('');
  }

  const anda = (passo) => mostra((atual + passo + pratos.length) % pratos.length);

  /* ---------- Troca automática e pausa ---------- */

  function para() {
    clearInterval(relogio);
    relogio = null;
    $('prato-lista').classList.remove('rodando');
  }

  // mouse em cima ou foco do teclado dentro: a foto espera
  const emUso = () =>
    (comMouse.matches && $('vitrine').matches(':hover')) || $('vitrine').querySelector(':focus-visible');

  function roda() {
    para();
    if (pausado || document.hidden || $('v-cardapio').hidden || emUso()) return;
    relogio = setInterval(() => anda(1), TEMPO);
    $('prato-lista').classList.add('rodando');
  }

  function atualizaPausa() {
    $('prato-pausa').innerHTML = icone(pausado ? 'toca' : 'pausa');
    $('prato-pausa').setAttribute('aria-label', pausado ? 'Tocar a vitrine' : 'Pausar a vitrine');
  }

  /* ---------- Liga os botões ---------- */

  function inicia() {
    desenha();
    mostra(0);
    atualizaPausa();

    $('prato-anterior').onclick = () => { anda(-1); roda(); };
    $('prato-proximo').onclick = () => { anda(1); roda(); };
    $('prato-pausa').onclick = () => {
      pausado = !pausado;
      atualizaPausa();
      roda();
    };
    $('prato-lista').onclick = (evento) => {
      const botao = evento.target.closest('[data-prato]');
      if (!botao) return;
      mostra(Number(botao.dataset.prato));
      roda();
    };
    $('prato-tamanhos').onclick = (evento) => {
      const botao = evento.target.closest('[data-ver]');
      if (botao) abreProduto(botao.dataset.ver);
    };

    // quem está olhando ou usando a vitrine não perde o prato de vista
    $('vitrine').addEventListener('pointerenter', (evento) => {
      if (evento.pointerType === 'mouse') para();
    });
    $('vitrine').addEventListener('pointerleave', roda);
    $('vitrine').addEventListener('focusin', para);
    $('vitrine').addEventListener('focusout', roda);
    document.addEventListener('visibilitychange', roda);
  }

  return { inicia, roda, para, redesenha: () => mostra(atual) };
})();
