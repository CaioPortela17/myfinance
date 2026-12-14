const bcrypt = require('bcryptjs');
const { User } = require('../models');
const AppError = require('../utils/AppError');
const { signToken } = require('../middlewares/auth');

const SALT_ROUNDS = 10;

function publicUser(user) {
  const u = user.get({ plain: true });
  delete u.password_hash;
  return u;
}

async function register({ name, email, password }) {
  // RN001: e-mail único
  const exists = await User.findOne({ where: { email } });
  if (exists) throw new AppError('Este e-mail já está cadastrado.', 409);

  // RN003: a senha nunca é salva em texto puro
  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ name, email, password_hash });
  return { token: signToken(user), user: publicUser(user) };
}

async function login({ email, password }) {
  const user = await User.scope('withPassword').findOne({ where: { email } });
  const ok = user && (await bcrypt.compare(password, user.password_hash));
  if (!ok) throw new AppError('E-mail ou senha incorretos.', 401);

  // RN007: usuário desativado não faz login
  if (user.status !== 'active') throw new AppError('Sua conta está desativada.', 403);

  await user.update({ last_login_at: new Date() });
  return { token: signToken(user), user: publicUser(user) };
}

async function updateProfile(userId, data) {
  const user = await User.findByPk(userId);
  if (data.email !== user.email) {
    const exists = await User.findOne({ where: { email: data.email } });
    if (exists) throw new AppError('Este e-mail já está em uso.', 409);
  }
  await user.update({
    name: data.name,
    email: data.email,
    phone: data.phone ?? null,
    birth_date: data.birth_date ?? null,
  });
  return publicUser(user);
}

async function changePassword(userId, { current_password, new_password }) {
  const user = await User.scope('withPassword').findByPk(userId);
  const ok = await bcrypt.compare(current_password, user.password_hash);
  if (!ok) throw new AppError('A senha atual está incorreta.', 400);
  await user.update({ password_hash: await bcrypt.hash(new_password, SALT_ROUNDS) });
}

// LGPD: o próprio usuário pode excluir a conta e todos os seus dados (cascade no banco)
async function deleteAccount(userId, { password }) {
  const user = await User.scope('withPassword').findByPk(userId);
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) throw new AppError('Senha incorreta.', 400);
  const { sequelize } = User;
  const S = User.getTableName().schema;
  await sequelize.transaction(async (t) => {
    // Remove primeiro o que tem ON DELETE RESTRICT para as contas/categorias
    await sequelize.query(
      `DELETE FROM "${S}"."installments" i USING "${S}"."purchases" p WHERE i.purchase_id = p.id AND p.user_id = :userId`,
      { replacements: { userId }, transaction: t }
    );
    for (const table of ['financial_movements', 'purchases', 'invoices', 'credit_cards', 'transactions', 'recurring_expenses', 'transfers']) {
      await sequelize.query(`DELETE FROM "${S}"."${table}" WHERE user_id = :userId`, {
        replacements: { userId },
        transaction: t,
      });
    }
    await sequelize.query(
      `DELETE FROM "${S}"."budget_categories" bc USING "${S}"."budgets" b
        WHERE bc.budget_id = b.id AND b.user_id = :userId`,
      { replacements: { userId }, transaction: t }
    );
    await user.destroy({ transaction: t });
  });
}

module.exports = { register, login, updateProfile, changePassword, deleteAccount, publicUser };
