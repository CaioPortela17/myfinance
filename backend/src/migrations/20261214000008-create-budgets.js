const { schema, table, timestamps, id, fk, money } = require('../utils/migration');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(table('budgets'), {
      ...id(Sequelize),
      user_id: fk(Sequelize, 'users'),
      month: { type: Sequelize.SMALLINT, allowNull: false },
      year: { type: Sequelize.SMALLINT, allowNull: false },
      ...timestamps(Sequelize),
    });
    await queryInterface.sequelize.query(
      `ALTER TABLE "${schema}"."budgets" ADD CONSTRAINT budgets_month_check CHECK (month BETWEEN 1 AND 12)`
    );
    await queryInterface.addIndex(table('budgets'), ['user_id', 'year', 'month'], { unique: true });

    await queryInterface.createTable(table('budget_categories'), {
      ...id(Sequelize),
      budget_id: fk(Sequelize, 'budgets'),
      category_id: fk(Sequelize, 'categories', { onDelete: 'RESTRICT' }),
      limit_amount: money(Sequelize),
      ...timestamps(Sequelize),
    });
    await queryInterface.sequelize.query(
      `ALTER TABLE "${schema}"."budget_categories" ADD CONSTRAINT budget_limit_check CHECK (limit_amount > 0)`
    );
    await queryInterface.addIndex(table('budget_categories'), ['budget_id', 'category_id'], { unique: true });
  },
  async down(queryInterface) {
    await queryInterface.dropTable(table('budget_categories'));
    await queryInterface.dropTable(table('budgets'));
  },
};
