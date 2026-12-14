const { schema, table, timestamps, id, fk, money } = require('../utils/migration');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(table('transactions'), {
      ...id(Sequelize),
      user_id: fk(Sequelize, 'users'),
      account_id: fk(Sequelize, 'accounts', { onDelete: 'RESTRICT' }),
      category_id: fk(Sequelize, 'categories', { onDelete: 'RESTRICT' }),
      type: { type: Sequelize.STRING(10), allowNull: false },
      description: { type: Sequelize.STRING(160), allowNull: false },
      amount: money(Sequelize),
      competence_date: { type: Sequelize.DATEONLY, allowNull: false },
      due_date: { type: Sequelize.DATEONLY },
      payment_date: { type: Sequelize.DATEONLY },
      // pending | completed (paga/recebida) | canceled. "Vencida" é calculada (RN037).
      status: { type: Sequelize.STRING(10), allowNull: false, defaultValue: 'pending' },
      notes: { type: Sequelize.TEXT },
      ...timestamps(Sequelize),
    });
    await queryInterface.sequelize.query(
      `ALTER TABLE "${schema}"."transactions"
         ADD CONSTRAINT transactions_type_check CHECK (type IN ('income','expense')),
         ADD CONSTRAINT transactions_status_check CHECK (status IN ('pending','completed','canceled')),
         ADD CONSTRAINT transactions_amount_check CHECK (amount > 0),
         ADD CONSTRAINT transactions_payment_check CHECK (status <> 'completed' OR payment_date IS NOT NULL)`
    );
    await queryInterface.addIndex(table('transactions'), ['user_id', 'competence_date']);
    await queryInterface.addIndex(table('transactions'), ['user_id', 'payment_date']);
    await queryInterface.addIndex(table('transactions'), ['account_id']);
    await queryInterface.addIndex(table('transactions'), ['category_id']);
  },
  async down(queryInterface) {
    await queryInterface.dropTable(table('transactions'));
  },
};
