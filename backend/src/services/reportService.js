const { Transaction, Account, sequelize } = require('../models');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { toCents, toReais } = require('../utils/money');
const { addDays } = require('../utils/dates');
const { buildWhere, include, summarize } = require('./transactionService');
const { transaction: serializeTx, displayStatus } = require('./serializers');

const S = env.DB_SCHEMA;
const MAX_ROWS = 5000;

// Relatório de receitas/despesas: filtros combinados (RN076) e realizado x previsto (RN077)
async function transactions(userId, filters) {
  const where = buildWhere(userId, filters);
  const rows = await Transaction.findAll({
    where,
    include,
    order: [[filters.date_field || 'competence_date', 'ASC'], ['id', 'ASC']],
    limit: MAX_ROWS,
  });

  const byCategory = new Map();
  for (const r of rows) {
    if (r.status === 'canceled') continue;
    const key = r.category_id;
    const item = byCategory.get(key) || {
      category_id: key,
      name: r.category.name,
      color: r.category.color,
      type: r.type,
      realized: 0,
      pending: 0,
    };
    item[r.status === 'completed' ? 'realized' : 'pending'] += toCents(r.amount);
    byCategory.set(key, item);
  }

  const categories = [...byCategory.values()]
    .map((c) => ({ ...c, total: toReais(c.realized + c.pending), realized: toReais(c.realized), pending: toReais(c.pending) }))
    .sort((a, b) => b.total - a.total);

  const largestExpenses = rows
    .filter((r) => r.type === 'expense' && r.status !== 'canceled')
    .sort((a, b) => toCents(b.amount) - toCents(a.amount))
    .slice(0, 5)
    .map(serializeTx);

  return {
    filters,
    totals: summarize(rows),
    by_category: categories,
    largest_expenses: largestExpenses,
    rows: rows.map(serializeTx),
    truncated: rows.length === MAX_ROWS,
  };
}

// Fluxo de caixa: saldo inicial, entradas, saídas e saldo final do período (movimentações reais)
async function cashFlow(userId, { start, end, account_id }) {
  if (!start || !end) throw new AppError('Informe o período (data inicial e final).', 422);
  if (start > end) throw new AppError('A data inicial deve ser anterior à final.', 422);
  if (account_id) {
    const acc = await Account.findOne({ where: { id: account_id, user_id: userId } });
    if (!acc) throw new AppError('Conta não encontrada.', 404);
  }

  const accountFilter = account_id ? 'AND a.id = :account_id' : "AND a.status = 'active'";
  const replacements = { userId, start, end, account_id: account_id || null, before: addDays(start, -1) };

  const [opening] = await sequelize.query(
    `SELECT COALESCE(SUM(a.initial_balance), 0)
          + COALESCE((SELECT SUM(CASE WHEN m.type='in' THEN m.amount ELSE -m.amount END)
                        FROM "${S}".financial_movements m JOIN "${S}".accounts a ON a.id = m.account_id
                       WHERE m.user_id = :userId AND m.movement_date <= :before ${accountFilter}), 0) AS balance
       FROM "${S}".accounts a WHERE a.user_id = :userId ${accountFilter}`,
    { replacements, type: sequelize.QueryTypes.SELECT }
  );

  const days = await sequelize.query(
    `SELECT m.movement_date AS date,
            COALESCE(SUM(m.amount) FILTER (WHERE m.type='in'), 0)  AS entries,
            COALESCE(SUM(m.amount) FILTER (WHERE m.type='out'), 0) AS exits
       FROM "${S}".financial_movements m JOIN "${S}".accounts a ON a.id = m.account_id
      WHERE m.user_id = :userId AND m.movement_date BETWEEN :start AND :end ${accountFilter}
        ${account_id ? '' : 'AND m.transfer_id IS NULL'}
      GROUP BY m.movement_date ORDER BY m.movement_date`,
    { replacements, type: sequelize.QueryTypes.SELECT }
  );

  // Visão consolidada (todas as contas) ignora transferências internas: o saldo não muda (RN062).
  let running = toCents(opening.balance);
  const openingCents = running;
  let entries = 0;
  let exits = 0;
  const series = days.map((d) => {
    const inC = toCents(d.entries);
    const outC = toCents(d.exits);
    entries += inC;
    exits += outC;
    running += inC - outC;
    return { date: d.date, entries: toReais(inC), exits: toReais(outC), balance: toReais(running) };
  });

  return {
    start,
    end,
    account_id: account_id || null,
    opening_balance: toReais(openingCents),
    entries: toReais(entries),
    exits: toReais(exits),
    closing_balance: toReais(running),
    series,
  };
}

const STATUS_LABEL = { pending: 'Pendente', completed: 'Efetivado', canceled: 'Cancelado', overdue: 'Vencida' };

function csvCell(value) {
  if (value === null || value === undefined) return '';
  let s = String(value);
  // Evita injeção de fórmulas ao abrir no Excel
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// RN078: a exportação usa exatamente os mesmos filtros do relatório
async function exportCsv(userId, filters) {
  const rows = await Transaction.findAll({
    where: buildWhere(userId, filters),
    include,
    order: [[filters.date_field || 'competence_date', 'ASC'], ['id', 'ASC']],
    limit: MAX_ROWS,
  });
  const header = ['Tipo', 'Descrição', 'Categoria', 'Conta', 'Valor', 'Competência', 'Vencimento', 'Pagamento', 'Status', 'Observações'];
  const lines = rows.map((r) =>
    [
      r.type === 'income' ? 'Receita' : 'Despesa',
      r.description,
      r.category?.name,
      r.account?.name,
      String(r.amount).replace('.', ','),
      r.competence_date,
      r.due_date,
      r.payment_date,
      STATUS_LABEL[displayStatus(r)],
      r.notes,
    ]
      .map(csvCell)
      .join(';')
  );
  // BOM para o Excel reconhecer acentos (UTF-8)
  return `\uFEFF${[header.join(';'), ...lines].join('\r\n')}`;
}

module.exports = { transactions, cashFlow, exportCsv };
