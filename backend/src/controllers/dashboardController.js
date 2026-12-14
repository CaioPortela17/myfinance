const dashboard = require('../services/dashboardService');

function period(req) {
  const now = new Date();
  const q = req.validatedQuery || {};
  return { year: q.year || now.getFullYear(), month: q.month || now.getMonth() + 1 };
}

module.exports = {
  summary: async (req, res) => {
    const { year, month } = period(req);
    res.json(await dashboard.summary(req.userId, year, month));
  },
  cashFlow: async (req, res) => {
    const { year, month } = period(req);
    res.json(await dashboard.cashFlow(req.userId, year, month, 6));
  },
  expensesByCategory: async (req, res) => {
    const { year, month } = period(req);
    res.json(await dashboard.expensesByCategory(req.userId, year, month));
  },
  monthlyComparison: async (req, res) => {
    const { year, month } = period(req);
    res.json(await dashboard.monthlyComparison(req.userId, year, month, 12));
  },
  recentTransactions: async (req, res) => res.json(await dashboard.recentTransactions(req.userId)),
  upcoming: async (req, res) => res.json(await dashboard.upcoming(req.userId)),
};
