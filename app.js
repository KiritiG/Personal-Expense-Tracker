"use strict";
// =====================================
// 1. TYPE DEFINITIONS
// =====================================
const categories = [
    "Food", "Travel", "Shopping",
    "Bills", "Education", "Other"
];
const paymentMethods = [
    "Cash", "Card", "UPI"
];
const STORAGE_KEY = "personalExpenses";
// =====================================
// 2. SAMPLE DATA
// =====================================
const sampleExpenses = [
    { id: 1, title: "Lunch", amount: 250, category: "Food", date: "2026-12-01", paymentMethod: "UPI" },
    { id: 2, title: "Bus Ticket", amount: 100, category: "Travel", date: "2026-12-02", paymentMethod: "Cash" },
    { id: 3, title: "Shoes", amount: 1500, category: "Shopping", date: "2026-12-03", paymentMethod: "Card" },
    { id: 4, title: "Electricity", amount: 1200, category: "Bills", date: "2026-12-04", paymentMethod: "UPI" },
    { id: 5, title: "Books", amount: 800, category: "Education", date: "2026-12-05", paymentMethod: "Cash" },
    { id: 6, title: "Movie", amount: 300, category: "Other", date: "2026-12-06", paymentMethod: "UPI" },
    { id: 7, title: "Dinner", amount: 450, category: "Food", date: "2026-11-15", paymentMethod: "Card" },
    { id: 8, title: "Taxi", amount: 350, category: "Travel", date: "2026-11-20", paymentMethod: "UPI" }
];
// =====================================
// 3. VALIDATION
// =====================================
function isValidDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }
    const date = new Date(value + "T00:00:00");
    if (Number.isNaN(date.getTime())) {
        return false;
    }
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}` === value;
}
function isExpense(value) {
    if (typeof value !== "object" || value === null) {
        return false;
    }
    const item = value;
    return (typeof item.id === "number" &&
        Number.isSafeInteger(item.id) &&
        item.id > 0 &&
        typeof item.title === "string" &&
        item.title.trim().length > 0 &&
        typeof item.amount === "number" &&
        Number.isFinite(item.amount) &&
        item.amount > 0 &&
        categories.includes(item.category) &&
        typeof item.date === "string" &&
        isValidDate(item.date) &&
        paymentMethods.includes(item.paymentMethod));
}
// =====================================
// 4. LOCAL STORAGE
// =====================================
function loadExpenses() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved === null) {
            return [...sampleExpenses];
        }
        const parsed = JSON.parse(saved);
        if (!Array.isArray(parsed)) {
            return [];
        }
        if (!parsed.every(isExpense)) {
            return [];
        }
        const ids = parsed.map(item => item.id);
        if (new Set(ids).size !== ids.length) {
            return [];
        }
        return parsed;
    }
    catch (error) {
        console.error("Unable to load expenses:", error);
        return [];
    }
}
let expenses = loadExpenses();
let editingId = null;
function saveExpenses() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
    }
    catch (error) {
        console.error("Unable to save expenses:", error);
        alert("Expenses could not be saved in browser storage.");
    }
}
// =====================================
// 5. CRUD OPERATIONS
// =====================================
function addExpense(id, data) {
    if (expenses.some(expense => expense.id === id)) {
        return false;
    }
    const newExpense = { id, ...data };
    if (!isExpense(newExpense)) {
        return false;
    }
    expenses.push(newExpense);
    saveExpenses();
    renderAll();
    return true;
}
function updateExpense(id, data) {
    const expense = expenses.find(item => item.id === id);
    if (!expense) {
        return false;
    }
    const updated = { id, ...data };
    if (!isExpense(updated)) {
        return false;
    }
    Object.assign(expense, updated);
    saveExpenses();
    renderAll();
    return true;
}
function deleteExpense(id) {
    const expense = expenses.find(item => item.id === id);
    if (!expense) {
        return false;
    }
    if (!confirm(`Delete "${expense.title}"?`)) {
        return false;
    }
    expenses = expenses.filter(item => item.id !== id);
    saveExpenses();
    resetForm();
    renderAll();
    return true;
}
// =====================================
// 6. CALCULATIONS
// =====================================
function getTotalExpenses() {
    return expenses.reduce((total, expense) => total + expense.amount, 0);
}
function getHighestExpense() {
    return expenses.reduce((highest, expense) => Math.max(highest, expense.amount), 0);
}
function getTransactionCount() {
    return expenses.length;
}
function formatMoney(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(amount);
}
// =====================================
// 7. DOM ELEMENTS
// =====================================
function getElement(id) {
    const element = document.getElementById(id);
    if (!element) {
        throw new Error(`Missing HTML element: ${id}`);
    }
    return element;
}
const form = getElement("expenseForm");
const titleInput = getElement("title");
const amountInput = getElement("amount");
const categoryInput = getElement("category");
const dateInput = getElement("date");
const paymentInput = getElement("paymentMethod");
const searchInput = getElement("searchInput");
const categoryFilter = getElement("categoryFilter");
const monthFilter = getElement("monthFilter");
const sortInput = getElement("sortBy");
const tableBody = getElement("expenseTable");
const emptyMessage = getElement("emptyMessage");
const monthlySummary = getElement("monthlySummary");
// =====================================
// 8. READ FORM DATA
// =====================================
function readForm() {
    const title = titleInput.value.trim();
    const amount = Number(amountInput.value);
    const category = categoryInput.value;
    const date = dateInput.value;
    const paymentMethod = paymentInput.value;
    if (!title ||
        !amountInput.value.trim() ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !isValidDate(date) ||
        !categories.includes(category) ||
        !paymentMethods.includes(paymentMethod)) {
        alert("Please enter valid expense details.");
        return null;
    }
    return {
        title,
        amount,
        category: category,
        date,
        paymentMethod: paymentMethod
    };
}
// =====================================
// 9. FORM SUBMISSION
// =====================================
form.addEventListener("submit", event => {
    event.preventDefault();
    const data = readForm();
    if (!data) {
        return;
    }
    let success;
    if (editingId !== null) {
        success = updateExpense(editingId, data);
    }
    else {
        const nextId = expenses.reduce((max, item) => Math.max(max, item.id), 0) + 1;
        success = addExpense(nextId, data);
    }
    if (success) {
        resetForm();
    }
    else {
        alert("Unable to save this expense.");
    }
});
function resetForm() {
    form.reset();
    editingId = null;
    getElement("formHeading").textContent =
        "Add Expense";
    getElement("submitButton").textContent =
        "Add Expense";
    getElement("cancelEdit")
        .classList.add("d-none");
}
function editExpense(id) {
    const expense = expenses.find(item => item.id === id);
    if (!expense) {
        return;
    }
    editingId = id;
    titleInput.value = expense.title;
    amountInput.value = String(expense.amount);
    categoryInput.value = expense.category;
    dateInput.value = expense.date;
    paymentInput.value = expense.paymentMethod;
    getElement("formHeading").textContent =
        "Edit Expense";
    getElement("submitButton").textContent =
        "Update Expense";
    getElement("cancelEdit")
        .classList.remove("d-none");
    form.scrollIntoView({ behavior: "smooth" });
}
getElement("cancelEdit")
    .addEventListener("click", resetForm);
// =====================================
// 10. SEARCH, FILTER AND SORT
// =====================================
function getVisibleExpenses() {
    const search = searchInput.value.toLowerCase().trim();
    const category = categoryFilter.value;
    const month = monthFilter.value;
    const filtered = expenses.filter(expense => {
        const matchesSearch = expense.title.toLowerCase().includes(search) ||
            expense.category.toLowerCase().includes(search);
        const matchesCategory = !category || expense.category === category;
        const matchesMonth = !month || expense.date.startsWith(month + "-");
        return matchesSearch &&
            matchesCategory &&
            matchesMonth;
    });
    const sorted = [...filtered];
    switch (sortInput.value) {
        case "amount-asc":
            sorted.sort((a, b) => a.amount - b.amount);
            break;
        case "amount-desc":
            sorted.sort((a, b) => b.amount - a.amount);
            break;
        case "date-asc":
            sorted.sort((a, b) => a.date.localeCompare(b.date));
            break;
        default:
            sorted.sort((a, b) => b.date.localeCompare(a.date));
    }
    return sorted;
}
// =====================================
// 11. RENDER DASHBOARD
// =====================================
function renderDashboard() {
    getElement("totalExpenses").textContent =
        formatMoney(getTotalExpenses());
    getElement("transactionCount").textContent =
        String(getTransactionCount());
    getElement("highestExpense").textContent =
        formatMoney(getHighestExpense());
}
// =====================================
// 12. RENDER TRANSACTIONS
// =====================================
function createCell(row, text) {
    const cell = row.insertCell();
    cell.textContent = text;
}
function renderExpenses() {
    tableBody.replaceChildren();
    const visible = getVisibleExpenses();
    emptyMessage.classList.toggle("d-none", visible.length > 0);
    emptyMessage.textContent =
        expenses.length === 0
            ? "No transactions yet. Add your first expense."
            : "No matching expenses found.";
    visible.forEach(expense => {
        const row = document.createElement("tr");
        createCell(row, expense.title);
        createCell(row, formatMoney(expense.amount));
        createCell(row, expense.category);
        createCell(row, expense.date);
        createCell(row, expense.paymentMethod);
        const actions = row.insertCell();
        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.className = "btn btn-warning btn-sm me-2";
        editButton.type = "button";
        editButton.addEventListener("click", () => {
            editExpense(expense.id);
        });
        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "btn btn-danger btn-sm";
        deleteButton.type = "button";
        deleteButton.addEventListener("click", () => {
            deleteExpense(expense.id);
        });
        actions.append(editButton, deleteButton);
        tableBody.appendChild(row);
    });
}
// =====================================
// 13. MONTHLY SUMMARY
// =====================================
function renderMonthlySummary() {
    monthlySummary.replaceChildren();
    const selectedMonth = monthFilter.value ||
        new Date().toLocaleDateString("en-CA", {
            year: "numeric",
            month: "2-digit"
        }).slice(0, 7);
    const monthlyExpenses = expenses.filter(expense => expense.date.startsWith(selectedMonth + "-"));
    const totals = monthlyExpenses.reduce((summary, expense) => {
        summary[expense.category] += expense.amount;
        return summary;
    }, {
        Food: 0,
        Travel: 0,
        Shopping: 0,
        Bills: 0,
        Education: 0,
        Other: 0
    });
    const heading = document.createElement("p");
    heading.textContent = `Summary for ${selectedMonth}`;
    monthlySummary.appendChild(heading);
    if (monthlyExpenses.length === 0) {
        const message = document.createElement("p");
        message.textContent = "No expenses for this month.";
        monthlySummary.appendChild(message);
        return;
    }
    categories.forEach(category => {
        if (totals[category] > 0) {
            const item = document.createElement("p");
            item.textContent =
                `${category}: ${formatMoney(totals[category])}`;
            monthlySummary.appendChild(item);
        }
    });
}
// =====================================
// 14. UPDATE COMPLETE UI
// =====================================
function renderAll() {
    renderDashboard();
    renderExpenses();
    renderMonthlySummary();
}
// =====================================
// 15. FILTER EVENT LISTENERS
// =====================================
searchInput.addEventListener("input", renderExpenses);
categoryFilter.addEventListener("change", renderExpenses);
monthFilter.addEventListener("change", () => {
    renderExpenses();
    renderMonthlySummary();
});
sortInput.addEventListener("change", renderExpenses);
// =====================================
// 16. INITIALIZE APPLICATION
// =====================================
renderAll();
