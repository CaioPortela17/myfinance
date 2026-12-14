const { schema } = require('../utils/migration');

// Categorias padrão (globais) definidas no briefing do MyFinance.
const expense = [
  ['Alimentação', '#F97316', 'utensils'],
  ['Moradia', '#8B5CF6', 'home'],
  ['Transporte', '#0EA5E9', 'car'],
  ['Saúde', '#EF4444', 'heart-pulse'],
  ['Educação', '#6366F1', 'graduation-cap'],
  ['Lazer', '#EC4899', 'gamepad-2'],
  ['Compras', '#F59E0B', 'shopping-bag'],
  ['Contas domésticas', '#14B8A6', 'receipt'],
  ['Assinaturas', '#A855F7', 'repeat'],
  ['Viagens', '#06B6D4', 'plane'],
  ['Outros', '#64748B', 'tag'],
];
const income = [
  ['Salário', '#16A34A', 'briefcase'],
  ['Freelance', '#22C55E', 'laptop'],
  ['Vendas', '#84CC16', 'store'],
  ['Investimentos', '#10B981', 'trending-up'],
  ['Rendimentos', '#059669', 'piggy-bank'],
  ['Outros', '#64748B', 'tag'],
];

module.exports = {
  async up(queryInterface) {
    const rows = [
      ...expense.map(([name, color, icon]) => ({ name, color, icon, type: 'expense' })),
      ...income.map(([name, color, icon]) => ({ name, color, icon, type: 'income' })),
    ].map((c) => ({ ...c, user_id: null, is_default: true, status: 'active' }));
    await queryInterface.bulkInsert({ tableName: 'categories', schema }, rows);
  },
  async down(queryInterface) {
    await queryInterface.bulkDelete({ tableName: 'categories', schema }, { is_default: true });
  },
};
