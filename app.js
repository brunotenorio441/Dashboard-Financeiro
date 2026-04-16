// ============================================================
// FINANÇA — Dashboard Financeiro
// app.js — Lógica completa do aplicativo
// ============================================================

// ------------------------------------------------------------
// 1. ESTADO DA APLICAÇÃO
//    Aqui ficam os dados que o app usa em memória.
//    Sempre que algo muda, chamamos salvar() e renderizar().
// ------------------------------------------------------------
const STORAGE_KEY = 'financa_transacoes';

let estado = {
  transacoes: [],      // array de objetos { id, desc, valor, tipo, categoria, data, nota }
  tipoForm: 'receita', // qual botão está ativo no formulário
  filtroTipo: 'todos', // filtro aplicado na view de transações
  filtroCat: 'todos',  // filtro de categoria
};

// Ícones por categoria (emoji simples e legível)
const ICONES = {
  salario: '💼',
  freelance: '💻',
  investimento: '📈',
  moradia: '🏠',
  alimentacao: '🛒',
  transporte: '🚗',
  saude: '🏥',
  lazer: '🎉',
  educacao: '📚',
  outros: '📌',
};

// ------------------------------------------------------------
// 2. PERSISTÊNCIA — localStorage
//    Duas funções simples: carregar e salvar.
// ------------------------------------------------------------
function carregar() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      estado.transacoes = JSON.parse(raw);
    } else {
      // Dados de exemplo para primeira vez
      estado.transacoes = dadosExemplo();
      salvar();
    }
  } catch (e) {
    console.error('Erro ao carregar dados:', e);
    estado.transacoes = [];
  }
}

function salvar() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(estado.transacoes));
  } catch (e) {
    console.error('Erro ao salvar dados:', e);
  }
}

// Dados de exemplo para quando o app abre pela primeira vez
function dadosExemplo() {
  const hoje = new Date();
  const fmt = (d) => d.toISOString().split('T')[0];
  const diasAtras = (n) => {
    const d = new Date(hoje);
    d.setDate(d.getDate() - n);
    return fmt(d);
  };

  return [
    { id: 1, desc: 'Salário', valor: 4500, tipo: 'receita', categoria: 'salario', data: diasAtras(20), nota: '' },
    { id: 2, desc: 'Freelance — site', valor: 1200, tipo: 'receita', categoria: 'freelance', data: diasAtras(15), nota: 'Projeto concluído' },
    { id: 3, desc: 'Aluguel', valor: 1400, tipo: 'despesa', categoria: 'moradia', data: diasAtras(18), nota: '' },
    { id: 4, desc: 'Mercado', valor: 380, tipo: 'despesa', categoria: 'alimentacao', data: diasAtras(10), nota: '' },
    { id: 5, desc: 'Uber / Gasolina', valor: 210, tipo: 'despesa', categoria: 'transporte', data: diasAtras(8), nota: '' },
    { id: 6, desc: 'Curso de JavaScript', valor: 150, tipo: 'despesa', categoria: 'educacao', data: diasAtras(5), nota: 'Udemy' },
    { id: 7, desc: 'Restaurante', valor: 95, tipo: 'despesa', categoria: 'lazer', data: diasAtras(3), nota: '' },
    { id: 8, desc: 'Dividendos', valor: 320, tipo: 'receita', categoria: 'investimento', data: diasAtras(2), nota: '' },
  ];
}

// ------------------------------------------------------------
// 3. CÁLCULOS
//    Funções puras que recebem dados e retornam números.
// ------------------------------------------------------------

// Soma todas as receitas
function totalReceitas(transacoes) {
  return transacoes
    .filter(t => t.tipo === 'receita')
    .reduce((acc, t) => acc + t.valor, 0);
}

// Soma todas as despesas
function totalDespesas(transacoes) {
  return transacoes
    .filter(t => t.tipo === 'despesa')
    .reduce((acc, t) => acc + t.valor, 0);
}

// Saldo = receitas - despesas
function calcularSaldo(transacoes) {
  return totalReceitas(transacoes) - totalDespesas(transacoes);
}

// Agrupa despesas por categoria e retorna ordenado pelo maior valor
function despesasPorCategoria(transacoes) {
  const grupos = {};
  transacoes
    .filter(t => t.tipo === 'despesa')
    .forEach(t => {
      grupos[t.categoria] = (grupos[t.categoria] || 0) + t.valor;
    });
  return Object.entries(grupos)
    .map(([cat, valor]) => ({ cat, valor }))
    .sort((a, b) => b.valor - a.valor);
}

// Retorna receitas e despesas dos últimos N meses
function dadosPorMes(transacoes, meses = 5) {
  const resultado = [];
  const hoje = new Date();

  for (let i = meses - 1; i >= 0; i--) {
    const ref = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    const mes = ref.getMonth();
    const ano = ref.getFullYear();

    const doMes = transacoes.filter(t => {
      const d = new Date(t.data + 'T12:00:00'); // evita fuso horário
      return d.getMonth() === mes && d.getFullYear() === ano;
    });

    resultado.push({
      label: ref.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
      receitas: totalReceitas(doMes),
      despesas: totalDespesas(doMes),
    });
  }

  return resultado;
}

// ------------------------------------------------------------
// 4. FORMATAÇÃO
//    Funções que convertem dados em strings legíveis.
// ------------------------------------------------------------

// Formata número como moeda brasileira: R$ 1.234,56
function formatarMoeda(valor) {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
  });
}

// Formata data ISO (2025-04-15) para dd/mm/aaaa
function formatarData(dataISO) {
  const d = new Date(dataISO + 'T12:00:00');
  return d.toLocaleDateString('pt-BR');
}

// Retorna nome bonito da categoria
function nomeCat(cat) {
  const nomes = {
    salario: 'Salário', freelance: 'Freelance', investimento: 'Investimento',
    moradia: 'Moradia', alimentacao: 'Alimentação', transporte: 'Transporte',
    saude: 'Saúde', lazer: 'Lazer', educacao: 'Educação', outros: 'Outros',
  };
  return nomes[cat] || cat;
}

// ------------------------------------------------------------
// 5. RENDERIZAÇÃO — Cards
//    Atualiza os três cartões de resumo no topo.
// ------------------------------------------------------------
function renderizarCards() {
  const saldo = calcularSaldo(estado.transacoes);
  const receitas = totalReceitas(estado.transacoes);
  const despesas = totalDespesas(estado.transacoes);

  document.getElementById('card-saldo').textContent = formatarMoeda(saldo);
  document.getElementById('card-receitas').textContent = formatarMoeda(receitas);
  document.getElementById('card-despesas').textContent = formatarMoeda(despesas);

  // Tendência do saldo
  const trend = document.getElementById('card-saldo-trend');
  if (saldo > 0) {
    trend.textContent = '↑ saldo positivo';
    trend.style.color = 'var(--green)';
  } else if (saldo < 0) {
    trend.textContent = '↓ saldo negativo';
    trend.style.color = 'var(--red)';
  } else {
    trend.textContent = '— zerado';
    trend.style.color = 'var(--text-dim)';
  }
}

// ------------------------------------------------------------
// 6. RENDERIZAÇÃO — Gráfico de barras (Canvas API)
//    Desenhamos manualmente com canvas 2D, sem bibliotecas.
// ------------------------------------------------------------
function renderizarGrafico() {
  const canvas = document.getElementById('chart-canvas');
  const ctx = canvas.getContext('2d');
  const dados = dadosPorMes(estado.transacoes, 5);

  // Ajusta resolução para telas de alta densidade (Retina)
  const container = document.querySelector('.chart-area');
  const W = container.clientWidth;
  const H = 180;
  const dpr = window.devicePixelRatio || 1;

  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.scale(dpr, dpr);

  // Limpa o canvas antes de redesenhar
  ctx.clearRect(0, 0, W, H);

  const maxVal = Math.max(...dados.map(d => Math.max(d.receitas, d.despesas)), 1);
  const padding = { top: 16, bottom: 32, left: 8, right: 8 };
  const areaH = H - padding.top - padding.bottom;
  const groupW = (W - padding.left - padding.right) / dados.length;
  const barW = Math.min(14, groupW * 0.3);
  const gap = 4;

  dados.forEach((d, i) => {
    const x = padding.left + i * groupW + groupW / 2;

    // Barra de receitas (verde)
    const hReceita = (d.receitas / maxVal) * areaH;
    const yReceita = padding.top + areaH - hReceita;

    ctx.fillStyle = '#a8e063';
    ctx.globalAlpha = 0.85;
    arredondadoTopo(ctx, x - barW - gap / 2, yReceita, barW, hReceita, 3);
    ctx.fill();

    // Barra de despesas (vermelho)
    const hDespesa = (d.despesas / maxVal) * areaH;
    const yDespesa = padding.top + areaH - hDespesa;

    ctx.fillStyle = '#e06363';
    ctx.globalAlpha = 0.85;
    arredondadoTopo(ctx, x + gap / 2, yDespesa, barW, hDespesa, 3);
    ctx.fill();

    ctx.globalAlpha = 1;

    // Label do mês
    ctx.fillStyle = '#555552';
    ctx.font = '11px Syne, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(d.label, x, H - 8);
  });
}

// Desenha retângulo com cantos arredondados apenas no topo
function arredondadoTopo(ctx, x, y, w, h, r) {
  if (h < r) r = h;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// ------------------------------------------------------------
// 7. RENDERIZAÇÃO — Breakdown por categoria
// ------------------------------------------------------------
function renderizarBreakdown() {
  const lista = document.getElementById('breakdown-list');
  const cats = despesasPorCategoria(estado.transacoes);

  if (cats.length === 0) {
    lista.innerHTML = '<div class="empty-state">Nenhuma despesa ainda.</div>';
    return;
  }

  const maxCat = cats[0].valor; // o maior valor (para calcular percentuais)

  lista.innerHTML = cats.slice(0, 5).map(({ cat, valor }) => {
    const pct = Math.round((valor / maxCat) * 100);
    return `
      <div class="breakdown-item">
        <div class="breakdown-top">
          <span class="breakdown-cat">${ICONES[cat] || '📌'} ${nomeCat(cat)}</span>
          <span class="breakdown-val">${formatarMoeda(valor)}</span>
        </div>
        <div class="breakdown-bar-track">
          <div class="breakdown-bar-fill" style="width: ${pct}%"></div>
        </div>
      </div>
    `;
  }).join('');
}

// ------------------------------------------------------------
// 8. RENDERIZAÇÃO — Lista de transações
// ------------------------------------------------------------
function criarItemTransacao(t) {
  const div = document.createElement('div');
  div.className = 'tx-item';
  div.dataset.id = t.id;

  div.innerHTML = `
    <div class="tx-icon ${t.tipo}">${ICONES[t.categoria] || '📌'}</div>
    <div class="tx-info">
      <div class="tx-desc">${t.desc}</div>
      <div class="tx-meta">
        ${formatarData(t.data)}
        <span class="tx-cat-badge">${nomeCat(t.categoria)}</span>
        ${t.nota ? `<span class="tx-cat-badge">${t.nota}</span>` : ''}
      </div>
    </div>
    <div class="tx-amount ${t.tipo}">
      ${t.tipo === 'receita' ? '+' : '-'} ${formatarMoeda(t.valor)}
    </div>
    <button class="tx-del" title="Remover transação">✕</button>
  `;

  // Evento de remoção
  div.querySelector('.tx-del').addEventListener('click', () => {
    removerTransacao(t.id);
  });

  return div;
}

function renderizarTransacoesRecentes() {
  const container = document.getElementById('tx-recentes');
  const recentes = [...estado.transacoes]
    .sort((a, b) => new Date(b.data) - new Date(a.data))
    .slice(0, 5);

  container.innerHTML = '';

  if (recentes.length === 0) {
    container.innerHTML = '<div class="empty-state">Nenhuma transação ainda. <a href="#" data-view="nova">Adicione uma!</a></div>';
    vincularLinksView(container);
    return;
  }

  recentes.forEach(t => container.appendChild(criarItemTransacao(t)));
}

function renderizarTodasTransacoes() {
  const container = document.getElementById('tx-todas');
  const tipo = estado.filtroTipo;
  const cat = estado.filtroCat;

  let lista = [...estado.transacoes]
    .sort((a, b) => new Date(b.data) - new Date(a.data));

  if (tipo !== 'todos') lista = lista.filter(t => t.tipo === tipo);
  if (cat !== 'todos') lista = lista.filter(t => t.categoria === cat);

  container.innerHTML = '';

  if (lista.length === 0) {
    container.innerHTML = '<div class="empty-state">Nenhuma transação encontrada para os filtros selecionados.</div>';
    return;
  }

  lista.forEach(t => container.appendChild(criarItemTransacao(t)));
}

// Atualiza as opções do select de categoria com base nas transações existentes
function atualizarFiltroCategoria() {
  const select = document.getElementById('filtro-cat');
  const cats = [...new Set(estado.transacoes.map(t => t.categoria))];

  select.innerHTML = '<option value="todos">Categorias</option>';
  cats.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = nomeCat(cat);
    if (cat === estado.filtroCat) opt.selected = true;
    select.appendChild(opt);
  });
}

// ------------------------------------------------------------
// 9. RENDERIZAÇÃO COMPLETA
//    Chame esta função sempre que os dados mudarem.
// ------------------------------------------------------------
function renderizarTudo() {
  renderizarCards();
  renderizarGrafico();
  renderizarBreakdown();
  renderizarTransacoesRecentes();
  renderizarTodasTransacoes();
  atualizarFiltroCategoria();
}

// ------------------------------------------------------------
// 10. AÇÕES — Adicionar e Remover transações
// ------------------------------------------------------------
function adicionarTransacao() {
  const desc = document.getElementById('input-desc').value.trim();
  const valorRaw = document.getElementById('input-valor').value;
  const valor = parseFloat(valorRaw);
  const cat = document.getElementById('input-cat').value;
  const data = document.getElementById('input-data').value;
  const nota = document.getElementById('input-nota').value.trim();
  const tipo = estado.tipoForm;

  // Validação
  if (!desc) return mostrarFeedback('Informe uma descrição.', 'erro');
  if (!valorRaw || isNaN(valor) || valor <= 0) return mostrarFeedback('Informe um valor válido.', 'erro');
  if (!data) return mostrarFeedback('Informe a data.', 'erro');

  const novaTransacao = {
    id: Date.now(),
    desc,
    valor,
    tipo,
    categoria: cat,
    data,
    nota,
  };

  estado.transacoes.push(novaTransacao);
  salvar();
  renderizarTudo();

  // Limpa o formulário
  document.getElementById('input-desc').value = '';
  document.getElementById('input-valor').value = '';
  document.getElementById('input-nota').value = '';

  mostrarFeedback('✓ Transação salva com sucesso!', 'sucesso');
  mostrarToast('Transação adicionada! 🎉', 'success');
}

function removerTransacao(id) {
  estado.transacoes = estado.transacoes.filter(t => t.id !== id);
  salvar();
  renderizarTudo();
  mostrarToast('Transação removida.', '');
}

// ------------------------------------------------------------
// 11. FEEDBACK E TOAST
// ------------------------------------------------------------
function mostrarFeedback(msg, tipo) {
  const el = document.getElementById('form-feedback');
  el.textContent = msg;
  el.className = 'form-feedback visible';
  el.style.color = tipo === 'erro' ? 'var(--red)' : 'var(--green)';
  setTimeout(() => { el.className = 'form-feedback'; }, 3000);
}

let toastTimer = null;
function mostrarToast(msg, tipo) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast ${tipo} show`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.className = 'toast'; }, 2800);
}

// ------------------------------------------------------------
// 12. NAVEGAÇÃO — troca de views
// ------------------------------------------------------------
function navegarPara(view) {
  // Remove active de todas as views
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  // Remove active de todos os itens do nav
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  // Ativa a view correta
  const viewEl = document.getElementById('view-' + view);
  if (viewEl) viewEl.classList.add('active');

  // Ativa o item do nav correspondente
  const navEl = document.querySelector(`.nav-item[data-view="${view}"]`);
  if (navEl) navEl.classList.add('active');

  // Ações específicas por view
  if (view === 'dashboard') {
    renderizarGrafico(); // redesenha o canvas com tamanho correto
  }
}

// Vincula todos os links com data-view a um elemento container
function vincularLinksView(container) {
  container.querySelectorAll('[data-view]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      navegarPara(el.dataset.view);
    });
  });
}

// ------------------------------------------------------------
// 13. INICIALIZAÇÃO — conecta todos os eventos quando o DOM carrega
// ------------------------------------------------------------
function inicializar() {
  // Carrega dados do localStorage
  carregar();

  // Data de hoje no campo do formulário
  const hoje = new Date().toISOString().split('T')[0];
  document.getElementById('input-data').value = hoje;

  // Data no header
  const headerDate = document.getElementById('header-date');
  const agora = new Date();
  headerDate.innerHTML = `
    ${agora.toLocaleDateString('pt-BR', { weekday: 'long' })}<br>
    ${agora.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
  `;

  // Navegação via sidebar
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      navegarPara(item.dataset.view);
    });
  });

  // Links com data-view dentro de toda a app
  vincularLinksView(document);

  // Botão salvar transação
  document.getElementById('btn-salvar').addEventListener('click', adicionarTransacao);

  // Também salva com Enter no formulário
  ['input-desc', 'input-valor', 'input-nota'].forEach(id => {
    document.getElementById(id).addEventListener('keydown', (e) => {
      if (e.key === 'Enter') adicionarTransacao();
    });
  });

  // Toggle receita / despesa no formulário
  document.getElementById('btn-receita').addEventListener('click', () => {
    estado.tipoForm = 'receita';
    document.getElementById('btn-receita').classList.add('active');
    document.getElementById('btn-despesa').classList.remove('active');
  });

  document.getElementById('btn-despesa').addEventListener('click', () => {
    estado.tipoForm = 'despesa';
    document.getElementById('btn-despesa').classList.add('active');
    document.getElementById('btn-receita').classList.remove('active');
  });

  // Filtros na view de transações
  document.getElementById('filtro-tipo').addEventListener('change', (e) => {
    estado.filtroTipo = e.target.value;
    renderizarTodasTransacoes();
  });

  document.getElementById('filtro-cat').addEventListener('change', (e) => {
    estado.filtroCat = e.target.value;
    renderizarTodasTransacoes();
  });

  // Limpar todos os dados
  document.getElementById('btn-limpar').addEventListener('click', () => {
    if (confirm('Tem certeza? Todos os dados serão apagados.')) {
      estado.transacoes = [];
      salvar();
      renderizarTudo();
      mostrarToast('Dados removidos.', 'error');
    }
  });

  // Redesenha o gráfico se a janela mudar de tamanho
  window.addEventListener('resize', () => {
    renderizarGrafico();
  });

  // Renderiza tudo pela primeira vez
  renderizarTudo();
}

// Aguarda o DOM estar pronto e então inicializa
document.addEventListener('DOMContentLoaded', inicializar);