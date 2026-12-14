const { schema, table, timestamps, id, fk, money } = require('../utils/migration');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(table('recurring_expenses'), {
      ...id(Sequelize),
      user_id: fk(Sequelize, 'users'),
      account_id: fk(Sequelize, 'accounts', { onDelete: 'RESTRICT' }),
      category_id: fk(Sequelize, 'categories', { onDelete: 'RESTRICT' }),
      description: { type: Sequelize.STRING(160), allowNull: false },
      amount: money(Sequelize),
      frequency: { type: Sequelize.STRING(12), allowNull: false },
      start_date: { type: Sequelize.DATEONLY, allowNull: false },
      end_date: { type: Sequelize.DATEONLY },
      next_occurrence: { type: Sequelize.DATEONLY },
      status: { type: Sequelize.STRING(10), allowNull: false, defaultValue: 'active' },
      ...timestamps(Sequelize),
    });
    await queryInterface.sequelize.query(
      `ALTER TABLE "${schema}"."recurring_expenses"
         ADD CONSTRAINT recurring_amount_check CHECK (amount > 0),
         ADD CONSTRAINT recurring_frequency_check CHECK (frequency IN ('weekly','monthly','bimonthly','quarterly','semiannual','annual')),
         ADD CONSTRAINT recurring_status_check CHECK (status IN ('active','paused','ended'))`
    );
    await queryInterface.addIndex(table('recurring_expenses'), ['user_id', 'status']);

    await queryInterface.addColumn(table('transactions'), 'recurrence_id', fk(Sequelize, 'recurring_expenses', { allowNull: true, onDelete: 'SET NULL' }));
    // RN041: uma ocorrência por recorrência e data
    await queryInterface.addIndex(table('transactions'), ['recurrence_id', 'competence_date'], {
      unique: true,
      where: { recurrence_id: { [Sequelize.Op.ne]: null } },
      name: 'transactions_recurrence_unique',
    });
  },
  async down(queryInterface) {
    await queryInterface.removeColumn(table('transactions'), 'recurrence_id');
    await queryInterface.dropTable(table('recurring_expenses'));
  },
};
