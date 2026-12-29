// =====================================
// 1. TYPE DEFINITIONS
// =====================================

type ExpenseCategory =
    | "Food"
    | "Travel"
    | "Shopping"
    | "Bills"
    | "Education"
    | "Other";

type PaymentMethod = "Cash" | "Card" | "UPI";

interface Expense {
    id: number;
    title: string;
    amount: number;
    category: ExpenseCategory;
    date: string;
    paymentMethod: PaymentMethod;
}

type ExpenseInput = Omit<Expense, "id">;

const categories: ExpenseCategory[] = [
    "Food", "Travel", "Shopping",
    "Bills", "Education", "Other"
];

const paymentMethods: PaymentMethod[] = [
    "Cash", "Card", "UPI"
];

const STORAGE_KEY = "personalExpenses";

// =====================================
// 2. SAMPLE DATA
// =====================================

const sampleExpenses: Expense[] = [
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

function isValidDate(value: string): boolean {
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

function isExpense(value: unknown): value is Expense {
    if (typeof value !== "object" || value === null) {
        return false;
    }

    const item = value as Record<string, unknown>;

    return (
        typeof item.id === "number" &&
        Number.isSafeInteger(item.id) &&
        item.id > 0 &&
        typeof item.title === "string" &&
        item.title.trim().length > 0 &&
        typeof item.amount === "number" &&
        Number.isFinite(item.amount) &&
        item.amount > 0 &&
        categories.includes(item.category as ExpenseCategory) &&
        typeof item.date === "string" &&
        isValidDate(item.date) &&
        paymentMethods.includes(item.paymentMethod as PaymentMethod)
    );
}

// =====================================
// 4. LOCAL STORAGE
// =====================================

function loadExpenses(): Expense[] {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved === null) {
            return [...sampleExpenses];
        }

        const parsed: unknown = JSON.parse(saved);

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
    } catch (error) {
        console.error("Unable to load expenses:", error);
        return [];
    }
}

let expenses: Expense[] = loadExpenses();
let editingId: number | null = null;

function saveExpenses(): void {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(expenses)
        );
    } catch (error) {
        console.error("Unable to save expenses:", error);
        alert("Expenses could not be saved in browser storage.");
    }
}

// =====================================
// 5. CRUD OPERATIONS
// =====================================

function addExpense(
    id: number,
    data: ExpenseInput
): boolean {
    if (expenses.some(expense => expense.id === id)) {
        return false;
    }

    const newExpense: Expense = { id, ...data };

    if (!isExpense(newExpense)) {
        return false;
    }

    expenses.push(newExpense);
    saveExpenses();
    renderAll();

    return true;
}

function updateExpense(
    id: number,
    data: ExpenseInput
): boolean {
    const expense = expenses.find(item => item.id === id);

    if (!expense) {
        return false;
    }

    const updated: Expense = { id, ...data };

    if (!isExpense(updated)) {
        return false;
    }

    Object.assign(expense, updated);

    saveExpenses();
    renderAll();

    return true;
}

function deleteExpense(id: number): boolean {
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

function getTotalExpenses(): number {
    return expenses.reduce(
        (total, expense) => total + expense.amount,
        0
    );
}

function getHighestExpense(): number {
    return expenses.reduce(
        (highest, expense) =>
            Math.max(highest, expense.amount),
        0
    );
}

function getTransactionCount(): number {
    return expenses.length;
}

function formatMoney(amount: number): string {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(amount);
}

// =====================================
// 7. DOM ELEMENTS
// =====================================

function getElement<T extends HTMLElement>(id: string): T {
    const element = document.getElementById(id);

    if (!element) {
        throw new Error(`Missing HTML element: ${id}`);
    }

    return element as T;
}

const form = getElement<HTMLFormElement>("expenseForm");

const titleInput = getElement<HTMLInputElement>("title");
const amountInput = getElement<HTMLInputElement>("amount");
const categoryInput = getElement<HTMLSelectElement>("category");
const dateInput = getElement<HTMLInputElement>("date");
const paymentInput = getElement<HTMLSelectElement>("paymentMethod");

const searchInput = getElement<HTMLInputElement>("searchInput");
const categoryFilter = getElement<HTMLSelectElement>("categoryFilter");
const monthFilter = getElement<HTMLInputElement>("monthFilter");
const sortInput = getElement<HTMLSelectElement>("sortBy");

const tableBody = getElement<HTMLTableSectionElement>("expenseTable");
const emptyMessage = getElement<HTMLElement>("emptyMessage");
const monthlySummary = getElement<HTMLElement>("monthlySummary");

// =====================================
// 8. READ FORM DATA
// =====================================

function readForm(): ExpenseInput | null {
    const title = titleInput.value.trim();
    const amount = Number(amountInput.value);
    const category = categoryInput.value;
    const date = dateInput.value;
    const paymentMethod = paymentInput.value;

    if (
        !title ||
        !amountInput.value.trim() ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !isValidDate(date) ||
        !categories.includes(category as ExpenseCategory) ||
        !paymentMethods.includes(paymentMethod as PaymentMethod)
    ) {
        alert("Please enter valid expense details.");
        return null;
    }

    return {
        title,
        amount,
        category: category as ExpenseCategory,
        date,
        paymentMethod: paymentMethod as PaymentMethod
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

    let success: boolean;

    if (editingId !== null) {
        success = updateExpense(editingId, data);
    } else {
        const nextId = expenses.reduce(
            (max, item) => Math.max(max, item.id),
            0
        ) + 1;

        success = addExpense(nextId, data);
    }

    if (success) {
        resetForm();
    } else {
        alert("Unable to save this expense.");
    }
});

function resetForm(): void {
    form.reset();
    editingId = null;

    getElement<HTMLElement>("formHeading").textContent =
        "Add Expense";

    getElement<HTMLButtonElement>("submitButton").textContent =
        "Add Expense";

    getElement<HTMLElement>("cancelEdit")
        .classList.add("d-none");
}

function editExpense(id: number): void {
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

    getElement<HTMLElement>("formHeading").textContent =
        "Edit Expense";

    getElement<HTMLButtonElement>("submitButton").textContent =
        "Update Expense";

    getElement<HTMLElement>("cancelEdit")
        .classList.remove("d-none");

    form.scrollIntoView({ behavior: "smooth" });
}

getElement<HTMLButtonElement>("cancelEdit")
    .addEventListener("click", resetForm);

// =====================================
// 10. SEARCH, FILTER AND SORT
// =====================================

function getVisibleExpenses(): Expense[] {
    const search = searchInput.value.toLowerCase().trim();
    const category = categoryFilter.value;
    const month = monthFilter.value;

    const filtered = expenses.filter(expense => {
        const matchesSearch =
            expense.title.toLowerCase().includes(search) ||
            expense.category.toLowerCase().includes(search);

        const matchesCategory =
            !category || expense.category === category;

        const matchesMonth =
            !month || expense.date.startsWith(month + "-");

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

function renderDashboard(): void {
    getElement<HTMLElement>("totalExpenses").textContent =
        formatMoney(getTotalExpenses());

    getElement<HTMLElement>("transactionCount").textContent =
        String(getTransactionCount());

    getElement<HTMLElement>("highestExpense").textContent =
        formatMoney(getHighestExpense());
}

// =====================================
// 12. RENDER TRANSACTIONS
// =====================================

function createCell(
    row: HTMLTableRowElement,
    text: string
): void {
    const cell = row.insertCell();
    cell.textContent = text;
}

function renderExpenses(): void {
    tableBody.replaceChildren();

    const visible = getVisibleExpenses();

    emptyMessage.classList.toggle(
        "d-none",
        visible.length > 0
    );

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

function renderMonthlySummary(): void {
    monthlySummary.replaceChildren();

    const selectedMonth =
        monthFilter.value ||
        new Date().toLocaleDateString("en-CA", {
            year: "numeric",
            month: "2-digit"
        }).slice(0, 7);

    const monthlyExpenses = expenses.filter(expense =>
        expense.date.startsWith(selectedMonth + "-")
    );

    const totals = monthlyExpenses.reduce(
        (summary, expense) => {
            summary[expense.category] += expense.amount;
            return summary;
        },
        {
            Food: 0,
            Travel: 0,
            Shopping: 0,
            Bills: 0,
            Education: 0,
            Other: 0
        } as Record<ExpenseCategory, number>
    );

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

function renderAll(): void {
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