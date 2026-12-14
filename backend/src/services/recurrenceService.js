const { Op } = require('sequelize');
const { RecurringExpense, Transaction, Account, Category, sequelize } = require('../models');
const AppError = require('../utils/AppError');
const { fromCents } = require('../utils/money');
const { today, addDays, addMonths } = require('../utils/dates');
const { plain, reais, category: serializeCategory, accountRef } = require('./serializers');
const { findUsable } = require('./categoryService');

const MONTHS = { monthly: 1, bimonthly: 2, quarterly: 3, semiannual: 6, annual: 12 };
const HORIZON_DAYS = 30; // gera as ocorrências dos próximos 30 dias

// k-ésima ocorrência contada a partir da data inicial (evita "escorregar" o dia)
function occurrence(rec, k) {
  if (rec.frequency === 'weekly') return addDays(rec.start_date, 7 * k);
  const day = Number(rec.start_date.slice(8, 10));
  return addMonths(rec.start_date, MONTHS[rec.frequency] * k, day);
}

// Primeira ocorrência >= data
function firstOnOrAfter(rec, date) {
  let k = 0;
  while (occurrence(rec, k) < date && k < 5000) k++;
  return occurrence(rec, k);
}

function indexOf(rec, date) {
  let k = 0;
  while (occurrence(rec, k) < date && k < 5000) k++;
  return k;
}

function nextDates(rec, count = 3) {
  if (rec.status !== 'active' || !rec.next_occurrence) return [];
  const result = [];
  let k = indexOf(rec, rec.next_occurrence);
  while (result.length < count) {
    const d = occurrence(rec, k++);
    if (rec.end_date && d > rec.end_date) break;
    result.push(d);
  }
  return result;
}

function serialize(r) {
  const rec = plain(r);
  return {
    id: rec.id,
    description: rec.description,
    amount: reais(rec.amount),
    frequency: rec.frequency,
    start_date: rec.start_date,
    end_date: rec.end_date,
    next_occurrence: rec.next_occurrence,
    status: rec.status,
    account_id: rec.account_id,
    category_id: rec.category_id,
    account: accountRef(rec.account),
    category: serializeCategory(rec.category),
    upcoming: nextDates(rec),
    generated_count: rec.generated_count !== undefined ? Number(rec.generated_count) : undefined,
  };
}

// RN040/RN041: gera os lançamentos pendentes até o horizonte, sem duplicar
async function generate(userId) {
  const horizon = addDays(today(), HORIZON_DAYS);
  const recs = await RecurringExpense.findAll({
    where: { user_id: userId, status: 'active', next_occurrence: { [Op.ne]: null, [Op.lte]: horizon } },
  });
  let created = 0;
  for (const rec of recs) {
    await sequelize.transaction(async (t) => {
      const locked = await RecurringExpense.findByPk(rec.id, { transaction: t, lock: t.LOCK.UPDATE });
      let k = indexOf(locked, locked.next_occurrence);
      let date = occurrence(locked, k);
      const rows = [];
      while (date <= horizon && (!locked.end_date || date <= locked.end_date) && rows.length < 120) {
        rows.push({
          user_id: userId,
          account_id: locked.account_id,
          category_id: locked.category_id,
          recurrence_id: locked.id,
          type: 'expense',
          description: locked.description,
          amount: locked.amount,
          competence_date: date,
          due_date: date,
          status: 'pending',
        });
        date = occurrence(locked, ++k);
      }
      if (rows.length) {
        // ON CONFLICT DO NOTHING: o índice único (recurrence_id, competence_date) impede duplicatas
        const inserted = await Transaction.bulkCreate(rows, { transaction: t, ignoreDuplicates: true });
        created += inserted.length;
      }
      const finished = locked.end_date && date > locked.end_date;
      await locked.update({ next_occurrence: finished ? null : date, status: finished ? 'ended' : locked.status }, { transaction: t });
    });
  }
  return created;
}

const include = [
  { model: Account, as: 'account' },
  { model: Category, as: 'category' },
];

async function findOwned(userId, id) {
  const rec = await RecurringExpense.findOne({ where: { id, user_id: userId }, include });
  if (!rec) throw new AppError('Recorrência não encontrada.', 404);
  return rec;
}

async function checkRefs(userId, data) {
  const account = await Account.findOne({ where: { id: data.account_id, user_id: userId } });
  if (!account) throw new AppError('Conta não encontrada.', 404);
  const category = await findUsable(userId, data.category_id);
  if (category.type !== 'expense') throw new AppError('Escolha uma categoria de despesa.', 422);
}

async function list(userId, { status } = {}) {
  await generate(userId);
  const where = { user_id: userId };
  if (status) where.status = status;
  const rows = await RecurringExpense.findAll({
    where,
    include,
    attributes: {
      include: [[sequelize.literal(`(SELECT COUNT(*) FROM "${RecurringExpense.getTableName().schema}".transactions t WHERE t.recurrence_id = "RecurringExpense".id)`), 'generated_count']],
    },
    order: [['status', 'ASC'], ['next_occurrence', 'ASC NULLS LAST']],
  });
  return rows.map(serialize);
}

async function get(userId, id) {
  return serialize(await findOwned(userId, id));
}

async function create(userId, data) {
  await checkRefs(userId, data);
  if (data.end_date && data.end_date < data.start_date) throw new AppError('A data final deve ser depois da inicial.', 422);
  const rec = await RecurringExpense.create({
    user_id: userId,
    account_id: data.account_id,
    category_id: data.category_id,
    description: data.description,
    amount: fromCents(data.amount),
    frequency: data.frequency,
    start_date: data.start_date,
    end_date: data.end_date ?? null,
    next_occurrence: data.start_date,
  });
  await generate(userId);
  return get(userId, rec.id);
}

// RN044: apply_to_pending define se os lançamentos futuros já gerados (e não pagos) também mudam
async function update(userId, id, data) {
  const rec = await findOwned(userId, id);
  if (rec.status === 'ended') throw new AppError('Esta recorrência foi encerrada.', 409);
  await checkRefs(userId, data);
  if (data.end_date && data.end_date < data.start_date) throw new AppError('A data final deve ser depois da inicial.', 422);

  const scheduleChanged = data.frequency !== rec.frequency || data.start_date !== rec.start_date;
  await sequelize.transaction(async (t) => {
    await rec.update(
      {
        account_id: data.account_id,
        category_id: data.category_id,
        description: data.description,
        amount: fromCents(data.amount),
        frequency: data.frequency,
        start_date: data.start_date,
        end_date: data.end_date ?? null,
      },
      { transaction: t }
    );
    if (scheduleChanged) {
      await rec.update({ next_occurrence: firstOnOrAfter(rec, rec.next_occurrence || today()) }, { transaction: t });
    }
    if (data.apply_to_pending) {
      await Transaction.update(
        { account_id: data.account_id, category_id: data.category_id, description: data.description, amount: fromCents(data.amount) },
        { where: { recurrence_id: id, status: 'pending', competence_date: { [Op.gte]: today() } }, transaction: t }
      );
    }
  });
  await generate(userId);
  return get(userId, id);
}

// RN043: pausar não apaga o histórico
async function setStatus(userId, id, status) {
  const rec = await findOwned(userId, id);
  if (rec.status === 'ended') throw new AppError('Esta recorrência foi encerrada.', 409);
  if (status === 'active') {
    // Ao retomar, não gera o período em que ficou pausada
    const next = firstOnOrAfter(rec, today());
    await rec.update({ status, next_occurrence: rec.end_date && next > rec.end_date ? null : next });
    await generate(userId);
  } else if (status === 'ended') {
    await rec.update({ status, next_occurrence: null, end_date: rec.end_date && rec.end_date < today() ? rec.end_date : today() });
  } else {
    await rec.update({ status });
  }
  return get(userId, id);
}

module.exports = { generate, list, get, create, update, setStatus, occurrence };
