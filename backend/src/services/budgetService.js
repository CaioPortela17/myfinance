const { Budget, BudgetCategory, Category, sequelize } = require('../models');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { fromCents, toCents, toReais } = require('../utils/money');
const { monthRange } = require('../utils/dates');
const { findUsable } = require('./categoryService');
const cardSpending = require('./cardSpending');

const S = env.DB_SCHEMA;

// RN071: só despesas efetivamente pagas no mês compõem o realizado
async function spentByCategory(userId, year, month) {
  const { start, end } = monthRange(year, month);
  const rows = await sequelize.query(
    `SELECT category_id, SUM(amount) AS spent
       FROM "${S}".transactions
      WHERE user_id = :userId AND type = 'expense' AND status = 'completed'
        AND payment_date BETWEEN :start AND :end
      GROUP BY category_id`,
    { replacements: { userId, start, end }, type: sequelize.QueryTypes.SELECT }
  );
  const map = new Map(rows.map((r) => [r.category_id, toCents(r.spent)]));
  // Compras no cartão contam quando a fatura é paga
  for (const [cat, cents] of await cardSpending.paidByCategory(userId, start, end)) map.set(cat, (map.get(cat) || 0) + cents);
  return map;
}

// Monta o progresso do orçamento, com alertas de 80% (RN072) e estouro (RN073)
async function progress(userId, year, month) {
  const budget = await Budget.findOne({
    where: { user_id: userId, year, month },
    include: [{ model: BudgetCategory, as: 'items', include: [{ model: Category, as: 'category' }] }],
  });
  if (!budget) return { id: null, year, month, items: [], totals: { limit: 0, spent: 0, available: 0, percent: 0 } };

  const spent = await spentByCategory(userId, year, month);
  let totalLimit = 0;
  let totalSpent = 0;
  const items = budget.items
    .map((item) => {
      const limit = toCents(item.limit_amount);
      const used = spent.get(item.category_id) || 0;
      totalLimit += limit;
      totalSpent += used;
      const percent = limit > 0 ? Math.round((used / limit) * 1000) / 10 : 0;
      return {
        id: item.id,
        category_id: item.category_id,
        category: { name: item.category.name, color: item.category.color, icon: item.category.icon },
        limit_amount: toReais(limit),
        spent: toReais(used),
        available: toReais(limit - used),
        percent,
        alert: percent >= 100 ? 'exceeded' : percent >= 80 ? 'warning' : 'ok',
      };
    })
    .sort((a, b) => b.percent - a.percent);

  return {
    id: budget.id,
    year,
    month,
    items,
    totals: {
      limit: toReais(totalLimit),
      spent: toReais(totalSpent),
      available: toReais(totalLimit - totalSpent),
      percent: totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 1000) / 10 : 0,
    },
  };
}

// RN074: histórico — lista os meses que possuem orçamento com o total planejado x realizado
async function list(userId) {
  const budgets = await Budget.findAll({ where: { user_id: userId }, order: [['year', 'DESC'], ['month', 'DESC']], limit: 24 });
  return Promise.all(
    budgets.map(async (b) => {
      const p = await progress(userId, b.year, b.month);
      return { id: b.id, year: b.year, month: b.month, ...p.totals, categories: p.items.length };
    })
  );
}

async function getById(userId, id) {
  const budget = await Budget.findOne({ where: { id, user_id: userId } });
  if (!budget) throw new AppError('Orçamento não encontrado.', 404);
  return progress(userId, budget.year, budget.month);
}

// Cria ou substitui os limites do mês (RN069/RN070)
async function save(userId, { year, month, items }) {
  const ids = new Set();
  for (const item of items) {
    if (ids.has(item.category_id)) throw new AppError('Cada categoria pode aparecer só uma vez no orçamento.', 422);
    ids.add(item.category_id);
    const category = await findUsable(userId, item.category_id);
    if (category.type !== 'expense') throw new AppError('O orçamento só aceita categorias de despesa.', 422);
  }

  await sequelize.transaction(async (t) => {
    const [budget] = await Budget.findOrCreate({
      where: { user_id: userId, year, month },
      defaults: { user_id: userId, year, month },
      transaction: t,
    });
    await BudgetCategory.destroy({ where: { budget_id: budget.id }, transaction: t });
    if (items.length) {
      await BudgetCategory.bulkCreate(
        items.map((i) => ({ budget_id: budget.id, category_id: i.category_id, limit_amount: fromCents(i.limit_amount) })),
        { transaction: t }
      );
    }
  });
  return progress(userId, year, month);
}

module.exports = { progress, list, getById, save };
