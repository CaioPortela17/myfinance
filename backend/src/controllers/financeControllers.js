const { crud, parseId } = require('./crudController');
const accountService = require('../services/accountService');
const categoryService = require('../services/categoryService');
const transactionService = require('../services/transactionService');
const transferService = require('../services/transferService');
const goalService = require('../services/goalService');
const budgetService = require('../services/budgetService');

const accounts = {
  ...crud(accountService),
  list: async (req, res) => res.json(await accountService.list(req.userId, { status: req.query.status })),
  balance: async (req, res) => {
    const a = await accountService.get(req.userId, parseId(req));
    res.json({ account_id: a.id, balance: a.balance });
  },
  statement: async (req, res) => res.json(await accountService.statement(req.userId, parseId(req))),
};

const categories = {
  ...crud(categoryService),
  list: async (req, res) =>
    res.json(await categoryService.list(req.userId, { type: req.query.type, status: req.query.status })),
};

const transactions = {
  ...crud(transactionService),
  pay: async (req, res) =>
    res.json(await transactionService.settle(req.userId, parseId(req), 'expense', req.body?.payment_date)),
  receive: async (req, res) =>
    res.json(await transactionService.settle(req.userId, parseId(req), 'income', req.body?.payment_date)),
  unsettle: async (req, res) => res.json(await transactionService.unsettle(req.userId, parseId(req))),
  cancel: async (req, res) => res.json(await transactionService.cancel(req.userId, parseId(req))),
};

const transfers = {
  list: async (req, res) => res.json(await transferService.list(req.userId, req.query)),
  get: async (req, res) => res.json(await transferService.get(req.userId, parseId(req))),
  create: async (req, res) => res.status(201).json(await transferService.create(req.userId, req.body)),
  cancel: async (req, res) => res.json(await transferService.cancel(req.userId, parseId(req))),
};

const goals = {
  ...crud(goalService),
  list: async (req, res) => res.json(await goalService.list(req.userId, { status: req.query.status })),
  archive: async (req, res) => res.json(await goalService.setArchived(req.userId, parseId(req), true)),
  unarchive: async (req, res) => res.json(await goalService.setArchived(req.userId, parseId(req), false)),
  contribute: async (req, res) => res.status(201).json(await goalService.contribute(req.userId, parseId(req), req.body)),
  history: async (req, res) => res.json(await goalService.history(req.userId, parseId(req))),
};

const budgets = {
  list: async (req, res) => res.json(await budgetService.list(req.userId)),
  current: async (req, res) => {
    const now = new Date();
    const { year = now.getFullYear(), month = now.getMonth() + 1 } = req.validatedQuery || {};
    res.json(await budgetService.progress(req.userId, year, month));
  },
  get: async (req, res) => res.json(await budgetService.getById(req.userId, parseId(req))),
  save: async (req, res) => res.json(await budgetService.save(req.userId, req.body)),
};

module.exports = { accounts, categories, transactions, transfers, goals, budgets };
