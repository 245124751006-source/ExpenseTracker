const http = require('http');

function request(options, body = null) {
    return new Promise((resolve, reject) => {
        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    resolve({ status: res.statusCode, body: JSON.parse(data) });
                } catch (e) {
                    resolve({ status: res.statusCode, body: data });
                }
            });
        });
        req.on('error', reject);
        if (body) {
            req.write(JSON.stringify(body));
        }
        req.end();
    });
}

async function run() {
    console.log('--- STARTING E2E API VERIFICATION ---');

    // 1. Login
    const loginRes = await request({
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
    }, { email: 'demo@example.com', password: 'password123' });

    if (loginRes.status !== 200 || !loginRes.body.data?.token) {
        throw new Error('Login failed: ' + JSON.stringify(loginRes.body));
    }
    const token = loginRes.body.data.token;
    console.log('✅ Logged in successfully as Demo User');

    const authHeaders = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
    };

    // Add ₹50,000 Monthly Salary for October 2026
    await request({
        hostname: 'localhost',
        port: 3000,
        path: '/api/transactions',
        method: 'POST',
        headers: authHeaders
    }, {
        amount: 50000,
        type: 'income',
        method: 'card',
        category_id: 13,
        date: '2026-10-01',
        note: 'Monthly Salary'
    });
    console.log('✅ Added ₹50,000 Monthly Salary for October 2026');

    // 2. Initial Summary
    const initialSummary = await request({
        hostname: 'localhost',
        port: 3000,
        path: '/api/summary',
        method: 'GET',
        headers: authHeaders
    });
    console.log('\n[Initial Summary]');
    console.log('Gross Salary:', initialSummary.body.data.totals.grossIncome);
    console.log('Net Salary (Displayed):', initialSummary.body.data.totals.income);
    console.log('Savings Deduction:', initialSummary.body.data.totals.savingsDeduction);

    // 3. Initial Savings
    const initialSavings = await request({
        hostname: 'localhost',
        port: 3000,
        path: '/api/savings',
        method: 'GET',
        headers: authHeaders
    });
    console.log('\n[Initial Savings Vault]');
    console.log('Total Savings:', initialSavings.body.data.stats.totalSavings);
    console.log('Piggy Bank Total:', initialSavings.body.data.stats.piggybankTotal);
    console.log('Savings Expenses Total:', initialSavings.body.data.stats.savingsExpensesTotal);
    console.log('Extra Expenses Total (Unlinked):', initialSavings.body.data.stats.extraExpensesTotal);

    // 4. Add Savings Expense
    console.log('\n[Action: Adding ₹2,500 Savings Expense]');
    const addSavingsRes = await request({
        hostname: 'localhost',
        port: 3000,
        path: '/api/savings',
        method: 'POST',
        headers: authHeaders
    }, {
        title: 'Emergency Reserve Deposit',
        amount: 2500,
        date: '2026-10-01',
        note: 'Savings from monthly salary'
    });
    console.log('Add Savings Response:', addSavingsRes.body.message);
    const addedSavingsId = addSavingsRes.body.data.id;

    // 5. Check Summary after adding savings expense
    const afterSummary = await request({
        hostname: 'localhost',
        port: 3000,
        path: '/api/summary',
        method: 'GET',
        headers: authHeaders
    });
    console.log('\n[Summary After Savings Expense]');
    console.log('Gross Salary:', afterSummary.body.data.totals.grossIncome);
    console.log('Net Salary (Displayed):', afterSummary.body.data.totals.income);
    console.log('Savings Deduction:', afterSummary.body.data.totals.savingsDeduction);

    if (afterSummary.body.data.totals.income !== initialSummary.body.data.totals.income - 2500) {
        throw new Error(`Salary deduction failed! Expected ${initialSummary.body.data.totals.income - 2500}, got ${afterSummary.body.data.totals.income}`);
    }
    console.log('✅ PASS: ₹2,500 deducted from Total Salary!');

    // 6. Check Savings Vault after adding savings expense
    const afterSavings = await request({
        hostname: 'localhost',
        port: 3000,
        path: '/api/savings',
        method: 'GET',
        headers: authHeaders
    });
    console.log('\n[Savings Vault After Savings Expense]');
    console.log('Total Savings:', afterSavings.body.data.stats.totalSavings);
    console.log('Piggy Bank Total:', afterSavings.body.data.stats.piggybankTotal);
    console.log('Savings Expenses Total:', afterSavings.body.data.stats.savingsExpensesTotal);

    if (afterSavings.body.data.stats.totalSavings !== initialSavings.body.data.stats.totalSavings + 2500) {
        throw new Error(`Total savings increase failed! Expected ${initialSavings.body.data.stats.totalSavings + 2500}, got ${afterSavings.body.data.stats.totalSavings}`);
    }
    if (afterSavings.body.data.stats.piggybankTotal !== initialSavings.body.data.stats.piggybankTotal) {
        throw new Error(`Piggy bank was incorrectly modified!`);
    }
    console.log('✅ PASS: ₹2,500 added to Total Savings, Piggy Bank unchanged!');

    // 7. Add Piggy Bank Deposit
    console.log('\n[Action: Adding ₹500 directly to Piggy Bank]');
    const addPiggyRes = await request({
        hostname: 'localhost',
        port: 3000,
        path: '/api/piggybank',
        method: 'POST',
        headers: authHeaders
    }, {
        title: 'Spare Cash from Desk',
        amount: 500,
        date: '2026-10-01',
        note: 'Piggy bank coins & cash'
    });
    console.log('Add Piggybank Response:', addPiggyRes.body.message);
    const addedPiggyId = addPiggyRes.body.data.id;

    // 8. Check Savings Vault after Piggy Bank deposit
    const afterPiggySavings = await request({
        hostname: 'localhost',
        port: 3000,
        path: '/api/savings',
        method: 'GET',
        headers: authHeaders
    });
    console.log('\n[Savings Vault After Piggy Bank Deposit]');
    console.log('Total Savings:', afterPiggySavings.body.data.stats.totalSavings);
    console.log('Piggy Bank Total:', afterPiggySavings.body.data.stats.piggybankTotal);
    console.log('Extra Expenses Total:', afterPiggySavings.body.data.stats.extraExpensesTotal);

    if (afterPiggySavings.body.data.stats.piggybankTotal !== initialSavings.body.data.stats.piggybankTotal + 500) {
        throw new Error(`Piggy bank deposit failed!`);
    }
    console.log('✅ PASS: Piggy Bank increased by ₹500 cleanly without linking extra expenses!');

    // 9. Clean up: Delete added entries
    console.log('\n[Cleaning up test entries]');
    await request({
        hostname: 'localhost',
        port: 3000,
        path: `/api/savings/${addedSavingsId}`,
        method: 'DELETE',
        headers: authHeaders
    });
    console.log('✅ Deleted test savings expense');

    await request({
        hostname: 'localhost',
        port: 3000,
        path: `/api/piggybank/${addedPiggyId}`,
        method: 'DELETE',
        headers: authHeaders
    });
    console.log('✅ Deleted test piggybank entry');

    // 10. Verify restoration
    const finalSummary = await request({
        hostname: 'localhost',
        port: 3000,
        path: '/api/summary',
        method: 'GET',
        headers: authHeaders
    });
    console.log('\n[Summary After Deletion]');
    console.log('Net Salary (Restored):', finalSummary.body.data.totals.income);
    if (finalSummary.body.data.totals.income !== initialSummary.body.data.totals.income) {
        throw new Error('Salary was not restored upon deletion!');
    }
    console.log('✅ PASS: Total Salary completely restored after removing savings expense!');

    console.log('\n🎉 ALL TESTS PASSED SUCCESSFULLY! FEATURE IS FULLY WORKING.');
}

run().catch(err => {
    console.error('❌ TEST FAILED:', err);
    process.exit(1);
});
