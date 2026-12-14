const { Op } = require('sequelize');
const { Category, Transaction, BudgetCategory } = require('../models');
const AppError = require('../utils/AppError');
const { category: serialize } = require('./serializers');

// Categorias visíveis para o usuário: padrão (globais) + personalizadas dele
function visibleWhere(userId) {
  return { [Op.or]: [{ user_id: null }, { user_id: userId }] };
}

async function list(userId, { type, status } = {}) {
  const where = { ...visibleWhere(userId) };
  if (type) where.type = type;
  if (status) where.status = status;
  const rows = await Category.findAll({ where, order: [['type', 'ASC'], ['is_default', 'DESC'], ['name', 'ASC']] });
  return rows.map(serialize);
}

// Categoria que o usuário pode USAR em lançamentos
async function findUsable(userId, id) {
  const category = await Category.findOne({ where: { id, ...visibleWhere(userId) } });
  if (!category) throw new AppError('Categoria não encontrada.', 404);
  return category;
}

// Categoria que o usuário pode EDITAR (somente as próprias) — RN020
async function findEditable(userId, id) {
  const category = await findUsable(userId, id);
  if (category.is_default) throw new AppError('Categorias padrão não podem ser alteradas ou excluídas.', 403);
  return category;
}

async function create(userId, data) {
  const category = await Category.create({
    user_id: userId,
    name: data.name,
    type: data.type,
    color: data.color || '#64748B',
    icon: data.icon || 'tag',
    is_default: false,
  });
  return serialize(category);
}

async function update(userId, id, data) {
  const category = await findEditable(userId, id);
  if (data.type !== category.type) {
    const used = await Transaction.count({ where: { category_id: id } });
    if (used > 0) throw new AppError('Não é possível mudar o tipo de uma categoria já usada em lançamentos.', 409);
  }
  await category.update({
    name: data.name,
    type: data.type,
    color: data.color || category.color,
    icon: data.icon || category.icon,
    status: data.status || category.status,
  });
  return serialize(category);
}

// RN021: categoria usada não é excluída definitivamente, apenas desativada
async function remove(userId, id) {
  const category = await findEditable(userId, id);
  const [used, budgeted] = await Promise.all([
    Transaction.count({ where: { category_id: id } }),
    BudgetCategory.count({ where: { category_id: id } }),
  ]);
  if (used + budgeted > 0) {
    await category.update({ status: 'inactive' });
    return { deactivated: true, mensagem: 'A categoria está em uso e foi desativada.' };
  }
  await category.destroy();
  return { deleted: true, mensagem: 'Categoria excluída.' };
}

module.exports = { list, create, update, remove, findUsable, visibleWhere };
