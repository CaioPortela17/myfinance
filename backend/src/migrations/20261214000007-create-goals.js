const { schema, table, timestamps, id, fk, money } = require('../utils/migration');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(table('financial_goals'), {
      ...id(Sequelize),
      user_id: fk(Sequelize, 'users'),
      name: { type: Sequelize.STRING(80), allowNull: false },
      description: { type: Sequelize.STRING(255) },
      target_amount: money(Sequelize),
      start_date: { type: Sequelize.DATEONLY, allowNull: false },
      deadline: { type: Sequelize.DATEONLY },
      color: { type: Sequelize.STRING(9), allowNull: false, defaultValue: '#16A34A' },
      status: { type: Sequelize.STRING(10), allowNull: false, defaultValue: 'active' },
      ...timestamps(Sequelize),
    });
    await queryInterface.sequelize.query(
      `ALTER TABLE "${schema}"."financial_goals"
         ADD CONSTRAINT goals_target_check CHECK (target_amount > 0),
         ADD CONSTRAINT goals_status_check CHECK (status IN ('active','completed','archived'))`
    );
    await queryInterface.addIndex(table('financial_goals'), ['user_id']);

    await queryInterface.createTable(table('goal_contributions'), {
      ...id(Sequelize),
      goal_id: fk(Sequelize, 'financial_goals'),
      type: { type: Sequelize.STRING(10), allowNull: false },
      amount: money(Sequelize),
      movement_date: { type: Sequelize.DATEONLY, allowNull: false },
      description: { type: Sequelize.STRING(160) },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('now') },
    });
    await queryInterface.sequelize.query(
      `ALTER TABLE "${schema}"."goal_contributions"
         ADD CONSTRAINT contributions_type_check CHECK (type IN ('deposit','withdraw')),
         ADD CONSTRAINT contributions_amount_check CHECK (amount > 0)`
    );
    await queryInterface.addIndex(table('goal_contributions'), ['goal_id']);
  },
  async down(queryInterface) {
    await queryInterface.dropTable(table('goal_contributions'));
    await queryInterface.dropTable(table('financial_goals'));
  },
};
