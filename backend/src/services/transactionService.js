const { Op } = require('sequelize');
const { Transaction, FinancialMovement, Account, Category, sequelize } = require('../models');
const AppError = require('../utils/AppError');
const { fromCents, toCents, toReais } = require('../utils/money');
const { today } = require('../utils/dates');
const { transaction: serialize } = require('./serializers');
const { findUsable } = require('./categoryService');

const include = [
  { model: Account, as: 'account' },
  { model: Category, as: 'category' },
];

const label = (type) => (type === 'income' ? 'receita' : 'despesa');

async function findOwned(userId, id, options = {}) {
  const tx = await Transaction.findOne({ where: { id, user_id: userId }, include, ...options });
  if (!tx) throw new AppError('Lançamento não encontrado.', 404);
  return tx;
}

// RN025/RN026/RN033: conta do usuário e ativa; categoria do mesmo tipo e ativa (RN022)
async function checkRefs(userId, { account_id, category_id, type }, current = null) {
  const account = await Account.findOne({ where: { id: account_id, user_id: userId } });
  if (!account) throw new AppError('Conta não encontrada.', 404);
  if (account.status !== 'active' && account_id !== current?.account_id) {
    throw new AppError('Esta conta está desativada.', 422);
  }

  const category = await findUsable(userId, category_id);
  if (category.type !== type) {
    throw new AppError(`Escolha uma categoria de ${label(type)}.`, 422);
  }
  if (category.status !== 'active' && category_id !== current?.category_id) {
    throw new AppError('Esta categoria está desativada e não pode ser usada em novos lançamentos.', 422);
  }
}

function movementFor(tx) {
  return {
    user_id: tx.user_id,
    account_id: tx.account_id,
    transaction_id: tx.id,
    type: tx.type === 'income' ? 'in' : 'out',
    amount: tx.amount,
    movement_date: tx.payment_date,
    description: tx.description,
  };
}

function buildWhere(userId, f = {}) {
  const where = { user_id: userId };
  const dateField = f.date_field || 'competence_date';
  if (f.start || f.end) {
    where[dateField] = {};
    if (f.start) where[dateField][Op.gte] = f.start;
    if (f.end) where[dateField][Op.lte] = f.end;
  }
  if (f.type) where.type = f.type;
  if (f.category_id) where.category_id = f.category_id;
  if (f.account_id) where.account_id = f.account_id;
  if (f.search) where.description = { [Op.iLike]: `%${f.search.replace(/[%_]/g, '\\$&')}%` };
  if (f.status === 'overdue') {
    where.status = 'pending';
    where.type = 'expense';
    where.due_date = { [Op.lt]: today() };
  } else if (f.status) {
    where.status = f.status;
  }
  return where;
}

// Totais da listagem: RN077 diferencia realizado (pago/recebido) de previsto (pendente)
function summarize(rows) {
  const t = { income_realized: 0, income_pending: 0, expense_realized: 0, expense_pending: 0 };
  for (const r of rows) {
    if (r.status === 'canceled') continue;
    const key = `${r.type}_${r.status === 'completed' ? 'realized' : 'pending'}`;
    t[key] += toCents(r.amount);
  }
  return {
    income_realized: toReais(t.income_realized),
    income_pending: toReais(t.income_pending),
    income_total: toReais(t.income_realized + t.income_pending),
    expense_realized: toReais(t.expense_realized),
    expense_pending: toReais(t.expense_pending),
    expense_total: toReais(t.expense_realized + t.expense_pending),
    result_realized: toReais(t.income_realized - t.expense_realized),
    result_expected: toReais(t.income_realized + t.income_pending - t.expense_realized - t.expense_pending),
  };
}

async function list(userId, filters = {}) {
  await require('./recurrenceService').generate(userId);
  const where = buildWhere(userId, filters);
  const page = filters.page || 1;
  const limit = filters.limit || 50;
  const dateField = filters.date_field || 'competence_date';

  const [rows, all] = await Promise.all([
    Transaction.findAndCountAll({
      where,
      include,
      order: [[dateField, 'DESC NULLS LAST'], ['id', 'DESC']],
      limit,
      offset: (page - 1) * limit,
    }),
    Transaction.findAll({ where, attributes: ['type', 'status', 'amount'], raw: true }),
  ]);

  return {
    data: rows.rows.map(serialize),
    total: rows.count,
    page,
    limit,
    totals: summarize(all),
  };
}

async function get(userId, id) {
  return serialize(await findOwned(userId, id));
}

async function create(userId, data) {
  await checkRefs(userId, data);
  const paid = Boolean(data.payment_date);

  const tx = await sequelize.transaction(async (t) => {
    const created = await Transaction.create(
      {
        user_id: userId,
        account_id: data.account_id,
        category_id: data.category_id,
        type: data.type,
        description: data.description,
        amount: fromCents(data.amount),
        competence_date: data.competence_date,
        due_date: data.due_date ?? null,
        payment_date: paid ? data.payment_date : null,
        status: paid ? 'completed' : 'pending',
        notes: data.notes ?? null,
      },
      { transaction: t }
    );
    // Lançado já pago/recebido: gera a movimentação junto (mesma transação do banco)
    if (paid) await FinancialMovement.create(movementFor(created), { transaction: t });
    return created;
  });

  return get(userId, tx.id);
}

async function update(userId, id, data) {
  const tx = await findOwned(userId, id);
  if (tx.status === 'canceled') throw new AppError('Lançamentos cancelados não podem ser editados.', 409);
  if (data.type !== tx.type) throw new AppError('Não é possível trocar o tipo do lançamento.', 422);
  await checkRefs(userId, data, tx);

  await sequelize.transaction(async (t) => {
    const completed = tx.status === 'completed';
    await tx.update(
      {
        account_id: data.account_id,
        category_id: data.category_id,
        description: data.description,
        amount: fromCents(data.amount),
        competence_date: data.competence_date,
        due_date: data.due_date ?? null,
        // Em lançamento já pago, a data de pagamento pode ser corrigida
        payment_date: completed ? data.payment_date || tx.payment_date : null,
        notes: data.notes ?? null,
      },
      { transaction: t }
    );
    // Se já estava efetivado, a movimentação acompanha a edição (conta, valor, data)
    if (completed) {
      await FinancialMovement.update(movementFor(tx), { where: { transaction_id: tx.id }, transaction: t });
    }
  });

  return get(userId, id);
}

// RN028/RN035: pagar/receber cria a movimentação que altera o saldo
async function settle(userId, id, expectedType, paymentDate) {
  return sequelize.transaction(async (t) => {
    // Lock da linha evita contabilizar duas vezes em cliques simultâneos (RN039)
    const tx = await Transaction.findOne({
      where: { id, user_id: userId },
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!tx) throw new AppError('Lançamento não encontrado.', 404);
    if (tx.type !== expectedType) {
      throw new AppError(expectedType === 'expense' ? 'Somente despesas podem ser pagas.' : 'Somente receitas podem ser recebidas.', 422);
    }
    if (tx.status === 'completed') {
      throw new AppError(`Esta ${label(tx.type)} já foi ${tx.type === 'income' ? 'recebida' : 'paga'}.`, 409);
    }
    if (tx.status === 'canceled') throw new AppError('Este lançamento está cancelado.', 409);

    // RN036: despesa paga sempre tem data de pagamento
    await tx.update({ status: 'completed', payment_date: paymentDate || today() }, { transaction: t });
    await FinancialMovement.create(movementFor(tx), { transaction: t });
    return tx.id;
  }).then((txId) => get(userId, txId));
}

// Desfaz o pagamento/recebimento: volta a pendente e remove a movimentação
async function unsettle(userId, id) {
  await sequelize.transaction(async (t) => {
    const tx = await Transaction.findOne({ where: { id, user_id: userId }, transaction: t, lock: t.LOCK.UPDATE });
    if (!tx) throw new AppError('Lançamento não encontrado.', 404);
    if (tx.status !== 'completed') throw new AppError('Este lançamento não está pago/recebido.', 409);
    await FinancialMovement.destroy({ where: { transaction_id: tx.id }, transaction: t });
    await tx.update({ status: 'pending', payment_date: null }, { transaction: t });
  });
  return get(userId, id);
}

// RN030/RN038: cancelar um lançamento efetivado reverte a movimentação
async function cancel(userId, id) {
  await sequelize.transaction(async (t) => {
    const tx = await Transaction.findOne({ where: { id, user_id: userId }, transaction: t, lock: t.LOCK.UPDATE });
    if (!tx) throw new AppError('Lançamento não encontrado.', 404);
    if (tx.status === 'canceled') throw new AppError('Este lançamento já está cancelado.', 409);
    await FinancialMovement.destroy({ where: { transaction_id: tx.id }, transaction: t });
    await tx.update({ status: 'canceled' }, { transaction: t });
  });
  return get(userId, id);
}

// Exclusão definitiva (remove também a movimentação, se houver)
async function remove(userId, id) {
  await sequelize.transaction(async (t) => {
    const tx = await Transaction.findOne({ where: { id, user_id: userId }, transaction: t });
    if (!tx) throw new AppError('Lançamento não encontrado.', 404);
    await FinancialMovement.destroy({ where: { transaction_id: tx.id }, transaction: t });
    await tx.destroy({ transaction: t });
  });
  return { deleted: true, mensagem: 'Lançamento excluído.' };
}

module.exports = { list, get, create, update, settle, unsettle, cancel, remove, buildWhere, include, summarize };
