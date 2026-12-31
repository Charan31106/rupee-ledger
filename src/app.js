import {
  computeBalances,
  formatINR,
  settleDebts,
  summarizeExpenses,
  validateExpense,
} from './ledger.js';

const STORAGE_KEY = 'rupee-ledger:expenses:v1';

const form = document.querySelector('#expense-form');
const dateInput = document.querySelector('#exp-date');
const errorEl = document.querySelector('#form-error');
const statusEl = document.querySelector('#status-message');
const emptyStateEl = document.querySelector('#empty-state');
const tableWrapperEl = document.querySelector('#table-wrapper');
const tbodyEl = document.querySelector('#expense-tbody');

const settlementSummaryEl = document.querySelector('#settlement-summary');
const settlementEmptyEl = document.querySelector('#settlement-empty');
const settlementListEl = document.querySelector('#settlement-list');

const metricTotalEl = document.querySelector('#metric-total');
const metricCountEl = document.querySelector('#metric-count');
const metricAverageEl = document.querySelector('#metric-average');
const metricCategoriesEl = document.querySelector('#metric-categories');

function todayISO() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

function loadExpenses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveExpenses(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully.
  }
}

function generateId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `exp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

let expenses = loadExpenses();

function renderSettlements() {
  const balances = computeBalances(expenses);
  const transfers = settleDebts(balances);
  settlementListEl.replaceChildren();

  if (transfers.length === 0) {
    settlementSummaryEl.textContent = expenses.length > 0 ? 'Balanced' : '';
    settlementEmptyEl.hidden = false;
    settlementListEl.hidden = true;
    return;
  }

  settlementSummaryEl.textContent = `${transfers.length} ${transfers.length === 1 ? 'transfer' : 'transfers'} needed`;
  settlementEmptyEl.hidden = true;
  settlementListEl.hidden = false;

  for (const transfer of transfers) {
    const li = document.createElement('li');
    li.className = 'settlement-item';

    const label = document.createElement('span');
    const fromEl = document.createElement('strong');
    fromEl.textContent = transfer.from;
    const toEl = document.createElement('strong');
    toEl.textContent = transfer.to;
    label.append(fromEl, ' pays ', toEl);

    const amountEl = document.createElement('span');
    amountEl.className = 'settlement-amount';
    amountEl.textContent = formatINR(transfer.amount);

    li.append(label, amountEl);
    settlementListEl.append(li);
  }
}

function renderSummary() {
  const summary = summarizeExpenses(expenses);
  metricTotalEl.textContent = formatINR(summary.total);
  metricCountEl.textContent = String(summary.count);
  metricAverageEl.textContent = formatINR(summary.average);
  metricCategoriesEl.textContent = String(summary.categoryCount);
  renderSettlements();
}

function renderTable() {
  tbodyEl.replaceChildren();

  if (expenses.length === 0) {
    emptyStateEl.hidden = false;
    tableWrapperEl.hidden = true;
    return;
  }

  emptyStateEl.hidden = true;
  tableWrapperEl.hidden = false;

  const sorted = [...expenses].sort((a, b) => b.date.localeCompare(a.date));

  for (const exp of sorted) {
    const tr = document.createElement('tr');

    const descTh = document.createElement('th');
    descTh.scope = 'row';
    descTh.textContent = exp.description;

    const catTd = document.createElement('td');
    const pill = document.createElement('span');
    pill.className = 'category-pill';
    pill.textContent = exp.category;
    catTd.append(pill);

    const dateTd = document.createElement('td');
    dateTd.textContent = exp.date;

    const paidByTd = document.createElement('td');
    paidByTd.textContent = exp.paidBy;

    const splitTd = document.createElement('td');
    const count = Array.isArray(exp.participants) ? exp.participants.length : 1;
    splitTd.textContent = count > 1 ? `${count} ways` : 'Personal';

    const amountTd = document.createElement('td');
    amountTd.className = 'num-col';
    amountTd.textContent = formatINR(exp.amount);

    const actionTd = document.createElement('td');
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-delete';
    delBtn.textContent = 'Delete';
    delBtn.setAttribute('aria-label', `Delete ${exp.description}`);
    delBtn.addEventListener('click', () => {
      expenses = expenses.filter((item) => item.id !== exp.id);
      saveExpenses(expenses);
      statusEl.textContent = `Removed "${exp.description}".`;
      render();
    });
    actionTd.append(delBtn);

    tr.append(descTh, catTd, dateTd, paidByTd, splitTd, amountTd, actionTd);
    tbodyEl.append(tr);
  }
}

function render() {
  renderSummary();
  renderTable();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  errorEl.textContent = '';

  const formData = new FormData(form);
  const result = validateExpense({
    description: formData.get('description'),
    amount: formData.get('amount'),
    category: formData.get('category'),
    date: formData.get('date'),
    paidBy: formData.get('paidBy'),
    participants: formData.get('participants'),
  });

  if (!result.ok) {
    errorEl.textContent = result.error;
    return;
  }

  expenses = [
    { id: generateId(), ...result.value },
    ...expenses,
  ];
  saveExpenses(expenses);

  statusEl.textContent = `Added "${result.value.description}" (${formatINR(result.value.amount)}).`;
  form.reset();
  dateInput.value = todayISO();
  document.querySelector('#exp-paid-by').value = result.value.paidBy;
  document.querySelector('#exp-description').focus();
  render();
});

dateInput.value = todayISO();
render();
