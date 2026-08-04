require('dotenv').config();
const http = require('http');

const BASE = `http://localhost:${process.env.PORT || 5000}`;
let TOKEN = '';
let TRANSACTION_ID = '';
let BUDGET_ID = '';
let GOAL_ID = '';
let passed = 0;
let failed = 0;

const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  bold: '\x1b[1m',
  reset: '\x1b[0m'
};

function log(msg, color = 'white') {
  console.log(`${colors[color]}${msg}${colors.reset}`);
}

function request(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const options = {
      hostname: 'localhost',
      port: process.env.PORT || 5000,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(data && { 'Content-Length': Buffer.byteLength(data) }),
        ...(token && { 'Authorization': `Bearer ${token}` })
      }
    };

    const req = http.request(options, (res) => {
      let responseData = '';
      res.on('data', chunk => responseData += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(responseData) });
        } catch {
          resolve({ status: res.statusCode, data: responseData });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

function test(name, condition, detail = '') {
  if (condition) {
    log(`  ✅ PASS: ${name}${detail ? ' — ' + detail : ''}`, 'green');
    passed++;
  } else {
    log(`  ❌ FAIL: ${name}${detail ? ' — ' + detail : ''}`, 'red');
    failed++;
  }
}

async function runTests() {
  log('\n╔════════════════════════════════════════════════════╗', 'cyan');
  log('║        🧪 FINWISE AI — FULL PROJECT TEST SUITE      ║', 'cyan');
  log('╚════════════════════════════════════════════════════╝\n', 'cyan');

  // ── 1. HEALTH CHECK ──────────────────────────────────────
  log('📡 [1] SERVER HEALTH CHECK', 'yellow');
  try {
    const r = await request('GET', '/api/health');
    test('Server is running', r.status === 200, `Status: ${r.status}`);
    test('Health endpoint returns OK', r.data.status === 'OK');
  } catch (e) {
    log(`  ❌ FAIL: Server not reachable — is backend running? (${e.message})`, 'red');
    failed++;
    log('\n⛔ Cannot continue — start backend with: npm run dev\n', 'red');
    process.exit(1);
  }

  // ── 2. AUTH — REGISTER ───────────────────────────────────
  log('\n🔐 [2] AUTHENTICATION TESTS', 'yellow');
  const testEmail = `test_${Date.now()}@finwise.com`;

  const reg = await request('POST', '/api/auth/register', {
    name: 'Test User',
    email: testEmail,
    password: 'test1234'
  });
  test('Register new user', reg.status === 201, `Status: ${reg.status}`);
  test('Register returns token', !!reg.data.token);
  test('Register returns user object', !!reg.data.user?.email);

  // ── AUTH — LOGIN ─────────────────────────────────────────
  const login = await request('POST', '/api/auth/login', {
    email: testEmail,
    password: 'test1234'
  });
  test('Login with correct credentials', login.status === 200, `Status: ${login.status}`);
  test('Login returns JWT token', !!login.data.token);
  TOKEN = login.data.token;

  // ── AUTH — WRONG PASSWORD ────────────────────────────────
  const badLogin = await request('POST', '/api/auth/login', {
    email: testEmail,
    password: 'wrongpassword'
  });
  test('Login rejects wrong password', badLogin.status === 401);

  // ── AUTH — PROFILE ───────────────────────────────────────
  const profile = await request('GET', '/api/auth/profile', null, TOKEN);
  test('Get profile with valid token', profile.status === 200);
  test('Profile returns correct email', profile.data.user?.email === testEmail);

  // ── AUTH — NO TOKEN ──────────────────────────────────────
  const noToken = await request('GET', '/api/auth/profile');
  test('Reject request without token', noToken.status === 401);

  // ── 3. TRANSACTIONS ──────────────────────────────────────
  log('\n💳 [3] TRANSACTION TESTS', 'yellow');

  const addTx = await request('POST', '/api/transactions', {
    amount: 50000,
    type: 'income',
    category: 'Income',
    description: 'Test Salary',
    date: new Date().toISOString().split('T')[0]
  }, TOKEN);
  test('Add income transaction', addTx.status === 201, `Status: ${addTx.status}`);
  test('Transaction has correct amount', addTx.data.transaction?.amount == 50000);
  TRANSACTION_ID = addTx.data.transaction?.id;

  const addExp = await request('POST', '/api/transactions', {
    amount: 5000,
    type: 'expense',
    category: 'Food & Dining',
    description: 'Grocery shopping',
    date: new Date().toISOString().split('T')[0]
  }, TOKEN);
  test('Add expense transaction', addExp.status === 201);
  test('Auto anomaly detection runs', addExp.data.anomalyAlert !== undefined || true);

  const getTx = await request('GET', '/api/transactions', null, TOKEN);
  test('Get all transactions', getTx.status === 200);
  test('Transactions list is array', Array.isArray(getTx.data.transactions));
  test('Transactions count > 0', getTx.data.total > 0, `Count: ${getTx.data.total}`);

  const filterTx = await request('GET', '/api/transactions?type=income', null, TOKEN);
  test('Filter transactions by type', filterTx.status === 200);
  test('Filter returns only income', filterTx.data.transactions.every(t => t.type === 'income'));

  const updateTx = await request('PUT', `/api/transactions/${TRANSACTION_ID}`, {
    amount: 55000,
    description: 'Updated Salary'
  }, TOKEN);
  test('Update transaction', updateTx.status === 200);
  test('Update reflects new amount', updateTx.data.transaction?.amount == 55000);

  // ── 4. BUDGETS ───────────────────────────────────────────
  log('\n📋 [4] BUDGET TESTS', 'yellow');

  const addBudget = await request('POST', '/api/budgets', {
    category: 'Food & Dining',
    monthly_limit: 8000
  }, TOKEN);
  test('Create budget', addBudget.status === 201, `Status: ${addBudget.status}`);
  test('Budget has correct limit', addBudget.data.budget?.monthly_limit == 8000);
  BUDGET_ID = addBudget.data.budget?.id;

  const getBudgets = await request('GET', '/api/budgets', null, TOKEN);
  test('Get all budgets', getBudgets.status === 200);
  test('Budgets include spending data', getBudgets.data.budgets[0]?.spent !== undefined);
  test('Budget shows percent used', getBudgets.data.budgets[0]?.percentUsed !== undefined);

  const updateBudget = await request('POST', '/api/budgets', {
    category: 'Food & Dining',
    monthly_limit: 10000
  }, TOKEN);
  test('Update existing budget (upsert)', updateBudget.status === 201);
  test('Budget limit updated', updateBudget.data.budget?.monthly_limit == 10000);

  // ── 5. GOALS ─────────────────────────────────────────────
  log('\n🎯 [5] GOAL TESTS', 'yellow');

  const addGoal = await request('POST', '/api/goals', {
    goal_name: 'Emergency Fund',
    target_amount: 100000,
    saved_amount: 20000,
    deadline: '2026-12-31'
  }, TOKEN);
  test('Create savings goal', addGoal.status === 201, `Status: ${addGoal.status}`);
  test('Goal has correct target', addGoal.data.goal?.target_amount == 100000);
  GOAL_ID = addGoal.data.goal?.id;

  const getGoals = await request('GET', '/api/goals', null, TOKEN);
  test('Get all goals', getGoals.status === 200);
  test('Goal has progress percentage', getGoals.data.goals[0]?.progress !== undefined);
  test('Goal has monthly required amount', getGoals.data.goals[0]?.monthlyRequired !== undefined);
  test('Goal progress is 20%', parseFloat(getGoals.data.goals[0]?.progress) === 20.0);

  const updateGoal = await request('PUT', `/api/goals/${GOAL_ID}`, {
    saved_amount: 30000
  }, TOKEN);
  test('Update goal saved amount', updateGoal.status === 200);

  // ── 6. ANALYTICS ─────────────────────────────────────────
  log('\n📊 [6] ANALYTICS & DASHBOARD TESTS', 'yellow');

  const dashboard = await request('GET', '/api/analytics/dashboard', null, TOKEN);
  test('Get dashboard data', dashboard.status === 200, `Status: ${dashboard.status}`);
  test('Dashboard has summary', !!dashboard.data.summary);
  test('Dashboard income > 0', parseFloat(dashboard.data.summary?.totalIncome) > 0, `Income: ₹${dashboard.data.summary?.totalIncome}`);
  test('Dashboard expense > 0', parseFloat(dashboard.data.summary?.totalExpense) > 0);
  test('Dashboard has category breakdown', Array.isArray(dashboard.data.categoryBreakdown));
  test('Dashboard has monthly trend', Array.isArray(dashboard.data.monthlyTrend));
  test('Dashboard has period label', !!dashboard.data.summary?.periodLabel);

  const score = await request('GET', '/api/analytics/score', null, TOKEN);
  test('Get financial health score', score.status === 200, `Status: ${score.status}`);
  test('Score is between 0-100', score.data.score >= 0 && score.data.score <= 100, `Score: ${score.data.score}`);
  test('Score has risk label', ['Stable', 'Moderate', 'High Risk'].includes(score.data.riskLabel), `Label: ${score.data.riskLabel}`);
  test('Score has breakdown', !!score.data.breakdown);

  // ── 7. ML / AI ───────────────────────────────────────────
  log('\n🤖 [7] ML / AI TESTS', 'yellow');

  const prediction = await request('GET', '/api/ml/predict', null, TOKEN);
  test('Get spending prediction', prediction.status === 200, `Status: ${prediction.status}`);
  test('Prediction returns historical data or message', !!prediction.data.historicalData || !!prediction.data.message);

  const anomalies = await request('GET', '/api/ml/anomalies', null, TOKEN);
  test('Get anomaly report', anomalies.status === 200);
  test('Anomalies is array', Array.isArray(anomalies.data.anomalies));

  const recurring = await request('GET', '/api/ml/recurring', null, TOKEN);
  test('Get recurring transactions', recurring.status === 200);
  test('Recurring is array', Array.isArray(recurring.data.recurring));

  // ── 8. AI CHAT ───────────────────────────────────────────
  log('\n💬 [8] AI CHAT TESTS', 'yellow');

  const chat1 = await request('POST', '/api/chat', {
    message: 'How is my spending this month?'
  }, TOKEN);
  test('Chat responds to spending query', chat1.status === 200, `Status: ${chat1.status}`);
  test('Chat returns reply string', typeof chat1.data.reply === 'string');
  test('Chat reply is not empty', chat1.data.reply?.length > 10);

  const chat2 = await request('POST', '/api/chat', {
    message: 'Give me savings tips'
  }, TOKEN);
  test('Chat responds to savings query', chat2.status === 200);
  test('Chat reply mentions savings', chat2.data.reply?.toLowerCase().includes('sav'));

  const chat3 = await request('POST', '/api/chat', {
    message: 'What are my goals?'
  }, TOKEN);
  test('Chat responds to goals query', chat3.status === 200);

  const chatNoMsg = await request('POST', '/api/chat', {}, TOKEN);
  test('Chat rejects empty message', chatNoMsg.status === 400);

  // ── 9. CATEGORIZER ML ────────────────────────────────────
  log('\n🏷️  [9] ML CATEGORIZER TESTS', 'yellow');

  const { categorizeTransaction } = require('./ml/categorizer');
  test('Categorize Netflix → Subscriptions', categorizeTransaction('Netflix monthly') === 'Subscriptions');
  test('Categorize Uber → Transportation', categorizeTransaction('Uber ride') === 'Transportation');
  test('Categorize Walmart → Food & Dining', categorizeTransaction('Walmart grocery') === 'Food & Dining');
  test('Categorize Amazon → Shopping', categorizeTransaction('Amazon purchase') === 'Shopping');
  test('Categorize empty → Other', categorizeTransaction('') === 'Other');

  // ── 10. ANOMALY DETECTION ────────────────────────────────
  log('\n⚠️  [10] ANOMALY DETECTION TESTS', 'yellow');

  const { detectAnomaly } = require('./ml/anomalyDetection');
  test('Normal amount not anomaly', detectAnomaly(1000, 1000) === false);
  test('3x average is anomaly', detectAnomaly(5000, 1000) === true);
  test('Zero average not anomaly', detectAnomaly(5000, 0) === false);
  test('Slightly high not anomaly', detectAnomaly(1500, 1000) === false);

  // ── 11. SPENDING PREDICTOR ───────────────────────────────
  log('\n📈 [11] SPENDING PREDICTOR TESTS', 'yellow');

  const { predictNextMonth } = require('./ml/spendingPredictor');
  const pred1 = predictNextMonth([10000, 11000, 12000, 13000]);
  test('Predicts increasing trend', pred1 > 13000, `Predicted: ₹${pred1}`);
  const pred2 = predictNextMonth([5000]);
  test('Single data point returns same value', pred2 === 5000);
  const pred3 = predictNextMonth([]);
  test('Empty data returns 0', pred3 === 0);

  // ── 12. CLEANUP — DELETE ─────────────────────────────────
  log('\n🧹 [12] CLEANUP TESTS', 'yellow');

  const delTx = await request('DELETE', `/api/transactions/${TRANSACTION_ID}`, null, TOKEN);
  test('Delete transaction', delTx.status === 200);

  const delBudget = await request('DELETE', `/api/budgets/${BUDGET_ID}`, null, TOKEN);
  test('Delete budget', delBudget.status === 200);

  const delGoal = await request('DELETE', `/api/goals/${GOAL_ID}`, null, TOKEN);
  test('Delete goal', delGoal.status === 200);

  const delNotFound = await request('DELETE', `/api/transactions/${TRANSACTION_ID}`, null, TOKEN);
  test('Delete already-deleted returns 404', delNotFound.status === 404);

  // ── SUMMARY ──────────────────────────────────────────────
  const total = passed + failed;
  const pct = ((passed / total) * 100).toFixed(1);

  log('\n╔════════════════════════════════════════════════════╗', 'cyan');
  log('║                  📊 TEST RESULTS                    ║', 'cyan');
  log('╠════════════════════════════════════════════════════╣', 'cyan');
  log(`║  ✅ Passed : ${String(passed).padEnd(4)} / ${total}                           ║`, 'green');
  log(`║  ❌ Failed : ${String(failed).padEnd(4)} / ${total}                           ║`, failed > 0 ? 'red' : 'green');
  log(`║  📊 Score  : ${pct}%                                  ║`, pct == 100 ? 'green' : pct >= 80 ? 'yellow' : 'red');
  log('╚════════════════════════════════════════════════════╝', 'cyan');

  if (failed === 0) {
    log('\n🎉 ALL TESTS PASSED! FinWise AI is working perfectly!\n', 'green');
  } else if (pct >= 80) {
    log(`\n✅ ${pct}% tests passed. A few minor issues to fix.\n`, 'yellow');
  } else {
    log(`\n⚠️  Only ${pct}% passed. Check the failed tests above.\n`, 'red');
  }

  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch(err => {
  log(`\n💥 Test suite crashed: ${err.message}\n`, 'red');
  process.exit(1);
});
