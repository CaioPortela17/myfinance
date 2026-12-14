const { parseId } = require('./crudController');
const cardService = require('../services/cardService');
const recurrenceService = require('../services/recurrenceService');
const passwordService = require('../services/passwordService');
const notificationService = require('../services/notificationService');
const adminService = require('../services/adminService');

const cards = {
  list: async (req, res) => res.json(await cardService.list(req.userId)),
  get: async (req, res) => res.json(await cardService.get(req.userId, parseId(req))),
  create: async (req, res) => res.status(201).json(await cardService.create(req.userId, req.body)),
  update: async (req, res) => res.json(await cardService.update(req.userId, parseId(req), req.body)),
  remove: async (req, res) => res.json(await cardService.remove(req.userId, parseId(req))),
  invoices: async (req, res) => res.json(await cardService.listInvoices(req.userId, parseId(req))),
};

const invoices = {
  get: async (req, res) => res.json(await cardService.getInvoice(req.userId, parseId(req))),
  pay: async (req, res) => res.json(await cardService.payInvoice(req.userId, parseId(req), req.body)),
  unpay: async (req, res) => res.json(await cardService.unpayInvoice(req.userId, parseId(req))),
};

const purchases = {
  list: async (req, res) => res.json(await cardService.listPurchases(req.userId, req.query)),
  get: async (req, res) => res.json(await cardService.getPurchase(req.userId, parseId(req))),
  installments: async (req, res) => res.json((await cardService.getPurchase(req.userId, parseId(req))).installments),
  create: async (req, res) => res.status(201).json(await cardService.createPurchase(req.userId, req.body)),
  cancel: async (req, res) => res.json(await cardService.cancelPurchase(req.userId, parseId(req))),
};

const recurrences = {
  list: async (req, res) => res.json(await recurrenceService.list(req.userId, { status: req.query.status })),
  get: async (req, res) => res.json(await recurrenceService.get(req.userId, parseId(req))),
  create: async (req, res) => res.status(201).json(await recurrenceService.create(req.userId, req.body)),
  update: async (req, res) => res.json(await recurrenceService.update(req.userId, parseId(req), req.body)),
  pause: async (req, res) => res.json(await recurrenceService.setStatus(req.userId, parseId(req), 'paused')),
  resume: async (req, res) => res.json(await recurrenceService.setStatus(req.userId, parseId(req), 'active')),
  end: async (req, res) => res.json(await recurrenceService.setStatus(req.userId, parseId(req), 'ended')),
};

const password = {
  forgot: async (req, res) => res.json(await passwordService.forgot(req.body.email)),
  reset: async (req, res) => res.json(await passwordService.reset(req.body)),
};

const notifications = {
  list: async (req, res) => res.json(await notificationService.list(req.userId)),
};

const admin = {
  stats: async (req, res) => res.json(await adminService.stats()),
  users: async (req, res) => res.json(await adminService.listUsers(req.query)),
  setUserStatus: async (req, res) => res.json(await adminService.setUserStatus(req.userId, parseId(req), req.body.status)),
  categories: async (req, res) => res.json(await adminService.listDefaultCategories()),
  createCategory: async (req, res) => res.status(201).json(await adminService.createDefaultCategory(req.body)),
  updateCategory: async (req, res) => res.json(await adminService.updateDefaultCategory(parseId(req), req.body)),
};

module.exports = { cards, invoices, purchases, recurrences, password, notifications, admin };
