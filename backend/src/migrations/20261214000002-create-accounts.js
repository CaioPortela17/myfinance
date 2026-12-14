const { schema, table, timestamps, id, fk, money } = require('../utils/migration');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(table('accounts'), {
      ...id(Sequelize),
      user_id: fk(Sequelize, 'users'),
      name: { type: Sequelize.STRING(80), allowNull: false },
      type: { type: Sequelize.STRING(20), allowNull: false },
      institution: { type: Sequelize.STRING(80) },
      initial_balance: money(Sequelize),
      color: { type: Sequelize.STRING(9), allowNull: false, defaultValue: '#2563EB' },
      status: { type: Sequelize.STRING(10), allowNull: false, defaultValue: 'active' },
      ...timestamps(Sequelize),
    });
    await queryInterface.sequelize.query(
      `ALTER TABLE "${schema}"."accounts"
         ADD CONSTRAINT accounts_type_check CHECK (type IN ('checking','savings','wallet','digital','cash','investment')),
         ADD CONSTRAINT accounts_status_check CHECK (status IN ('active','inactive'))`
    );
    await queryInterface.addIndex(table('accounts'), ['user_id']);
  },
  async down(queryInterface) {
    await queryInterface.dropTable(table('accounts'));
  },
};
