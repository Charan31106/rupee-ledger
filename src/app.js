import {
  buildCategoryBreakdown,
  computeMonthDelta,
  formatMonthLabel,
  shiftMonth,
} from './analytics.js';
import { createBackupPayload, validateBackupPayload } from './backup.js';
import { evaluateBudget } from './budgets.js';
import { expensesToCSV, parseExpensesCSV } from './csv.js';
import { filterExpenses } from './filters.js';
import {
  computeBalances,
  formatINR,
  settleDebts,
  summarizeExpenses,
  validateExpense,
} from './ledger.js';
import { billToExpenseDraft, isBillPaidForMonth, toggleBillPaid } from './recurring.js';
import {
  DEFAULT_RATES_TO_INR,
  convertToINR,
  formatCurrency,
  validateRate,
} from './currency.js';
import { computeExactSplits, computePercentageSplits } from './splits.js';
import { buildUpiLink, lookupUpiId, validateUpiEntry } from './upi.js';

const STORAGE_KEY = 'rupee-ledger:expenses:v1';
const BUDGETS_KEY = 'rupee-ledger:budgets:v1';
const RECURRING_KEY = 'rupee-ledger:recurring:v1';
const UPI_BOOK_KEY = 'rupee-ledger:upi-book:v1';
const RATES_KEY = 'rupee-ledger:currency-rates:v1';

const form = document.querySelector('#expense-form');
const dateInput = document.querySelector('#exp-date');
const amountInput = document.querySelector('#exp-amount');
const currencySelect = document.querySelector('#exp-currency');
const currencyPreviewEl = document.querySelector('#currency-preview');
const rateForm = document.querySelector('#rate-form');
const rateCurrencySelect = document.querySelector('#rate-currency');
const rateValueInput = document.querySelector('#rate-value');
const rateErrorEl = document.querySelector('#rate-error');
const rateSummaryEl = document.querySelector('#rate-summary');
const splitModeSelect = document.querySelector('#exp-split-mode');
const splitEqualRow = document.querySelector('#split-equal-row');
const splitCustomRow = document.querySelector('#split-custom-row');
const splitCustomLabel = document.querySelector('#exp-custom-splits-label');
const splitCustomInput = document.querySelector('#exp-custom-splits');
const errorEl = document.querySelector('#form-error');
const statusEl = document.querySelector('#status-message');
const emptyStateEl = document.querySelector('#empty-state');
const tableWrapperEl = document.querySelector('#table-wrapper');
const tbodyEl = document.querySelector('#expense-tbody');

const monthPrevBtn = document.querySelector('#month-prev');
const monthNextBtn = document.querySelector('#month-next');
const monthAllBtn = document.querySelector('#month-all');
const monthLabelEl = document.querySelector('#month-label');
const searchInput = document.querySelector('#filter-search');
const categoryFilter = document.querySelector('#filter-category');

const budgetForm = document.querySelector('#budget-form');
const budgetInput = document.querySelector('#budget-overall-input');
const budgetFillEl = document.querySelector('#budget-progress-fill');
const budgetProgressEl = document.querySelector('#budget-progress');
const budgetStatusEl = document.querySelector('#budget-status-text');
const budgetDetailEl = document.querySelector('#budget-detail');
const breakdownChartEl = document.querySelector('#breakdown-chart');

const recurringForm = document.querySelector('#recurring-form');
const recurringListEl = document.querySelector('#recurring-list');
const recurringEmptyEl = document.querySelector('#recurring-empty');

const settlementSummaryEl = document.querySelector('#settlement-summary');
const settlementEmptyEl = document.querySelector('#settlement-empty');
const settlementListEl = document.querySelector('#settlement-list');

const editDialog = document.querySelector('#edit-dialog');
const editForm = document.querySelector('#edit-form');
const editErrorEl = document.querySelector('#edit-error');
const editCancelBtn = document.querySelector('#edit-cancel');

const metricTotalEl = document.querySelector('#metric-total');
const metricCountEl = document.querySelector('#metric-count');
const metricAverageEl = document.querySelector('#metric-average');
const metricCategoriesEl = document.querySelector('#metric-categories');

function todayISO() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully.
  }
}

function generateId(prefix = 'exp') {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

let expenses = loadJSON(STORAGE_KEY, []);
if (!Array.isArray(expenses)) expenses = [];
let budgets = loadJSON(BUDGETS_KEY, { overall: 0, categories: {} });
let recurringBills = loadJSON(RECURRING_KEY, []);
if (!Array.isArray(recurringBills)) recurringBills = [];
let upiBook = loadJSON(UPI_BOOK_KEY, {});
if (!upiBook || typeof upiBook !== 'object' || Array.isArray(upiBook)) upiBook = {};
let currencyRates = {
  ...DEFAULT_RATES_TO_INR,
  ...(loadJSON(RATES_KEY, {}) || {}),
};

function renderRateSummary() {
  const activeCode = rateCurrencySelect.value;
  rateValueInput.value = String(currencyRates[activeCode] ?? DEFAULT_RATES_TO_INR[activeCode] ?? '');
  const list = Object.entries(currencyRates)
    .filter(([code]) => code !== 'INR')
    .map(([code, rate]) => `1 ${code} = ₹${Number(rate).toFixed(2)}`);
  rateSummaryEl.textContent = list.join(' · ');
}

function updateCurrencyPreview() {
  const code = currencySelect.value || 'INR';
  if (code === 'INR') {
    currencyPreviewEl.hidden = true;
    currencyPreviewEl.textContent = '';
    return;
  }
  const amount = Number(amountInput.value);
  const rate = currencyRates[code] ?? DEFAULT_RATES_TO_INR[code];
  if (Number.isFinite(amount) && amount > 0) {
    const conv = convertToINR(amount, code, currencyRates);
    currencyPreviewEl.textContent = conv.ok
      ? `≈ ${formatINR(conv.amountINR)} (1 ${code} = ₹${Number(rate).toFixed(2)})`
      : conv.error;
  } else {
    currencyPreviewEl.textContent = `Offline rate: 1 ${code} = ₹${Number(rate).toFixed(2)}`;
  }
  currencyPreviewEl.hidden = false;
}

const upiForm = document.querySelector('#upi-form');
const upiErrorEl = document.querySelector('#upi-error');
const upiListEl = document.querySelector('#upi-list');
const upiEmptyEl = document.querySelector('#upi-empty');

let activeMonth = todayISO().slice(0, 7);
let activeQuery = '';
let activeCategory = 'all';

function getFilteredExpenses() {
  return filterExpenses(expenses, {
    month: activeMonth,
    query: activeQuery,
    category: activeCategory,
  });
}

function renderUpiBook() {
  upiListEl.replaceChildren();
  const entries = Object.entries(upiBook).sort(([a], [b]) => a.localeCompare(b));
  if (entries.length === 0) {
    upiEmptyEl.hidden = false;
    return;
  }
  upiEmptyEl.hidden = true;

  for (const [name, vpa] of entries) {
    const li = document.createElement('li');
    li.className = 'settlement-item';

    const info = document.createElement('span');
    const strong = document.createElement('strong');
    strong.textContent = name;
    info.append(strong, ` · ${vpa}`);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-delete';
    delBtn.textContent = 'Remove';
    delBtn.setAttribute('aria-label', `Remove UPI ID for ${name}`);
    delBtn.addEventListener('click', () => {
      delete upiBook[name];
      saveJSON(UPI_BOOK_KEY, upiBook);
      render();
    });

    li.append(info, delBtn);
    upiListEl.append(li);
  }
}

function renderSettlements(visible) {
  const balances = computeBalances(visible);
  const transfers = settleDebts(balances);
  settlementListEl.replaceChildren();

  if (transfers.length === 0) {
    settlementSummaryEl.textContent = visible.length > 0 ? 'Balanced' : '';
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

    const right = document.createElement('span');
    right.className = 'settlement-right';

    const amountEl = document.createElement('span');
    amountEl.className = 'settlement-amount';
    amountEl.textContent = formatINR(transfer.amount);
    right.append(amountEl);

    const savedVpa = lookupUpiId(upiBook, transfer.to);
    if (savedVpa) {
      const linkResult = buildUpiLink({
        vpa: savedVpa,
        name: transfer.to,
        amount: transfer.amount,
        note: `Rupee Ledger: ${transfer.from} to ${transfer.to}`,
      });
      if (linkResult.ok) {
        const payLink = document.createElement('a');
        payLink.href = linkResult.url;
        payLink.className = 'btn-upi';
        payLink.textContent = 'Pay via UPI';
        payLink.setAttribute('aria-label', `Pay ${transfer.to} ${formatINR(transfer.amount)} via UPI`);
        right.append(payLink);
      }
    }

    li.append(label, right);
    settlementListEl.append(li);
  }
}

function renderBudget(summary) {
  const evaluation = evaluateBudget(summary.total, budgets.overall || 0);
  const clamped = Math.min(100, Math.max(0, evaluation.percent));
  budgetFillEl.style.width = `${clamped}%`;
  budgetFillEl.dataset.status = evaluation.status;
  budgetProgressEl.setAttribute('aria-valuenow', String(clamped));

  if (evaluation.status === 'unset') {
    budgetStatusEl.textContent = '';
    budgetDetailEl.textContent = 'No monthly cap set yet.';
    return;
  }

  budgetStatusEl.textContent = `${evaluation.percent}% used`;
  if (evaluation.status === 'exceeded') {
    budgetDetailEl.textContent = `Over budget by ${formatINR(Math.abs(evaluation.remaining))} (cap ${formatINR(evaluation.limit)}).`;
  } else {
    budgetDetailEl.textContent = `${formatINR(evaluation.remaining)} remaining of ${formatINR(evaluation.limit)}.`;
  }
}

function renderBreakdown(summary) {
  breakdownChartEl.replaceChildren();
  const rows = buildCategoryBreakdown(summary.byCategory);
  if (rows.length === 0) {
    const p = document.createElement('p');
    p.className = 'hint-text';
    p.textContent = 'Add expenses to see category distribution.';
    breakdownChartEl.append(p);
    return;
  }

  for (const row of rows) {
    const wrap = document.createElement('div');
    wrap.className = 'breakdown-row';

    const name = document.createElement('span');
    name.textContent = row.category;

    const barBg = document.createElement('div');
    barBg.className = 'breakdown-bar-bg';
    const barFill = document.createElement('div');
    barFill.className = 'breakdown-bar-fill';
    barFill.style.width = `${row.percent}%`;
    barBg.append(barFill);

    const val = document.createElement('span');
    val.className = 'num-col';
    val.textContent = `${row.percent}%`;

    wrap.append(name, barBg, val);
    breakdownChartEl.append(wrap);
  }
}

function renderRecurring() {
  recurringListEl.replaceChildren();
  const monthKey = activeMonth === 'all' ? todayISO().slice(0, 7) : activeMonth;
  if (recurringBills.length === 0) {
    recurringEmptyEl.hidden = false;
    return;
  }
  recurringEmptyEl.hidden = true;

  for (const bill of recurringBills) {
    const paid = isBillPaidForMonth(bill, monthKey);
    const li = document.createElement('li');
    li.className = 'settlement-item';

    const info = document.createElement('span');
    const title = document.createElement('strong');
    title.textContent = bill.name;
    info.append(title, ` · Due day ${bill.dueDay} · ${formatINR(bill.amount)}`);

    const actions = document.createElement('span');
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'btn-row-edit';
    toggleBtn.textContent = paid ? 'Paid ✓' : 'Mark Paid';
    toggleBtn.addEventListener('click', () => {
      recurringBills = recurringBills.map((b) => (b.id === bill.id ? toggleBillPaid(b, monthKey) : b));
      saveJSON(RECURRING_KEY, recurringBills);
      renderRecurring();
    });

    const logBtn = document.createElement('button');
    logBtn.type = 'button';
    logBtn.className = 'btn-ghost';
    logBtn.textContent = 'Log';
    logBtn.addEventListener('click', () => {
      const draft = billToExpenseDraft(bill, monthKey);
      expenses = [{ id: generateId(), ...draft }, ...expenses];
      saveJSON(STORAGE_KEY, expenses);
      statusEl.textContent = `Logged recurring bill "${bill.name}".`;
      render();
    });

    actions.append(toggleBtn, logBtn);
    li.append(info, actions);
    recurringListEl.append(li);
  }
}

function openEditModal(exp) {
  document.querySelector('#edit-id').value = exp.id;
  document.querySelector('#edit-description').value = exp.description;
  document.querySelector('#edit-amount').value = String(exp.amount);
  document.querySelector('#edit-category').value = exp.category;
  document.querySelector('#edit-date').value = exp.date;
  document.querySelector('#edit-paid-by').value = exp.paidBy;
  document.querySelector('#edit-participants').value = Array.isArray(exp.participants) ? exp.participants.join(', ') : '';
  editErrorEl.textContent = '';
  editDialog.showModal();
}

function renderTable(visible) {
  tbodyEl.replaceChildren();

  if (visible.length === 0) {
    emptyStateEl.hidden = false;
    emptyStateEl.textContent = expenses.length === 0
      ? 'No expenses logged yet. Add your first expense above to start tracking your spending and splits.'
      : 'No expenses match your current month, search, or category filter.';
    tableWrapperEl.hidden = true;
    return;
  }

  emptyStateEl.hidden = true;
  tableWrapperEl.hidden = false;

  const sorted = [...visible].sort((a, b) => b.date.localeCompare(a.date));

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
    if (exp.splitMode === 'exact') {
      splitTd.textContent = `Exact (${count})`;
    } else if (exp.splitMode === 'percent') {
      splitTd.textContent = `Percent (${count})`;
    } else {
      splitTd.textContent = count > 1 ? `${count} ways` : 'Personal';
    }

    const amountTd = document.createElement('td');
    amountTd.className = 'num-col';
    if (exp.originalCurrency && exp.originalCurrency !== 'INR' && Number.isFinite(exp.originalAmount)) {
      amountTd.textContent = `${formatINR(exp.amount)} (${formatCurrency(exp.originalAmount, exp.originalCurrency)})`;
    } else {
      amountTd.textContent = formatINR(exp.amount);
    }

    const actionTd = document.createElement('td');
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn-row-edit';
    editBtn.textContent = 'Edit';
    editBtn.setAttribute('aria-label', `Edit ${exp.description}`);
    editBtn.addEventListener('click', () => openEditModal(exp));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-delete';
    delBtn.textContent = 'Delete';
    delBtn.setAttribute('aria-label', `Delete ${exp.description}`);
    delBtn.addEventListener('click', () => {
      expenses = expenses.filter((item) => item.id !== exp.id);
      saveJSON(STORAGE_KEY, expenses);
      statusEl.textContent = `Removed "${exp.description}".`;
      render();
    });
    actionTd.append(editBtn, delBtn);

    tr.append(descTh, catTd, dateTd, paidByTd, splitTd, amountTd, actionTd);
    tbodyEl.append(tr);
  }
}

function render() {
  monthLabelEl.textContent = activeMonth === 'all' ? 'All Months' : formatMonthLabel(activeMonth);
  const visible = getFilteredExpenses();
  const summary = summarizeExpenses(visible);

  metricTotalEl.textContent = formatINR(summary.total);
  metricCountEl.textContent = String(summary.count);
  metricAverageEl.textContent = formatINR(summary.average);
  metricCategoriesEl.textContent = String(summary.categoryCount);

  renderSettlements(visible);
  renderUpiBook();
  renderBudget(summary);
  renderBreakdown(summary);
  renderRecurring();
  renderRateSummary();
  renderTable(visible);

  if (activeMonth !== 'all') {
    const prevSummary = summarizeExpenses(filterExpenses(expenses, { month: shiftMonth(activeMonth, -1) }));
    const delta = computeMonthDelta(summary.total, prevSummary.total);
    if (delta.percent !== null && summary.count > 0) {
      statusEl.textContent = `${delta.diff >= 0 ? '+' : ''}${delta.percent}% vs previous month`;
    }
  }
}

function parseSplitPairs(raw, valueKey) {
  const entries = [];
  for (const part of String(raw ?? '').split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) return null;
    const person = trimmed.slice(0, colonIdx).trim();
    const num = Number(trimmed.slice(colonIdx + 1).trim());
    if (!person || !Number.isFinite(num)) return null;
    entries.push({ person, [valueKey]: num });
  }
  return entries.length > 0 ? entries : null;
}

function syncSplitModeUI() {
  const mode = splitModeSelect.value;
  if (mode === 'equal') {
    splitEqualRow.hidden = false;
    splitCustomRow.hidden = true;
    return;
  }
  splitEqualRow.hidden = true;
  splitCustomRow.hidden = false;
  if (mode === 'exact') {
    splitCustomLabel.textContent = 'Exact Shares (Name: ₹ amount, comma-separated)';
    splitCustomInput.placeholder = 'e.g. You: 120, Asha: 180';
  } else {
    splitCustomLabel.textContent = 'Percentage Shares (Name: %, comma-separated, sum 100)';
    splitCustomInput.placeholder = 'e.g. You: 60, Asha: 40';
  }
}

splitModeSelect.addEventListener('change', syncSplitModeUI);
currencySelect.addEventListener('change', updateCurrencyPreview);
amountInput.addEventListener('input', updateCurrencyPreview);
rateCurrencySelect.addEventListener('change', renderRateSummary);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  errorEl.textContent = '';

  const formData = new FormData(form);
  const splitMode = String(formData.get('splitMode') || 'equal');
  const currency = String(formData.get('currency') || 'INR').toUpperCase();
  const rawAmount = Number(formData.get('amount'));
  const conversion = convertToINR(rawAmount, currency, currencyRates);

  if (!conversion.ok) {
    errorEl.textContent = conversion.error;
    return;
  }

  const result = validateExpense({
    description: formData.get('description'),
    amount: conversion.amountINR,
    category: formData.get('category'),
    date: formData.get('date'),
    paidBy: formData.get('paidBy'),
    participants: formData.get('participants'),
  });

  if (!result.ok) {
    errorEl.textContent = result.error;
    return;
  }

  let expenseRecord = {
    id: generateId(),
    ...result.value,
    splitMode: 'equal',
    ...(currency !== 'INR'
      ? { originalAmount: Math.round(rawAmount * 100) / 100, originalCurrency: currency }
      : {}),
  };

  if (splitMode === 'exact' || splitMode === 'percent') {
    const valueKey = splitMode === 'exact' ? 'amount' : 'percent';
    const pairs = parseSplitPairs(formData.get('customSplits'), valueKey);
    if (!pairs) {
      errorEl.textContent = 'Enter shares as "Name: value" separated by commas.';
      return;
    }
    const splitResult = splitMode === 'exact'
      ? computeExactSplits(result.value.amount, pairs)
      : computePercentageSplits(result.value.amount, pairs);
    if (!splitResult.ok) {
      errorEl.textContent = splitResult.error;
      return;
    }
    expenseRecord = {
      ...expenseRecord,
      splitMode,
      participants: splitResult.shares.map((s) => s.person),
      customSplits: splitResult.shares,
    };
  }

  expenses = [expenseRecord, ...expenses];
  saveJSON(STORAGE_KEY, expenses);
  statusEl.textContent = currency !== 'INR'
    ? `Added "${result.value.description}" (${formatCurrency(rawAmount, currency)} → ${formatINR(result.value.amount)}).`
    : `Added "${result.value.description}" (${formatINR(result.value.amount)}).`;
  form.reset();
  syncSplitModeUI();
  updateCurrencyPreview();
  dateInput.value = todayISO();
  document.querySelector('#exp-paid-by').value = result.value.paidBy;
  document.querySelector('#exp-description').focus();
  render();
});

monthPrevBtn.addEventListener('click', () => {
  activeMonth = activeMonth === 'all' ? todayISO().slice(0, 7) : shiftMonth(activeMonth, -1);
  render();
});
monthNextBtn.addEventListener('click', () => {
  activeMonth = activeMonth === 'all' ? todayISO().slice(0, 7) : shiftMonth(activeMonth, 1);
  render();
});
monthAllBtn.addEventListener('click', () => {
  activeMonth = 'all';
  render();
});
searchInput.addEventListener('input', (e) => {
  activeQuery = e.target.value;
  render();
});
categoryFilter.addEventListener('change', (e) => {
  activeCategory = e.target.value;
  render();
});

budgetForm.addEventListener('submit', (e) => {
  e.preventDefault();
  budgets.overall = Math.max(0, Number(budgetInput.value) || 0);
  saveJSON(BUDGETS_KEY, budgets);
  render();
});

recurringForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.querySelector('#rec-name').value.trim();
  const amount = Number(document.querySelector('#rec-amount').value);
  const dueDay = Number(document.querySelector('#rec-due-day').value);
  if (!name || !Number.isFinite(amount) || amount <= 0) return;
  recurringBills.push({ id: generateId('bill'), name, amount, dueDay, category: 'Utilities', paidBy: 'You', paidMonths: [] });
  saveJSON(RECURRING_KEY, recurringBills);
  recurringForm.reset();
  renderRecurring();
});

editCancelBtn.addEventListener('click', () => editDialog.close());
editForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const id = document.querySelector('#edit-id').value;
  const result = validateExpense({
    description: document.querySelector('#edit-description').value,
    amount: document.querySelector('#edit-amount').value,
    category: document.querySelector('#edit-category').value,
    date: document.querySelector('#edit-date').value,
    paidBy: document.querySelector('#edit-paid-by').value,
    participants: document.querySelector('#edit-participants').value,
  });
  if (!result.ok) {
    editErrorEl.textContent = result.error;
    return;
  }
  expenses = expenses.map((item) => (item.id === id ? { ...item, ...result.value } : item));
  saveJSON(STORAGE_KEY, expenses);
  editDialog.close();
  statusEl.textContent = `Updated "${result.value.description}".`;
  render();
});

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

document.querySelector('#btn-export-csv').addEventListener('click', () => {
  downloadFile(`rupee-ledger-${activeMonth}.csv`, expensesToCSV(getFilteredExpenses()), 'text/csv;charset=utf-8');
});

document.querySelector('#input-import-csv').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const text = await file.text();
  const result = parseExpensesCSV(text, expenses, validateExpense);
  if (result.valid.length > 0) {
    expenses = [...result.valid.map((v) => ({ id: generateId(), ...v })), ...expenses];
    saveJSON(STORAGE_KEY, expenses);
  }
  statusEl.textContent = `Imported ${result.valid.length} rows (${result.duplicates} duplicates, ${result.skipped} skipped).`;
  e.target.value = '';
  render();
});

upiForm.addEventListener('submit', (e) => {
  e.preventDefault();
  upiErrorEl.textContent = '';
  const name = document.querySelector('#upi-name').value;
  const vpa = document.querySelector('#upi-id').value;
  const check = validateUpiEntry(name, vpa);
  if (!check.ok) {
    upiErrorEl.textContent = check.error;
    return;
  }
  upiBook[check.name] = check.vpa;
  saveJSON(UPI_BOOK_KEY, upiBook);
  upiForm.reset();
  statusEl.textContent = `Saved UPI ID for ${check.name}.`;
  render();
});

rateForm.addEventListener('submit', (e) => {
  e.preventDefault();
  rateErrorEl.textContent = '';
  const check = validateRate(rateCurrencySelect.value, rateValueInput.value);
  if (!check.ok) {
    rateErrorEl.textContent = check.error;
    return;
  }
  currencyRates[check.code] = check.rate;
  saveJSON(RATES_KEY, currencyRates);
  statusEl.textContent = `Updated offline rate: 1 ${check.code} = ₹${check.rate.toFixed(2)}.`;
  updateCurrencyPreview();
  renderRateSummary();
});

document.querySelector('#btn-export-json').addEventListener('click', () => {
  const payload = createBackupPayload({ expenses, budgets, recurringBills, upiBook, currencyRates });
  downloadFile('rupee-ledger-backup.json', JSON.stringify(payload, null, 2), 'application/json');
});

document.querySelector('#input-import-json').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const check = validateBackupPayload(parsed);
    if (!check.ok) {
      statusEl.textContent = check.error;
      return;
    }
    expenses = check.data.expenses;
    budgets = check.data.budgets;
    recurringBills = check.data.recurringBills;
    upiBook = check.data.upiBook || {};
    currencyRates = { ...DEFAULT_RATES_TO_INR, ...(check.data.currencyRates || {}) };
    saveJSON(STORAGE_KEY, expenses);
    saveJSON(BUDGETS_KEY, budgets);
    saveJSON(RECURRING_KEY, recurringBills);
    saveJSON(UPI_BOOK_KEY, upiBook);
    saveJSON(RATES_KEY, currencyRates);
    budgetInput.value = budgets.overall ? String(budgets.overall) : '';
    statusEl.textContent = `Restored ${expenses.length} expenses from backup.`;
    render();
  } catch {
    statusEl.textContent = 'Could not read JSON backup file.';
  }
  e.target.value = '';
});

document.querySelector('#btn-print-report').addEventListener('click', () => window.print());

document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, select, textarea')) return;
  if (e.key === '/') {
    e.preventDefault();
    searchInput.focus();
  } else if (e.key === 'n') {
    e.preventDefault();
    document.querySelector('#exp-description').focus();
  }
});

dateInput.value = todayISO();
budgetInput.value = budgets.overall ? String(budgets.overall) : '';
render();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
