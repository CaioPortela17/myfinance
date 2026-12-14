const express = require('express');
const { auth } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { authLimiter } = require('../middlewares/rateLimit');
const a = require('../validators/authValidator');
const f = require('../validators/financeValidator');
const { monthYear, z, date } = require('../validators/common');

const authController = require('../controllers/authController');
const userController = require('../controllers/userController');
const { accounts, categories, transactions, transfers, goals, budgets } = require('../controllers/financeControllers');
const dashboard = require('../controllers/dashboardController');
const reports = require('../controllers/reportController');

const router = express.Router();

// ---------- Autenticação (pública) ----------
router.post('/auth/register', authLimiter, validate(a.register), authController.register);
router.post('/auth/login', authLimiter, validate(a.login), authController.login);
router.get('/auth/me', auth, authController.me);

// Daqui para baixo todas as rotas exigem token JWT
router.use(auth);

// ---------- Usuário ----------
router.get('/users/profile', userController.profile);
router.put('/users/profile', validate(a.updateProfile), userController.updateProfile);
router.put('/users/password', validate(a.changePassword), userController.changePassword);
router.delete('/users/account', validate(a.deleteAccount), userController.deleteAccount);

// ---------- Dashboard ----------
const period = validate(monthYear, 'query');
router.get('/dashboard/summary', period, dashboard.summary);
router.get('/dashboard/cash-flow', period, dashboard.cashFlow);
router.get('/dashboard/expenses-by-category', period, dashboard.expensesByCategory);
router.get('/dashboard/monthly-comparison', period, dashboard.monthlyComparison);
router.get('/dashboard/recent-transactions', dashboard.recentTransactions);
router.get('/dashboard/upcoming', dashboard.upcoming);

// ---------- Contas ----------
router.get('/accounts', accounts.list);
router.post('/accounts', validate(f.account), accounts.create);
router.get('/accounts/:id', accounts.get);
router.put('/accounts/:id', validate(f.account), accounts.update);
router.delete('/accounts/:id', accounts.remove);
router.get('/accounts/:id/balance', accounts.balance);
router.get('/accounts/:id/statement', accounts.statement);

// ---------- Categorias ----------
router.get('/categories', categories.list);
router.post('/categories', validate(f.category), categories.create);
router.put('/categories/:id', validate(f.category), categories.update);
router.delete('/categories/:id', categories.remove);

// ---------- Receitas e despesas ----------
router.get('/transactions', validate(f.transactionFilters, 'query'), transactions.list);
router.post('/transactions', validate(f.transaction), transactions.create);
router.get('/transactions/:id', transactions.get);
router.put('/transactions/:id', validate(f.transaction), transactions.update);
router.delete('/transactions/:id', transactions.remove);
router.patch('/transactions/:id/pay', validate(f.settle), transactions.pay);
router.patch('/transactions/:id/receive', validate(f.settle), transactions.receive);
router.patch('/transactions/:id/unsettle', transactions.unsettle);
router.patch('/transactions/:id/cancel', transactions.cancel);

// ---------- Transferências ----------
router.get('/transfers', transfers.list);
router.post('/transfers', validate(f.transfer), transfers.create);
router.get('/transfers/:id', transfers.get);
router.delete('/transfers/:id', transfers.cancel);

// ---------- Metas ----------
router.get('/goals', goals.list);
router.post('/goals', validate(f.goal), goals.create);
router.get('/goals/:id', goals.get);
router.put('/goals/:id', validate(f.goal), goals.update);
router.delete('/goals/:id', goals.remove);
router.patch('/goals/:id/archive', goals.archive);
router.patch('/goals/:id/unarchive', goals.unarchive);
router.post('/goals/:id/contributions', validate(f.contribution), goals.contribute);
router.get('/goals/:id/history', goals.history);

// ---------- Orçamentos ----------
router.get('/budgets', budgets.list);
router.get('/budgets/current', period, budgets.current);
router.put('/budgets', validate(f.budget), budgets.save);
router.get('/budgets/:id', budgets.get);
router.get('/budgets/:id/progress', budgets.get);

// ---------- Relatórios ----------
const reportFilters = validate(f.transactionFilters, 'query');
const cashFlowFilters = validate(
  z.object({ start: date('A data inicial'), end: date('A data final'), account_id: z.coerce.number().int().positive().optional() }),
  'query'
);
router.get('/reports/transactions', reportFilters, reports.transactions);
router.get('/reports/income', reportFilters, reports.income);
router.get('/reports/expenses', reportFilters, reports.expenses);
router.get('/reports/cash-flow', cashFlowFilters, reports.cashFlow);
router.get('/reports/export/csv', reportFilters, reports.exportCsv);

module.exports = router;
