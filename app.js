// =========================
// APP.JS - Portfolio Dashboard
// =========================

// ---------- Global Variables ----------
const tabs = document.querySelectorAll(".nav-btn");
const tabViews = document.querySelectorAll(".tab-view");

const sidebar = document.getElementById("sidebar");
const hamburgerMobile = document.getElementById("hamburger-mobile");
const resetDBBtn = document.getElementById("reset-database-btn");

const transactionsTableBody = document.getElementById(
  "transactions-table-body",
);
const recentTransactionsBody = document.getElementById(
  "recent-transactions-body",
);
const portfolioTableBody = document.getElementById("portfolio-table-body");

const kpiTotalDeposits = document.getElementById("kpi-total-deposits");
const kpiTotalInvestments = document.getElementById("kpi-total-investments");
const kpiPortfolioValue = document.getElementById("kpi-portfolio-value");
const kpiPnL = document.getElementById("kpi-pnl");

const exportBtn = document.getElementById("export-json-btn");
const importJsonBtn = document.getElementById("import-json-btn");
const importInput = document.getElementById("import-json-input");
const resetModal = document.getElementById("reset-modal");
const confirmResetBtn = document.getElementById("confirm-reset-btn");
const cancelResetBtn = document.getElementById("cancel-reset-btn");

const portfolioPerformanceChartCanvas = document.getElementById(
  "portfolio-performance-chart",
);
const depositsChartCanvas = document.getElementById("deposits-chart");
const allocationChartCanvas = document.getElementById("allocation-chart");

const transactionForm = document.getElementById("transaction-form");
const txDate = document.getElementById("tx-date");
const txType = document.getElementById("tx-type");
const txCategory = document.getElementById("tx-category");
const txAsset = document.getElementById("tx-asset");
const txAmount = document.getElementById("tx-amount");

const categoriesList = document.getElementById("categories-list");
const newCategoryName = document.getElementById("new-category-name");
const addCategoryBtn = document.getElementById("add-category-btn");

let transactions = [];
let categories = ["Investment Funds", "Stocks", "Gold", "External Investments"];
let editingIndex = -1;
let chartInstances = { performance: null, deposits: null, allocation: null };

// ---------- UTILITIES ----------
function saveData() {
  localStorage.setItem("transactions", JSON.stringify(transactions));
  localStorage.setItem("categories", JSON.stringify(categories));
}

function loadData() {
  transactions = JSON.parse(localStorage.getItem("transactions")) || [];
  categories = JSON.parse(localStorage.getItem("categories")) || [
    "Investment Funds",
    "Stocks",
    "Gold",
    "External Investments",
  ];
}

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");

      const target = tab.dataset.tab;
      tabViews.forEach((view) => view.classList.remove("active"));
      document.getElementById(`tab-${target}`).classList.add("active");
      sidebar.classList.remove("open");
    });
  });

// hamburger.addEventListener("click", () => {
//   sidebar.classList.toggle("open");
// });

hamburgerMobile.addEventListener("click", () => {
  sidebar.classList.toggle("open");
});

window.addEventListener("click", (event) => {
  if (event.target === resetModal) {
    resetModal.style.display = "none";
  }
});

// ---------- RENDER FUNCTIONS ----------
function renderCategories() {
  txCategory.innerHTML = "";
  categories.forEach((cat) => {
    const option = document.createElement("option");
    option.value = cat;
    option.textContent = cat;
    txCategory.appendChild(option);
  });
}

function renderCategoriesList() {
  const tbody = document.getElementById("categories-list");
  tbody.innerHTML = "";
  categories.forEach((cat, index) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${cat}</td>
      <td>
        <button onclick="editCategory(${index})">Edit</button>
        <button onclick="deleteCategory(${index})" class="danger-btn">Delete</button>
      </td>
    `;
    tbody.appendChild(row);
  });
}

function renderTransactions() {
  // Clear tables
  transactionsTableBody.innerHTML = "";
  recentTransactionsBody.innerHTML = "";

  transactions.forEach((tx, index) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${tx.date}</td>
      <td>${tx.type}</td>
      <td>${tx.category}</td>
      <td>${tx.asset}</td>
      <td>${tx.amount}</td>
      <td>
        <button onclick="editTransaction(${index})">Edit</button>
        <button onclick="deleteTransaction(${index})">Delete</button>
      </td>
    `;
    transactionsTableBody.appendChild(row);
  });

  // Recent Transactions (last 3)
  transactions
    .slice(-3)
    .reverse()
    .forEach((tx) => {
      const row = document.createElement("tr");
      row.innerHTML = `
      <td>${tx.date}</td>
      <td>${tx.type}</td>
      <td>${tx.category}</td>
      <td>${tx.asset}</td>
      <td>${tx.amount}</td>
      <td>${tx.type === "deposit" ? "✅" : "—"}</td>
    `;
      recentTransactionsBody.appendChild(row);
    });
}

function renderPortfolio() {
  portfolioTableBody.innerHTML = "";
  const portfolioMap = {};

  transactions.forEach((tx) => {
    if (tx.type !== "investment") return;
    const key = `${tx.category}-${tx.asset}`;
    if (!portfolioMap[key]) {
      portfolioMap[key] = {
        category: tx.category,
        asset: tx.asset,
        quantity: 0,
        totalCost: 0,
        avgCost: 0,
      };
    }
    const prev = portfolioMap[key];
    prev.totalCost += Number(tx.amount);
    prev.quantity += 1;
    prev.avgCost = prev.totalCost / prev.quantity;
  });

  Object.values(portfolioMap).forEach((p) => {
    // Simulate current price with some random variation for demo
    const priceVariation = 0.8 + Math.random() * 0.4; // 80% to 120% of avg cost
    const currentPrice = p.avgCost * priceVariation;
    const currentValue = currentPrice * p.quantity;
    const totalCost = p.avgCost * p.quantity;
    const pnl = currentValue - totalCost;
    const pnlPercent = ((pnl / totalCost) * 100).toFixed(2);
    
    const row = document.createElement("tr");
    row.className = pnl >= 0 ? "profit" : "loss";
    row.innerHTML = `
      <td>${p.category}</td>
      <td>${p.asset}</td>
      <td>${p.quantity}</td>
      <td>$${p.avgCost.toFixed(2)}</td>
      <td>$${currentPrice.toFixed(2)}</td>
      <td>$${pnl.toFixed(2)} (${pnlPercent}%)</td>
    `;
    portfolioTableBody.appendChild(row);
  });
}

function renderKPIs() {
  const totalDeposits = transactions
    .filter((tx) => tx.type === "deposit")
    .reduce((sum, tx) => sum + Number(tx.amount), 0);
  const totalInvestments = transactions
    .filter((tx) => tx.type === "investment")
    .reduce((sum, tx) => sum + Number(tx.amount), 0);
  
  // Calculate current portfolio value with simulated gains/losses
  let portfolioValue = totalDeposits;
  const portfolioMap = {};
  
  transactions.forEach((tx) => {
    if (tx.type === "investment") {
      const key = `${tx.category}-${tx.asset}`;
      if (!portfolioMap[key]) {
        portfolioMap[key] = { totalCost: 0, quantity: 0 };
      }
      portfolioMap[key].totalCost += Number(tx.amount);
      portfolioMap[key].quantity += 1;
    } else if (tx.type === "withdrawal") {
      portfolioValue -= Number(tx.amount);
    }
  });
  
  // Add current value of investments with simulated returns
  Object.values(portfolioMap).forEach(p => {
    const avgCost = p.totalCost / p.quantity;
    const priceVariation = 0.9 + Math.random() * 0.2; // 90% to 110% of avg cost
    const currentValue = avgCost * priceVariation * p.quantity;
    portfolioValue += currentValue;
  });
  
  const totalCost = totalDeposits + totalInvestments;
  const pnl = portfolioValue - totalCost;
  const pnlPercent = totalCost === 0 ? 0 : ((pnl / totalCost) * 100).toFixed(2);

  kpiTotalDeposits.textContent = "$" + totalDeposits.toFixed(2);
  kpiTotalInvestments.textContent = "$" + totalInvestments.toFixed(2);
  kpiPortfolioValue.textContent = "$" + portfolioValue.toFixed(2);
  kpiPnL.textContent = (pnl >= 0 ? "+" : "") + pnlPercent + "%";
  kpiPnL.style.color = pnl >= 0 ? "#4caf50" : "#f44336";
}

function renderCharts() {
  // Destroy existing charts to prevent duplicates
  if (chartInstances.performance) chartInstances.performance.destroy();
  if (chartInstances.deposits) chartInstances.deposits.destroy();
  if (chartInstances.allocation) chartInstances.allocation.destroy();
  
  // Check if canvas elements exist
  if (!portfolioPerformanceChartCanvas || !depositsChartCanvas || !allocationChartCanvas) {
    console.error("Chart canvas elements not found");
    return;
  }
  
  // Portfolio Performance: Line chart of cumulative portfolio value over time
  const sortedTx = [...transactions].sort(
    (a, b) => new Date(a.date) - new Date(b.date),
  );
  const dates = [];
  const values = [];
  let cumulative = 0;
  sortedTx.forEach((tx) => {
    dates.push(tx.date);
    if (tx.type === "deposit" || tx.type === "investment") {
      cumulative += Number(tx.amount);
    } else if (tx.type === "withdrawal") {
      cumulative -= Number(tx.amount);
    }
    values.push(cumulative);
  });
  
  if (dates.length > 0) {
    chartInstances.performance = new Chart(portfolioPerformanceChartCanvas, {
      type: "line",
      data: {
        labels: dates,
        datasets: [
          {
            label: "Portfolio Value",
            data: values,
            borderColor: "#ffb300",
            backgroundColor: "rgba(255, 179, 0, 0.1)",
            fill: true,
            tension: 0.4
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true
          }
        },
        scales: {
          y: {
            beginAtZero: true
          }
        }
      }
    });
  }

  // Deposits Over Time: Bar chart of deposits
  const depositData = {};
  transactions
    .filter((tx) => tx.type === "deposit")
    .forEach((tx) => {
      depositData[tx.date] = (depositData[tx.date] || 0) + Number(tx.amount);
    });
  const depositLabels = Object.keys(depositData);
  const depositValues = Object.values(depositData);
  
  if (depositLabels.length > 0) {
    chartInstances.deposits = new Chart(depositsChartCanvas, {
      type: "bar",
      data: {
        labels: depositLabels,
        datasets: [
          {
            label: "Deposits",
            data: depositValues,
            backgroundColor: "#ffe082",
            borderColor: "#ffb300",
            borderWidth: 1
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true
          }
        },
        scales: {
          y: {
            beginAtZero: true
          }
        }
      }
    });
  }

  // Allocation: Pie chart of investments by category
  const allocationData = {};
  transactions
    .filter((tx) => tx.type === "investment")
    .forEach((tx) => {
      allocationData[tx.category] =
        (allocationData[tx.category] || 0) + Number(tx.amount);
    });
  const allocationLabels = Object.keys(allocationData);
  const allocationValues = Object.values(allocationData);
  
  if (allocationLabels.length > 0) {
    chartInstances.allocation = new Chart(allocationChartCanvas, {
      type: "pie",
      data: {
        labels: allocationLabels,
        datasets: [
          {
            data: allocationValues,
            backgroundColor: ["#ffb300", "#ffe082", "#fff8e1", "#ffa000", "#ff6f00"],
            borderWidth: 2,
            borderColor: "#fff"
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom'
          }
        }
      }
    });
  }
}

// ---------- TRANSACTION HANDLERS ----------
transactionForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const tx = {
    date: txDate.value,
    type: txType.value,
    category: txCategory.value,
    asset: txAsset.value,
    amount: Number(txAmount.value),
  };
  
  if (!tx.date || !tx.asset || !tx.amount) {
    alert("Please fill in all fields");
    return;
  }
  
  if (editingIndex >= 0) {
    transactions[editingIndex] = tx;
    editingIndex = -1;
  } else {
    transactions.push(tx);
  }
  
  saveData();
  renderAll();
  transactionForm.reset();
});

window.editTransaction = function (index) {
  const tx = transactions[index];
  txDate.value = tx.date;
  txType.value = tx.type;
  txCategory.value = tx.category;
  txAsset.value = tx.asset;
  txAmount.value = tx.amount;
  editingIndex = index;
};

window.deleteTransaction = function (index) {
  if (confirm("Are you sure you want to delete this transaction?")) {
    transactions.splice(index, 1);
    saveData();
    renderAll();
  }
};

let editingCategoryIndex = -1;

window.editCategory = function (index) {
  const cat = categories[index];
  document.getElementById("new-category-name").value = cat;
  editingCategoryIndex = index;
  document.getElementById("add-category-btn").textContent = "Update Category";
};

window.deleteCategory = function (index) {
  categories.splice(index, 1);
  saveData();
  renderCategories();
  renderCategoriesList();
};

addCategoryBtn.addEventListener("click", () => {
  const newCat = newCategoryName.value.trim();
  if (!newCat) {
    alert("Please enter a category name");
    return;
  }
  
  if (editingCategoryIndex >= 0) {
    categories[editingCategoryIndex] = newCat;
    editingCategoryIndex = -1;
    addCategoryBtn.textContent = "Add Category";
  } else if (!categories.includes(newCat)) {
    categories.push(newCat);
  } else {
    alert("Category already exists");
    return;
  }
  
  saveData();
  renderCategories();
  renderCategoriesList();
  newCategoryName.value = "";
});

newCategoryName.addEventListener("input", () => {
  if (
    editingCategoryIndex >= 0 &&
    newCategoryName.value.trim() !== categories[editingCategoryIndex]
  ) {
    editingCategoryIndex = -1;
    addCategoryBtn.textContent = "Add Category";
  }
});

// ---------- IMPORT / EXPORT ----------
exportBtn.addEventListener("click", () => {
  const dataStr = JSON.stringify({ transactions, categories }, null, 2);
  const blob = new Blob([dataStr], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "portfolio_data.json";
  a.click();
  URL.revokeObjectURL(url);
});

importJsonBtn.addEventListener("click", () => {
  importInput.click();
});

importInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (file) {
    handleFile(file);
  }
});

function handleFile(file) {
  const reader = new FileReader();
  reader.onload = function (event) {
    try {
      const json = JSON.parse(event.target.result);
      if (json.transactions) transactions = json.transactions;
      if (json.categories) categories = json.categories;
      saveData();
      renderAll();
      alert("Import Successful!");
    } catch (err) {
      console.error("Import error:", err);
      alert("Invalid JSON File");
    }
  };
  reader.onerror = function() {
    console.error("File read error");
    alert("Error reading file");
  };
  reader.readAsText(file);
}

// ---------- RESET DATABASE ----------
resetDBBtn.addEventListener("click", () => {
  resetModal.style.display = "block";
});

confirmResetBtn.addEventListener("click", () => {
  transactions = [];
  categories = ["Investment Funds", "Stocks", "Gold", "External Investments"];
  saveData();
  renderAll();
  renderCategories();
  resetModal.style.display = "none";
});

cancelResetBtn.addEventListener("click", () => {
  resetModal.style.display = "none";
});

// ---------- RENDER ALL ----------
function renderAll() {
  renderCategories();
  renderCategoriesList();
  renderTransactions();
  renderPortfolio();
  renderKPIs();
  renderCharts();
}

// ---------- INITIALIZE ----------
document.addEventListener("DOMContentLoaded", () => {
  console.log("App loading...");
  loadData();
  renderAll();
  console.log("App loaded successfully");
});
