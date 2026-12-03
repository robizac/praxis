const screens = {
  home: document.getElementById('screen-home'),
  history: document.getElementById('screen-history'),
  entries: document.getElementById('screen-entries'),
  review: document.getElementById('screen-review'),
  account: document.getElementById('screen-account'),
  admin: document.getElementById('screen-admin')
};

const state = {
  history: [],
  pendingCount: 0,
  plans: [],
  subscription: null
};

const ui = {
  navLinks: Array.from(document.querySelectorAll('[data-nav]')),
  generateBtn: document.getElementById('generateBtn'),
  inputLearned: document.getElementById('inputLearned'),
  homeNotice: document.getElementById('homeNotice'),
  resultCards: document.getElementById('resultCards'),
  summaryText: document.getElementById('summaryText'),
  resAcao: document.getElementById('resAcao'),
  resPrazo: document.getElementById('resPrazo'),
  resRegra: document.getElementById('resRegra'),
  filterArea: document.getElementById('filterArea'),
  filterStatus: document.getElementById('filterStatus'),
  filterQuery: document.getElementById('filterQuery'),
  filterSort: document.getElementById('filterSort'),
  exportHistoryCsvBtn: document.getElementById('exportHistoryCsvBtn'),
  exportHistoryMdBtn: document.getElementById('exportHistoryMdBtn'),
  historyList: document.getElementById('historyList'),
  upcomingWindow: document.getElementById('upcomingWindow'),
  upcomingList: document.getElementById('upcomingList'),
  saveReviewBtn: document.getElementById('saveReviewBtn'),
  reviewNotice: document.getElementById('reviewNotice'),
  reviewList: document.getElementById('reviewList'),
  rev1: document.getElementById('rev1'),
  rev2: document.getElementById('rev2'),
  rev3: document.getElementById('rev3'),
  rev4: document.getElementById('rev4'),
  quotaText: document.getElementById('quotaText'),
  planText: document.getElementById('planText'),
  planFeatures: document.getElementById('planFeatures'),
  upgradeActions: document.getElementById('upgradeActions'),
  manageActions: document.getElementById('manageActions'),
  upgradeProBtn: document.getElementById('upgradeProBtn'),
  upgradeAnnualBtn: document.getElementById('upgradeAnnualBtn'),
  portalBtn: document.getElementById('portalBtn'),
  cancelSubscriptionBtn: document.getElementById('cancelSubscriptionBtn'),
  resumeSubscriptionBtn: document.getElementById('resumeSubscriptionBtn'),
  refreshBillingBtn: document.getElementById('refreshBillingBtn'),
  byokProvider: document.getElementById('byokProvider'),
  byokKey: document.getElementById('byokKey'),
  byokModel: document.getElementById('byokModel'),
  byokBaseUrl: document.getElementById('byokBaseUrl'),
  telegramText: document.getElementById('telegramText'),
  telegramCode: document.getElementById('telegramCode'),
  telegramLinkBtn: document.getElementById('telegramLinkBtn'),
  telegramUnlinkBtn: document.getElementById('telegramUnlinkBtn'),
  reminderEnabled: document.getElementById('reminderEnabled'),
  reminderChannel: document.getElementById('reminderChannel'),
  reminderLead: document.getElementById('reminderLead'),
  saveReminderBtn: document.getElementById('saveReminderBtn'),
  exportDataBtn: document.getElementById('exportDataBtn'),
  deleteAccountBtn: document.getElementById('deleteAccountBtn'),
  saveByokBtn: document.getElementById('saveByokBtn'),
  removeByokBtn: document.getElementById('removeByokBtn'),
  accountNotice: document.getElementById('accountNotice'),
  entryContent: document.getElementById('entryContent'),
  saveEntryBtn: document.getElementById('saveEntryBtn'),
  entryNotice: document.getElementById('entryNotice'),
  entryList: document.getElementById('entryList'),
  adminSummary: document.getElementById('adminSummary'),
  adminUsers: document.getElementById('adminUsers'),
  profileName: document.getElementById('profileName'),
  profileTimezone: document.getElementById('profileTimezone'),
  saveProfileBtn: document.getElementById('saveProfileBtn'),
  currentPassword: document.getElementById('currentPassword'),
  newPassword: document.getElementById('newPassword'),
  changePasswordBtn: document.getElementById('changePasswordBtn')
};

const authUi = {
  screen: document.getElementById('screen-auth'),
  shell: document.getElementById('appShell'),
  tabs: document.getElementById('authTabs'),
  loginForm: document.getElementById('authLoginForm'),
  registerForm: document.getElementById('authRegisterForm'),
  forgotForm: document.getElementById('authForgotForm'),
  resetForm: document.getElementById('authResetForm'),
  loginEmail: document.getElementById('loginEmail'),
  loginPassword: document.getElementById('loginPassword'),
  loginNotice: document.getElementById('loginNotice'),
  regName: document.getElementById('regName'),
  regEmail: document.getElementById('regEmail'),
  regPassword: document.getElementById('regPassword'),
  registerNotice: document.getElementById('registerNotice'),
  forgotEmail: document.getElementById('forgotEmail'),
  forgotNotice: document.getElementById('forgotNotice'),
  resetPassword: document.getElementById('resetPassword'),
  resetNotice: document.getElementById('resetNotice'),
  userEmail: document.getElementById('userEmail'),
  logoutBtn: document.getElementById('logoutBtn')
};

let resetToken = '';

function getCookie(name) {
  const prefix = `${name}=`;
  const part = document.cookie.split('; ').find((item) => item.startsWith(prefix));
  return part ? decodeURIComponent(part.slice(prefix.length)) : '';
}

async function ensureCsrf() {
  if (!getCookie('praxis_csrf')) {
    await fetch('/api/auth/csrf', { credentials: 'same-origin' });
  }
}

function escapeHtml(text) {
  return String(text || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function sanitize(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
}

function showNotice(el, message) {
  el.textContent = message;
  el.classList.add('visible');
}

function hideNotice(el) {
  el.textContent = '';
  el.classList.remove('visible');
}

function getRoute() {
  const route = location.hash.replace('#/', '');
  if (
    route === 'history' ||
    route === 'entries' ||
    route === 'review' ||
    route === 'account' ||
    route === 'admin'
  ) {
    return route;
  }
  return 'home';
}

function renderRoute() {
  const route = getRoute();
  Object.entries(screens).forEach(([key, node]) => {
    node.classList.toggle('active', key === route);
  });
  ui.navLinks.forEach((link) => {
    link.classList.toggle('active', link.dataset.nav === route);
  });
}

async function requestJson(url, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = { ...(options.headers || {}) };
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    headers['X-CSRF-Token'] = getCookie('praxis_csrf');
  }

  const res = await fetch(url, { ...options, headers, credentials: 'same-origin' });
  const data = await res.json().catch(() => ({}));

  if (res.status === 401) {
    showAuth('login');
  }

  if (!res.ok) {
    const errorBody = data && data.error && typeof data.error === 'object' ? data.error : {};
    const error = new Error(errorBody.message || data.message || 'Erro de comunicação');
    error.status = res.status;
    error.payload = data;
    error.code = errorBody.code;
    throw error;
  }
  return data;
}

async function downloadHistory(format) {
  try {
    const res = await fetch(`/api/history/export?format=${encodeURIComponent(format)}`, {
      credentials: 'same-origin'
    });
    if (!res.ok) {
      throw new Error('Falha ao exportar.');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = format === 'md' ? 'praxis-historico.md' : 'praxis-historico.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } catch (_error) {
    alert('Não foi possível exportar o histórico agora.');
  }
}

async function loadSummary() {
  try {
    const data = await requestJson('/api/summary');
    const text = `Pendentes: ${data.pendentes} · Feitas esta semana: ${data.feitosSemana} · Streak: ${data.streak} dia(s)`;
    ui.summaryText.textContent = text;
  } catch (_error) {
    ui.summaryText.textContent = 'Não foi possível carregar o resumo.';
  }
}

async function loadUpcoming() {
  if (!ui.upcomingList) return;
  try {
    const data = await requestJson(
      `/api/upcoming?window=${encodeURIComponent(ui.upcomingWindow.value || '24h')}`
    );
    const items = Array.isArray(data.items) ? data.items : [];
    if (!items.length) {
      ui.upcomingList.innerHTML = '<p class="empty">Nenhum prazo próximo.</p>';
      return;
    }
    ui.upcomingList.innerHTML = items
      .map(
        (item) =>
          `<article class="card history-item"><span class="badge">${escapeHtml(item.area)}</span><div>${escapeHtml(item.acao)}</div><div class="meta">Prazo: ${escapeHtml(item.prazo)}</div></article>`
      )
      .join('');
  } catch (_error) {
    ui.upcomingList.innerHTML =
      '<p class="empty">Não foi possível carregar os próximos prazos.</p>';
  }
}

async function loadAdmin() {
  if (!ui.adminSummary) return;
  try {
    const summary = await requestJson('/api/admin/summary');
    ui.adminSummary.textContent = `Usuários: ${summary.users} · Gerações IA: ${summary.aiUsage.generations} · Custo: $${summary.aiUsage.costUsd.toFixed(4)}`;
    const users = await requestJson('/api/admin/users');
    ui.adminUsers.innerHTML =
      (Array.isArray(users) ? users : [])
        .map(
          (u) =>
            `<div class="meta">${escapeHtml(u.email)} — ${escapeHtml(u.role)} — ${escapeHtml(u.plan || 'free')} (${escapeHtml(u.subscription_status || 'none')})</div>`
        )
        .join('') || '<p class="empty">Nenhum usuário.</p>';
  } catch (_error) {
    ui.adminSummary.textContent = 'Acesso negado ou erro ao carregar admin.';
  }
}

async function loadEntries() {
  if (!ui.entryList) return;
  try {
    const items = await requestJson('/api/entries');
    const list = Array.isArray(items) ? items : [];
    if (!list.length) {
      ui.entryList.innerHTML = '<p class="empty">Nenhuma entrada ainda.</p>';
      return;
    }
    ui.entryList.innerHTML = list
      .map(
        (e) =>
          `<article class="card history-item"><div>${escapeHtml(e.content)}</div><div class="meta">Criado em: ${escapeHtml(new Date(e.created_at).toLocaleString('pt-BR'))}</div><button class="button secondary small" data-action="delete-entry" data-id="${e.id}">Excluir</button></article>`
      )
      .join('');
  } catch (_error) {
    ui.entryList.innerHTML = '<p class="empty">Não foi possível carregar as entradas.</p>';
  }
}

function renderHomeGate() {
  const blocked = state.pendingCount >= 2;
  ui.generateBtn.disabled = blocked;
  if (blocked) {
    showNotice(ui.homeNotice, 'Você já tem 2 ações pendentes. Conclua 1 para gerar outra.');
  } else {
    hideNotice(ui.homeNotice);
  }
}

function renderHistory() {
  let items = [...state.history];
  const area = ui.filterArea.value;
  const status = ui.filterStatus.value;
  const query = sanitize(ui.filterQuery.value).toLowerCase();
  const sort = ui.filterSort.value;

  if (area) {
    items = items.filter((item) => item.area === area);
  }

  if (status !== 'all') {
    items = items.filter((item) => item.status === status);
  }

  if (query) {
    items = items.filter((item) => {
      const hay = `${item.texto} ${item.acao} ${item.prazo}`.toLowerCase();
      return hay.includes(query);
    });
  }

  if (sort === 'deadline') {
    items.sort((a, b) => new Date(a.prazo_iso) - new Date(b.prazo_iso));
  } else {
    items.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  if (!items.length) {
    ui.historyList.innerHTML =
      '<p class="empty">Nenhuma ação ainda. Gere sua primeira ação na tela Início.</p>';
    return;
  }

  ui.historyList.innerHTML = items
    .map((item) => {
      const statusLabel = item.status === 'feito' ? 'concluído' : 'pendente';
      const actionLabel = item.status === 'feito' ? 'Reabrir' : 'Concluir';
      const nextStatus = item.status === 'feito' ? 'pendente' : 'feito';
      return `
            <article class="card history-item">
              <span class="badge">${escapeHtml(item.area)}</span>
              <span class="badge">${escapeHtml(statusLabel)}</span>
              <div>${escapeHtml(item.acao)}</div>
              <div class="meta">Prazo: ${escapeHtml(item.prazo)}</div>
              <div class="meta">Criado em: ${escapeHtml(new Date(item.created_at).toLocaleString('pt-BR'))}</div>
              <button class="button secondary" data-action="toggle-status" data-id="${item.id}" data-status="${nextStatus}">${actionLabel}</button>
              <button class="button secondary small" data-action="edit" data-id="${item.id}">Editar</button>
              <button class="button secondary small" data-action="delete" data-id="${item.id}">Excluir</button>
            </article>
          `;
    })
    .join('');
}

async function refreshHistoryAndMeta() {
  const [history, meta] = await Promise.all([
    requestJson('/api/history?pageSize=100'),
    requestJson('/api/meta')
  ]);
  state.history = Array.isArray(history) ? history : history.items || [];
  state.pendingCount = Number(meta?.pendentes || 0);
  renderHomeGate();
  renderHistory();
  loadSummary();
  loadUpcoming();
}

async function generateAction() {
  const input = sanitize(ui.inputLearned.value);

  if (!input) {
    showNotice(ui.homeNotice, 'Escreva o que você quer aprender para gerar um passo a passo.');
    return;
  }

  ui.generateBtn.disabled = true;
  ui.generateBtn.classList.add('loading');

  try {
    const data = await requestJson('/api/praxis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input })
    });

    hideNotice(ui.homeNotice);
    const tasks = Array.isArray(data.tasks) ? data.tasks : data.acao ? [data] : [];
    if (tasks.length) {
      ui.resAcao.textContent = tasks.map((t, i) => `${i + 1}. ${t.acao}`).join('\n');
      ui.resPrazo.textContent = tasks.map((t) => t.prazo).join(', ');
      ui.resRegra.textContent = tasks.map((t) => t.regra_minima || t.regraMinima).join(' | ');
      ui.resultCards.hidden = false;
    }

    const notes = [];
    if (data.warning) {
      notes.push(data.warning);
    }
    if (tasks.length > 1) {
      notes.push(`${tasks.length} tarefas criadas.`);
    }
    if (data.defaultReminder) {
      const when = new Date(data.defaultReminder.remind_at_iso).toLocaleString('pt-BR');
      notes.push(`Lembrete agendado para ${when}.`);
    }
    if (notes.length) {
      showNotice(ui.homeNotice, notes.join(' '));
    }

    ui.inputLearned.value = '';
    await refreshHistoryAndMeta();
  } catch (error) {
    if (error.status === 409 && error.code === 'limite_pendentes') {
      showNotice(ui.homeNotice, error.message);
      await refreshHistoryAndMeta();
      return;
    }

    if (error.status === 402) {
      showNotice(ui.homeNotice, `${error.message} Configure sua chave em "Conta" ou faça upgrade.`);
      return;
    }

    if (String(error.message || '').includes('formato inválido')) {
      showNotice(ui.homeNotice, 'Não entendi a resposta da IA — gere novamente.');
      return;
    }

    showNotice(ui.homeNotice, 'Não foi possível gerar a ação agora. Tente novamente.');
  } finally {
    ui.generateBtn.classList.remove('loading');
    renderHomeGate();
  }
}

async function editItem(id) {
  const item = state.history.find((h) => String(h.id) === String(id));
  if (!item) return;
  const areas = [
    'Espiritualidade',
    'Identidade',
    'Energia & Ritmo',
    'Trabalho & Provisão',
    'Relacionamento'
  ];
  const area = window.prompt(`Nova área (${areas.join(', ')})`, item.area);
  if (area === null) return;
  const tagsInput = window.prompt('Tags (separadas por vírgula)', (item.tags || []).join(', '));
  if (tagsInput === null) return;
  const tags = tagsInput
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 10);
  try {
    await requestJson(`/api/history/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ area: area.trim() || item.area, tags })
    });
    await refreshHistoryAndMeta();
  } catch (_error) {
    alert('Não foi possível editar esta ação.');
  }
}

async function deleteItem(id) {
  if (!window.confirm('Excluir esta ação?')) return;
  try {
    await requestJson(`/api/history/${id}`, { method: 'DELETE' });
    await refreshHistoryAndMeta();
  } catch (_error) {
    alert('Não foi possível excluir esta ação.');
  }
}

async function saveEntry() {
  const content = sanitize(ui.entryContent.value);
  if (!content) {
    showNotice(ui.entryNotice, 'Escreva uma entrada antes de salvar.');
    return;
  }
  try {
    await requestJson('/api/entries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content })
    });
    ui.entryContent.value = '';
    hideNotice(ui.entryNotice);
    await loadEntries();
  } catch (error) {
    showNotice(ui.entryNotice, error.message || 'Não foi possível salvar a entrada.');
  }
}

async function deleteEntry(id) {
  if (!window.confirm('Excluir esta entrada?')) return;
  try {
    await requestJson(`/api/entries/${id}`, { method: 'DELETE' });
    await loadEntries();
  } catch (_error) {
    alert('Não foi possível excluir a entrada.');
  }
}

async function toggleStatus(id, status, button) {
  button.disabled = true;
  button.classList.add('loading');
  try {
    await requestJson(`/api/history/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    await refreshHistoryAndMeta();
  } catch (_error) {
    alert('Não foi possível atualizar este item agora.');
  } finally {
    button.classList.remove('loading');
  }
}

function renderReviews(items) {
  const limited = (Array.isArray(items) ? items : []).slice(0, 10);
  if (!limited.length) {
    ui.reviewList.innerHTML = '<p class="empty">Nenhuma revisão registrada ainda.</p>';
    return;
  }

  ui.reviewList.innerHTML = limited
    .map(
      (item) => `
          <details>
            <summary>${escapeHtml(new Date(item.created_at).toLocaleString('pt-BR'))}</summary>
            <p><strong>1) O que executei?</strong><br>${escapeHtml(item.respostas?.executei)}</p>
            <p><strong>2) O que trouxe paz?</strong><br>${escapeHtml(item.respostas?.trouxe_paz)}</p>
            <p><strong>3) O que gerou peso?</strong><br>${escapeHtml(item.respostas?.gerou_peso)}</p>
            <p><strong>4) O que deve sair?</strong><br>${escapeHtml(item.respostas?.deve_sair)}</p>
          </details>
        `
    )
    .join('');
}

async function loadReviews() {
  try {
    const items = await requestJson('/api/weekly-reviews');
    renderReviews(items);
  } catch (_error) {
    ui.reviewList.innerHTML = '<p class="empty">Erro ao carregar revisões.</p>';
  }
}

async function saveReview() {
  const respostas = {
    executei: sanitize(ui.rev1.value),
    trouxe_paz: sanitize(ui.rev2.value),
    gerou_peso: sanitize(ui.rev3.value),
    deve_sair: sanitize(ui.rev4.value)
  };

  if (
    !respostas.executei ||
    !respostas.trouxe_paz ||
    !respostas.gerou_peso ||
    !respostas.deve_sair
  ) {
    showNotice(ui.reviewNotice, 'Preencha as 4 respostas antes de salvar.');
    return;
  }

  ui.saveReviewBtn.disabled = true;
  ui.saveReviewBtn.classList.add('loading');

  try {
    await requestJson('/api/weekly-reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ respostas })
    });
    hideNotice(ui.reviewNotice);
    ui.rev1.value = '';
    ui.rev2.value = '';
    ui.rev3.value = '';
    ui.rev4.value = '';
    await loadReviews();
  } catch (_error) {
    showNotice(ui.reviewNotice, 'Não foi possível salvar a revisão agora.');
  } finally {
    ui.saveReviewBtn.classList.remove('loading');
    ui.saveReviewBtn.disabled = false;
  }
}

function formatDate(iso) {
  if (!iso) {
    return '';
  }
  try {
    return new Date(iso).toLocaleDateString('pt-BR');
  } catch (_error) {
    return '';
  }
}

function renderPlan() {
  const sub = state.subscription;
  if (!sub) {
    ui.planText.textContent = 'Plano Free';
    if (ui.planFeatures) ui.planFeatures.textContent = '';
    return;
  }

  const plan = sub.plan || { id: 'free', name: 'Free' };
  let text = `Plano ${plan.name || 'Free'}`;
  if (sub.status === 'trialing' && sub.trialEnd) {
    text += ` • teste grátis até ${formatDate(sub.trialEnd)}`;
  } else if (sub.status && sub.status !== 'none') {
    text += ` • status: ${sub.status}`;
  }
  if (sub.currentPeriodEnd) {
    text += ` • até ${formatDate(sub.currentPeriodEnd)}`;
  }
  if (sub.cancelAtPeriodEnd) {
    text += ' • cancelamento agendado';
  }
  ui.planText.textContent = text;

  if (ui.planFeatures) {
    const features = [];
    if (plan.aiGenerationsPerMonth) {
      features.push(`${plan.aiGenerationsPerMonth} gerações de IA/mês`);
    }
    if (plan.reminders) {
      features.push(`${plan.reminders} lembretes ativos`);
    }
    if (plan.byok) {
      features.push('BYOK liberado');
    }
    ui.planFeatures.textContent = features.join(' • ');
  }
}

/** Mostra as ações de compra ou de gestão conforme o estado da assinatura. */
function applyBillingActions() {
  const sub = state.subscription;
  const entitled = Boolean(sub && sub.entitled);
  const hasCustomer = Boolean(sub && sub.hasCustomer);
  const liveSubscription = Boolean(
    sub && ['active', 'trialing', 'past_due', 'unpaid', 'incomplete'].includes(sub.status)
  );
  const proPlan = state.plans.find((item) => item.id === 'pro');
  const annualPlan = state.plans.find((item) => item.id === 'pro_annual');

  // Assinatura em andamento (inclusive past_due) é gerenciada, não recomprada.
  if (ui.upgradeActions) {
    ui.upgradeActions.hidden = liveSubscription;
  }
  if (ui.manageActions) {
    ui.manageActions.hidden = !(liveSubscription || hasCustomer);
  }

  if (ui.upgradeProBtn) {
    ui.upgradeProBtn.disabled = !(proPlan && proPlan.purchasable);
    if (proPlan && proPlan.priceBrl) {
      const trial = proPlan.trialDays ? ` · ${proPlan.trialDays} dias grátis` : '';
      ui.upgradeProBtn.textContent = `Assinar Pro (R$${proPlan.priceBrl}/mês${trial})`;
    }
  }
  if (ui.upgradeAnnualBtn) {
    ui.upgradeAnnualBtn.disabled = !(annualPlan && annualPlan.purchasable);
    if (annualPlan && annualPlan.priceBrl) {
      const trial = annualPlan.trialDays ? ` · ${annualPlan.trialDays} dias grátis` : '';
      ui.upgradeAnnualBtn.textContent = `Assinar Pro Anual (R$${annualPlan.priceBrl}/ano${trial})`;
    }
  }

  if (ui.portalBtn) {
    ui.portalBtn.disabled = !hasCustomer;
    ui.portalBtn.hidden = !hasCustomer;
  }
  if (ui.cancelSubscriptionBtn) {
    ui.cancelSubscriptionBtn.hidden = !(entitled && sub && !sub.cancelAtPeriodEnd);
  }
  if (ui.resumeSubscriptionBtn) {
    ui.resumeSubscriptionBtn.hidden = !(entitled && sub && sub.cancelAtPeriodEnd);
  }
}

function priceIdFor(planId) {
  const plan = state.plans.find((item) => item.id === planId);
  return plan ? plan.priceId : null;
}

async function startCheckout(planId) {
  const priceId = priceIdFor(planId);
  if (!priceId) {
    showNotice(ui.accountNotice, 'Pagamentos indisponíveis no momento.');
    return;
  }
  const buttons = [ui.upgradeProBtn, ui.upgradeAnnualBtn].filter(Boolean);
  buttons.forEach((button) => {
    button.disabled = true;
  });
  try {
    const session = await requestJson('/api/billing/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ priceId })
    });
    if (!session.url) {
      throw new Error('Não foi possível iniciar o checkout.');
    }
    window.location.assign(session.url);
  } catch (error) {
    showNotice(ui.accountNotice, error.message || 'Não foi possível iniciar o checkout.');
    applyBillingActions();
  }
}

async function openPortal() {
  try {
    const session = await requestJson('/api/billing/portal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    if (session.url) {
      window.location.href = session.url;
    }
  } catch (error) {
    showNotice(ui.accountNotice, error.message || 'Não foi possível abrir o portal de assinatura.');
  }
}

async function updateSubscription(path, successMessage) {
  try {
    const status = await requestJson(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    if (status && status.plan) {
      state.subscription = status;
      renderPlan();
      applyBillingActions();
    }
    showNotice(ui.accountNotice, successMessage);
  } catch (error) {
    showNotice(ui.accountNotice, error.message || 'Não foi possível atualizar a assinatura.');
  }
}

async function cancelSubscription() {
  const confirmed = window.confirm(
    'Cancelar sua assinatura? O acesso Pro continua até o fim do período já pago.'
  );
  if (!confirmed) {
    return;
  }
  await updateSubscription(
    '/api/billing/cancel',
    'Cancelamento agendado. O acesso Pro continua até o fim do período.'
  );
}

async function resumeSubscription() {
  await updateSubscription('/api/billing/resume', 'Assinatura reativada. Bom uso!');
}

async function refreshBilling() {
  await loadAccount();
  showNotice(ui.accountNotice, 'Status da assinatura atualizado.');
}

async function loadTelegram() {
  try {
    const status = await requestJson('/api/telegram');
    if (!status.configured) {
      ui.telegramText.textContent = 'Bot do Telegram não configurado no servidor.';
      ui.telegramLinkBtn.disabled = true;
      ui.telegramUnlinkBtn.disabled = true;
      return;
    }
    ui.telegramText.textContent = status.linked
      ? `Vinculado${status.username ? ` (@${status.username})` : ''}.`
      : 'Não vinculado.';
    ui.telegramLinkBtn.disabled = status.linked;
    ui.telegramUnlinkBtn.disabled = !status.linked;
  } catch (_error) {
    ui.telegramText.textContent = 'Não foi possível carregar o Telegram agora.';
  }
}

async function generateTelegramCode() {
  try {
    const data = await requestJson('/api/telegram/link-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    const bot = data.botUsername ? `@${escapeHtml(data.botUsername)}` : 'o bot';
    ui.telegramCode.innerHTML = `Envie <code>/start ${escapeHtml(data.code)}</code> para ${bot} no Telegram.`;
    showNotice(ui.accountNotice, 'Código gerado. Ele expira em 15 minutos.');
  } catch (error) {
    showNotice(ui.accountNotice, error.message || 'Não foi possível gerar o código.');
  }
}

async function unlinkTelegram() {
  try {
    await requestJson('/api/telegram/link', { method: 'DELETE' });
    ui.telegramCode.textContent = '';
    showNotice(ui.accountNotice, 'Telegram desvinculado.');
    await loadTelegram();
  } catch (error) {
    showNotice(ui.accountNotice, error.message || 'Não foi possível desvincular.');
  }
}

async function loadReminderSettings() {
  try {
    const data = await requestJson('/api/settings');
    const prefs = data.reminderDefault || {};
    ui.reminderEnabled.checked = Boolean(prefs.enabled);
    ui.reminderChannel.value = prefs.channel || 'browser';
    ui.reminderLead.value = prefs.leadMinutes !== undefined ? prefs.leadMinutes : 10;
  } catch (_error) {
    showNotice(ui.accountNotice, 'Não foi possível carregar as preferências de lembrete.');
  }
}

async function saveReminderSettings() {
  try {
    const data = await requestJson('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        enabled: ui.reminderEnabled.checked,
        channel: ui.reminderChannel.value,
        leadMinutes: Number(ui.reminderLead.value)
      })
    });
    const prefs = data.reminderDefault || {};
    ui.reminderEnabled.checked = Boolean(prefs.enabled);
    ui.reminderChannel.value = prefs.channel || 'browser';
    ui.reminderLead.value = prefs.leadMinutes !== undefined ? prefs.leadMinutes : 10;
    showNotice(ui.accountNotice, 'Preferências de lembrete salvas.');
  } catch (error) {
    showNotice(ui.accountNotice, error.message || 'Não foi possível salvar as preferências.');
  }
}

async function loadProfile() {
  try {
    const data = await requestJson('/api/account/profile');
    if (ui.profileName) ui.profileName.value = data.name || '';
    if (ui.profileTimezone) ui.profileTimezone.value = data.timezone || '';
  } catch (_error) {}
}

async function loadAccount() {
  loadProfile();
  try {
    const [usage, cred, subscription, plans] = await Promise.all([
      requestJson('/api/ai/usage'),
      requestJson('/api/ai/credentials'),
      requestJson('/api/billing/subscription').catch(() => null),
      state.plans.length
        ? Promise.resolve(null)
        : requestJson('/api/billing/plans').catch(() => null)
    ]);

    if (plans?.plans) {
      state.plans = plans.plans;
    }
    state.subscription = subscription;
    renderPlan();
    loadTelegram();
    loadReminderSettings();

    const byok = usage.byokActive
      ? `• BYOK ativo (${escapeHtml(usage.provider || '')})`
      : '• modo gerenciado';
    ui.quotaText.innerHTML = `${usage.used}/${usage.limit} gerações no mês • plano ${escapeHtml(usage.planName)} ${byok}`;

    const credential = cred?.credential;
    if (credential) {
      ui.byokProvider.value = credential.provider || '';
      ui.byokModel.value = credential.model || '';
      ui.byokBaseUrl.value = credential.base_url || '';
    }

    applyBillingActions();
  } catch (_error) {
    ui.quotaText.textContent = 'Não foi possível carregar o uso agora.';
    ui.planText.textContent = 'Não foi possível carregar o plano agora.';
  }
}

async function saveByok() {
  const provider = ui.byokProvider.value;
  if (!provider) {
    showNotice(ui.accountNotice, 'Selecione um provider para salvar a chave.');
    return;
  }

  const apiKey = ui.byokKey.value.trim();
  if (provider !== 'ollama' && apiKey.length < 8) {
    showNotice(ui.accountNotice, 'Informe uma chave de API válida.');
    return;
  }

  ui.saveByokBtn.disabled = true;
  ui.saveByokBtn.classList.add('loading');
  try {
    await requestJson('/api/ai/credentials', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider,
        apiKey,
        model: ui.byokModel.value.trim(),
        baseUrl: ui.byokBaseUrl.value.trim()
      })
    });
    ui.byokKey.value = '';
    showNotice(ui.accountNotice, 'Chave salva! As próximas gerações usarão sua chave.');
    await loadAccount();
  } catch (error) {
    showNotice(ui.accountNotice, error.message || 'Não foi possível salvar a chave.');
  } finally {
    ui.saveByokBtn.disabled = false;
    ui.saveByokBtn.classList.remove('loading');
  }
}

async function removeByok() {
  ui.removeByokBtn.disabled = true;
  ui.removeByokBtn.classList.add('loading');
  try {
    await requestJson('/api/ai/credentials', { method: 'DELETE' });
    ui.byokProvider.value = '';
    ui.byokKey.value = '';
    ui.byokModel.value = '';
    ui.byokBaseUrl.value = '';
    showNotice(ui.accountNotice, 'Chave removida. Voltando ao modo gerenciado.');
    await loadAccount();
  } catch (error) {
    showNotice(ui.accountNotice, error.message || 'Não foi possível remover a chave.');
  } finally {
    ui.removeByokBtn.disabled = false;
    ui.removeByokBtn.classList.remove('loading');
  }
}

function showAuth(view = 'login') {
  const brand = document.getElementById('brandLink');
  if (brand) brand.setAttribute('href', '/');
  authUi.shell.hidden = true;
  Object.values(screens).forEach((node) => node.classList.remove('active'));
  authUi.screen.classList.add('active');

  authUi.loginForm.hidden = view !== 'login';
  authUi.registerForm.hidden = view !== 'register';
  authUi.forgotForm.hidden = view !== 'forgot';
  authUi.resetForm.hidden = view !== 'reset';
  authUi.tabs.style.display = view === 'login' || view === 'register' ? 'flex' : 'none';

  authUi.tabs.querySelectorAll('[data-auth-tab]').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.authTab === view);
  });
}

function showApp(user) {
  const brand = document.getElementById('brandLink');
  if (brand) brand.setAttribute('href', '#/home');
  authUi.screen.classList.remove('active');
  authUi.shell.hidden = false;
  authUi.userEmail.textContent = user?.email || '';
  const adminLink = document.querySelector('[data-nav="admin"]');
  if (adminLink) adminLink.hidden = user?.role !== 'admin';
  if (!location.hash) {
    location.hash = '#/home';
  }
  renderRoute();
}

async function refreshData() {
  await refreshHistoryAndMeta();
  await loadReviews();
  await loadAccount();
  await loadAdmin();
  await loadEntries();
}

const THEME_KEY = 'praxis-theme';

function applyTheme(theme) {
  const t = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem(THEME_KEY, t);
  } catch {}
  const toggle = document.getElementById('themeToggle');
  if (toggle) {
    const icon = toggle.querySelector('.theme-toggle-icon');
    const label = toggle.querySelector('.theme-toggle-label');
    if (icon) icon.textContent = t === 'dark' ? '◑' : '◐';
    if (label) label.textContent = t === 'dark' ? 'Escuro' : 'Claro';
  }
}

function getInitialTheme() {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {}
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function toggleTheme() {
  const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

function readHash() {
  return location.hash.replace('#/', '');
}

/**
 * Aba de autenticação inicial a partir da URL.
 * `/cadastro` (ou `?tab=register`) abre "Criar conta"; `/entrar` abre "Entrar".
 * Sem correspondência, devolve null e o app usa o padrão ("Entrar").
 */
function authViewFromUrl() {
  const path = window.location.pathname.replace(/\/+$/, '');
  const tab = String(new URLSearchParams(window.location.search).get('tab') || '').toLowerCase();

  if (tab === 'register' || tab === 'cadastro') {
    return 'register';
  }
  if (tab === 'login' || tab === 'entrar') {
    return 'login';
  }
  if (path.endsWith('/cadastro')) {
    return 'register';
  }
  if (path.endsWith('/entrar')) {
    return 'login';
  }
  return null;
}

/** Plano pedido pela landing (`?plan=pro` / `?plan=pro_annual`). */
function requestedPlan() {
  const plan = String(new URLSearchParams(window.location.search).get('plan') || '').toLowerCase();
  return plan === 'pro' || plan === 'pro_annual' ? plan : null;
}

/**
 * Inicia o checkout do plano pedido pela landing (`?plan=...`) assim que a
 * sessão existe. Limpa a query para o checkout não repetir ao recarregar.
 */
async function maybeStartRequestedCheckout() {
  const plan = requestedPlan();
  if (!plan) {
    return;
  }
  window.history.replaceState({}, '', window.location.pathname + window.location.hash);
  window.location.hash = '#/account';
  await startCheckout(plan);
}

function queryFromHash(hash) {
  const index = hash.indexOf('?');
  return new URLSearchParams(index === -1 ? '' : hash.slice(index + 1));
}

async function handleAuthSubmit(form, noticeEl, action) {
  const button = form.querySelector('button[type="submit"]');
  hideNotice(noticeEl);
  if (button) {
    button.disabled = true;
    button.classList.add('loading');
  }
  try {
    await action();
  } catch (error) {
    showNotice(noticeEl, error.message || 'Não foi possível concluir. Tente novamente.');
  } finally {
    if (button) {
      button.disabled = false;
      button.classList.remove('loading');
    }
  }
}

async function doLogin() {
  const data = await requestJson('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: authUi.loginEmail.value, password: authUi.loginPassword.value })
  });
  authUi.loginPassword.value = '';
  showApp(data.user);
  await refreshData();
  await maybeStartRequestedCheckout();
}

async function doRegister() {
  const data = await requestJson('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: authUi.regName.value,
      email: authUi.regEmail.value,
      password: authUi.regPassword.value,
      acceptedTerms: document.getElementById('regConsent')?.checked === true
    })
  });
  authUi.regPassword.value = '';
  showApp(data.user);
  await refreshData();
  await maybeStartRequestedCheckout();
}

async function doForgot() {
  const data = await requestJson('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: authUi.forgotEmail.value })
  });
  let message = 'Se o e-mail estiver cadastrado, enviaremos um link de redefinição.';
  if (data.devToken) {
    message += ` (dev) token: ${data.devToken}`;
  }
  showNotice(authUi.forgotNotice, message);
}

async function doReset() {
  if (!resetToken) {
    showNotice(authUi.resetNotice, 'Link inválido ou expirado. Solicite um novo.');
    return;
  }
  await requestJson('/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: resetToken, password: authUi.resetPassword.value })
  });
  authUi.resetPassword.value = '';
  showNotice(authUi.resetNotice, 'Senha redefinida! Você já pode entrar.');
  setTimeout(() => showAuth('login'), 1200);
}

async function handleVerifyEmail(hash) {
  const token = queryFromHash(hash).get('token');
  let message = 'Não foi possível confirmar o e-mail.';
  try {
    await requestJson('/api/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token })
    });
    message = 'E-mail confirmado com sucesso! Faça login.';
  } catch (_error) {
    // Mantém a mensagem padrão de falha.
  }
  location.hash = '#/home';
  showAuth('login');
  showNotice(authUi.loginNotice, message);
}

function maybeShowReset(hash) {
  if (hash.startsWith('redefinir-senha')) {
    resetToken = queryFromHash(hash).get('token') || '';
    showAuth('reset');
    return true;
  }
  return false;
}

async function bootstrap() {
  applyTheme(getInitialTheme());
  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
  }
  const sidebarToggle = document.getElementById('sidebarToggle');
  const sidebar = document.querySelector('.sidebar');
  if (sidebarToggle && sidebar) {
    const stored = localStorage.getItem('praxis-sidebar-collapsed');
    if (stored === 'true') sidebar.classList.add('collapsed');
    sidebarToggle.addEventListener('click', () => {
      sidebar.classList.toggle('collapsed');
      localStorage.setItem('praxis-sidebar-collapsed', sidebar.classList.contains('collapsed'));
      sidebarToggle.textContent = sidebar.classList.contains('collapsed') ? '▶' : '◀';
    });
  }
  const hash = readHash();
  await ensureCsrf();

  // Link de confirmação de e-mail (não exige sessão).
  if (hash.startsWith('verificar-email')) {
    await handleVerifyEmail(hash);
    return;
  }

  const meResponse = await fetch('/api/auth/me', { credentials: 'same-origin' });
  if (meResponse.ok) {
    const data = await meResponse.json();
    showApp(data.user);
    await refreshData();
    handleBillingReturn();
    await maybeStartRequestedCheckout();
    return;
  }

  if (maybeShowReset(hash)) {
    return;
  }

  showAuth(authViewFromUrl() || 'login');
}

function handleBillingReturn() {
  const params = new URLSearchParams(window.location.search);
  const checkout = params.get('checkout');
  if (!checkout && !params.get('billing')) {
    return;
  }

  window.history.replaceState({}, '', window.location.pathname + window.location.hash);
  window.location.hash = '#/account';

  if (checkout === 'ok') {
    showNotice(
      ui.accountNotice,
      'Assinatura em processamento. O acesso Pro é liberado assim que o pagamento é confirmado.'
    );
    // Repete a leitura otimista enquanto o webhook sincroniza (pode levar alguns segundos).
    [3000, 8000, 15000].forEach((delay) => {
      setTimeout(() => loadAccount().catch(() => {}), delay);
    });
  } else if (checkout === 'cancel') {
    showNotice(ui.accountNotice, 'Checkout cancelado. Nenhuma cobrança foi feita.');
  }
}

ui.generateBtn.addEventListener('click', generateAction);
ui.filterArea.addEventListener('change', renderHistory);
ui.filterStatus.addEventListener('change', renderHistory);
ui.filterSort.addEventListener('change', renderHistory);
ui.filterQuery.addEventListener('input', renderHistory);
if (ui.upcomingWindow) ui.upcomingWindow.addEventListener('change', loadUpcoming);
ui.exportHistoryCsvBtn.addEventListener('click', () => downloadHistory('csv'));
ui.exportHistoryMdBtn.addEventListener('click', () => downloadHistory('md'));

ui.saveProfileBtn.addEventListener('click', async () => {
  try {
    await requestJson('/api/account/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: ui.profileName.value,
        timezone: ui.profileTimezone.value
      })
    });
    showNotice(ui.accountNotice, 'Perfil atualizado.');
  } catch (error) {
    showNotice(ui.accountNotice, error.message || 'Não foi possível atualizar o perfil.');
  }
});

ui.changePasswordBtn.addEventListener('click', async () => {
  try {
    await requestJson('/api/account/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currentPassword: ui.currentPassword.value,
        newPassword: ui.newPassword.value
      })
    });
    ui.currentPassword.value = '';
    ui.newPassword.value = '';
    showNotice(ui.accountNotice, 'Senha alterada com sucesso.');
  } catch (error) {
    showNotice(ui.accountNotice, error.message || 'Não foi possível trocar a senha.');
  }
});

ui.exportDataBtn.addEventListener('click', async () => {
  try {
    const res = await fetch('/api/account/export', { credentials: 'same-origin' });
    if (!res.ok) throw new Error('fail');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'praxis-dados.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } catch (_error) {
    showNotice(ui.accountNotice, 'Não foi possível exportar os dados agora.');
  }
});

if (ui.entryList)
  ui.entryList.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) return;
    if (target.dataset.action === 'delete-entry') {
      deleteEntry(target.dataset.id);
    }
  });

ui.historyList.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) {
    return;
  }

  if (target.dataset.action === 'toggle-status') {
    toggleStatus(target.dataset.id, target.dataset.status, target);
  }
  if (target.dataset.action === 'edit') {
    editItem(target.dataset.id);
  }
  if (target.dataset.action === 'delete') {
    deleteItem(target.dataset.id);
  }
});

ui.saveReviewBtn.addEventListener('click', saveReview);
if (ui.saveEntryBtn) ui.saveEntryBtn.addEventListener('click', saveEntry);
ui.saveByokBtn.addEventListener('click', saveByok);
ui.removeByokBtn.addEventListener('click', removeByok);
ui.upgradeProBtn.addEventListener('click', () => startCheckout('pro'));
ui.upgradeAnnualBtn.addEventListener('click', () => startCheckout('pro_annual'));
ui.portalBtn.addEventListener('click', openPortal);
if (ui.cancelSubscriptionBtn) {
  ui.cancelSubscriptionBtn.addEventListener('click', cancelSubscription);
}
if (ui.resumeSubscriptionBtn) {
  ui.resumeSubscriptionBtn.addEventListener('click', resumeSubscription);
}
if (ui.refreshBillingBtn) {
  ui.refreshBillingBtn.addEventListener('click', refreshBilling);
}
ui.telegramLinkBtn.addEventListener('click', generateTelegramCode);
ui.telegramUnlinkBtn.addEventListener('click', unlinkTelegram);
ui.saveReminderBtn.addEventListener('click', saveReminderSettings);
window.addEventListener('hashchange', () => {
  const hash = readHash();
  if (hash.startsWith('verificar-email')) {
    handleVerifyEmail(hash);
    return;
  }
  if (maybeShowReset(hash)) {
    return;
  }
  renderRoute();
});

authUi.loginForm.addEventListener('submit', (event) => {
  event.preventDefault();
  handleAuthSubmit(authUi.loginForm, authUi.loginNotice, doLogin);
});
authUi.registerForm.addEventListener('submit', (event) => {
  event.preventDefault();
  handleAuthSubmit(authUi.registerForm, authUi.registerNotice, doRegister);
});
authUi.forgotForm.addEventListener('submit', (event) => {
  event.preventDefault();
  handleAuthSubmit(authUi.forgotForm, authUi.forgotNotice, doForgot);
});
authUi.resetForm.addEventListener('submit', (event) => {
  event.preventDefault();
  handleAuthSubmit(authUi.resetForm, authUi.resetNotice, doReset);
});

authUi.tabs.addEventListener('click', (event) => {
  const tab = event.target.closest('[data-auth-tab]');
  if (tab) {
    showAuth(tab.dataset.authTab);
  }
});

authUi.screen.addEventListener('click', (event) => {
  const link = event.target.closest('[data-auth-link]');
  if (link) {
    showAuth(link.dataset.authLink);
  }
});

authUi.logoutBtn.addEventListener('click', async () => {
  try {
    await requestJson('/api/auth/logout', { method: 'POST' });
  } catch (_error) {
    // Sessão já pode ter expirado; segue para a tela de login.
  }
  window.location.href = '/';
});

bootstrap();

async function checkGoogleOAuth() {
  try {
    const res = await fetch('/api/auth/google/status', { credentials: 'same-origin' });
    const data = await res.json().catch(() => ({ configured: true }));
    const btn = document.getElementById('googleLoginBtn');
    if (btn) btn.hidden = !data.configured;
  } catch (_error) {
    const btn = document.getElementById('googleLoginBtn');
    if (btn) btn.hidden = false;
  }
}
checkGoogleOAuth();
