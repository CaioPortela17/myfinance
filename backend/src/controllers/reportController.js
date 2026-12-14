const reports = require('../services/reportService');

module.exports = {
  transactions: async (req, res) => res.json(await reports.transactions(req.userId, req.validatedQuery)),
  income: async (req, res) => res.json(await reports.transactions(req.userId, { ...req.validatedQuery, type: 'income' })),
  expenses: async (req, res) => res.json(await reports.transactions(req.userId, { ...req.validatedQuery, type: 'expense' })),
  cashFlow: async (req, res) => res.json(await reports.cashFlow(req.userId, req.validatedQuery)),
  exportCsv: async (req, res) => {
    const csv = await reports.exportCsv(req.userId, req.validatedQuery);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="myfinance-relatorio.csv"');
    res.send(csv);
  },
};
