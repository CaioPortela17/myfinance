const { FinancialGoal, GoalContribution, sequelize } = require('../models');
const AppError = require('../utils/AppError');
const { fromCents, toCents, toReais } = require('../utils/money');
const { today } = require('../utils/dates');
const { plain, reais } = require('./serializers');

function accumulatedCents(contributions = []) {
  return contributions.reduce((sum, c) => sum + (c.type === 'deposit' ? 1 : -1) * toCents(c.amount), 0);
}

function serialize(goal) {
  const g = plain(goal);
  const accumulated = accumulatedCents(g.contributions);
  const target = toCents(g.target_amount);
  // RN064/RN065: progresso automático, limitado a 100% na exibição
  const percent = target > 0 ? Math.min(100, Math.round((accumulated / target) * 1000) / 10) : 0;
  return {
    id: g.id,
    name: g.name,
    description: g.description,
    target_amount: reais(g.target_amount),
    accumulated: toReais(accumulated),
    remaining: toReais(Math.max(0, target - accumulated)),
    percent,
    start_date: g.start_date,
    deadline: g.deadline,
    color: g.color,
    status: g.status,
    created_at: g.created_at,
  };
}

const withContributions = { include: [{ model: GoalContribution, as: 'contributions' }] };

async function findOwned(userId, id, options = {}) {
  const goal = await FinancialGoal.findOne({ where: { id, user_id: userId }, ...withContributions, ...options });
  if (!goal) throw new AppError('Meta não encontrada.', 404);
  return goal;
}

async function list(userId, { status } = {}) {
  const where = { user_id: userId };
  if (status) where.status = status;
  const goals = await FinancialGoal.findAll({ where, ...withContributions, order: [['status', 'ASC'], ['deadline', 'ASC NULLS LAST'], ['id', 'ASC']] });
  return goals.map(serialize);
}

async function get(userId, id) {
  return serialize(await findOwned(userId, id));
}

// RN067: meta atingida = concluída; se uma retirada fizer cair abaixo do alvo, volta a ativa
function statusFor(goal, accumulated) {
  if (goal.status === 'archived') return 'archived';
  return accumulated >= toCents(goal.target_amount) ? 'completed' : 'active';
}

async function create(userId, data) {
  const goal = await FinancialGoal.create({
    user_id: userId,
    name: data.name,
    description: data.description ?? null,
    target_amount: fromCents(data.target_amount),
    start_date: data.start_date || today(),
    deadline: data.deadline ?? null,
    color: data.color || '#16A34A',
  });
  return get(userId, goal.id);
}

async function update(userId, id, data) {
  const goal = await findOwned(userId, id);
  await goal.update({
    name: data.name,
    description: data.description ?? null,
    target_amount: fromCents(data.target_amount),
    start_date: data.start_date || goal.start_date,
    deadline: data.deadline ?? null,
    color: data.color || goal.color,
  });
  await goal.update({ status: statusFor(goal, accumulatedCents(goal.contributions)) });
  return get(userId, id);
}

async function setArchived(userId, id, archived) {
  const goal = await findOwned(userId, id);
  await goal.update({ status: archived ? 'archived' : 'active' });
  if (!archived) await goal.update({ status: statusFor(goal, accumulatedCents(goal.contributions)) });
  return get(userId, id);
}

async function remove(userId, id) {
  const goal = await findOwned(userId, id);
  await goal.destroy();
  return { deleted: true, mensagem: 'Meta excluída.' };
}

// RN066/RN068: aportes e retiradas com histórico próprio
async function contribute(userId, id, data) {
  await sequelize.transaction(async (t) => {
    const goal = await FinancialGoal.findOne({ where: { id, user_id: userId }, transaction: t, lock: t.LOCK.UPDATE });
    if (!goal) throw new AppError('Meta não encontrada.', 404);
    if (goal.status === 'archived') throw new AppError('Desarquive a meta para registrar movimentações.', 409);

    const contributions = await GoalContribution.findAll({ where: { goal_id: id }, transaction: t });
    const current = accumulatedCents(contributions);
    if (data.type === 'withdraw' && data.amount > current) {
      throw new AppError('A retirada não pode ser maior que o valor acumulado na meta.', 422);
    }
    await GoalContribution.create(
      {
        goal_id: id,
        type: data.type,
        amount: fromCents(data.amount),
        movement_date: data.movement_date || today(),
        description: data.description ?? null,
      },
      { transaction: t }
    );
    const next = current + (data.type === 'deposit' ? data.amount : -data.amount);
    await goal.update({ status: statusFor(goal, next) }, { transaction: t });
  });
  return get(userId, id);
}

async function history(userId, id) {
  const goal = await findOwned(userId, id);
  const items = [...goal.contributions]
    .sort((a, b) => (a.movement_date === b.movement_date ? b.id - a.id : a.movement_date < b.movement_date ? 1 : -1))
    .map((c) => ({ id: c.id, type: c.type, amount: reais(c.amount), movement_date: c.movement_date, description: c.description }));
  return { goal: serialize(goal), history: items };
}

module.exports = { list, get, create, update, setArchived, remove, contribute, history };
