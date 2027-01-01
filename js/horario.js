// Horário dos pedidos: fora dele o cliente vê o cardápio e monta a sacola, mas não envia.
// Usa o relógio do aparelho, convertido para a hora de Pernambuco.

const Horario = (() => {
  const CONFERE_A_CADA = 15000;
  const relogio = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Recife',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

  let momentoAtual = '';

  /* ---------- Em que momento do dia estamos ---------- */

  const emMinutos = (hora) => {
    const [h, m] = hora.split(':').map(Number);
    return h * 60 + m;
  };

  // '10:00' vira '10h'; '10:30' vira '10h30'
  const falada = (hora) => hora.replace(/^0/, '').replace(':', 'h').replace(/h00$/, 'h');

  // 'antes' de abrir, 'aberto' ou 'depois' de fechar
  function momento() {
    const agora = emMinutos(relogio.format(new Date()));
    if (agora < emMinutos(LOJA.abre)) return 'antes';
    return agora < emMinutos(LOJA.fecha) ? 'aberto' : 'depois';
  }

  const aberto = () => momento() === 'aberto';

  /* ---------- Textos de cada momento ---------- */

  const abre = falada(LOJA.abre);
  const fecha = falada(LOJA.fecha);

  const TEXTOS = {
    antes: {
      faixa: `Pedidos abrem às ${abre}`,
      placa: `ABRE ${abre.toUpperCase()}`,
      titulo: 'A cozinha ainda não abriu',
      texto: `Pode montar sua marmita com calma: ela fica guardada aqui. O envio é liberado às ${abre}.`,
      aviso: `O envio é liberado às ${abre}. Sua sacola fica guardada neste aparelho.`,
      botao: 'Continuar montando',
    },
    aberto: { faixa: `Recebendo pedidos até as ${fecha}` },
    depois: {
      faixa: 'Operação encerrada',
      placa: 'FECHADO',
      titulo: 'Operação encerrada',
      texto: `A cozinha fechou às ${fecha} e não recebe mais pedidos hoje. Os pedidos abrem de novo às ${abre}.`,
      aviso: `Operação encerrada. Os pedidos abrem de novo às ${abre}.`,
      botao: 'Ver o cardápio',
    },
  };

  /* ---------- Faixa no topo, aviso na entrega e pop-up ---------- */

  function mostraPopup() {
    const agora = momento();
    if (agora === 'aberto') return;
    const { placa, titulo, texto, botao } = TEXTOS[agora];
    $('horario-placa').textContent = placa;
    $('titulo-horario').textContent = titulo;
    $('horario-texto').textContent = texto;
    $('horario-fechar').textContent = botao;
    // antes de abrir, quem quer adiantar combina direto com a loja
    $('horario-loja').hidden = agora !== 'antes' || !LOJA.whatsapp;
    if (!$('horario').open) $('horario').showModal();
  }

  // roda sozinho de tempos em tempos: às 10h libera, às 15h encerra, sem recarregar a página
  function confere() {
    const agora = momento();
    if (agora === momentoAtual) return;
    const primeiraVez = !momentoAtual;
    momentoAtual = agora;

    $('faixa-horario').textContent = TEXTOS[agora].faixa;
    $('faixa-horario').dataset.momento = agora;
    $('aviso-horario').textContent = TEXTOS[agora].aviso || '';
    $('aviso-horario').hidden = agora === 'aberto';
    $('horario').close();

    // ao abrir o site, só o encerramento aparece sozinho; a notinha da loja e o lembrete vêm antes
    const podeMostrar = ['cardapio', 'entrega'].includes(document.body.dataset.tela) && !$('lembrete').open;
    const esperaResposta = primeiraVez && Lembrete.situacao() === 'tentou';
    if (agora === 'depois' && podeMostrar && !esperaResposta) mostraPopup();
  }

  /* ---------- Liga os botões e o relógio ---------- */

  function inicia() {
    $('horario-fechar').onclick = () => $('horario').close();
    $('horario-loja').href = `https://wa.me/${LOJA.whatsapp}?text=${encodeURIComponent('Olá! Queria adiantar um pedido para hoje.')}`;

    // trava qualquer botão que mande o pedido, em qualquer tela
    document.addEventListener('click', (evento) => {
      if (aberto() || !evento.target.closest('[data-enviar], #enviar-arquivo')) return;
      evento.preventDefault();
      evento.stopPropagation();
      $('lembrete').close();
      mostraPopup();
    }, true);

    confere();
    setInterval(confere, CONFERE_A_CADA);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) confere(); });
  }

  return { inicia, aberto, mostraPopup };
})();
