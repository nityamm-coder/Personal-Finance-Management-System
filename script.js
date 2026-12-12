// ==========================================================================
// Personal Finance Management System (PFMS) - Core Logic (Report Section 6)
// ==========================================================================

// --------------------------------------------------------------------------
// 1. DATA DESIGN & STORAGE (Report 5.1, 5.2, 5.3)
// --------------------------------------------------------------------------

// Initial sample transactions (Report 5.1 & Sample Data)
const sampleData = [
  { id: 1, title: "Monthly Salary",   amount: 45000, type: "income",  category: "Salary",   date: "2026-10-01", note: "Direct bank deposit" },
  { id: 2, title: "Room Rent",        amount: 12000, type: "expense", category: "Rent",     date: "2026-10-02", note: "Flat maintenance included" },
  { id: 3, title: "Groceries",        amount: 3500,  type: "expense", category: "Food",     date: "2026-10-05", note: "Weekly vegetables and dairy" },
  { id: 4, title: "Metro Card",       amount: 1200,  type: "expense", category: "Travel",   date: "2026-10-08", note: "Monthly commute recharge" },
  { id: 5, title: "New Shoes",        amount: 2800,  type: "expense", category: "Shopping", date: "2026-10-12", note: "Sneakers sale" },
  { id: 6, title: "Electricity Bill", amount: 1500,  type: "expense", category: "Bills",    date: "2026-10-15", note: "September power bill" }
];

// Default category budget limits
const defaultCategoryBudgets = {
  Food: 5000,
  Rent: 12000,
  Travel: 2000,
  Shopping: 3000,
  Bills: 2500,
  Education: 4000,
  Entertainment: 2000,
  Other: 1500
};

// Default savings target (Report Module 6: Buy a laptop - Rs. 50,000)
const defaultSavingsGoal = {
  title: "Buy a laptop",
  target: 50000,
  saved: 18000
};

// Load data from localStorage using "pfms_data" (Report 5.3)
const savedData = localStorage.getItem("pfms_data") || localStorage.getItem("transactions");
let transactions = savedData ? JSON.parse(savedData).map(t => ({
  id: t.id || Date.now(),
  title: t.title || t.desc || "Untitled",
  amount: Number(t.amount) || 0,
  type: t.type || "expense",
  category: t.category || "Other",
  date: t.date || new Date().toISOString().split("T")[0],
  note: t.note || ""
})) : sampleData;

// Monthly overall budget (Report 6.7)
let overallBudget = Number(localStorage.getItem("pfms_budget")) || 25000;

// Category-wise budgets
let categoryBudgets = JSON.parse(localStorage.getItem("pfms_category_budgets")) || defaultCategoryBudgets;

// Savings Goal (Report Module 6)
let savingsGoal = JSON.parse(localStorage.getItem("pfms_goal")) || defaultSavingsGoal;

// Chart.js references
let dashboardPieChart = null;
let reportsPieChart = null;
let monthlyBarChart = null;


// --------------------------------------------------------------------------
// 2. HELPER FUNCTIONS & PERSISTENCE (Report 4.1: Data, Save, Render)
// --------------------------------------------------------------------------

// Save all state to localStorage
function saveData() {
  localStorage.setItem("pfms_data", JSON.stringify(transactions));
  localStorage.setItem("pfms_budget", overallBudget);
  localStorage.setItem("pfms_category_budgets", JSON.stringify(categoryBudgets));
  localStorage.setItem("pfms_goal", JSON.stringify(savingsGoal));
}

// Currency formatter: Rs. / ₹
function money(n) {
  return "₹" + Number(n).toLocaleString("en-IN");
}

// Format month key YYYY-MM into human-readable text
function formatMonth(yearMonth) {
  if (!yearMonth || yearMonth === "all") return "All Time";
  const [year, month] = yearMonth.split("-");
  const date = new Date(year, parseInt(month, 10) - 1, 1);
  return date.toLocaleString("en-US", { month: "long", year: "numeric" });
}

// Set default date input to today
function setDefaultDate() {
  const dateInput = document.getElementById("dateInput");
  if (dateInput) {
    dateInput.value = new Date().toISOString().split("T")[0];
  }
}

// Basic HTML sanitization for safe table insertion
function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}


// --------------------------------------------------------------------------
// 3. CORE LOGIC: TOTALS & INSIGHTS (Report 6.2)
// --------------------------------------------------------------------------

// Calculates totals for the summary cards
function calculateTotals() {
  const monthFilter = document.getElementById("monthFilter");
  const selectedMonth = monthFilter ? monthFilter.value : "all";

  const list = selectedMonth === "all"
    ? transactions
    : transactions.filter(t => t.date && t.date.startsWith(selectedMonth));

  let income = 0;
  let expense = 0;

  list.forEach(function (t) {
    if (t.type === "income") income += t.amount;
    else expense += t.amount;
  });

  const balance = income - expense;
  const rate = income > 0 ? Math.round((balance / income) * 100) : 0;

  return { income, expense, balance, rate, count: list.length, list };
}

// Updates the financial health and insights strip
function updateFinancialInsights(totals) {
  const { income, expense, balance, rate, count, list } = totals;

  // 1. Health Status
  let healthText = "Balanced";
  if (income === 0 && expense === 0) {
    healthText = "No Activity";
  } else if (balance < 0) {
    healthText = "Deficit ⚠️";
  } else if (rate >= 40) {
    healthText = "Excellent 🌟";
  } else if (rate >= 20) {
    healthText = "Healthy 👍";
  } else {
    healthText = "Tight ⚠️";
  }
  document.getElementById("healthStatus").textContent = healthText;

  // 2. Highest Single Expense & Top Category
  let maxExpense = 0;
  let maxExpenseTitle = "None";
  const catTotals = {};

  list.forEach(t => {
    if (t.type === "expense") {
      catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
      if (t.amount > maxExpense) {
        maxExpense = t.amount;
        maxExpenseTitle = `${t.title} (${money(t.amount)})`;
      }
    }
  });

  let topCategory = "None";
  let maxCatSpent = 0;
  for (const [cat, amt] of Object.entries(catTotals)) {
    if (amt > maxCatSpent) {
      maxCatSpent = amt;
      topCategory = `${cat} (${money(amt)})`;
    }
  }

  document.getElementById("highestExpense").textContent = maxExpense > 0 ? maxExpenseTitle : "None";
  document.getElementById("topCategory").textContent = topCategory;
  document.getElementById("totalCount").textContent = count;
}


// --------------------------------------------------------------------------
// 4. ADD & DELETE TRANSACTION (Report 6.1, 6.3 & Section 10 Validation)
// --------------------------------------------------------------------------

// Add transaction form submission handler
const transactionForm = document.getElementById("form");
transactionForm.addEventListener("submit", function (e) {
  e.preventDefault(); // Stop page reload

  const titleInput = document.getElementById("titleInput");
  const amountInput = document.getElementById("amountInput");
  const typeInput = document.getElementById("typeInput");
  const categoryInput = document.getElementById("categoryInput");
  const dateInput = document.getElementById("dateInput");
  const noteInput = document.getElementById("noteInput");

  const titleVal = titleInput.value.trim();
  const amountVal = Number(amountInput.value);
  const dateVal = dateInput.value;

  // Validation as requested in Section 10 of project report
  if (!titleVal || amountVal <= 0) {
    alert("Please enter a valid title and positive amount");
    return;
  }
  if (!dateVal) {
    alert("Please select a valid date");
    return;
  }

  const t = {
    id: Date.now(), // unique id from current time (Report 6.1)
    title: titleVal,
    amount: amountVal,
    type: typeInput.value,
    category: categoryInput.value,
    date: dateVal,
    note: noteInput.value.trim()
  };

  transactions.push(t); // 1. Change data
  saveData();           // 2. Save
  updateMonthFilterOptions();
  render();             // 3. Render
  this.reset();
  setDefaultDate();

  // Inform user and automatically switch to Transactions history tab
  alert("Transaction successfully added!");
  const transactionsBtn = document.querySelector('.nav-btn[data-page="transactions"]');
  if (transactionsBtn) {
    transactionsBtn.click();
  }
});

// Delete transaction (Report 6.3 & 10)
function deleteTransaction(id) {
  // Before deleting, ask "Are you sure?" using confirm() (Report 10)
  if (confirm("Are you sure you want to delete this transaction?")) {
    transactions = transactions.filter(function (t) { return t.id !== id; });
    saveData();
    updateMonthFilterOptions();
    render();
  }
}


// --------------------------------------------------------------------------
// 5. TRANSACTION HISTORY TABLE & FILTERING (Report 6.4 & 6.5)
// --------------------------------------------------------------------------

// Render History Table
function renderTable(list) {
  const tbody = document.getElementById("tbody");
  const noTableData = document.getElementById("noTableData");
  const countBadge = document.getElementById("historyCountBadge");

  if (countBadge) {
    countBadge.textContent = `${list.length} Record${list.length === 1 ? "" : "s"}`;
  }

  tbody.innerHTML = "";

  if (list.length === 0) {
    noTableData.classList.remove("hidden");
    return;
  }
  noTableData.classList.add("hidden");

  // Newest entries appear first (sort by date descending, Report 6.4)
  const sorted = [...list].sort(function (a, b) {
    return new Date(b.date) - new Date(a.date);
  });

  sorted.forEach(function (t) {
    const sign = t.type === "income" ? "+" : "-";
    const cls = t.type === "income" ? "plus" : "minus";
    const typeLabel = t.type === "income" ? "Income 💰" : "Expense 💸";
    const typeTagClass = t.type === "income" ? "safe" : "danger";
    const row = document.createElement("tr");

    row.innerHTML =
      `<td>${t.date}</td>` +
      `<td><strong>${escapeHtml(t.title)}</strong></td>` +
      `<td><span class="tag">${escapeHtml(t.category)}</span></td>` +
      `<td style="color: var(--muted); font-size: 13px;">${escapeHtml(t.note || "—")}</td>` +
      `<td><span class="status-badge ${typeTagClass}">${typeLabel}</span></td>` +
      `<td class="${cls}">${sign}${money(t.amount)}</td>` +
      `<td style="text-align: center;"><button class="delete" title="Delete record" onclick="deleteTransaction(${t.id})">🗑️</button></td>`;

    tbody.appendChild(row);
  });
}

// Searching and filtering (Report 6.5)
function applyFilters() {
  const searchBox = document.getElementById("searchBox");
  const typeFilter = document.getElementById("typeFilter");
  const categoryFilter = document.getElementById("categoryFilter");

  const text = searchBox ? searchBox.value.toLowerCase().trim() : "";
  const type = typeFilter ? typeFilter.value : "all";
  const cat = categoryFilter ? categoryFilter.value : "all";

  const filtered = transactions.filter(function (t) {
    const matchText = (t.title && t.title.toLowerCase().includes(text)) ||
                      (t.note && t.note.toLowerCase().includes(text));
    const matchType = type === "all" || t.type === type;
    const matchCat = cat === "all" || t.category === cat;
    return matchText && matchType && matchCat;
  });

  renderTable(filtered);
}

// Show the 5 latest transactions on the Dashboard (Report Module 1)
function renderRecentTable(list) {
  const recentTable = document.getElementById("recentTable");
  const noRecentData = document.getElementById("noRecentData");

  recentTable.innerHTML = "";
  if (list.length === 0) {
    noRecentData.classList.remove("hidden");
    return;
  }
  noRecentData.classList.add("hidden");

  const sorted = [...list].sort((a, b) => new Date(b.date) - new Date(a.date));
  let html = "";
  sorted.slice(0, 5).forEach(t => {
    const sign = t.type === "income" ? "+" : "-";
    const cls = t.type === "income" ? "plus" : "minus";
    html += `
      <tr>
        <td>${t.date}</td>
        <td><strong>${escapeHtml(t.title)}</strong></td>
        <td><span class="tag">${escapeHtml(t.category)}</span></td>
        <td class="${cls}">${sign}${money(t.amount)}</td>
      </tr>`;
  });
  recentTable.innerHTML = html;
}


// --------------------------------------------------------------------------
// 6. CATEGORY SPENDING & CHARTS (Report 6.6 & Module 5)
// --------------------------------------------------------------------------

// Category-wise spending for pie charts (Report 6.6)
function expenseByCategory(sourceList) {
  const list = sourceList || transactions;
  const result = {};
  list.forEach(function (t) {
    if (t.type === "expense") {
      result[t.category] = (result[t.category] || 0) + t.amount;
    }
  });
  return result;
}

// Draw Dashboard Doughnut Chart and Reports Charts (Report Module 5)
function drawCharts() {
  const totals = calculateTotals();
  const catTotals = expenseByCategory(totals.list);
  const categories = Object.keys(catTotals);
  const amounts = Object.values(catTotals);

  const pieCanvas = document.getElementById("pieChart");
  const noChartData = document.getElementById("noChartData");

  // Palette from design guide
  const palette = [
    "#1F6F5C", "#DC2626", "#D97706", "#2563EB", "#7E57C2",
    "#059669", "#EA580C", "#0284C7", "#9333EA", "#6B7280"
  ];

  // 1. Dashboard Doughnut Chart
  if (dashboardPieChart) dashboardPieChart.destroy();

  if (categories.length === 0) {
    pieCanvas.style.display = "none";
    noChartData.classList.remove("hidden");
  } else {
    pieCanvas.style.display = "block";
    noChartData.classList.add("hidden");

    dashboardPieChart = new Chart(pieCanvas, {
      type: "doughnut",
      data: {
        labels: categories,
        datasets: [{
          data: amounts,
          backgroundColor: palette.slice(0, categories.length),
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { position: "bottom" } }
      }
    });
  }

  // 2. Reports Page Pie Chart
  const reportsPieCanvas = document.getElementById("reportsPieChart");
  if (reportsPieCanvas) {
    if (reportsPieChart) reportsPieChart.destroy();
    const allCatTotals = expenseByCategory(transactions);
    reportsPieChart = new Chart(reportsPieCanvas, {
      type: "pie",
      data: {
        labels: Object.keys(allCatTotals),
        datasets: [{
          data: Object.values(allCatTotals),
          backgroundColor: palette.slice(0, Object.keys(allCatTotals).length)
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { position: "bottom" } }
      }
    });
  }

  // 3. Reports Page Monthly Bar Chart (Income vs Expense per month, Report Module 5)
  const barCanvas = document.getElementById("monthlyBarChart");
  if (barCanvas) {
    if (monthlyBarChart) monthlyBarChart.destroy();

    // Group monthly income and expense
    const monthlyData = {};
    transactions.forEach(t => {
      const month = t.date.slice(0, 7);
      if (!monthlyData[month]) {
        monthlyData[month] = { income: 0, expense: 0 };
      }
      if (t.type === "income") monthlyData[month].income += t.amount;
      else monthlyData[month].expense += t.amount;
    });

    const months = Object.keys(monthlyData).sort();
    const incomeData = months.map(m => monthlyData[m].income);
    const expenseData = months.map(m => monthlyData[m].expense);

    monthlyBarChart = new Chart(barCanvas, {
      type: "bar",
      data: {
        labels: months.map(formatMonth),
        datasets: [
          {
            label: "Income (₹)",
            data: incomeData,
            backgroundColor: "#16A34A"
          },
          {
            label: "Expense (₹)",
            data: expenseData,
            backgroundColor: "#DC2626"
          }
        ]
      },
      options: {
        responsive: true,
        scales: {
          y: { beginAtZero: true }
        }
      }
    });
  }
}


// --------------------------------------------------------------------------
// 7. BUDGET PROGRESS & SAVINGS GOAL (Report 6.7 & Module 6)
// --------------------------------------------------------------------------

// Update overall monthly budget progress bar (Report 6.7)
function updateBudget() {
  const now = new Date();
  const monthKey = now.toISOString().slice(0, 7); // e.g. "2026-10"

  const spent = transactions
    .filter(function (t) { return t.type === "expense" && t.date.startsWith(monthKey); })
    .reduce(function (sum, t) { return sum + t.amount; }, 0);

  const percent = overallBudget > 0 ? Math.round((spent / overallBudget) * 100) : 0;
  const barWidth = Math.min(percent, 100);

  const bar = document.getElementById("overallBudgetBar");
  const summarySpan = document.getElementById("overallBudgetSummary");
  const badgeDiv = document.getElementById("overallBudgetBadge");

  bar.style.width = barWidth + "%";

  // Exact threshold classification from Report 6.7 table:
  // Below 70% -> "ok" (Green / You are doing well)
  // 70% to 89% -> "warn" (Orange / Careful, close to limit)
  // 90% and above -> "danger" (Red / Budget almost finished or exceeded)
  let statusClass = "ok";
  let statusText = `✓ Doing Well (${percent}%)`;
  if (percent >= 90) {
    statusClass = "danger";
    statusText = `⚠️ High Alert (${percent}%)`;
  } else if (percent >= 70) {
    statusClass = "warn";
    statusText = `⚡ Close to Limit (${percent}%)`;
  }

  bar.className = "fill " + statusClass;
  summarySpan.textContent = `Spent ${money(spent)} of ${money(overallBudget)} for ${formatMonth(monthKey)}`;
  badgeDiv.innerHTML = `<span class="status-badge ${statusClass}">${statusText}</span>`;

  // Render category-wise budget progress
  renderCategoryBudgets(monthKey);
}

// Category budgets rendering
function renderCategoryBudgets(monthKey) {
  const listEl = document.getElementById("categoryBudgetList");
  if (!listEl) return;

  const monthExpenses = {};
  transactions.forEach(t => {
    if (t.type === "expense" && t.date.startsWith(monthKey)) {
      monthExpenses[t.category] = (monthExpenses[t.category] || 0) + t.amount;
    }
  });

  let html = "";
  for (const cat in categoryBudgets) {
    const limit = categoryBudgets[cat];
    const spent = monthExpenses[cat] || 0;
    const percent = Math.round((spent / limit) * 100);

    let cls = "ok";
    let badgeText = `✓ ${money(Math.max(0, limit - spent))} left`;

    if (spent > limit) {
      cls = "danger";
      badgeText = `⚠️ Exceeded by ${money(spent - limit)}`;
    } else if (percent >= 70) {
      cls = "warn";
      badgeText = `⚡ ${percent}% used`;
    }

    html += `
      <div class="budget-item">
        <div class="budget-top">
          <div>
            <strong>${escapeHtml(cat)}</strong>
            <span style="color: var(--muted); margin-left: 8px;">(${money(spent)} / ${money(limit)})</span>
          </div>
          <div>
            <span class="status-badge ${cls}">${badgeText}</span>
          </div>
        </div>
        <div class="bar">
          <div class="fill ${cls}" style="width: ${Math.min(percent, 100)}%"></div>
        </div>
      </div>`;
  }
  listEl.innerHTML = html;
}

// Set Overall Budget form handler
document.getElementById("overallBudgetForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const val = Number(document.getElementById("overallBudgetInput").value);
  if (val > 0) {
    overallBudget = val;
    saveData();
    updateBudget();
    alert(`Monthly overall budget updated to ${money(val)}!`);
    this.reset();
  }
});

// Set Category Budget form handler
document.getElementById("categoryBudgetForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const cat = document.getElementById("budgetCategorySelect").value;
  const limit = Number(document.getElementById("categoryBudgetLimitInput").value);
  if (limit > 0) {
    categoryBudgets[cat] = limit;
    saveData();
    updateBudget();
    alert(`Category budget for ${cat} updated to ${money(limit)}!`);
    this.reset();
  }
});

// Update Savings Goal (Report Module 6)
function updateSavingsGoal() {
  const titleEl = document.getElementById("displayGoalTitle");
  const summaryEl = document.getElementById("displayGoalSummary");
  const badgeEl = document.getElementById("goalBadge");
  const barEl = document.getElementById("goalProgressBar");

  if (!titleEl) return;

  const percent = savingsGoal.target > 0 ? Math.round((savingsGoal.saved / savingsGoal.target) * 100) : 0;
  titleEl.textContent = savingsGoal.title;
  summaryEl.textContent = `Saved ${money(savingsGoal.saved)} of target ${money(savingsGoal.target)}`;
  badgeEl.innerHTML = `<span class="status-badge ok">${percent}% Reached</span>`;
  barEl.style.width = Math.min(percent, 100) + "%";
}

document.getElementById("savingsGoalForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const title = document.getElementById("goalTitleInput").value.trim();
  const target = Number(document.getElementById("goalTargetInput").value);
  const saved = Number(document.getElementById("goalSavedInput").value);

  if (title && target > 0) {
    savingsGoal = { title, target, saved: Math.max(0, saved) };
    saveData();
    updateSavingsGoal();
    alert(`Savings goal updated!`);
    this.reset();
  }
});


// --------------------------------------------------------------------------
// 8. THEME TOGGLE & CSV EXPORT (Report 6.8 & Module 8)
// --------------------------------------------------------------------------

// Theme toggle button logic (Report 6.8)
const toggleBtn = document.getElementById("themeToggleBtn");
toggleBtn.addEventListener("click", function () {
  document.body.classList.toggle("dark");
  const isDark = document.body.classList.contains("dark");
  toggleBtn.textContent = isDark ? "☀️" : "🌙";
  localStorage.setItem("pfms_theme", isDark ? "dark" : "light");
  drawCharts(); // Redraw charts with crisp background in theme
});

// Load saved theme on startup
function initTheme() {
  const savedTheme = localStorage.getItem("pfms_theme");
  if (savedTheme === "dark") {
    document.body.classList.add("dark");
    toggleBtn.textContent = "☀️";
  } else {
    document.body.classList.remove("dark");
    toggleBtn.textContent = "🌙";
  }
}

// Export to CSV (Report Module 8)
function exportToCSV() {
  if (transactions.length === 0) {
    alert("No transactions available to export!");
    return;
  }

  const headers = ["ID", "Date", "Title", "Type", "Category", "Amount", "Note"];
  const rows = transactions.map(t => [
    t.id,
    `"${t.date}"`,
    `"${(t.title || "").replace(/"/g, '""')}"`,
    `"${t.type}"`,
    `"${t.category}"`,
    t.amount,
    `"${(t.note || "").replace(/"/g, '""')}"`
  ]);

  const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `PFMS_Transactions_${new Date().toISOString().split("T")[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Reset sample data
function resetToSampleData() {
  if (confirm("Reset all transactions, budget and savings targets to default sample values?")) {
    transactions = JSON.parse(JSON.stringify(sampleData));
    overallBudget = 25000;
    categoryBudgets = JSON.parse(JSON.stringify(defaultCategoryBudgets));
    savingsGoal = JSON.parse(JSON.stringify(defaultSavingsGoal));
    saveData();

    // Clear filters
    document.getElementById("searchBox").value = "";
    document.getElementById("typeFilter").value = "all";
    document.getElementById("categoryFilter").value = "all";

    updateMonthFilterOptions();
    render();
  }
}


// --------------------------------------------------------------------------
// 9. MONTH FILTER SELECTOR
// --------------------------------------------------------------------------

function updateMonthFilterOptions() {
  const monthFilter = document.getElementById("monthFilter");
  if (!monthFilter) return;

  const currentSelection = monthFilter.value || "all";
  const monthsSet = new Set();

  transactions.forEach(t => {
    if (t.date && t.date.length >= 7) {
      monthsSet.add(t.date.slice(0, 7));
    }
  });

  const sortedMonths = Array.from(monthsSet).sort().reverse();
  let html = `<option value="all">All Time</option>`;
  sortedMonths.forEach(m => {
    html += `<option value="${m}">${formatMonth(m)}</option>`;
  });

  monthFilter.innerHTML = html;
  if (monthsSet.has(currentSelection) || currentSelection === "all") {
    monthFilter.value = currentSelection;
  } else {
    monthFilter.value = "all";
  }
}


// --------------------------------------------------------------------------
// 10. MASTER RENDER FUNCTION (Report 6.9)
// --------------------------------------------------------------------------

// This single function re-draws everything (Report 6.9)
function render() {
  const totals = calculateTotals();

  // Summary cards (Report 6.9)
  document.getElementById("income").textContent = money(totals.income);
  document.getElementById("expenses").textContent = money(totals.expense);
  document.getElementById("balance").textContent = money(totals.balance);
  document.getElementById("rate").textContent = totals.rate + "%";

  updateFinancialInsights(totals); // redraws insights strip
  renderRecentTable(totals.list);  // redraws recent transactions
  applyFilters();                  // redraws the history table
  updateBudget();                  // redraws the budget bar
  updateSavingsGoal();             // redraws savings target
  drawCharts();                    // redraws the charts
}


// --------------------------------------------------------------------------
// 11. NAVIGATION & EVENT ATTACHMENTS
// --------------------------------------------------------------------------

// Dashboard month filter change
document.getElementById("monthFilter").addEventListener("change", render);

// Transaction search and filter listeners (Report 6.5)
document.getElementById("searchBox").addEventListener("input", applyFilters);
document.getElementById("typeFilter").addEventListener("change", applyFilters);
document.getElementById("categoryFilter").addEventListener("change", applyFilters);

// Action buttons
document.getElementById("exportCsvBtn").addEventListener("click", exportToCSV);
document.getElementById("resetDataBtn").addEventListener("click", resetToSampleData);

// Sidebar page switching (Dashboard, Transactions, Budget, Reports)
const navButtons = document.querySelectorAll(".nav-btn");
const pages = document.querySelectorAll(".page");

navButtons.forEach(btn => {
  btn.addEventListener("click", function () {
    pages.forEach(p => p.classList.add("hidden"));
    navButtons.forEach(b => b.classList.remove("active"));

    const targetPage = document.getElementById(btn.dataset.page);
    if (targetPage) {
      targetPage.classList.remove("hidden");
      btn.classList.add("active");
    }
  });
});


// --------------------------------------------------------------------------
// 12. INITIALIZATION ON PAGE LOAD
// --------------------------------------------------------------------------

initTheme();
setDefaultDate();
updateMonthFilterOptions();
render();
