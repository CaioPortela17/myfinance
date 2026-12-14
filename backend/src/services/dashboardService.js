const { Transaction, sequelize } = require('../models');
const { Op } = require('sequelize');
const env = require('../config/env');
const { toCents, toReais } = require('../utils/money');
const { today, monthRange, lastMonths, addDays } = require('../utils/dates');
const { totalBalance } = require('./balanceService');
const { transaction: serializeTx } = require('./serializers');
const { include } = require('./transactionService');
const cardSpending = require('./cardSpending');
const { generate } = require('./recurrenceService');

const S = env.DB_SCHEMA;
const q = (sql, replacements) => sequelize.query(sql, { replacements, type: sequelize.QueryTypes.SELECT });

// RN008/RN009: indicadores do usuário autenticado no mês/ano selecionados
async function summary(userId, year, month) {
  await generate(userId); // garante as despesas recorrentes do período
  const { start, end } = monthRange(year, month);
  const cards = await cardSpending.paidByMonth(userId, start, end);
  const cardPaid = [...cards.values()].reduce((s, v) => s + v, 0);
  const [row] = await q(
    `SELECT
       COALESCE(SUM(amount) FILTER (WHERE type='income'  AND status<>'canceled' AND competence_date BETWEEN :start AND :end), 0) AS income_month,
       COALESCE(SUM(amount) FILTER (WHERE type='expense' AND status<>'canceled' AND competence_date BETWEEN :start AND :end), 0) AS expense_month,
       COALESCE(SUM(amount) FILTER (WHERE type='income'  AND status='completed' AND payment_date BETWEEN :start AND :end), 0) AS income_received,
       COALESCE(SUM(amount) FILTER (WHERE type='expense' AND status='completed' AND payment_date BETWEEN :start AND :end), 0) AS expense_paid,
       COALESCE(SUM(amount) FILTER (WHERE type='expense' AND status='pending'   AND competence_date BETWEEN :start AND :end), 0) AS expense_pending,
       COALESCE(SUM(amount) FILTER (WHERE type='income'  AND status='pending'   AND competence_date BETWEEN :start AND :end), 0) AS income_pending,
       COUNT(*) FILTER (WHERE status<>'canceled' AND competence_date BETWEEN :start AND :end) AS count_month,
       COUNT(*) FILTER (WHERE type='expense' AND status='pending' AND due_date < :today) AS overdue_count,
       COALESCE(SUM(amount) FILTER (WHERE type='expense' AND status='pending' AND due_date < :today), 0) AS overdue_amount
     FROM "${S}".transactions WHERE user_id = :userId`,
    { userId, start, end, today: today() }
  );
  const received = toCents(row.income_received);
  const paid = toCents(row.expense_paid) + cardPaid;
  return {
    year,
    month,
    total_balance: toReais(await totalBalance(userId)),
    income_month: toReais(toCents(row.income_month)),
    expense_month: toReais(toCents(row.expense_month) + cardPaid),
    card_paid: toReais(cardPaid),
    income_received: toReais(received),
    income_pending: toReais(toCents(row.income_pending)),
    expense_paid: toReais(paid),
    expense_pending: toReais(toCents(row.expense_pending)),
    // RN010: resultado = receitas recebidas - despesas pagas no período
    result_month: toReais(received - paid),
    count_month: Number(row.count_month),
    overdue_count: Number(row.overdue_count),
    overdue_amount: toReais(toCents(row.overdue_amount)),
  };
}

// Receitas x despesas realizadas e evolução do saldo nos últimos N meses
async function cashFlow(userId, year, month, count = 6) {
  const months = lastMonths(year, month, count);
  const first = monthRange(months[0].year, months[0].month).start;
  const last = monthRange(year, month).end;
  const rows = await q(
    `SELECT to_char(payment_date, 'YYYY-MM') AS ym,
            COALESCE(SUM(amount) FILTER (WHERE type='income'), 0)  AS income,
            COALESCE(SUM(amount) FILTER (WHERE type='expense'), 0) AS expense
       FROM "${S}".transactions
      WHERE user_id = :userId AND status = 'completed' AND payment_date BETWEEN :first AND :last
      GROUP BY 1`,
    { userId, first, last }
  );
  const byMonth = new Map(rows.map((r) => [r.ym, r]));
  const cards = await cardSpending.paidByMonth(userId, first, last);
  const balances = await Promise.all(months.map((m) => totalBalance(userId, monthRange(m.year, m.month).end)));

  return months.map((m, i) => {
    const key = `${m.year}-${String(m.month).padStart(2, '0')}`;
    const r = byMonth.get(key);
    const income = toCents(r?.income);
    const expense = toCents(r?.expense) + (cards.get(key) || 0);
    return {
      key,
      year: m.year,
      month: m.month,
      income: toReais(income),
      expense: toReais(expense),
      result: toReais(income - expense),
      balance: toReais(balances[i]),
    };
  });
}

// Despesas pagas no mês agrupadas por categoria
async function expensesByCategory(userId, year, month) {
  const { start, end } = monthRange(year, month);
  const rows = await q(
    `SELECT c.id, c.name, c.color, c.icon, SUM(t.amount) AS total
       FROM "${S}".transactions t
       JOIN "${S}".categories c ON c.id = t.category_id
      WHERE t.user_id = :userId AND t.type = 'expense' AND t.status = 'completed'
        AND t.payment_date BETWEEN :start AND :end
      GROUP BY c.id
      ORDER BY total DESC`,
    { userId, start, end }
  );
  // Soma os gastos no cartão (faturas pagas no mês) por categoria
  const cards = await cardSpending.paidByCategory(userId, start, end);
  if (cards.size) {
    const cats = await q(`SELECT id, name, color, icon FROM "${S}".categories WHERE id IN (:ids)`, { ids: [...cards.keys()] });
    for (const c of cats) {
      const found = rows.find((r) => r.id === c.id);
      if (found) found.total = toCents(found.total) / 100 + cards.get(c.id) / 100;
      else rows.push({ ...c, total: cards.get(c.id) / 100 });
    }
    rows.sort((a, b) => toCents(b.total) - toCents(a.total));
  }
  const total = rows.reduce((s, r) => s + toCents(r.total), 0);
  return rows.map((r) => ({
    category_id: r.id,
    name: r.name,
    color: r.color,
    icon: r.icon,
    total: toReais(toCents(r.total)),
    percent: total ? Math.round((toCents(r.total) / total) * 1000) / 10 : 0,
  }));
}

// Despesas mês a mês (previsto x realizado) nos últimos N meses
async function monthlyComparison(userId, year, month, count = 12) {
  const months = lastMonths(year, month, count);
  const first = monthRange(months[0].year, months[0].month).start;
  const last = monthRange(year, month).end;
  const rows = await q(
    `SELECT to_char(competence_date, 'YYYY-MM') AS ym,
            COALESCE(SUM(amount) FILTER (WHERE status <> 'canceled'), 0) AS expected,
            COALESCE(SUM(amount) FILTER (WHERE status = 'completed'), 0) AS realized
       FROM "${S}".transactions
      WHERE user_id = :userId AND type = 'expense' AND competence_date BETWEEN :first AND :last
      GROUP BY 1`,
    { userId, first, last }
  );
  const byMonth = new Map(rows.map((r) => [r.ym, r]));
  return months.map((m) => {
    const key = `${m.year}-${String(m.month).padStart(2, '0')}`;
    const r = byMonth.get(key);
    return { key, year: m.year, month: m.month, expected: toReais(toCents(r?.expected)), realized: toReais(toCents(r?.realized)) };
  });
}

async function recentTransactions(userId, limit = 6) {
  const rows = await Transaction.findAll({
    where: { user_id: userId, status: { [Op.ne]: 'canceled' } },
    include,
    order: [['updated_at', 'DESC']],
    limit,
  });
  return rows.map(serializeTx);
}

// Próximas contas a vencer (15 dias) + vencidas
async function upcoming(userId) {
  const rows = await Transaction.findAll({
    where: {
      user_id: userId,
      type: 'expense',
      status: 'pending',
      due_date: { [Op.ne]: null, [Op.lte]: addDays(today(), 15) },
    },
    include,
    order: [['due_date', 'ASC']],
    limit: 10,
  });
  return rows.map(serializeTx);
}

module.exports = { summary, cashFlow, expensesByCategory, monthlyComparison, recentTransactions, upcoming };
