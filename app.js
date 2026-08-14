const STORAGE_KEY = "masroofi-expenses-v1";
const categoryInfo = {
  food: { label: "طعام ومشروبات", icon: "☕", color: "#d8f2e8" },
  transport: { label: "مواصلات", icon: "⌁", color: "#e8e4fb" },
  shopping: { label: "تسوق", icon: "◈", color: "#f8e6d8" },
  bills: { label: "فواتير", icon: "▤", color: "#f7edd8" },
  health: { label: "صحة", icon: "＋", color: "#f5dfe5" },
  entertainment: { label: "ترفيه", icon: "♫", color: "#dceafa" },
  other: { label: "أخرى", icon: "•", color: "#e6eceb" },
};

const $ = (id) => document.getElementById(id);
const form = $("expenseForm");
const descriptionInput = $("description");
const amountInput = $("amount");
const dateInput = $("date");
const categoryInput = $("category");
const filterInput = $("filterCategory");
const list = $("expenseList");
const emptyState = $("emptyState");
let expenses = loadExpenses();

function localDateString(date = new Date()) {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function loadExpenses() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveExpenses() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function formatMoney(value) {
  return `${Number(value).toLocaleString("ar-SA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ر.س`;
}

function formatDate(dateString) {
  return new Date(`${dateString}T12:00:00`).toLocaleDateString("ar-SA", { day: "numeric", month: "short", year: "numeric" });
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2400);
}

function sum(items) {
  return items.reduce((total, item) => total + Number(item.amount), 0);
}

function updateSummary() {
  const today = localDateString();
  const monthPrefix = today.slice(0, 7);
  const monthExpenses = expenses.filter((item) => item.date.startsWith(monthPrefix));
  const todayExpenses = expenses.filter((item) => item.date === today);
  $("monthTotal").textContent = formatMoney(sum(monthExpenses));
  $("monthCount").textContent = `${monthExpenses.length} ${monthExpenses.length === 1 ? "عملية" : "عمليات"}`;
  $("dayTotal").textContent = formatMoney(sum(todayExpenses));
  $("dayCount").textContent = `${todayExpenses.length} ${todayExpenses.length === 1 ? "عملية" : "عمليات"}`;
  $("averageTotal").textContent = formatMoney(expenses.length ? sum(expenses) / expenses.length : 0);
}

function renderExpenses() {
  const category = filterInput.value;
  const filtered = expenses
    .filter((item) => category === "all" || item.category === category)
    .sort((a, b) => `${b.date}${b.createdAt}`.localeCompare(`${a.date}${a.createdAt}`));

  list.innerHTML = filtered.map((item) => {
    const info = categoryInfo[item.category] || categoryInfo.other;
    return `<article class="expense-item">
      <div class="expense-icon" style="background:${info.color}">${info.icon}</div>
      <div class="expense-main"><span class="expense-title">${escapeHtml(item.description)}</span><span class="expense-meta">${info.label} · ${formatDate(item.date)}</span></div>
      <strong class="expense-amount">${formatMoney(item.amount)}</strong>
      <button class="delete-button" data-id="${item.id}" title="حذف المصروف" aria-label="حذف المصروف">×</button>
    </article>`;
  }).join("");
  emptyState.hidden = filtered.length !== 0;
  list.hidden = filtered.length === 0;
  updateSummary();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#039;", '"': "&quot;" }[character]));
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const amount = Number(amountInput.value);
  if (!descriptionInput.value.trim() || !amount || amount <= 0 || !dateInput.value) return;
  expenses.push({
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    description: descriptionInput.value.trim(),
    amount,
    date: dateInput.value,
    category: categoryInput.value,
    createdAt: Date.now(),
  });
  saveExpenses();
  form.reset();
  dateInput.value = localDateString();
  renderExpenses();
  showToast("تم حفظ المصروف بنجاح");
  descriptionInput.focus();
});

list.addEventListener("click", (event) => {
  const button = event.target.closest(".delete-button");
  if (!button) return;
  expenses = expenses.filter((item) => item.id !== button.dataset.id);
  saveExpenses();
  renderExpenses();
  showToast("تم حذف المصروف");
});

filterInput.addEventListener("change", renderExpenses);
$("clearAllBtn").addEventListener("click", () => {
  if (!expenses.length) return showToast("لا توجد بيانات لمسحها");
  if (window.confirm("هل تريد مسح جميع المصروفات؟ لا يمكن التراجع عن هذا الإجراء.")) {
    expenses = [];
    saveExpenses();
    renderExpenses();
    showToast("تم مسح جميع المصروفات");
  }
});

$("todayLabel").textContent = new Date().toLocaleDateString("ar-SA", { weekday: "long", day: "numeric", month: "long" });
dateInput.value = localDateString();
renderExpenses();
