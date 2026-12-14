const { Account, FinancialMovement, Transaction, Transfer, Category } = require('../models');
const { Op } = require('sequelize');
const AppError = require('../utils/AppError');
const { fromCents, toCents, toReais } = require('../utils/money');
const { balancesByAccount } = require('./balanceService');
const { reais, plain } = require('./serializers');

function serialize(account, balanceCents) {
  const a = plain(account);
  return {
    id: a.id,
    name: a.name,
    type: a.type,
    institution: a.institution,
    initial_balance: reais(a.initial_balance),
    balance: toReais(balanceCents ?? 0),
    color: a.color,
    status: a.status,
    created_at: a.created_at,
  };
}

// RN006/RN013: sempre busca filtrando pelo dono
async function findOwned(userId, id, options = {}) {
  const account = await Account.findOne({ where: { id, user_id: userId }, ...options });
  if (!account) throw new AppError('Conta não encontrada.', 404);
  return account;
}

async function list(userId, { status } = {}) {
  const where = { user_id: userId };
  if (status) where.status = status;
  const [accounts, balances] = await Promise.all([
    Account.findAll({ where, order: [['status', 'ASC'], ['name', 'ASC']] }),
    balancesByAccount(userId),
  ]);
  return accounts.map((a) => serialize(a, balances.get(a.id)));
}

async function get(userId, id) {
  const account = await findOwned(userId, id);
  const balances = await balancesByAccount(userId);
  return serialize(account, balances.get(account.id));
}

async function create(userId, data) {
  const account = await Account.create({
    user_id: userId,
    name: data.name,
    type: data.type,
    institution: data.institution ?? null,
    initial_balance: fromCents(data.initial_balance),
    color: data.color || '#2563EB',
  });
  return serialize(account, data.initial_balance);
}

async function update(userId, id, data) {
  const account = await findOwned(userId, id);
  await account.update({
    name: data.name,
    type: data.type,
    institution: data.institution ?? null,
    initial_balance: fromCents(data.initial_balance),
    color: data.color || account.color,
    status: data.status || account.status,
  });
  return get(userId, id);
}

// RN016: conta com movimentações não é excluída, apenas desativada
async function remove(userId, id) {
  const account = await findOwned(userId, id);
  const [movements, transactions, transfers] = await Promise.all([
    FinancialMovement.count({ where: { account_id: id } }),
    Transaction.count({ where: { account_id: id } }),
    Transfer.count({ where: { [Op.or]: [{ source_account_id: id }, { destination_account_id: id }] } }),
  ]);
  if (movements + transactions + transfers > 0) {
    await account.update({ status: 'inactive' });
    return { deactivated: true, mensagem: 'A conta possui movimentações e foi desativada.' };
  }
  await account.destroy();
  return { deleted: true, mensagem: 'Conta excluída.' };
}

// Histórico de movimentações da conta com saldo acumulado
async function statement(userId, id) {
  const account = await findOwned(userId, id);
  const movements = await FinancialMovement.findAll({
    where: { account_id: id, user_id: userId },
    include: [
      { model: Transaction, as: 'transaction', include: [{ model: Category, as: 'category' }] },
      { model: Transfer, as: 'transfer' },
    ],
    order: [['movement_date', 'ASC'], ['id', 'ASC']],
  });
  let running = toCents(account.initial_balance);
  const items = movements.map((m) => {
    const cents = toCents(m.amount);
    running += m.type === 'in' ? cents : -cents;
    return {
      id: m.id,
      type: m.type,
      amount: reais(m.amount),
      movement_date: m.movement_date,
      description: m.description,
      origin: m.transaction_id ? 'transaction' : m.transfer_id ? 'transfer' : 'invoice',
      category: m.transaction?.category ? { name: m.transaction.category.name, color: m.transaction.category.color } : null,
      balance_after: toReais(running),
    };
  });
  return { account: serialize(account, running), movements: items.reverse() };
}

module.exports = { list, get, create, update, remove, statement, findOwned };

