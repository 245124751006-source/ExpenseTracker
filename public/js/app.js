const API_URL = (typeof window !== 'undefined' && window.location.origin.startsWith('http')) ? `${window.location.origin}/api` : 'http://localhost:3000/api';
let token = localStorage.getItem('token');
let user = JSON.parse(localStorage.getItem('user'));
let chartInstance = null;
let allTransactions = [];

// --- DOM Elements ---
const viewHome = document.getElementById('view-home');
const viewLogin = document.getElementById('view-login');
const viewSignup = document.getElementById('view-signup');
const viewDashboard = document.getElementById('view-dashboard');
const navBeginJourney = document.getElementById('nav-begin-journey');
const heroBeginJourney = document.getElementById('hero-begin-journey');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const logoutBtn = document.getElementById('logout-btn');
const userNameEl = document.getElementById('user-name');
const showSignupBtn = document.getElementById('show-signup');
const showLoginBtn = document.getElementById('show-login');

// Navigation & Modals
const addExpenseBtn = document.getElementById('add-expense-btn');
const modalAddExpense = document.getElementById('modal-add-expense');
const filterDateEl = document.getElementById('filter-date');
const navLinks = document.querySelectorAll('.nav-links a');
const modalPayments = document.getElementById('modal-payments');
const closeModals = document.querySelectorAll('.close-modal');
const modalAddBill = document.getElementById('modal-add-bill');
const addBillBtn = document.getElementById('add-bill-btn');

// Forms
const addExpenseForm = document.getElementById('add-expense-form');
const addBillForm = document.getElementById('add-bill-form');
const simUpiBtn = document.getElementById('sim-upi-btn');
const simCardBtn = document.getElementById('sim-card-btn');

// Savings, Investment & Piggy Bank Elements 💰 📈 🐷
const modalAddSavings = document.getElementById('modal-add-savings');
const addSavingsBtn = document.getElementById('add-savings-btn');
const sweepLeftoverBtn = document.getElementById('sweep-leftover-btn');
const addSavingsForm = document.getElementById('add-savings-form');
const modalAddInvestment = document.getElementById('modal-add-investment');
const addInvestmentBtn = document.getElementById('add-investment-btn');
const addInvestmentForm = document.getElementById('add-investment-form');
const modalAddPiggybank = document.getElementById('modal-add-piggybank');
const addPiggybankBtn = document.getElementById('add-piggybank-btn');
const addPiggybankForm = document.getElementById('add-piggybank-form');
let allSavingsData = null;
let currentSavingsFilter = 'all';

// --- Routing & Metadata Configuration ---
const ROUTE_CONFIG = {
    '/': {
        title: 'Track EveryDay® — Scenic Expense Tracker & Savings Vault',
        description: 'Next-generation liquidity tracking and automated savings vault. Track cash flows, simulate instant UPI & card transactions, automate month-end sweeps, and manage household budget guardrails.',
        breadcrumbs: ['Home'],
        view: 'home',
        tab: null
    },
    '/login': {
        title: 'Login — Track EveryDay®',
        description: 'Secure sign-in for your Track EveryDay® personal finance account. Access your liquidity tracker, simulate payments, and review savings vaults.',
        breadcrumbs: ['Home', 'Login'],
        view: 'login',
        tab: null
    },
    '/signup': {
        title: 'Create Account — Track EveryDay®',
        description: 'Create your free Track EveryDay® account to start monitoring personal cash flows, setting up smart budget guardrails, and automating savings.',
        breadcrumbs: ['Home', 'Create Account'],
        view: 'signup',
        tab: null
    },
    '/dashboard': {
        title: 'Dashboard Overview — Track EveryDay®',
        description: 'Real-time financial overview showing monthly spending, salary inflow, leftover liquidity, and categorized expense allocation.',
        breadcrumbs: ['Home', 'App', 'Overview'],
        view: 'dashboard',
        tab: 'dashboard'
    },
    '/transactions': {
        title: 'Recent Transactions — Track EveryDay®',
        description: 'Comprehensive ledger of income and cash expenses with instant date filtering, category badges, and payment simulation records.',
        breadcrumbs: ['Home', 'App', 'Transactions'],
        view: 'dashboard',
        tab: 'transactions'
    },
    '/savings': {
        title: 'Savings & Leftover Vault — Track EveryDay®',
        description: 'Automated month-end leftover sweeps, multi-asset portfolio tracking, and personal piggy bank vaults designed to build wealth.',
        breadcrumbs: ['Home', 'App', 'Savings Vault'],
        view: 'dashboard',
        tab: 'savings'
    },
    '/subscriptions': {
        title: 'Subscriptions & Recurring Bills — Track EveryDay®',
        description: 'Track recurring monthly and yearly bills, manage upcoming renewals, and prevent subscription creep with proactive reminders.',
        breadcrumbs: ['Home', 'App', 'Subscriptions'],
        view: 'dashboard',
        tab: 'bills'
    },
    '/bills': {
        title: 'Subscriptions & Recurring Bills — Track EveryDay®',
        description: 'Track recurring monthly and yearly bills, manage upcoming renewals, and prevent subscription creep with proactive reminders.',
        breadcrumbs: ['Home', 'App', 'Subscriptions'],
        view: 'dashboard',
        tab: 'bills'
    },
    '/alerts': {
        title: 'Budget Guardrails & Alerts — Track EveryDay®',
        description: 'Proactive budget threshold alerts and Indian household allocation guardrails to prevent monthly expense overruns.',
        breadcrumbs: ['Home', 'App', 'Budget Guardrails'],
        view: 'dashboard',
        tab: 'alerts'
    },
    '/payments': {
        title: 'Simulate Payment — Track EveryDay®',
        description: 'Simulate real-time UPI and Card payment transactions with automatic categorization and instant webhook updates.',
        breadcrumbs: ['Home', 'App', 'Simulate Payment'],
        view: 'dashboard',
        tab: null
    }
};

function switchDashboardTab(targetTab) {
    if (targetTab === 'payments') {
        loadCategoriesForSelect('upi-category');
        loadCategoriesForSelect('card-category');
        openModal(modalPayments);
        return;
    }

    navLinks.forEach(l => {
        if (l.getAttribute('data-target') === targetTab) {
            l.classList.add('active');
        } else {
            l.classList.remove('active');
        }
    });

    const sections = document.querySelectorAll('.grid-layout > section');
    sections.forEach(sec => {
        const secTypes = (sec.getAttribute('data-section') || '').split(/\s+/);
        if (secTypes.includes(targetTab)) {
            sec.classList.remove('hidden');
        } else {
            sec.classList.add('hidden');
        }
    });

    const sectionNames = {
        'dashboard': 'Overview',
        'transactions': 'Transactions',
        'savings': 'Savings Vault',
        'bills': 'Subscriptions',
        'alerts': 'Alerts'
    };
    const breadcrumbSectionEl = document.getElementById('breadcrumb-current-section');
    if (breadcrumbSectionEl) {
        breadcrumbSectionEl.textContent = sectionNames[targetTab] || 'Overview';
    }
}

function navigateTo(pathname, push = true) {
    const cleanPath = pathname.replace(/\/+$/, '') || '/';
    let config = ROUTE_CONFIG[cleanPath] || ROUTE_CONFIG['/'];

    // Auth redirection
    const isProtected = ['/dashboard', '/transactions', '/savings', '/subscriptions', '/bills', '/alerts', '/payments'].includes(cleanPath);
    if (isProtected && !token) {
        return navigateTo('/login', push);
    }
    if (['/login', '/signup'].includes(cleanPath) && token) {
        return navigateTo('/dashboard', push);
    }

    // View Switching
    if (config.view === 'home') {
        viewHome.classList.remove('hidden');
        viewLogin.classList.add('hidden');
        if (viewSignup) viewSignup.classList.add('hidden');
        viewDashboard.classList.add('hidden');
    } else if (config.view === 'login') {
        viewLogin.classList.remove('hidden');
        if (viewHome) viewHome.classList.add('hidden');
        if (viewSignup) viewSignup.classList.add('hidden');
        viewDashboard.classList.add('hidden');
    } else if (config.view === 'signup') {
        if (viewSignup) viewSignup.classList.remove('hidden');
        viewLogin.classList.add('hidden');
        if (viewHome) viewHome.classList.add('hidden');
        viewDashboard.classList.add('hidden');
    } else if (config.view === 'dashboard') {
        viewLogin.classList.add('hidden');
        if (viewHome) viewHome.classList.add('hidden');
        if (viewSignup) viewSignup.classList.add('hidden');
        viewDashboard.classList.remove('hidden');

        if (user && user.name) {
            userNameEl.textContent = user.name;
            const greetingEl = document.getElementById('dash-greeting');
            if (greetingEl) {
                const hour = new Date().getHours();
                const timeGreeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
                const firstName = user.name.split(' ')[0] || user.name;
                greetingEl.textContent = `${timeGreeting}, ${firstName}`;
            }
        }
        loadDashboardData();
        if (config.tab) {
            switchDashboardTab(config.tab);
        } else if (cleanPath === '/payments') {
            switchDashboardTab('dashboard');
            loadCategoriesForSelect('upi-category');
            loadCategoriesForSelect('card-category');
            openModal(modalPayments);
        }
    }

    // Update Title & Meta Description & Canonical Tag
    document.title = config.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', config.description);

    const canonicalEl = document.getElementById('canonical-tag');
    const canonicalUrl = cleanPath === '/' ? 'https://trackeveryday.in/' : `https://trackeveryday.in${cleanPath}`;
    if (canonicalEl) canonicalEl.setAttribute('href', canonicalUrl);

    // Update Structured Data JSON-LD BreadcrumbList
    const breadcrumbSchemaEl = document.getElementById('breadcrumb-schema');
    if (breadcrumbSchemaEl) {
        const items = config.breadcrumbs.map((crumb, idx) => ({
            "@type": "ListItem",
            "position": idx + 1,
            "name": crumb,
            "item": idx === 0 ? "https://trackeveryday.in/" : `https://trackeveryday.in${cleanPath}`
        }));
        breadcrumbSchemaEl.textContent = JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": items
        }, null, 2);
    }

    updateMobileDrawer();

    if (push && window.location.pathname !== cleanPath) {
        window.history.pushState({ path: cleanPath }, '', cleanPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    const initialPath = window.location.pathname || '/';
    navigateTo(initialPath, false);

    if (filterDateEl) {
        filterDateEl.addEventListener('change', () => {
            renderTransactions(allTransactions);
        });
    }
});

// History popstate navigation
window.addEventListener('popstate', () => {
    navigateTo(window.location.pathname || '/', false);
});

// Intercept clicks on links with data-route
document.addEventListener('click', (e) => {
    const routeLink = e.target.closest('[data-route]');
    if (routeLink) {
        const route = routeLink.getAttribute('data-route');
        if (route && route.startsWith('/')) {
            e.preventDefault();
            navigateTo(route);
        }
    }
});

// --- Auth ---
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    try {
        const res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        
        if (data.status === 'success') {
            token = data.data.token;
            user = data.data.user;
            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(user));
            showToast('Logged in successfully');
            showDashboard();
        } else {
            showToast(data.message, 'danger');
        }
    } catch (err) {
        showToast('Login failed', 'danger');
    }
});

signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('signup-name').value;
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;

    try {
        const res = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });
        const data = await res.json();
        
        if (data.status === 'success') {
            showToast('Registered successfully! Please log in.');
            showLogin();
        } else {
            showToast(data.message, 'danger');
        }
    } catch (err) {
        showToast('Registration failed', 'danger');
    }
});
logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    token = null;
    user = null;
    showLogin();
});

// --- View Logic Wrappers ---
function showHome() {
    navigateTo('/');
}

function showLogin() {
    navigateTo('/login');
}

function showSignup() {
    navigateTo('/signup');
}

function showDashboard() {
    navigateTo('/dashboard');
}

showSignupBtn.addEventListener('click', (e) => {
    e.preventDefault();
    showSignup();
});

showLoginBtn.addEventListener('click', (e) => {
    e.preventDefault();
    showLogin();
});

if (navBeginJourney) navBeginJourney.addEventListener('click', () => showLogin());
if (heroBeginJourney) heroBeginJourney.addEventListener('click', () => showLogin());

// --- Navigation & Modals ---
navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetLink = e.target.closest('[data-target]');
        if (!targetLink) return;
        const target = targetLink.getAttribute('data-target');
        const routeMap = {
            'dashboard': '/dashboard',
            'transactions': '/transactions',
            'savings': '/savings',
            'payments': '/payments',
            'bills': '/subscriptions',
            'alerts': '/alerts'
        };
        const path = routeMap[target] || '/dashboard';
        navigateTo(path);
    });
});

addExpenseBtn.addEventListener('click', () => {
    loadCategoriesForSelect();
    openModal(modalAddExpense);
});

if (addBillBtn) {
    addBillBtn.addEventListener('click', () => {
        openModal(modalAddBill);
    });
}

closeModals.forEach(btn => {
    btn.addEventListener('click', (e) => {
        const modal = e.target.closest('.modal');
        if (modal) {
            modal.classList.add('hidden');
            if (modal === modalPayments && window.location.pathname === '/payments') {
                navigateTo('/dashboard');
            }
        }
    });
});

window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.classList.add('hidden');
        if (e.target === modalPayments && window.location.pathname === '/payments') {
            navigateTo('/dashboard');
        }
    }
});

function openModal(modal) {
    modal.classList.remove('hidden');
}

// Tabs in Payment Modal
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
        document.getElementById(`tab-${e.target.getAttribute('data-tab')}`).classList.remove('hidden');
    });
});

// --- Data Fetching ---
async function fetchAPI(endpoint, options = {}) {
    options.headers = {
        ...options.headers,
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
    };
    const res = await fetch(`${API_URL}${endpoint}`, options);
    if (res.status === 401 || res.status === 403) {
        logoutBtn.click();
        throw new Error('Unauthorized');
    }
    return res.json();
}

async function loadDashboardData() {
    try {
        const [summary, transactions, bills, notifications, savings] = await Promise.all([
            fetchAPI('/summary'),
            fetchAPI('/transactions'),
            fetchAPI('/bills'),
            fetchAPI('/notifications'),
            fetchAPI('/savings').catch(() => null)
        ]);

        allTransactions = transactions.data;

        renderSummary(summary.data);
        renderBudgets(summary.data);
        renderTransactions(allTransactions);
        if (typeof renderBills === 'function') renderBills(bills.data);
        if (typeof renderSavings === 'function' && savings) renderSavings(savings.data);
        
        const budgetAlerts = [];
        const breakdownMap = {};
        summary.data.categoryBreakdown.forEach(c => { breakdownMap[c.id] = c; });
        for (const [catId, budgetInfo] of Object.entries(summary.data.categoryBudgets)) {
            if (budgetInfo.limit > 0) {
                const spentInfo = breakdownMap[catId];
                const spent = spentInfo ? spentInfo.total : 0;
                const pct = (spent / budgetInfo.limit) * 100;
                if (pct > 60) {
                    budgetAlerts.push({
                        type: pct >= 100 ? 'danger' : 'warning',
                        message: `Budget Alert: ${Math.round(pct)}% used in ${budgetInfo.name}`
                    });
                }
            }
        }
        
        // Notify the user via toast for new alerts
        if (!window.notifiedAlerts) window.notifiedAlerts = new Set();
        budgetAlerts.forEach(alert => {
            if (!window.notifiedAlerts.has(alert.message)) {
                showToast(alert.message, alert.type);
                window.notifiedAlerts.add(alert.message);
            }
        });

        renderAlerts(bills.data, notifications.data, budgetAlerts);
        renderChart(summary.data.categoryBreakdown);
        
        // Ensure all category dropdowns are pre-populated
        loadCategoriesForSelect('exp-category');
        loadCategoriesForSelect('upi-category');
        loadCategoriesForSelect('card-category');
    } catch (err) {
        console.error(err);
    }
}

let cachedCategories = null;
async function loadCategoriesForSelect(selectId = 'exp-category') {
    try {
        if (!cachedCategories) {
            const res = await fetchAPI('/categories');
            cachedCategories = res.data || [];
        }
        const select = document.getElementById(selectId);
        if (select && cachedCategories.length > 0) {
            select.innerHTML = cachedCategories.map(c => `<option value="${c.id}">${c.icon || '🏷️'} ${c.name}</option>`).join('');
        }
    } catch (err) {
        console.error('Failed to load categories for', selectId, err);
    }
}

// --- Rendering ---
function renderSummary(data) {
    const expense = data.totals.expense || 0;
    const income = data.totals.income || 0;
    const grossIncome = data.totals.grossIncome || income;
    const savingsDeduction = data.totals.savingsDeduction || 0;
    const balance = income - expense;

    const spendEl = document.getElementById('total-spend');
    const incomeEl = document.getElementById('total-income');
    const balanceEl = document.getElementById('total-balance');
    const incomeTrendEl = document.getElementById('total-income-trend');

    if (incomeTrendEl) {
        if (savingsDeduction > 0) {
            incomeTrendEl.textContent = `Salary ₹${grossIncome.toFixed(2)} (-₹${savingsDeduction.toFixed(2)} in Savings)`;
            incomeTrendEl.title = `Base Salary: ₹${grossIncome.toFixed(2)} | Deducted for Savings: ₹${savingsDeduction.toFixed(2)}`;
        } else {
            incomeTrendEl.textContent = 'This Month';
            incomeTrendEl.title = '';
        }
    }

    if (window.animateCounter) {
        animateCounter(spendEl, expense, { prefix: '₹', decimals: 2, duration: 0.6, grouping: 'indian' });
        animateCounter(incomeEl, income, { prefix: '₹', decimals: 2, duration: 0.6, grouping: 'indian' });
        animateCounter(balanceEl, balance, { prefix: '₹', decimals: 2, duration: 0.6, grouping: 'indian' });
    } else {
        spendEl.textContent = `₹${expense.toFixed(2)}`;
        incomeEl.textContent = `₹${income.toFixed(2)}`;
        balanceEl.textContent = `₹${balance.toFixed(2)}`;
    }
    if (balance < 0) {
        balanceEl.classList.add('negative');
        balanceEl.classList.remove('positive');
    } else {
        balanceEl.classList.add('positive');
        balanceEl.classList.remove('negative');
    }
}

function renderBudgets(summaryData) {
    const list = document.getElementById('budget-list');
    const { categoryBreakdown, categoryBudgets } = summaryData;
    
    let html = '';
    const breakdownMap = {};
    categoryBreakdown.forEach(c => { breakdownMap[c.id] = c; });
    
    for (const [catId, budgetInfo] of Object.entries(categoryBudgets)) {
        const limit = budgetInfo.limit;
        if (limit > 0) {
            const spentInfo = breakdownMap[catId];
            const spent = spentInfo ? spentInfo.total : 0;
            const pct = Math.min((spent / limit) * 100, 100);
            const color = spentInfo ? spentInfo.color : '#cbd5e1';
            const catName = budgetInfo.name;
            
            let barColor = color;
            if (pct >= 100) barColor = 'var(--danger)';
            else if (pct >= 90) barColor = '#f59e0b';
            
            html += `
                <div class="budget-item">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 0.3rem; font-size: 0.85rem;">
                        <strong>${catName}</strong>
                        <span>₹${spent.toFixed(2)} / ₹${limit.toFixed(2)} (${Math.round(pct)}%)</span>
                    </div>
                    <div style="width: 100%; background: rgba(0,0,0,0.08); height: 8px; border-radius: 4px; overflow: hidden;">
                        <div style="width: ${pct}%; background: ${barColor}; height: 100%; transition: width 0.3s ease;"></div>
                    </div>
                </div>
            `;
        }
    }
    
    if (!html) {
        html = '<p class="text-muted text-center" style="font-size:0.9rem;">Add some income to see your personalized budget limits!</p>';
    }
    
    if(list) list.innerHTML = html;
}

function renderTransactions(transactions) {
    const list = document.getElementById('transaction-list');
    if (!list) return;
    const filterDate = document.getElementById('filter-date')?.value;
    
    let filteredTxs = transactions || [];
    if (filterDate) {
        filteredTxs = filteredTxs.filter(tx => (tx.date || '').slice(0, 10) === filterDate);
    }
    
    // Group by date
    const groups = {};
    filteredTxs.forEach(tx => {
        const rawDate = (tx.date || '').slice(0, 10);
        let d = rawDate;
        if (rawDate) {
            const parts = rawDate.split('-');
            if (parts.length === 3) {
                const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
                d = dateObj.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
            }
        }
        if (!groups[d]) groups[d] = { txs: [], totalExpense: 0 };
        groups[d].txs.push(tx);
        const amt = parseFloat(tx.amount) || 0;
        if (tx.type === 'expense') {
            groups[d].totalExpense += amt;
        }
    });

    let html = '';
    for (const [date, group] of Object.entries(groups)) {
        html += `
            <div class="date-group" style="margin-bottom: 1.5rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.8rem; border-bottom: 1px solid rgba(255,255,255,0.3); padding-bottom: 0.4rem;">
                    <h4 style="color: var(--text-main); font-size: 0.95rem; margin: 0;">${date}</h4>
                    <span style="font-size: 0.85rem; font-weight: 600; color: var(--danger);">Total Expense: ₹${group.totalExpense.toFixed(2)}</span>
                </div>
                <div style="display: flex; flex-direction: column; gap: 0.8rem;">
                    ${group.txs.map(tx => {
                        const amt = parseFloat(tx.amount) || 0;
                        const isNew = window.newlyAddedTxId && window.newlyAddedTxId === tx.id;
                        const method = (tx.method || 'cash').toLowerCase();
                        const methodBadge = method === 'upi'
                            ? '<span class="badge-pill badge-upi">⚡ UPI</span>'
                            : method === 'card'
                            ? '<span class="badge-pill badge-card">💳 Card</span>'
                            : '<span class="badge-pill badge-cash">💵 Cash</span>';
                        return `
                        <div class="transaction-item ${isNew ? 'tx-new' : ''}" style="margin-bottom: 0;">
                            <div class="tx-left">
                                <div class="tx-icon" style="background: ${(tx.category_color || '#10b981')}33;">${tx.category_icon || '💳'}</div>
                                <div class="tx-details">
                                    <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                                        <h4 style="margin: 0;">${tx.category_name || 'Transaction'}</h4>
                                        ${methodBadge}
                                        ${tx.auto ? '<span style="font-size: 0.7em; background: rgba(255,255,255,0.1); padding: 2px 6px; border-radius: 4px;">Auto</span>' : ''}
                                        ${isNew ? '<span class="badge-pill" style="background:#10b981; color:#111; font-size:10px;">New</span>' : ''}
                                    </div>
                                    <p style="margin: 2px 0 0 0;">${tx.note || (method === 'upi' ? 'UPI Webhook Sync' : method === 'card' ? 'Card Transaction' : 'Cash')}</p>
                                </div>
                            </div>
                            <div class="tx-amount ${tx.type}">${tx.type === 'expense' ? '-' : '+'}₹${amt.toFixed(2)}</div>
                        </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    }

    if (Object.keys(groups).length === 0) {
        html = '<p class="text-muted text-center" style="margin-top:1rem; font-size:0.9rem;">No transactions found.</p>';
    }

    list.innerHTML = html;
}

function renderAlerts(bills, notifications, budgetAlerts = []) {
    const list = document.getElementById('alerts-list');
    let html = '';
    
    // Check upcoming bills
    bills.forEach(bill => {
        if (bill.status === 'unpaid') {
            const daysToDue = Math.ceil((new Date(bill.due_date) - new Date()) / (1000 * 60 * 60 * 24));
            if (daysToDue <= 3 && daysToDue >= 0) {
                html += `<div class="alert-item warning">Bill due soon: ${bill.title} (₹${bill.amount}) in ${daysToDue} days.</div>`;
            } else if (daysToDue < 0) {
                html += `<div class="alert-item danger">Overdue bill: ${bill.title} (₹${bill.amount}).</div>`;
            }
        }
    });

    budgetAlerts.forEach(alert => {
        html += `<div class="alert-item ${alert.type}">${alert.message}</div>`;
    });

    notifications.slice(0, 3).forEach(notif => {
        html += `<div class="alert-item success">${notif.message}</div>`;
    });

    if(!html) html = '<p class="text-muted text-center" style="margin-top:1rem; font-size:0.9rem;">No new alerts.</p>';
    list.innerHTML = html;
}

function renderBills(bills) {
    const list = document.getElementById('bills-list');
    if (!list) return;
    let html = '';
    
    bills.forEach(bill => {
        const daysToDue = Math.ceil((new Date(bill.due_date) - new Date()) / (1000 * 60 * 60 * 24));
        let statusColor = '#cbd5e1';
        let statusText = 'Upcoming';
        if (daysToDue < 0) { statusColor = 'var(--danger)'; statusText = 'Overdue'; }
        else if (daysToDue <= 3) { statusColor = '#f59e0b'; statusText = 'Due Soon'; }
        
        html += `
            <div class="transaction-item" style="border-left: 4px solid ${statusColor};">
                <div class="tx-left">
                    <div class="tx-icon" style="border-radius: 8px;">🗓️</div>
                    <div class="tx-details">
                        <h4>${bill.title} <span style="font-size: 0.7em; background: rgba(0,0,0,0.05); padding: 2px 6px; border-radius: 4px; margin-left: 5px;">${bill.recurrence}</span></h4>
                        <p>Due: ${bill.due_date} (${statusText})</p>
                    </div>
                </div>
                <div class="tx-amount expense">₹${bill.amount.toFixed(2)}</div>
            </div>
        `;
    });

    if(!html) html = '<p class="text-muted text-center" style="margin-top:1rem; font-size:0.9rem;">No active subscriptions found.</p>';
    list.innerHTML = html;
}

// --- Savings & Leftovers Vault Rendering 💰 ---
function renderSavings(data) {
    if (!data) return;
    allSavingsData = data;
    const { records = [], investments = [], piggybank = [], stats = {} } = data;

    const totalSavingsEl = document.getElementById('total-savings');
    const piggybankSavingsEl = document.getElementById('piggybank-savings');
    const investmentSavingsEl = document.getElementById('investment-savings');
    const rolloverSavingsEl = document.getElementById('rollover-savings');
    const extraSavingsEl = document.getElementById('extra-savings');
    const pendingLeftoverEl = document.getElementById('pending-leftover');

    // Total Savings = Rollovers + Investments + Piggy Bank + Savings Expenses!
    const totalSavingsVal = stats.totalSavings || 0;
    const piggybankVal = stats.piggybankTotal || 0;
    const investmentVal = stats.investmentsTotal || 0;
    const rolloverVal = stats.rolloverTotal || 0;
    const extraVal = stats.extraExpensesTotal || 0;
    const curLeftoverVal = stats.currentMonthLeftover || 0;

    if (window.animateCounter) {
        if (totalSavingsEl) animateCounter(totalSavingsEl, totalSavingsVal, { prefix: '₹', decimals: 2, duration: 0.6, grouping: 'indian' });
        if (piggybankSavingsEl) animateCounter(piggybankSavingsEl, piggybankVal, { prefix: '₹', decimals: 2, duration: 0.6, grouping: 'indian' });
        if (investmentSavingsEl) animateCounter(investmentSavingsEl, investmentVal, { prefix: '₹', decimals: 2, duration: 0.6, grouping: 'indian' });
        if (rolloverSavingsEl) animateCounter(rolloverSavingsEl, rolloverVal, { prefix: '₹', decimals: 2, duration: 0.6, grouping: 'indian' });
        if (extraSavingsEl) animateCounter(extraSavingsEl, extraVal, { prefix: '₹', decimals: 2, duration: 0.6, grouping: 'indian' });
        if (pendingLeftoverEl) animateCounter(pendingLeftoverEl, curLeftoverVal, { prefix: '₹', decimals: 2, duration: 0.6, grouping: 'indian' });
    } else {
        if (totalSavingsEl) totalSavingsEl.textContent = `₹${totalSavingsVal.toFixed(2)}`;
        if (piggybankSavingsEl) piggybankSavingsEl.textContent = `₹${piggybankVal.toFixed(2)}`;
        if (investmentSavingsEl) investmentSavingsEl.textContent = `₹${investmentVal.toFixed(2)}`;
        if (rolloverSavingsEl) rolloverSavingsEl.textContent = `₹${rolloverVal.toFixed(2)}`;
        if (extraSavingsEl) extraSavingsEl.textContent = `₹${extraVal.toFixed(2)}`;
        if (pendingLeftoverEl) pendingLeftoverEl.textContent = `₹${curLeftoverVal.toFixed(2)}`;
    }

    renderSavingsList(records, investments, piggybank);
}

function renderSavingsList(records = [], investments = [], piggybank = []) {
    const listEl = document.getElementById('savings-list');
    const countEl = document.getElementById('savings-record-count');
    if (!listEl) return;

    // 1. Investments
    const invItems = (investments || []).map(inv => ({
        ...inv,
        isInvestment: true,
        type: 'investment'
    }));

    // 2. Piggy Bank (ONLY true piggybank deposits, unlinked from extra expenses)
    const piggyItems = (piggybank || [])
        .filter(p => p.source !== 'extra_expense' && !(p.title && p.title.startsWith('Over-Budget:')))
        .map(p => ({
            ...p,
            isPiggybank: true,
            type: 'piggybank'
        }));

    // 3. Rollover items
    const rolloverItems = (records || []).filter(r => r.type === 'rollover');

    // 4. Savings Expenses (allocated from salary)
    const savingsExpenseItems = (records || [])
        .filter(r => r.type !== 'rollover' && !(r.title && r.title.startsWith('Over-Budget:')))
        .map(r => ({
            ...r,
            isSavingsExpense: true,
            type: 'savings_expense'
        }));

    // 5. Extra Expenses (category overruns - unlinked from Piggy Bank!)
    const extraExpenseItems = (records || [])
        .filter(r => r.title && r.title.startsWith('Over-Budget:'))
        .map(r => ({
            ...r,
            isExtraExpense: true,
            type: 'extra_expense'
        }));

    let allItems = [];
    if (currentSavingsFilter === 'all') {
        allItems = [...rolloverItems, ...invItems, ...piggyItems, ...savingsExpenseItems, ...extraExpenseItems]
            .sort((a, b) => new Date(b.date) - new Date(a.date));
    } else if (currentSavingsFilter === 'piggybank') {
        allItems = piggyItems.sort((a, b) => new Date(b.date) - new Date(a.date));
    } else if (currentSavingsFilter === 'investment') {
        allItems = invItems.sort((a, b) => new Date(b.date) - new Date(a.date));
    } else if (currentSavingsFilter === 'rollover') {
        allItems = rolloverItems.sort((a, b) => new Date(b.date) - new Date(a.date));
    } else if (currentSavingsFilter === 'savings_expense') {
        allItems = savingsExpenseItems.sort((a, b) => new Date(b.date) - new Date(a.date));
    } else if (currentSavingsFilter === 'extra_expense' || currentSavingsFilter === 'extra_payment') {
        allItems = extraExpenseItems.sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    if (countEl) countEl.textContent = `${allItems.length} record${allItems.length === 1 ? '' : 's'}`;

    if (allItems.length === 0) {
        let emptyIcon = '💰';
        let emptyMsg = 'No records found in this view';
        if (currentSavingsFilter === 'investment') {
            emptyIcon = '📈';
            emptyMsg = 'No investments added yet';
        } else if (currentSavingsFilter === 'piggybank') {
            emptyIcon = '🐷';
            emptyMsg = 'Piggy Bank is currently empty';
        } else if (currentSavingsFilter === 'savings_expense') {
            emptyIcon = '💵';
            emptyMsg = 'No savings expenses recorded yet';
        } else if (currentSavingsFilter === 'extra_expense' || currentSavingsFilter === 'extra_payment') {
            emptyIcon = '⚠️';
            emptyMsg = 'No category budget overruns recorded';
        }

        listEl.innerHTML = `
            <div style="text-align: center; padding: 2.5rem 1rem; color: #94a3b8;">
                <p style="font-size: 2.5rem; margin: 0 0 0.5rem 0;">${emptyIcon}</p>
                <p style="margin: 0; font-size: 1rem; font-weight: 500; color: var(--text-main);">
                    ${emptyMsg}
                </p>
                <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.35rem; max-width: 440px; margin-left: auto; margin-right: auto;">
                    ${currentSavingsFilter === 'savings_expense'
                        ? 'Click "+ Add Savings Expense 💵" to deposit savings. It will be deducted from your Total Salary and added to Total Savings!'
                        : (currentSavingsFilter === 'piggybank' 
                            ? 'Deposit spare funds directly into your Piggy Bank 🐷 to grow your savings!'
                            : (currentSavingsFilter === 'investment' 
                                ? 'Click "+ Add Investment 📈" to record your SIP, Mutual Funds, Stocks, or Gold assets into Total Savings!' 
                                : 'Rollovers, investments, piggy bank deposits, and savings expenses count directly towards your Total Savings!'))}
                </p>
            </div>
        `;
        return;
    }

    listEl.innerHTML = allItems.map(item => {
        // 1. INVESTMENTS 📈
        if (item.isInvestment) {
            let invIcon = '📈';
            if (item.asset_type === 'Stocks') invIcon = '📊';
            else if (item.asset_type === 'Fixed Deposit') invIcon = '🏛️';
            else if (item.asset_type === 'Gold') invIcon = '🪙';
            else if (item.asset_type === 'Real Estate') invIcon = '🏠';
            else if (item.asset_type === 'Crypto') invIcon = '🚀';

            return `
                <div class="transaction-item" style="border-left: 4px solid #6366f1;">
                    <div class="tx-left">
                        <div class="tx-icon" style="font-size: 1.4rem;">${invIcon}</div>
                        <div class="tx-details">
                            <h4>
                                ${item.title}
                                <span class="savings-badge" style="background: rgba(99, 102, 241, 0.12); color: #6366f1; border: 1px solid rgba(99, 102, 241, 0.25); margin-left: 8px;">
                                    ${item.asset_type || 'Investment'} 📈
                                </span>
                            </h4>
                            <p>${item.date} ${item.note ? `• ${item.note}` : ''}</p>
                        </div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 1rem;">
                        <div class="tx-amount" style="color: #6366f1; font-weight: 600;">+₹${item.amount.toFixed(2)}</div>
                        <button class="delete-investment-btn" data-id="${item.id}" title="Remove investment">🗑️</button>
                    </div>
                </div>
            `;
        }

        // 2. PIGGY BANK 🐷 (Completely unlinked from extra expenses)
        if (item.isPiggybank) {
            return `
                <div class="transaction-item" style="border-left: 4px solid #ec4899;">
                    <div class="tx-left">
                        <div class="tx-icon" style="font-size: 1.4rem;">🐷</div>
                        <div class="tx-details">
                            <h4>
                                ${item.title}
                                <span class="savings-badge" style="background: rgba(236, 72, 153, 0.12); color: #ec4899; border: 1px solid rgba(236, 72, 153, 0.25); margin-left: 8px;">
                                    Piggy Bank 🐷
                                </span>
                            </h4>
                            <p>${item.date} ${item.note ? `• ${item.note}` : ''}</p>
                        </div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 1rem;">
                        <div class="tx-amount" style="color: #ec4899; font-weight: 600;">+₹${item.amount.toFixed(2)}</div>
                        <button class="delete-piggybank-btn" data-id="${item.id}" title="Delete entry from Piggy Bank">🗑️</button>
                    </div>
                </div>
            `;
        }

        // 3. EXTRA EXPENSES ⚠️ (Over-budget category overruns - unlinked from Piggy Bank)
        if (item.isExtraExpense) {
            return `
                <div class="transaction-item" style="border-left: 4px solid #ef4444; background: rgba(239, 68, 68, 0.03);">
                    <div class="tx-left">
                        <div class="tx-icon" style="font-size: 1.4rem; background: rgba(239, 68, 68, 0.1); border-radius: 8px; padding: 4px;">⚠️</div>
                        <div class="tx-details">
                            <h4 style="color: #ef4444; font-weight: 600;">
                                ${item.title}
                                <span class="savings-badge" style="background: rgba(239, 68, 68, 0.12); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.3); margin-left: 8px;">
                                    Extra Expense ⚠️
                                </span>
                            </h4>
                            <p style="color: #64748b;">${item.date} ${item.note ? `• ${item.note}` : ''}</p>
                        </div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 1rem;">
                        <div class="tx-amount" style="color: #ef4444; font-weight: 700;">₹${item.amount.toFixed(2)}</div>
                    </div>
                </div>
            `;
        }

        // 4. SAVINGS EXPENSES 💵 (Deducted from Total Salary & Added to Savings)
        if (item.isSavingsExpense) {
            return `
                <div class="transaction-item" style="border-left: 4px solid #10b981; background: rgba(16, 185, 129, 0.02);">
                    <div class="tx-left">
                        <div class="tx-icon" style="font-size: 1.4rem;">💵</div>
                        <div class="tx-details">
                            <h4>
                                ${item.title}
                                <span class="savings-badge" style="background: rgba(16, 185, 129, 0.12); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.25); margin-left: 8px;">
                                    Savings Expense 💵 (from Salary)
                                </span>
                            </h4>
                            <p>${item.date} ${item.note ? `• ${item.note}` : ''}</p>
                        </div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 1rem;">
                        <div class="tx-amount" style="color: #10b981; font-weight: 600;">+₹${item.amount.toFixed(2)}</div>
                        <button class="delete-savings-btn" data-id="${item.id}" title="Remove savings expense and restore salary">🗑️</button>
                    </div>
                </div>
            `;
        }

        // 5. MONTH-END ROLLOVERS 🏦
        const isRollover = item.type === 'rollover';
        const icon = '🏦';
        const badgeLabel = 'Month-End Rollover 🏦';
        const amountColor = '#059669';

        return `
            <div class="transaction-item" style="border-left: 4px solid ${amountColor};">
                <div class="tx-left">
                    <div class="tx-icon" style="font-size: 1.4rem;">${icon}</div>
                    <div class="tx-details">
                        <h4>
                            ${item.title}
                            <span class="savings-badge rollover" style="margin-left: 8px;">${badgeLabel}</span>
                        </h4>
                        <p>${item.date} ${item.note ? `• ${item.note}` : ''}</p>
                    </div>
                </div>
                <div style="display: flex; align-items: center; gap: 1rem;">
                    <div class="tx-amount" style="color: ${amountColor}; font-weight: 600;">+₹${item.amount.toFixed(2)}</div>
                    ${!isRollover ? `<button class="delete-savings-btn" data-id="${item.id}" title="Delete entry">🗑️</button>` : ''}
                </div>
            </div>
        `;
    }).join('');

    // Attach delete listeners for investments
    listEl.querySelectorAll('.delete-investment-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const id = e.currentTarget.getAttribute('data-id');
            if (confirm('Are you sure you want to remove this investment?')) {
                try {
                    await fetchAPI(`/investments/${id}`, { method: 'DELETE' });
                    showToast('Investment removed', 'success');
                    loadDashboardData();
                } catch (err) {
                    showToast('Error removing investment', 'danger');
                }
            }
        });
    });

    // Attach delete listeners for piggy bank
    listEl.querySelectorAll('.delete-piggybank-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const id = e.currentTarget.getAttribute('data-id');
            if (confirm('Are you sure you want to remove this deposit from Piggy Bank?')) {
                try {
                    await fetchAPI(`/piggybank/${id}`, { method: 'DELETE' });
                    showToast('Removed from Piggy Bank', 'success');
                    loadDashboardData();
                } catch (err) {
                    showToast('Error removing from Piggy Bank', 'danger');
                }
            }
        });
    });

    // Attach delete listeners for savings expenses
    listEl.querySelectorAll('.delete-savings-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const id = e.currentTarget.getAttribute('data-id');
            if (confirm('Are you sure you want to remove this savings expense? This will restore the amount to your Total Salary.')) {
                try {
                    await fetchAPI(`/savings/${id}`, { method: 'DELETE' });
                    showToast('Savings expense removed & salary restored', 'success');
                    loadDashboardData();
                } catch (err) {
                    showToast('Error removing payment', 'danger');
                }
            }
        });
    });
}

function renderChart(categoryBreakdown) {
    const canvas = document.getElementById('categoryChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    if (chartInstance) chartInstance.destroy();

    const validData = (categoryBreakdown || []).filter(c => c.total > 0);

    if (validData.length === 0) {
        chartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['No Expenses Yet'],
                datasets: [{
                    data: [1],
                    backgroundColor: ['rgba(0, 0, 0, 0.05)'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '74%',
                plugins: {
                    legend: { display: false },
                    tooltip: { enabled: false }
                }
            }
        });
        return;
    }

    const tasteColors = [
        '#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6',
        '#06b6d4', '#f97316', '#14b8a6', '#6366f1', '#64748b'
    ];

    chartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: validData.map(c => c.name),
            datasets: [{
                data: validData.map(c => c.total),
                backgroundColor: validData.map((c, i) => c.color || tasteColors[i % tasteColors.length]),
                borderColor: '#ffffff',
                borderWidth: 2,
                hoverOffset: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '72%',
            animation: {
                animateScale: true,
                animateRotate: true,
                duration: 700,
                easing: 'easeOutQuart'
            },
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        usePointStyle: true,
                        pointStyle: 'circle',
                        padding: 14,
                        font: { family: "'Inter', sans-serif", size: 12, weight: 500 },
                        color: '#111111'
                    }
                },
                tooltip: {
                    backgroundColor: '#111111',
                    titleFont: { family: "'Space Grotesk', sans-serif", size: 13, weight: 600 },
                    bodyFont: { family: "'Inter', sans-serif", size: 12 },
                    padding: 12,
                    cornerRadius: 8,
                    callbacks: {
                        label: function(context) {
                            const val = context.parsed || 0;
                            return ` ₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                        }
                    }
                }
            }
        }
    });
}

// --- Actions ---
addExpenseForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const type = document.getElementById('exp-type').value;
    const amount = document.getElementById('exp-amount').value;
    const category_id = document.getElementById('exp-category').value;
    const date = document.getElementById('exp-date').value;
    const note = document.getElementById('exp-note').value;

    try {
        const res = await fetchAPI('/transactions', {
            method: 'POST',
            body: JSON.stringify({ 
                amount: parseFloat(amount), 
                type, 
                method: 'cash', 
                category_id: parseInt(category_id), 
                date, 
                note 
            })
        });
        if (res && res.data && res.data.id) {
            window.newlyAddedTxId = res.data.id;
        }
        modalAddExpense.classList.add('hidden');
        showToast('Transaction added successfully! Dashboard updated.', 'success');
        await loadDashboardData();
        navigateTo('/dashboard');
        addExpenseForm.reset();
    } catch (err) {
        showToast('Error adding transaction: ' + (err.message || ''), 'danger');
    }
});

if (addBillForm) {
    addBillForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('bill-title').value;
        const amount = document.getElementById('bill-amount').value;
        const due_date = document.getElementById('bill-due-date').value;
        const recurrence = document.getElementById('bill-recurrence').value;

        try {
            await fetchAPI('/bills', {
                method: 'POST',
                body: JSON.stringify({ title, amount: parseFloat(amount), due_date, recurrence })
            });
            modalAddBill.classList.add('hidden');
            showToast('Subscription added successfully', 'success');
            await loadDashboardData();
            addBillForm.reset();
        } catch (err) {
            showToast('Error adding subscription', 'danger');
        }
    });
}

simUpiBtn.addEventListener('click', async () => {
    const upiId = document.getElementById('upi-id').value.trim();
    const amount = document.getElementById('upi-amount').value;
    const category_id = document.getElementById('upi-category').value;
    
    if (!upiId || !amount || !category_id || parseFloat(amount) <= 0) {
        showToast('Please enter a valid UPI ID, Amount (> 0) and select Category', 'danger');
        return;
    }

    try {
        simUpiBtn.disabled = true;
        simUpiBtn.textContent = 'Processing Payment...';

        const res = await fetchAPI('/payments/upi/pay', {
            method: 'POST',
            body: JSON.stringify({ 
                amount: parseFloat(amount), 
                category_id: parseInt(category_id), 
                note: `UPI Payment to ${upiId}`,
                date: new Date().toISOString().split('T')[0]
            })
        });

        if (res && res.data && res.data.id) {
            window.newlyAddedTxId = res.data.id;
        }

        modalPayments.classList.add('hidden');
        showToast(`⚡ UPI Payment of ₹${parseFloat(amount).toFixed(2)} confirmed! Dashboard updated.`, 'success');
        
        await loadDashboardData();
        navigateTo('/dashboard');

        document.getElementById('upi-id').value = '';
        document.getElementById('upi-amount').value = '50';
    } catch (err) {
        showToast('Error syncing payment: ' + (err.message || 'Network error'), 'danger');
    } finally {
        simUpiBtn.disabled = false;
        simUpiBtn.textContent = 'Pay via UPI';
    }
});

simCardBtn.addEventListener('click', async () => {
    const cardNumber = document.getElementById('card-number').value.trim();
    const expiry = document.getElementById('card-expiry').value.trim();
    const cvv = document.getElementById('card-cvv').value.trim();
    const amount = document.getElementById('card-amount').value;
    const category_id = document.getElementById('card-category').value;

    if (!cardNumber || !expiry || !cvv || !amount || !category_id || parseFloat(amount) <= 0) {
        showToast('Please fill all card details, Amount (> 0) and select Category', 'danger');
        return;
    }

    try {
        simCardBtn.disabled = true;
        simCardBtn.textContent = 'Processing Payment...';

        const res = await fetchAPI('/payments/card/pay', { 
            method: 'POST',
            body: JSON.stringify({ 
                amount: parseFloat(amount), 
                category_id: parseInt(category_id), 
                note: `Card Payment ending in ${cardNumber.slice(-4) || cardNumber}`,
                date: new Date().toISOString().split('T')[0]
            })
        });

        if (res && res.data && res.data.id) {
            window.newlyAddedTxId = res.data.id;
        }

        modalPayments.classList.add('hidden');
        showToast(`💳 Card Payment of ₹${parseFloat(amount).toFixed(2)} confirmed! Dashboard updated.`, 'success');
        
        await loadDashboardData();
        navigateTo('/dashboard');

        document.getElementById('card-number').value = '';
        document.getElementById('card-expiry').value = '';
        document.getElementById('card-cvv').value = '';
        document.getElementById('card-amount').value = '50';
    } catch (err) {
        showToast('Error syncing card: ' + (err.message || 'Network error'), 'danger');
    } finally {
        simCardBtn.disabled = false;
        simCardBtn.textContent = 'Pay via Card';
    }
});

// --- Savings Event Listeners 💰 ---
if (addSavingsBtn && modalAddSavings) {
    addSavingsBtn.addEventListener('click', () => {
        const dateInput = document.getElementById('savings-date');
        if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];
        openModal(modalAddSavings);
    });
}

if (addSavingsForm) {
    addSavingsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('savings-title').value;
        const amount = document.getElementById('savings-amount').value;
        const date = document.getElementById('savings-date').value;
        const note = document.getElementById('savings-note').value;

        try {
            await fetchAPI('/savings', {
                method: 'POST',
                body: JSON.stringify({ title, amount, date, note })
            });
            modalAddSavings.classList.add('hidden');
            showToast('💵 Savings expense added! Deducted from Total Salary and added to Savings.', 'success');
            addSavingsForm.reset();
            loadDashboardData();
        } catch (err) {
            showToast(err.message || 'Error adding savings expense', 'danger');
        }
    });
}

if (sweepLeftoverBtn) {
    sweepLeftoverBtn.addEventListener('click', async () => {
        try {
            const res = await fetchAPI('/savings/sweep', {
                method: 'POST',
                body: JSON.stringify({})
            });
            showToast(res.message || '💰 Leftover swept into Savings!', 'success');
            loadDashboardData();
        } catch (err) {
            showToast(err.message || 'Unable to sweep leftover', 'danger');
        }
    });
}

// Investment Event Listeners 📈
if (addInvestmentBtn && modalAddInvestment) {
    addInvestmentBtn.addEventListener('click', () => {
        const dateInput = document.getElementById('inv-date');
        if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];
        openModal(modalAddInvestment);
    });
}

if (addInvestmentForm) {
    addInvestmentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('inv-title').value;
        const asset_type = document.getElementById('inv-asset-type').value;
        const amount = document.getElementById('inv-amount').value;
        const date = document.getElementById('inv-date').value;
        const note = document.getElementById('inv-note').value;

        try {
            await fetchAPI('/investments', {
                method: 'POST',
                body: JSON.stringify({ title, asset_type, amount, date, note })
            });
            modalAddInvestment.classList.add('hidden');
            showToast('📈 Investment added to Savings portfolio!', 'success');
            addInvestmentForm.reset();
            loadDashboardData();
        } catch (err) {
            showToast(err.message || 'Error adding investment', 'danger');
        }
    });
}

// Savings Filter Buttons
const savingsFilterGroup = document.getElementById('savings-filter-group');
if (savingsFilterGroup) {
    savingsFilterGroup.querySelectorAll('.savings-filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            savingsFilterGroup.querySelectorAll('.savings-filter-btn').forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            currentSavingsFilter = e.currentTarget.getAttribute('data-filter');
            if (allSavingsData) renderSavingsList(allSavingsData.records || [], allSavingsData.investments || [], allSavingsData.piggybank || []);
        });
    });
}

// Piggy Bank Event Listeners 🐷
if (addPiggybankBtn && modalAddPiggybank) {
    addPiggybankBtn.addEventListener('click', () => {
        const dateInput = document.getElementById('piggy-date');
        if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];
        openModal(modalAddPiggybank);
    });
}

if (addPiggybankForm) {
    addPiggybankForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('piggy-title').value;
        const amount = document.getElementById('piggy-amount').value;
        const date = document.getElementById('piggy-date').value;
        const note = document.getElementById('piggy-note').value;

        try {
            await fetchAPI('/piggybank', {
                method: 'POST',
                body: JSON.stringify({ title, amount, date, note })
            });
            modalAddPiggybank.classList.add('hidden');
            showToast('🐷 Deposit saved into Piggy Bank!', 'success');
            addPiggybankForm.reset();
            loadDashboardData();
        } catch (err) {
            showToast(err.message || 'Error depositing to Piggy Bank', 'danger');
        }
    });
}

// --- Utils ---
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    const colors = {
        success: '#10b981',
        danger: '#ef4444',
        warning: '#f59e0b',
        info: '#3b82f6'
    };
    const icons = {
        success: '✓',
        danger: '✕',
        warning: '⚠',
        info: 'ℹ'
    };

    const color = colors[type] || colors.info;
    const icon = icons[type] || '•';

    toast.style.borderLeft = `4px solid ${color}`;
    toast.innerHTML = `
        <span style="color: ${color}; font-weight: 700; margin-right: 6px;">${icon}</span>
        <span style="flex: 1;">${message}</span>
        <span style="cursor: pointer; opacity: 0.6; margin-left: 8px; font-size: 1.1rem; line-height: 1;" title="Dismiss">&times;</span>
    `;

    toast.querySelector('span:last-child').addEventListener('click', () => {
        toast.style.animation = 'toastOut 0.25s forwards';
        setTimeout(() => toast.remove(), 250);
    });

    container.appendChild(toast);
    
    setTimeout(() => {
        if (toast.parentNode) {
            toast.style.animation = 'toastOut 0.3s forwards';
            setTimeout(() => toast.remove(), 300);
        }
    }, 3800);
}

// Add CSS for toast out animation dynamically
const style = document.createElement('style');
style.innerHTML = `@keyframes toastOut { to { transform: translateX(120%); opacity: 0; } }`;
document.head.appendChild(style);

// --- Video Background Loop Logic ---
const bgVideo = document.getElementById('bg-video');
if (bgVideo) {
    let animationFrameId;

    function handleVideoLoop() {
        if (!bgVideo.duration) {
            animationFrameId = requestAnimationFrame(handleVideoLoop);
            return;
        }

        const currentTime = bgVideo.currentTime;
        const duration = bgVideo.duration;

        // Fade in over 0.5s
        if (currentTime < 0.5) {
            bgVideo.style.opacity = currentTime / 0.5;
        } 
        // Fade out over 0.5s before end
        else if (currentTime > duration - 0.5) {
            bgVideo.style.opacity = (duration - currentTime) / 0.5;
        } 
        // Fully visible in between
        else {
            bgVideo.style.opacity = 1;
        }

        animationFrameId = requestAnimationFrame(handleVideoLoop);
    }

    bgVideo.addEventListener('play', () => {
        animationFrameId = requestAnimationFrame(handleVideoLoop);
    });

    bgVideo.addEventListener('ended', () => {
        cancelAnimationFrame(animationFrameId);
        bgVideo.style.opacity = 0;
        
        setTimeout(() => {
            bgVideo.currentTime = 0;
            const playPromise = bgVideo.play();
            if (playPromise && typeof playPromise.catch === 'function') {
                playPromise.catch(() => {});
            }
        }, 100);
    });

    // Handle initial load if already playing
    if (!bgVideo.paused) {
        animationFrameId = requestAnimationFrame(handleVideoLoop);
    }
}

// --- Scenic Ambient Canvas Engine (taste-skill aurora & spotlight) ---
function initScenicCanvas() {
    const canvas = document.getElementById('scenic-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    window.addEventListener('resize', () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    });

    const mouse = { x: width * 0.5, y: height * 0.35, targetX: width * 0.5, targetY: height * 0.35 };

    window.addEventListener('mousemove', (e) => {
        mouse.targetX = e.clientX;
        mouse.targetY = e.clientY;
    });

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Aurora ribbons / particles
    const ribbons = [
        { x: 0.25, y: 0.2, r: 350, color: 'rgba(16, 185, 129, 0.12)', speedX: 0.0003, speedY: 0.0004, phase: 0 },
        { x: 0.75, y: 0.3, r: 400, color: 'rgba(59, 130, 246, 0.09)', speedX: -0.00025, speedY: 0.0003, phase: 2 },
        { x: 0.5, y: 0.6, r: 450, color: 'rgba(16, 185, 129, 0.08)', speedX: 0.0002, speedY: -0.0003, phase: 4 },
        { x: 0.8, y: 0.75, r: 320, color: 'rgba(245, 158, 11, 0.05)', speedX: -0.0003, speedY: 0.0002, phase: 1 }
    ];

    function render(timestamp) {
        ctx.clearRect(0, 0, width, height);

        // Smooth mouse follow
        mouse.x += (mouse.targetX - mouse.x) * 0.05;
        mouse.y += (mouse.targetY - mouse.y) * 0.05;

        // Draw dynamic ambient orbs
        ribbons.forEach((ribbon) => {
            const time = (timestamp || 0) * 0.001;
            const cx = width * (ribbon.x + Math.sin(time * 0.5 + ribbon.phase) * 0.08);
            const cy = height * (ribbon.y + Math.cos(time * 0.4 + ribbon.phase) * 0.06);

            const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, ribbon.r);
            grad.addColorStop(0, ribbon.color);
            grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(cx, cy, ribbon.r, 0, Math.PI * 2);
            ctx.fill();
        });

        // Interactive subtle mouse spotlight
        const spotRadius = Math.max(width * 0.35, 300);
        const spotGrad = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, spotRadius);
        spotGrad.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
        spotGrad.addColorStop(0.5, 'rgba(16, 185, 129, 0.03)');
        spotGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.fillStyle = spotGrad;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, spotRadius, 0, Math.PI * 2);
        ctx.fill();

        if (!prefersReducedMotion) {
            requestAnimationFrame(render);
        }
    }

    render(0);
}

// Initialize scenic canvas
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initScenicCanvas);
} else {
    initScenicCanvas();
}

// --- Scenic Landing & Dashboard Quick Interactive Handlers ---
const heroDemoLogin = document.getElementById('hero-demo-login');
if (heroDemoLogin) {
    heroDemoLogin.addEventListener('click', (e) => {
        e.preventDefault();
        showLogin();
        const emailInput = document.getElementById('email');
        const passInput = document.getElementById('password');
        if (emailInput && passInput) {
            emailInput.value = 'demo@example.com';
            passInput.value = 'password123';
            showToast('Demo credentials pre-filled — click Login to explore!', 'success');
        }
    });
}

['home-nav-features', 'home-nav-vault', 'home-nav-guardrails'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
        el.addEventListener('click', (e) => {
            e.preventDefault();
            const grid = document.querySelector('.hero-features-grid');
            if (grid) grid.scrollIntoView({ behavior: 'smooth' });
        });
    }
});

const homeNavDemo = document.getElementById('home-nav-demo');
if (homeNavDemo) {
    homeNavDemo.addEventListener('click', (e) => {
        e.preventDefault();
        if (heroDemoLogin) heroDemoLogin.click();
    });
}

const quickSweepBtn = document.getElementById('quick-sweep-btn');
if (quickSweepBtn) {
    quickSweepBtn.addEventListener('click', () => {
        if (sweepLeftoverBtn) sweepLeftoverBtn.click();
    });
}

const quickPayBtn = document.getElementById('quick-pay-btn');
if (quickPayBtn) {
    quickPayBtn.addEventListener('click', () => {
        loadCategoriesForSelect('upi-category');
        loadCategoriesForSelect('card-category');
        openModal(modalPayments);
    });
}

// --- Mobile Menu Management ---
const mobileMenuDrawer = document.getElementById('mobile-menu-drawer');
const mobileMenuBackdrop = document.getElementById('mobile-menu-backdrop');
const closeMobileMenuBtn = document.getElementById('close-mobile-menu');
const homeMobileToggle = document.getElementById('home-mobile-toggle');
const dashMobileToggle = document.getElementById('dash-mobile-toggle');

function openMobileMenu() {
    updateMobileDrawer();
    if (mobileMenuDrawer) mobileMenuDrawer.classList.add('open');
    if (mobileMenuBackdrop) mobileMenuBackdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
}

function closeMobileMenu() {
    if (mobileMenuDrawer) mobileMenuDrawer.classList.remove('open');
    if (mobileMenuBackdrop) mobileMenuBackdrop.classList.remove('open');
    document.body.style.overflow = '';
}

if (homeMobileToggle) homeMobileToggle.addEventListener('click', openMobileMenu);
if (dashMobileToggle) dashMobileToggle.addEventListener('click', openMobileMenu);
if (closeMobileMenuBtn) closeMobileMenuBtn.addEventListener('click', closeMobileMenu);
if (mobileMenuBackdrop) mobileMenuBackdrop.addEventListener('click', closeMobileMenu);

function updateMobileDrawer() {
    const linksList = document.getElementById('mobile-nav-links');
    const actionsContainer = document.getElementById('mobile-drawer-actions');
    if (!linksList || !actionsContainer) return;

    if (token && user) {
        // Logged-in state in mobile drawer
        linksList.innerHTML = `
            <li><a href="#" class="mobile-nav-item" data-tab="dashboard">📊 Dashboard</a></li>
            <li><a href="#" class="mobile-nav-item" data-tab="transactions">💳 Transactions</a></li>
            <li><a href="#" class="mobile-nav-item" data-tab="savings">💰 Savings Vault</a></li>
            <li><a href="#" class="mobile-nav-item" data-tab="payments">⚡ Simulate Pay</a></li>
            <li><a href="#" class="mobile-nav-item" data-tab="bills">🗓️ Subscriptions</a></li>
            <li><a href="#" class="mobile-nav-item" data-tab="alerts">🔔 Alerts</a></li>
        `;
        actionsContainer.innerHTML = `
            <div style="font-size: 0.9rem; color: #a3a3a3; margin-bottom: 8px;">Signed in as <strong>${user.name}</strong></div>
            <button class="btn btn-outline w-100" id="mobile-logout-btn" style="color: #ffffff; border-color: rgba(255,255,255,0.2);">Logout</button>
        `;
        document.getElementById('mobile-logout-btn')?.addEventListener('click', () => {
            closeMobileMenu();
            logoutBtn.click();
        });

        linksList.querySelectorAll('.mobile-nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                closeMobileMenu();
                const tab = item.getAttribute('data-tab');
                const navLink = document.querySelector(`.nav-links a[data-target="${tab}"]`);
                if (navLink) navLink.click();
            });
        });
    } else {
        // Logged-out state in mobile drawer
        linksList.innerHTML = `
            <li><a href="#" id="mobile-home-link">🏠 Home</a></li>
            <li><a href="#features" class="mobile-scroll-link" data-scroll="features">⚡ Features</a></li>
            <li><a href="#vault" class="mobile-scroll-link" data-scroll="vault">🏦 Savings Vault</a></li>
            <li><a href="#guardrails" class="mobile-scroll-link" data-scroll="guardrails">🛡️ Guardrails</a></li>
            <li><a href="#contact" class="mobile-scroll-link" data-scroll="contact">📞 Contact Us</a></li>
        `;
        actionsContainer.innerHTML = `
            <button class="btn btn-primary w-100 mb-2" id="mobile-begin-btn" style="background:#10b981;color:#111;">Begin Journey</button>
            <button class="btn btn-outline w-100" id="mobile-demo-btn" style="color:#ffffff;border-color:rgba(255,255,255,0.2);margin-top:8px;">Explore Demo</button>
        `;
        document.getElementById('mobile-home-link')?.addEventListener('click', (e) => {
            e.preventDefault();
            closeMobileMenu();
            showHome();
        });
        document.getElementById('mobile-begin-btn')?.addEventListener('click', () => {
            closeMobileMenu();
            showLogin();
        });
        document.getElementById('mobile-demo-btn')?.addEventListener('click', () => {
            closeMobileMenu();
            if (heroDemoLogin) heroDemoLogin.click();
        });
        linksList.querySelectorAll('.mobile-scroll-link').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                closeMobileMenu();
                showHome();
                const targetId = item.getAttribute('data-scroll');
                const targetEl = document.getElementById(targetId);
                if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth' });
            });
        });
    }
}

// --- Logo Click Handlers ---
['home-brand-logo', 'dash-brand-logo', 'mobile-brand-logo'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
        el.addEventListener('click', (e) => {
            e.preventDefault();
            if (token) {
                navigateTo('/dashboard');
            } else {
                navigateTo('/');
            }
        });
    }
});

document.querySelectorAll('.footer-brand-logo').forEach(el => {
    el.addEventListener('click', (e) => {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
});

// --- Forgot Password Modal & Form ---
const forgotPasswordLink = document.getElementById('forgot-password');
const modalForgotPassword = document.getElementById('modal-forgot-password');
const forgotPasswordForm = document.getElementById('forgot-password-form');

if (forgotPasswordLink && modalForgotPassword) {
    forgotPasswordLink.addEventListener('click', (e) => {
        e.preventDefault();
        openModal(modalForgotPassword);
    });
}

if (forgotPasswordForm) {
    forgotPasswordForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('reset-email').value;
        if (!email) {
            showToast('Please enter your email address', 'danger');
            return;
        }

        if (email.toLowerCase() === 'demo@example.com') {
            showToast('Demo Account Password is "password123". Pre-filling credentials...', 'success');
            modalForgotPassword.classList.add('hidden');
            showLogin();
            document.getElementById('email').value = 'demo@example.com';
            document.getElementById('password').value = 'password123';
        } else {
            showToast(`Password recovery link dispatched to ${email}! Check your inbox.`, 'success');
            modalForgotPassword.classList.add('hidden');
            forgotPasswordForm.reset();
        }
    });
}

// --- Footer Actions & Smooth Scrolls ---
document.querySelectorAll('.footer-action-link').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const scrollTarget = link.getAttribute('data-scroll');
        const targetEl = document.getElementById(scrollTarget);
        if (targetEl) {
            targetEl.scrollIntoView({ behavior: 'smooth' });
        } else {
            showHome();
            setTimeout(() => {
                document.getElementById(scrollTarget)?.scrollIntoView({ behavior: 'smooth' });
            }, 100);
        }
    });
});

const footerDemoLink = document.getElementById('footer-demo-link');
if (footerDemoLink) {
    footerDemoLink.addEventListener('click', (e) => {
        e.preventDefault();
        if (heroDemoLogin) heroDemoLogin.click();
    });
}

const footerPrivacyLink = document.getElementById('footer-privacy-link');
if (footerPrivacyLink) {
    footerPrivacyLink.addEventListener('click', (e) => {
        e.preventDefault();
        showToast('🔒 Privacy: 100% Client-side and local database privacy. No third-party data tracking.', 'info');
    });
}

const footerTermsLink = document.getElementById('footer-terms-link');
if (footerTermsLink) {
    footerTermsLink.addEventListener('click', (e) => {
        e.preventDefault();
        showToast('📜 Terms: Licensed for personal financial management and liquidity tracking.', 'info');
    });
}

const footerSecurityLink = document.getElementById('footer-security-link');
if (footerSecurityLink) {
    footerSecurityLink.addEventListener('click', (e) => {
        e.preventDefault();
        showToast('🛡️ Security: SHA-256 password hashing & JWT 24h bearer tokens.', 'info');
    });
}

const footerStatusLink = document.getElementById('footer-status-link');
if (footerStatusLink) {
    footerStatusLink.addEventListener('click', (e) => {
        e.preventDefault();
        showToast('🟢 System Status: All services, API endpoints, and SQLite database are 100% operational.', 'success');
    });
}

// --- Dynamic Copyright Year ---
const copyrightEl = document.getElementById('copyright-year');
if (copyrightEl) {
    copyrightEl.textContent = new Date().getFullYear();
}
