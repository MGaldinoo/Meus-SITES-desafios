// Horário da loja: janela de boas-vindas e liberação do envio dos pedidos.
// Fora do horário o cliente vê o cardápio e monta a sacola, mas não envia.
// Usa o relógio do aparelho, convertido para a hora de Pernambuco.

const Horario = (() => {
  const CONFERE_A_CADA = 15000;
  const JA_VIU = 'bella-marmita-boas-vindas';
  const SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

  const relogio = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Recife',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

  let momentoAtual = '';
  let estavaAberto = false;

  /* ---------- Feriados nacionais, iguais todo ano (mês-dia) ---------- */

  const FERIADOS = {
    '01-01': 'Ano Novo',
    '04-21': 'Tiradentes',
    '05-01': 'Dia do Trabalhador',
    '09-07': 'Independência do Brasil',
    '10-12': 'Nossa Senhora Aparecida',
    '11-02': 'Finados',
    '11-15': 'Proclamação da República',
    '11-20': 'Dia da Consciência Negra',
    '12-25': 'Natal',
  };

  // a Sexta-feira Santa muda de data: cai dois dias antes da Páscoa (cálculo do calendário gregoriano)
  function sextaSanta(ano) {
    const a = ano % 19;
    const b = Math.floor(ano / 100);
    const c = ano % 100;
    const d = Math.floor((8 * b + 13) / 25);
    const e = (19 * a + b - Math.floor(b / 4) - d + 15) % 30;
    const f = Math.floor((a + 11 * e) / 319);
    const g = (2 * (b % 4) + 2 * Math.floor(c / 4) - (c % 4) - e + f + 32) % 7;
    const mes = Math.floor((e - f + g + 90) / 25);
    const dia = (e - f + g + mes + 19) % 32;
    return new Date(Date.UTC(ano, mes - 1, dia - 2)).toISOString().slice(0, 10);
  }

  const feriadoEm = (data) =>
    FERIADOS[data.slice(5)] || (data === sextaSanta(Number(data.slice(0, 4))) ? 'Sexta-feira Santa' : '');

  /* ---------- Dia e hora em Pernambuco ---------- */

  const emMinutos = (hora) => {
    const [h, m] = hora.split(':').map(Number);
    return h * 60 + m;
  };

  function agora() {
    const p = Object.fromEntries(relogio.formatToParts(new Date()).map(({ type, value }) => [type, value]));
    return { data: `${p.year}-${p.month}-${p.day}`, minutos: emMinutos(`${p.hour}:${p.minute}`) };
  }

  const diaDaSemana = (data) => new Date(data + 'T12:00:00Z').getUTCDay();
  const somaDias = (data, dias) => new Date(Date.parse(data + 'T12:00:00Z') + dias * 864e5).toISOString().slice(0, 10);

  // por que a loja não abre nesta data; vazio quando abre
  function motivoFechado(data) {
    if (feriadoEm(data)) return 'feriado';
    if (LOJA.folgas.includes(data)) return 'folga';
    return LOJA.dias.includes(diaDaSemana(data)) ? '' : 'semana';
  }

  // 'aberto', 'antes' de abrir, 'depois' de fechar, 'feriado', 'folga' ou 'semana' (fim de semana)
  function momento() {
    const { data, minutos } = agora();
    const motivo = motivoFechado(data);
    if (motivo) return motivo;
    if (minutos < emMinutos(LOJA.abre)) return 'antes';
    return minutos < emMinutos(LOJA.fecha) ? 'aberto' : 'depois';
  }

  const aberto = () => momento() === 'aberto';

  /* ---------- Textos da janela, do topo e da tela de entrega ---------- */

  // '10:00' vira '10h'; '10:30' vira '10h30'
  const falada = (hora) => hora.replace(/^0/, '').replace(':', 'h').replace(/h00$/, 'h');

  // 'segunda a sexta' quando os dias são seguidos; senão, a lista deles
  function diasFalados() {
    const curto = (dia) => SEMANA[dia].replace('-feira', '');
    const dias = [...LOJA.dias].sort((a, b) => (a || 7) - (b || 7)); // domingo por último
    if (dias.length === 7) return 'todos os dias';
    if (dias.length === 1) return dias[0] % 6 ? `toda ${curto(dias[0])}` : `todo ${curto(dias[0])}`;
    const seguidos = dias.every((dia, i) => !i || (dia || 7) - (dias[i - 1] || 7) === 1);
    if (seguidos && dias.length > 2) return `de ${curto(dias[0])} a ${curto(dias.at(-1))}`;
    return `${dias.slice(0, -1).map(curto).join(', ')} e ${curto(dias.at(-1))}`;
  }

  // 'amanhã, às 10h', 'segunda-feira, às 10h' ou, se passar de uma semana, a data
  function proximaAbertura() {
    const abre = falada(LOJA.abre);
    const hoje = agora().data;
    let dias = 1;
    while (motivoFechado(somaDias(hoje, dias)) && dias < 60) dias++;
    const data = somaDias(hoje, dias);
    const quando = dias === 1 ? 'amanhã' : SEMANA[diaDaSemana(data)];
    return dias < 7 ? `${quando}, às ${abre}` : `dia ${data.slice(8)}/${data.slice(5, 7)}, às ${abre}`;
  }

  function saudacao() {
    const { minutos } = agora();
    if (minutos < 5 * 60 || minutos >= 18 * 60) return 'Boa noite';
    return minutos < 12 * 60 ? 'Bom dia' : 'Boa tarde';
  }

  function textos() {
    const abre = falada(LOJA.abre);
    const fecha = falada(LOJA.fecha);
    const ola = saudacao();
    const volta = proximaAbertura();
    const fechado = {
      placa: 'FECHADO',
      aviso: `A cozinha está fechada. Os pedidos abrem de novo ${volta}.`,
      botao: 'Ver o cardápio',
    };
    return {
      aberto: {
        faixa: `Recebendo pedidos até as ${fecha}`,
        placa: 'ABERTO',
        titulo: `${ola}! Que bom ter você aqui`,
        texto: `Escolha pela foto, monte a marmita do seu jeito e mande o pedido pelo WhatsApp. Hoje recebemos pedidos até as ${fecha}.`,
        botao: 'Montar minha marmita',
      },
      antes: {
        faixa: `Pedidos abrem às ${abre}`,
        placa: `ABRE ${abre.toUpperCase()}`,
        titulo: `${ola}! Já vamos abrir`,
        texto: `Pode montar sua marmita com calma: ela fica guardada aqui. O envio é liberado às ${abre}.`,
        aviso: `O envio é liberado às ${abre}. Sua sacola fica guardada neste aparelho.`,
        botao: 'Montar minha marmita',
      },
      depois: {
        ...fechado,
        faixa: 'Operação encerrada',
        titulo: 'Operação encerrada',
        texto: `${ola}! A cozinha fechou às ${fecha} e não recebe mais pedidos hoje. Esperamos você ${volta}.`,
        aviso: `Operação encerrada. Os pedidos abrem de novo ${volta}.`,
      },
      semana: {
        ...fechado,
        faixa: 'Fechado hoje',
        titulo: 'Hoje a cozinha descansa',
        texto: `${ola}! Atendemos ${diasFalados()}, das ${abre} às ${fecha}. Esperamos você ${volta}.`,
      },
      feriado: {
        ...fechado,
        faixa: 'Fechado hoje: feriado',
        placa: 'FERIADO',
        titulo: 'Hoje é feriado',
        texto: `${ola}! Nossa cozinha fecha no feriado (${feriadoEm(agora().data)}). Esperamos você ${volta}, com comida fresquinha.`,
      },
      folga: {
        ...fechado,
        faixa: 'Fechado hoje',
        titulo: 'Hoje não vamos abrir',
        texto: `${ola}! Nossa cozinha está fechada hoje. Esperamos você ${volta}.`,
      },
    }[momento()];
  }

  /* ---------- Janela ---------- */

  function mostraPopup() {
    const { placa, titulo, texto, botao } = textos();
    $('horario').dataset.momento = momento();
    $('horario-placa').textContent = placa;
    $('titulo-horario').textContent = titulo;
    $('horario-texto').textContent = texto;
    $('horario-fechar').textContent = botao;
    // antes de abrir, quem quer adiantar combina direto com a loja
    $('horario-loja').hidden = momento() !== 'antes' || !LOJA.whatsapp;
    if (!$('horario').open) $('horario').showModal();
  }

  // uma vez por visita: recarregar a página não repete as boas-vindas
  function primeiraVisita() {
    try {
      if (sessionStorage.getItem(JA_VIU)) return false;
      sessionStorage.setItem(JA_VIU, 'sim');
    } catch (erro) {
      // navegador sem armazenamento: a janela aparece a cada abertura
    }
    return true;
  }

  /* ---------- Acompanha o relógio: abre e fecha sozinho, sem recarregar a página ---------- */

  function confere() {
    const chave = `${agora().data} ${momento()} ${LOJA.abre} ${LOJA.fecha} ${LOJA.dias} ${LOJA.folgas}`;
    if (chave === momentoAtual) return;
    const acabouDeEntrar = !momentoAtual;
    const fechouAgora = estavaAberto && !aberto();
    momentoAtual = chave;
    estavaAberto = aberto();

    const { faixa, aviso } = textos();
    $('faixa-horario').textContent = faixa;
    $('faixa-horario').dataset.momento = momento();
    $('aviso-horario').textContent = aviso || '';
    $('aviso-horario').hidden = aberto();
    $('horario').close();

    // a notinha aberta pela loja e a pergunta "Você já enviou?" vêm antes da janela
    const telaCerta = ['cardapio', 'entrega'].includes(document.body.dataset.tela);
    if (!telaCerta || $('lembrete').open) return;
    if (acabouDeEntrar) {
      if (Lembrete.situacao() !== 'tentou' && primeiraVisita()) mostraPopup();
    } else if (fechouAgora) {
      mostraPopup();
    }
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

  return { inicia, aberto, confere, mostraPopup, feriadoEm };
})();
