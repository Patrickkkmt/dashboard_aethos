/* =========================================================
   comercial.js — visão "Vendedores" (botão SDR / Vendedores do cabeçalho)
   Página Mensal: KPIs do mês, rankings com pódio e funil por vendedor.
   Página Anual: KPIs do ano, conversão e ticket por mês, médias e tabela.

   Conversão = contratos ÷ reuniões realizadas (agendadas − no-show).
   Valores somam Facebook Ads e Orgânico.
   ========================================================= */
(() => {
  const { CORES, PLUGINS, num, soma, pct, rotulo, escapeHtml } = Aethos;

  const fmtMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const fmtCurta = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 });
  const moeda = (v) => (v === null || v === undefined || !Number.isFinite(v) ? '–' : fmtMoeda.format(v));
  const moedaCurta = (v) => (v === null || v === undefined || !Number.isFinite(v) ? '–' : fmtCurta.format(v));
  // Rótulo curto para cima das barras/pontos: 23.700 -> "23,7 mil"
  const mil = (v) => (v === null || v === undefined || !Number.isFinite(v) ? '' : v >= 1000 ? `${(v / 1000).toFixed(1).replace('.', ',').replace(',0', '')} mil` : num(Math.round(v)));
  const taxa = (parte, total, casas = 0) => (total ? `${((parte / total) * 100).toFixed(casas).replace('.', ',')}%` : '–');
  const divisao = (a, b) => (b ? a / b : null);
  const ordenarVendedores = (lista) => lista.sort((a, b) => Aethos.ordemVendedor(a.nome) - Aethos.ordemVendedor(b.nome));

  const eixoValores = { grid: { color: CORES.grade }, border: { display: false }, ticks: { precision: 0 } };
  const eixoCategorias = { grid: { display: false }, border: { display: false }, ticks: { color: CORES.texto2, font: { weight: '600', size: 12 } } };
  const COR_AGENDADA = CORES.primaria;
  const COR_REALIZADA = CORES.fb;
  const COR_CONTRATO = CORES.verde;

  // Totais de um vendedor (ou do time) a partir dos números brutos
  const metricas = (v) => {
    const realizadas = Math.max((v.agendadas || 0) - (v.noshow || 0), 0);
    const contratos = (v.contr_fb || 0) + (v.contr_org || 0);
    const implantacao = (v.impl_fb || 0) + (v.impl_org || 0);
    const mensalidade = (v.mens_fb || 0) + (v.mens_org || 0);
    return {
      ...v, realizadas, contratos, implantacao, mensalidade,
      conversao: divisao(contratos, realizadas),              // 0 a 1
      aproveitamento: divisao(contratos, v.agendadas || 0),   // contratos ÷ agendadas
      ticketImpl: divisao(implantacao, contratos),
      ticketMens: divisao(mensalidade, contratos),
      porReuniao: divisao(implantacao, realizadas),
    };
  };

  const somarTime = (lista) => metricas(['agendadas', 'noshow', 'impl_fb', 'mens_fb', 'contr_fb', 'impl_org', 'mens_org', 'contr_org']
    .reduce((acc, k) => ({ ...acc, [k]: soma(lista.map((v) => v[k])) }), { nome: 'Time' }));

  // ---------------------------------------------------------
  // PÓDIO: 1º ouro, 2º prata, 3º bronze (empate divide a medalha)
  // ---------------------------------------------------------
  function renderPodio(el, itens, vazio) {
    if (!el) return;
    const validos = itens.filter((i) => i.valor > 0).sort((a, b) => b.valor - a.valor);
    if (!validos.length) {
      el.innerHTML = `<p class="podio__vazio">${escapeHtml(vazio)}</p>`;
      return;
    }
    const lista = [];
    let posicao = 0;
    let anterior = null;
    for (const item of validos) {
      const chave = Math.round(item.valor * 1000);
      if (chave !== anterior) { posicao += 1; anterior = chave; }
      if (posicao > 3) break;
      lista.push({ ...item, posicao });
    }
    const medalha = ['', 'ouro', 'prata', 'bronze'];
    el.innerHTML = lista.map((i) => `
      <span class="podio__item podio__item--${medalha[i.posicao]}" title="${i.posicao}º lugar">
        <span class="podio__medalha" aria-hidden="true">${i.posicao}º</span>
        <span class="podio__nome">${escapeHtml(i.nome)}</span>
        <span class="podio__valor">${escapeHtml(i.texto)}</span>
      </span>`).join('');
  }

  // Troca o aviso "sem números" pelos gráficos
  const mostrarSecao = () => {
    document.getElementById('secao-comercial').hidden = false;
    const vazio = document.getElementById('comercial-vazio');
    if (vazio) vazio.closest('section').hidden = true;
  };

  const altura = (id, px) => document.getElementById(id)?.style.setProperty('--h', `${px}px`);

  // =========================================================
  // PÁGINA MENSAL
  // =========================================================
  function paginaMensal(dados) {
    const vendedores = ordenarVendedores((dados.comercial || []).map(metricas));
    if (!vendedores.length) return;
    mostrarSecao();
    const time = somarTime(vendedores);
    const nomes = vendedores.map((v) => v.nome);
    const coresVend = vendedores.map((v, i) => Aethos.corVendedor(v.nome, i));

    Aethos.renderKpis(document.getElementById('kpi-comercial'), [
      { rotulo: 'Contratos fechados', valor: num(time.contratos), sub: `${num(time.contr_fb)} Facebook Ads · ${num(time.contr_org)} Orgânico`, cor: 'verde' },
      { rotulo: 'Implantação vendida', valor: moeda(time.implantacao), sub: `+ ${moeda(time.mensalidade)} de mensalidade`, cor: 'marinho' },
      { rotulo: 'Ticket médio de implantação', valor: moeda(time.ticketImpl), sub: time.contratos ? `mensalidade média ${moeda(time.ticketMens)}` : 'sem contratos no mês', cor: 'azul' },
      { rotulo: 'Conversão do time', valor: taxa(time.contratos, time.realizadas, 1), sub: `${num(time.contratos)} de ${num(time.realizadas)} reuniões realizadas`, cor: 'ambar' },
    ]);

    Aethos.configurarChartJs();

    // ---- 1. Conversão por vendedor (barras horizontais) ----
    const porConversao = [...vendedores].sort((a, b) => (b.conversao || 0) - (a.conversao || 0));
    renderPodio(document.getElementById('podio-conversao'),
      porConversao.map((v) => ({ nome: v.nome, valor: v.conversao || 0, texto: taxa(v.contratos, v.realizadas) })),
      'Nenhum contrato fechado neste mês.');
    altura('box-conversao', Math.max(260, porConversao.length * 52 + 40));
    new Chart(document.getElementById('chartConversao'), {
      type: 'bar',
      plugins: PLUGINS,
      data: {
        labels: porConversao.map((v) => v.nome),
        datasets: [{
          label: 'Conversão',
          data: porConversao.map((v) => (v.conversao === null ? 0 : v.conversao * 100)),
          backgroundColor: porConversao.map((v) => Aethos.corVendedor(v.nome, nomes.indexOf(v.nome))),
          borderRadius: 6, borderSkipped: false, maxBarThickness: 26,
        }],
      },
      options: {
        indexAxis: 'y',
        layout: { padding: { right: 70 } },
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (ctx) => {
            const v = porConversao[ctx.dataIndex];
            return ` ${taxa(v.contratos, v.realizadas, 1)} · ${num(v.contratos)} contrato(s) de ${num(v.realizadas)} reuniões realizadas`;
          } } },
          datalabels: rotulo({
            anchor: 'end', align: 'end', offset: 6,
            formatter: (_, ctx) => { const v = porConversao[ctx.dataIndex]; return `${taxa(v.contratos, v.realizadas)}  (${v.contratos}/${v.realizadas})`; },
          }),
        },
        scales: { x: { ...eixoValores, suggestedMax: 50, ticks: { callback: (v) => `${v}%` } }, y: eixoCategorias },
      },
    });

    // ---- 2. Valor vendido por vendedor (barras agrupadas: implantação e mensalidade) ----
    renderPodio(document.getElementById('podio-valor'),
      vendedores.map((v) => ({ nome: v.nome, valor: v.implantacao, texto: moedaCurta(v.implantacao) })),
      'Nenhuma venda registrada neste mês.');
    new Chart(document.getElementById('chartValor'), {
      type: 'bar',
      plugins: PLUGINS,
      data: {
        labels: nomes,
        datasets: [
          { label: 'Implantação', data: vendedores.map((v) => v.implantacao), backgroundColor: CORES.primaria, yAxisID: 'y', borderRadius: 5, borderSkipped: false, maxBarThickness: 34 },
          { label: 'Mensalidade', data: vendedores.map((v) => v.mensalidade), backgroundColor: CORES.verde, yAxisID: 'y', borderRadius: 5, borderSkipped: false, maxBarThickness: 34 },
        ],
      },
      options: {
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${moeda(ctx.parsed.y)}` } },
          datalabels: rotulo({
            anchor: 'end', align: 'top', offset: 2, font: { family: "'DM Mono', monospace", weight: '500', size: 10 },
            display: (ctx) => ctx.dataset.data[ctx.dataIndex] > 0,
            formatter: (v) => mil(v),
          }),
        },
        scales: {
          x: eixoCategorias,
          y: { ...eixoValores, grace: '15%', ticks: { callback: (v) => moedaCurta(v) } },
        },
      },
    });

    // ---- 3. Contratos fechados (barras empilhadas por canal) ----
    renderPodio(document.getElementById('podio-contratos'),
      vendedores.map((v) => ({ nome: v.nome, valor: v.contratos, texto: `${num(v.contratos)} contrato${v.contratos === 1 ? '' : 's'}` })),
      'Nenhum contrato fechado neste mês.');
    const rotuloDentro = rotulo({
      color: '#fff', anchor: 'center', align: 'center',
      display: (ctx) => ctx.dataset.data[ctx.dataIndex] > 0,
      formatter: (v) => num(v),
    });
    new Chart(document.getElementById('chartContratos'), {
      type: 'bar',
      plugins: PLUGINS,
      data: {
        labels: nomes,
        datasets: [
          { label: 'Facebook Ads', data: vendedores.map((v) => v.contr_fb), backgroundColor: CORES.fb, stack: 'c', borderRadius: 4, borderSkipped: false, maxBarThickness: 48, datalabels: rotuloDentro },
          { label: 'Orgânico', data: vendedores.map((v) => v.contr_org), backgroundColor: CORES.org, stack: 'c', borderRadius: 4, borderSkipped: false, maxBarThickness: 48, datalabels: { ...rotuloDentro, color: CORES.texto } },
        ],
      },
      options: {
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { callbacks: { footer: (itens) => `Total: ${num(soma(itens.map((i) => i.parsed.y)))} contrato(s)` } },
        },
        scales: { x: { ...eixoCategorias, stacked: true }, y: { ...eixoValores, stacked: true, suggestedMax: 3, grace: '10%' } },
      },
    });

    // ---- 4. Ticket médio de implantação por vendedor ----
    new Chart(document.getElementById('chartTicket'), {
      type: 'bar',
      plugins: PLUGINS,
      data: {
        labels: nomes,
        datasets: [{ label: 'Ticket médio de implantação', data: vendedores.map((v) => v.ticketImpl), backgroundColor: coresVend, borderRadius: 6, borderSkipped: false, maxBarThickness: 48 }],
      },
      options: {
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (ctx) => {
            const v = vendedores[ctx.dataIndex];
            return v.contratos ? ` ${moeda(v.ticketImpl)} (${moeda(v.implantacao)} ÷ ${num(v.contratos)} contrato(s)) · mensalidade média ${moeda(v.ticketMens)}` : ' sem contratos no mês';
          } } },
          datalabels: rotulo({ anchor: 'end', align: 'top', offset: 2, display: (ctx) => ctx.dataset.data[ctx.dataIndex] > 0, formatter: (v) => `R$ ${mil(v)}` }),
        },
        scales: { x: eixoCategorias, y: { ...eixoValores, grace: '15%', ticks: { callback: (v) => moedaCurta(v) } } },
      },
    });

    // ---- 5. Funil comercial por vendedor: Agendada → Realizada → Contrato ----
    renderPodio(document.getElementById('podio-funil'),
      vendedores.map((v) => ({ nome: v.nome, valor: v.aproveitamento || 0, texto: `${taxa(v.contratos, v.agendadas)} das agendadas` })),
      'Nenhum contrato fechado neste mês.');
    altura('box-funil-comercial', Math.max(240, vendedores.length * 96 + 40));
    const rotuloFunil = (formatter) => rotulo({ anchor: 'end', align: 'end', offset: 4, font: { family: "'DM Mono', monospace", weight: '500', size: 11 }, formatter });
    new Chart(document.getElementById('chartFunilComercial'), {
      type: 'bar',
      plugins: PLUGINS,
      data: {
        labels: nomes,
        datasets: [
          { label: 'Agendadas', data: vendedores.map((v) => v.agendadas), backgroundColor: COR_AGENDADA, borderRadius: 4, borderSkipped: false, barPercentage: 0.9, categoryPercentage: 0.8,
            datalabels: rotuloFunil((v) => num(v)) },
          { label: 'Realizadas', data: vendedores.map((v) => v.realizadas), backgroundColor: COR_REALIZADA, borderRadius: 4, borderSkipped: false, barPercentage: 0.9, categoryPercentage: 0.8,
            datalabels: rotuloFunil((v, ctx) => `${num(v)} (${taxa(v, vendedores[ctx.dataIndex].agendadas)})`) },
          { label: 'Contratos', data: vendedores.map((v) => v.contratos), backgroundColor: COR_CONTRATO, borderRadius: 4, borderSkipped: false, barPercentage: 0.9, categoryPercentage: 0.8,
            datalabels: rotuloFunil((v, ctx) => `${num(v)} (${taxa(v, vendedores[ctx.dataIndex].realizadas)})`) },
        ],
      },
      options: {
        indexAxis: 'y',
        layout: { padding: { right: 72 } },
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { callbacks: {
            label: (ctx) => {
              const v = vendedores[ctx.dataIndex];
              if (ctx.datasetIndex === 1) return ` Realizadas: ${num(v.realizadas)} (${num(v.noshow)} no-show)`;
              if (ctx.datasetIndex === 2) return ` Contratos: ${num(v.contratos)} (${taxa(v.contratos, v.realizadas, 1)} das realizadas)`;
              return ` Agendadas: ${num(v.agendadas)}`;
            },
          } },
        },
        scales: { x: { ...eixoValores, grace: '5%' }, y: eixoCategorias },
      },
    });
  }

  // =========================================================
  // PÁGINA ANUAL
  // =========================================================
  function paginaAnual(bruto) {
    const c = bruto.comercial;
    if (!c) return;

    // Mesmos meses da página: até o último mês com leads
    const totalLeads = (bruto.total_leads?.total || []).map((v) => Number(v) || 0);
    let ultimo = totalLeads.length - 1;
    while (ultimo >= 0 && totalLeads[ultimo] === 0) ultimo--;
    const qtdMeses = Math.max(ultimo + 1, 1);
    const meses = (bruto.labels_meses || []).slice(0, qtdMeses);

    // Meses fechados (o mês em andamento fica fora das médias por mês)
    const periodo = Aethos.lerDados('periodo-anual') || {};
    const emAndamento = Number.isInteger(periodo.mes_em_andamento) ? periodo.mes_em_andamento : -1;
    let fechados = meses.map((_, i) => i).filter((i) => i !== emAndamento);
    if (!fechados.length) fechados = meses.map((_, i) => i);

    const nomes = [...new Set([
      ...Object.keys(bruto.vendedores || {}),
      ...Object.values(c).flatMap((o) => Object.keys(o || {})),
    ])];
    const valor = (obj, nome, i) => { const v = obj?.[nome]?.[i]; return v === null || v === undefined ? null : Number(v) || 0; };

    // Números de cada vendedor em cada mês (null = não estava no time)
    const vendedores = ordenarVendedores(nomes.map((nome) => {
      const porMes = meses.map((_, i) => {
        const agendadas = valor(bruto.vendedores, nome, i);
        if (agendadas === null && valor(c.contr_fb, nome, i) === null && valor(c.impl_fb, nome, i) === null) return null;
        return metricas({
          nome,
          agendadas: agendadas || 0,
          noshow: valor(bruto.noshow, nome, i) || 0,
          impl_fb: valor(c.impl_fb, nome, i) || 0, mens_fb: valor(c.mens_fb, nome, i) || 0, contr_fb: valor(c.contr_fb, nome, i) || 0,
          impl_org: valor(c.impl_org, nome, i) || 0, mens_org: valor(c.mens_org, nome, i) || 0, contr_org: valor(c.contr_org, nome, i) || 0,
        });
      });
      const ativos = porMes.filter(Boolean);
      const ano = somarTime(ativos);
      const fechadosAtivos = fechados.map((i) => porMes[i]).filter(Boolean);
      return {
        ...ano,
        nome,
        porMes,
        implMes: divisao(soma(fechadosAtivos.map((m) => m.implantacao)), fechadosAtivos.length),
        mensMes: divisao(soma(fechadosAtivos.map((m) => m.mensalidade)), fechadosAtivos.length),
      };
    })).filter((v) => v.porMes.some(Boolean));
    if (!vendedores.length) return;

    mostrarSecao();
    const time = somarTime(vendedores);
    const timePorMes = meses.map((_, i) => somarTime(vendedores.map((v) => v.porMes[i]).filter(Boolean)));
    const descFechados = `${fechados.length} ${fechados.length === 1 ? 'mês fechado' : 'meses fechados'}`;

    Aethos.renderKpis(document.getElementById('kpi-comercial'), [
      { rotulo: 'Contratos no ano', valor: num(time.contratos), sub: `${num(time.contr_fb)} Facebook Ads · ${num(time.contr_org)} Orgânico`, cor: 'verde' },
      { rotulo: 'Implantação vendida', valor: moeda(time.implantacao), sub: `+ ${moeda(time.mensalidade)} de mensalidade`, cor: 'marinho' },
      { rotulo: 'Ticket médio de implantação', valor: moeda(time.ticketImpl), sub: `mensalidade média ${moeda(time.ticketMens)}`, cor: 'azul' },
      { rotulo: 'Receita gerada por reunião', valor: moeda(time.porReuniao), sub: `implantação ÷ ${num(time.realizadas)} reuniões realizadas`, cor: 'ambar' },
    ]);

    Aethos.configurarChartJs();
    const eixoMeses = { grid: { display: false }, border: { display: false }, ticks: { color: CORES.texto2, font: { weight: '500' } } };

    // ---- 0. Total vendido no ano por vendedor (implantação e mensalidade), com chave de canal ----
    const CANAIS = {
      total: { nome: 'Facebook Ads + Orgânico', impl: (v) => v.implantacao, mens: (v) => v.mensalidade, contr: (v) => v.contratos },
      fb: { nome: 'Facebook Ads', impl: (v) => v.impl_fb, mens: (v) => v.mens_fb, contr: (v) => v.contr_fb },
      org: { nome: 'Orgânico', impl: (v) => v.impl_org, mens: (v) => v.mens_org, contr: (v) => v.contr_org },
    };
    const quadroTotal = (chave) => {
      altura(`box-total-${chave}`, Math.max(220, vendedores.length * 50 + 30));
      const grafico = new Chart(document.getElementById(`chartTotal-${chave}`), {
        type: 'bar',
        plugins: PLUGINS,
        data: { labels: [], datasets: [{ label: chave === 'impl' ? 'Implantação' : 'Mensalidade', data: [], backgroundColor: [], borderRadius: 6, borderSkipped: false, maxBarThickness: 26 }] },
        options: {
          indexAxis: 'y',
          layout: { padding: { right: 118 } },
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: { label: (ctx) => ` ${moeda(ctx.parsed.x)} · ${ctx.dataset.extra[ctx.dataIndex]}` } },
            datalabels: rotulo({
              anchor: 'end', align: 'end', offset: 6,
              formatter: (v, ctx) => `${moeda(v)}  ${ctx.dataset.partes[ctx.dataIndex]}`,
            }),
          },
          scales: { x: { ...eixoValores, beginAtZero: true, ticks: { maxRotation: 0, autoSkipPadding: 14, callback: (v) => moedaCurta(v) } }, y: eixoCategorias },
        },
      });
      const desenhar = (canal) => {
        const c = CANAIS[canal];
        const valorDe = chave === 'impl' ? c.impl : c.mens;
        const lista = [...vendedores].map((v) => ({ v, valor: valorDe(v) || 0, contratos: c.contr(v) || 0 }))
          .sort((a, b) => b.valor - a.valor || Aethos.ordemVendedor(a.v.nome) - Aethos.ordemVendedor(b.v.nome));
        const total = soma(lista.map((i) => i.valor));
        const contratos = soma(lista.map((i) => i.contratos));
        document.getElementById(`total-${chave}-valor`).textContent = moeda(total);
        document.getElementById(`total-${chave}-sub`).textContent = `${c.nome} · ${num(contratos)} contrato${contratos === 1 ? '' : 's'}`;
        renderPodio(document.getElementById(`podio-total-${chave}`),
          lista.map((i) => ({ nome: i.v.nome, valor: i.valor, texto: moedaCurta(i.valor) })),
          `Nenhuma venda pelo ${c.nome} neste ano.`);
        const ds = grafico.data.datasets[0];
        grafico.data.labels = lista.map((i) => i.v.nome);
        ds.data = lista.map((i) => i.valor);
        ds.backgroundColor = lista.map((i) => Aethos.corVendedor(i.v.nome, nomes.indexOf(i.v.nome)));
        ds.partes = lista.map((i) => (total ? `(${taxa(i.valor, total)})` : ''));
        ds.extra = lista.map((i) => `${num(i.contratos)} contrato(s) · ${total ? taxa(i.valor, total, 1) : '0%'} do total`);
        grafico.update();
      };
      document.querySelectorAll(`.segmented[data-total="${chave}"] button`).forEach((botao, _, todos) => {
        botao.addEventListener('click', () => {
          todos.forEach((b) => { b.classList.toggle('is-active', b === botao); b.setAttribute('aria-pressed', String(b === botao)); });
          desenhar(botao.dataset.canal);
        });
      });
      desenhar('total');
    };
    quadroTotal('impl');
    quadroTotal('mens');

    // ---- 1. Conversão mensal de cada vendedor (linhas) ----
    new Chart(document.getElementById('chartConvMensal'), {
      type: 'line',
      plugins: PLUGINS,
      data: {
        labels: meses,
        datasets: vendedores.map((v, i) => ({
          label: `${v.nome} (${taxa(v.contratos, v.realizadas)} no ano)`,
          nome: v.nome,
          data: v.porMes.map((m) => (m && m.realizadas ? (m.contratos / m.realizadas) * 100 : null)),
          borderColor: Aethos.corVendedor(v.nome, i),
          backgroundColor: Aethos.corVendedor(v.nome, i),
          borderWidth: 2.5, cubicInterpolationMode: 'monotone', pointRadius: 3.5, pointHoverRadius: 6, spanGaps: false,
        })),
      },
      options: {
        plugins: {
          legend: { position: 'bottom' },
          datalabels: { display: false },
          tooltip: {
            filter: (item) => item.raw !== null,
            itemSort: (a, b) => b.parsed.y - a.parsed.y,
            callbacks: { label: (ctx) => {
              const m = vendedores[ctx.datasetIndex].porMes[ctx.dataIndex];
              return ` ${ctx.dataset.nome}: ${taxa(m.contratos, m.realizadas, 1)} (${num(m.contratos)} de ${num(m.realizadas)})`;
            } },
          },
        },
        scales: { x: eixoMeses, y: { ...eixoValores, beginAtZero: true, suggestedMax: 30, ticks: { callback: (v) => `${v}%` } } },
      },
    });

    // ---- 2. Ticket médio de implantação por mês (linha do time) ----
    new Chart(document.getElementById('chartTicketMensal'), {
      type: 'line',
      plugins: PLUGINS,
      data: {
        labels: meses,
        datasets: [{
          label: 'Ticket médio de implantação',
          data: timePorMes.map((m) => m.ticketImpl),
          borderColor: CORES.primaria, backgroundColor: CORES.primaria,
          borderWidth: 2.5, cubicInterpolationMode: 'monotone', pointRadius: 4, pointHoverRadius: 6, spanGaps: false,
          datalabels: rotulo({ align: 'top', offset: 6, font: { family: "'DM Mono', monospace", weight: '500', size: 10 }, display: (ctx) => ctx.dataset.data[ctx.dataIndex] !== null && ctx.chart.width > 600, formatter: (v) => mil(v) }),
        }],
      },
      options: {
        layout: { padding: { top: 18, left: 10, right: 28 } },
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (ctx) => {
            const m = timePorMes[ctx.dataIndex];
            return ` ${moeda(m.ticketImpl)} (${moeda(m.implantacao)} ÷ ${num(m.contratos)} contrato(s))`;
          } } },
        },
        scales: { x: eixoMeses, y: { ...eixoValores, beginAtZero: true, grace: '15%', ticks: { callback: (v) => moedaCurta(v) } } },
      },
    });

    // ---- 3. Receita gerada por reunião realizada (barras horizontais) ----
    const porReuniao = [...vendedores].sort((a, b) => (b.porReuniao || 0) - (a.porReuniao || 0));
    altura('box-por-reuniao', Math.max(260, porReuniao.length * 52 + 40));
    new Chart(document.getElementById('chartPorReuniao'), {
      type: 'bar',
      plugins: PLUGINS,
      data: {
        labels: porReuniao.map((v) => v.nome),
        datasets: [{ label: 'Receita por reunião', data: porReuniao.map((v) => v.porReuniao || 0), backgroundColor: porReuniao.map((v) => Aethos.corVendedor(v.nome, nomes.indexOf(v.nome))), borderRadius: 6, borderSkipped: false, maxBarThickness: 26 }],
      },
      options: {
        indexAxis: 'y',
        layout: { padding: { right: 80 } },
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (ctx) => { const v = porReuniao[ctx.dataIndex]; return ` ${moeda(v.porReuniao)} = ${moeda(v.implantacao)} ÷ ${num(v.realizadas)} reuniões realizadas`; } } },
          datalabels: rotulo({ anchor: 'end', align: 'end', offset: 6, formatter: (v) => moeda(v) }),
        },
        scales: { x: { ...eixoValores, ticks: { maxRotation: 0, autoSkipPadding: 14, callback: (v) => moedaCurta(v) } }, y: eixoCategorias },
      },
    });

    // ---- 4. Média vendida por mês (implantação e mensalidade) ----
    new Chart(document.getElementById('chartMediaMes'), {
      type: 'bar',
      plugins: PLUGINS,
      data: {
        labels: vendedores.map((v) => v.nome),
        datasets: [
          { label: 'Implantação por mês', data: vendedores.map((v) => v.implMes), backgroundColor: CORES.primaria, yAxisID: 'y', borderRadius: 5, borderSkipped: false, maxBarThickness: 34 },
          { label: 'Mensalidade por mês', data: vendedores.map((v) => v.mensMes), backgroundColor: CORES.verde, yAxisID: 'y', borderRadius: 5, borderSkipped: false, maxBarThickness: 34 },
        ],
      },
      options: {
        plugins: {
          legend: { position: 'bottom' },
          tooltip: { callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${moeda(ctx.parsed.y)}` } },
          datalabels: rotulo({ anchor: 'end', align: 'top', offset: 2, font: { family: "'DM Mono', monospace", weight: '500', size: 10 }, display: (ctx) => ctx.dataset.data[ctx.dataIndex] > 0, formatter: (v) => mil(v) }),
        },
        scales: {
          x: eixoCategorias,
          y: { ...eixoValores, grace: '15%', ticks: { callback: (v) => moedaCurta(v) } },
        },
      },
    });
    const subMedia = document.getElementById('sub-media-mes');
    if (subMedia) subMedia.textContent = `Média dos ${descFechados}, contando só os meses em que cada vendedor estava no time`;

    // ---- 5. Tabela: receita média por contrato e eficiência ----
    const colunas = [
      { titulo: 'Contratos', valor: (v) => v.contratos, texto: (v) => num(v.contratos) },
      { titulo: 'Conversão', valor: (v) => v.conversao, texto: (v) => taxa(v.contratos, v.realizadas, 1), dica: 'contratos ÷ reuniões realizadas' },
      { titulo: 'Implantação média', valor: (v) => v.ticketImpl, texto: (v) => moeda(v.ticketImpl), dica: 'implantação vendida ÷ contratos' },
      { titulo: 'Mensalidade média', valor: (v) => v.ticketMens, texto: (v) => moeda(v.ticketMens), dica: 'mensalidade vendida ÷ contratos' },
      { titulo: 'Implantação por mês', valor: (v) => v.implMes, texto: (v) => moeda(v.implMes), dica: `média dos ${descFechados}` },
      { titulo: 'Receita por reunião', valor: (v) => v.porReuniao, texto: (v) => moeda(v.porReuniao), dica: 'implantação ÷ reuniões realizadas' },
    ];
    const melhor = colunas.map((col) => Math.max(...vendedores.map((v) => col.valor(v) || 0)));
    const timeLinha = { ...time, implMes: divisao(soma(fechados.map((i) => timePorMes[i].implantacao)), fechados.length) };
    document.getElementById('tabela-comercial').innerHTML = `
      <table class="tabela">
        <thead><tr><th>Vendedor</th>${colunas.map((col) => `<th${col.dica ? ` title="${escapeHtml(col.dica)}"` : ''}>${escapeHtml(col.titulo)}</th>`).join('')}</tr></thead>
        <tbody>
          ${vendedores.map((v, i) => `<tr>
            <td class="tabela__nome"><span class="legend__swatch" style="background:${Aethos.corVendedor(v.nome, i)}"></span>${escapeHtml(v.nome)}</td>
            ${colunas.map((col, j) => {
              const x = col.valor(v) || 0;
              return `<td class="${x > 0 && x === melhor[j] ? 'is-melhor' : ''}">${escapeHtml(col.texto(v))}</td>`;
            }).join('')}
          </tr>`).join('')}
        </tbody>
        <tfoot><tr><td class="tabela__nome">Time</td>${colunas.map((col) => `<td>${escapeHtml(col.texto(timeLinha))}</td>`).join('')}</tr></tfoot>
      </table>`;
  }

  // ---------------------------------------------------------
  const mensal = Aethos.lerDados('dados-mensal');
  const anual = Aethos.lerDados('dados-anual');
  Aethos.aoCarregar(() => {
    if (mensal && document.getElementById('secao-comercial')) paginaMensal(mensal);
    if (anual && document.getElementById('secao-comercial')) paginaAnual(anual);
  });
})();
