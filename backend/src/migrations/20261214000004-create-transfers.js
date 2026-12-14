const { schema, table, timestamps, id, fk, money } = require('../utils/migration');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(table('transfers'), {
      ...id(Sequelize),
      user_id: fk(Sequelize, 'users'),
      source_account_id: fk(Sequelize, 'accounts', { onDelete: 'RESTRICT' }),
      destination_account_id: fk(Sequelize, 'accounts', { onDelete: 'RESTRICT' }),
      amount: money(Sequelize),
      transfer_date: { type: Sequelize.DATEONLY, allowNull: false },
      description: { type: Sequelize.STRING(160) },
      status: { type: Sequelize.STRING(10), allowNull: false, defaultValue: 'completed' },
      ...timestamps(Sequelize),
    });
    await queryInterface.sequelize.query(
      `ALTER TABLE "${schema}"."transfers"
         ADD CONSTRAINT transfers_amount_check CHECK (amount > 0),
         ADD CONSTRAINT transfers_accounts_check CHECK (source_account_id <> destination_account_id),
         ADD CONSTRAINT transfers_status_check CHECK (status IN ('completed','canceled'))`
    );
    await queryInterface.addIndex(table('transfers'), ['user_id', 'transfer_date']);
  },
  async down(queryInterface) {
    await queryInterface.dropTable(table('transfers'));
  },
};
