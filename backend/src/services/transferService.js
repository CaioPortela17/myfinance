const { Op } = require('sequelize');
const { Transfer, FinancialMovement, Account, sequelize } = require('../models');
const AppError = require('../utils/AppError');
const { fromCents } = require('../utils/money');
const { transfer: serialize } = require('./serializers');

const include = [
  { model: Account, as: 'source' },
  { model: Account, as: 'destination' },
];

async function list(userId, { start, end, account_id } = {}) {
  const where = { user_id: userId };
  if (start || end) {
    where.transfer_date = {};
    if (start) where.transfer_date[Op.gte] = start;
    if (end) where.transfer_date[Op.lte] = end;
  }
  if (account_id) where[Op.or] = [{ source_account_id: account_id }, { destination_account_id: account_id }];
  const rows = await Transfer.findAll({ where, include, order: [['transfer_date', 'DESC'], ['id', 'DESC']] });
  return rows.map(serialize);
}

async function get(userId, id) {
  const transfer = await Transfer.findOne({ where: { id, user_id: userId }, include });
  if (!transfer) throw new AppError('Transferência não encontrada.', 404);
  return serialize(transfer);
}

// RN060/RN061: saída na origem + entrada no destino dentro de UMA transação do banco.
// RN062: não gera receita nem despesa (não cria lançamentos em transactions).
async function create(userId, data) {
  const accounts = await Account.findAll({
    where: { id: [data.source_account_id, data.destination_account_id], user_id: userId },
  });
  if (accounts.length !== 2) throw new AppError('Conta não encontrada.', 404);
  if (accounts.some((a) => a.status !== 'active')) throw new AppError('Não é possível transferir usando uma conta desativada.', 422);

  const source = accounts.find((a) => a.id === data.source_account_id);
  const destination = accounts.find((a) => a.id === data.destination_account_id);
  const amount = fromCents(data.amount);
  const description = data.description || `Transferência ${source.name} → ${destination.name}`;

  const transfer = await sequelize.transaction(async (t) => {
    const created = await Transfer.create(
      {
        user_id: userId,
        source_account_id: source.id,
        destination_account_id: destination.id,
        amount,
        transfer_date: data.transfer_date,
        description,
      },
      { transaction: t }
    );
    const base = { user_id: userId, transfer_id: created.id, amount, movement_date: data.transfer_date, description };
    await FinancialMovement.bulkCreate(
      [
        { ...base, account_id: source.id, type: 'out' },
        { ...base, account_id: destination.id, type: 'in' },
      ],
      { transaction: t }
    );
    return created;
  });

  return get(userId, transfer.id);
}

async function cancel(userId, id) {
  await sequelize.transaction(async (t) => {
    const transfer = await Transfer.findOne({ where: { id, user_id: userId }, transaction: t, lock: t.LOCK.UPDATE });
    if (!transfer) throw new AppError('Transferência não encontrada.', 404);
    if (transfer.status === 'canceled') throw new AppError('Esta transferência já foi cancelada.', 409);
    await FinancialMovement.destroy({ where: { transfer_id: transfer.id }, transaction: t });
    await transfer.update({ status: 'canceled' }, { transaction: t });
  });
  return get(userId, id);
}

module.exports = { list, get, create, cancel };
