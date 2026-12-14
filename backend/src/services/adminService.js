// Painel administrativo: indicadores gerais e gestão de usuários/categorias padrão.
// O admin NÃO acessa os lançamentos financeiros dos usuários (apenas contagens agregadas).
const { Op } = require('sequelize');
const { User, Category, sequelize } = require('../models');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { category: serializeCategory } = require('./serializers');

const S = env.DB_SCHEMA;
const q = (sql, replacements = {}) => sequelize.query(sql, { replacements, type: sequelize.QueryTypes.SELECT });

async function stats() {
  const [u] = await q(`
    SELECT COUNT(*) AS total,
           COUNT(*) FILTER (WHERE status = 'active') AS active,
           COUNT(*) FILTER (WHERE created_at >= now() - interval '30 days') AS new_30d,
           COUNT(*) FILTER (WHERE last_login_at >= now() - interval '7 days') AS active_7d
      FROM "${S}".users`);
  const [usage] = await q(`
    SELECT (SELECT COUNT(*) FROM "${S}".accounts) AS accounts,
           (SELECT COUNT(*) FROM "${S}".transactions) AS transactions,
           (SELECT COUNT(*) FROM "${S}".credit_cards) AS cards,
           (SELECT COUNT(*) FROM "${S}".financial_goals) AS goals,
           (SELECT COUNT(*) FROM "${S}".budgets) AS budgets,
           (SELECT COUNT(*) FROM "${S}".recurring_expenses) AS recurrences`);
  const signups = await q(`
    SELECT to_char(date_trunc('month', created_at), 'YYYY-MM') AS key, COUNT(*) AS total
      FROM "${S}".users WHERE created_at >= date_trunc('month', now()) - interval '5 months'
     GROUP BY 1 ORDER BY 1`);
  const num = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Number(v)]));
  return { users: num(u), usage: num(usage), signups: signups.map((s) => ({ key: s.key, total: Number(s.total) })) };
}

async function listUsers({ search } = {}) {
  const where = {};
  if (search) where[Op.or] = [{ name: { [Op.iLike]: `%${search}%` } }, { email: { [Op.iLike]: `%${search}%` } }];
  const users = await User.findAll({
    where,
    attributes: {
      include: [
        [sequelize.literal(`(SELECT COUNT(*) FROM "${S}".accounts a WHERE a.user_id = "User".id)`), 'accounts_count'],
        [sequelize.literal(`(SELECT COUNT(*) FROM "${S}".transactions t WHERE t.user_id = "User".id)`), 'transactions_count'],
      ],
    },
    order: [['created_at', 'DESC']],
    limit: 500,
  });
  return users.map((x) => {
    const r = x.get({ plain: true });
    return {
      id: r.id, name: r.name, email: r.email, phone: r.phone, role: r.role, status: r.status,
      created_at: r.created_at, last_login_at: r.last_login_at,
      accounts_count: Number(r.accounts_count), transactions_count: Number(r.transactions_count),
    };
  });
}

async function setUserStatus(adminId, id, status) {
  if (adminId === id) throw new AppError('Você não pode desativar a própria conta.', 422);
  const user = await User.findByPk(id);
  if (!user) throw new AppError('Usuário não encontrado.', 404);
  await user.update({ status });
  return { id: user.id, status: user.status, mensagem: status === 'active' ? 'Usuário ativado.' : 'Usuário desativado.' };
}

async function listDefaultCategories() {
  const rows = await Category.findAll({ where: { is_default: true }, order: [['type', 'ASC'], ['name', 'ASC']] });
  return rows.map(serializeCategory);
}

async function createDefaultCategory(data) {
  const c = await Category.create({ user_id: null, is_default: true, name: data.name, type: data.type, color: data.color || '#64748B', icon: data.icon || 'tag' });
  return serializeCategory(c);
}

async function updateDefaultCategory(id, data) {
  const c = await Category.findOne({ where: { id, is_default: true } });
  if (!c) throw new AppError('Categoria padrão não encontrada.', 404);
  await c.update({ name: data.name, color: data.color || c.color, icon: data.icon || c.icon, status: data.status || c.status });
  return serializeCategory(c);
}

module.exports = { stats, listUsers, setUserStatus, listDefaultCategories, createDefaultCategory, updateDefaultCategory };
