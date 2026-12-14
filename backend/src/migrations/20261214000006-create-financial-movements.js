const { schema, table, id, fk, money } = require('../utils/migration');

module.exports = {
  async up(queryInterface, Sequelize) {
    // Movimentações são o que EFETIVAMENTE altera o saldo das contas.
    await queryInterface.createTable(table('financial_movements'), {
      ...id(Sequelize),
      user_id: fk(Sequelize, 'users'),
      account_id: fk(Sequelize, 'accounts', { onDelete: 'RESTRICT' }),
      transaction_id: fk(Sequelize, 'transactions', { allowNull: true }),
      transfer_id: fk(Sequelize, 'transfers', { allowNull: true }),
      type: { type: Sequelize.STRING(3), allowNull: false },
      amount: money(Sequelize),
      movement_date: { type: Sequelize.DATEONLY, allowNull: false },
      description: { type: Sequelize.STRING(160) },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('now') },
    });
    await queryInterface.sequelize.query(
      `ALTER TABLE "${schema}"."financial_movements"
         ADD CONSTRAINT movements_type_check CHECK (type IN ('in','out')),
         ADD CONSTRAINT movements_amount_check CHECK (amount > 0),
         ADD CONSTRAINT movements_origin_check CHECK ((transaction_id IS NULL) <> (transfer_id IS NULL))`
    );
    // RN039: um lançamento gera no máximo UMA movimentação (nunca contabiliza duas vezes)
    await queryInterface.addIndex(table('financial_movements'), ['transaction_id'], {
      unique: true,
      where: { transaction_id: { [Sequelize.Op.ne]: null } },
      name: 'movements_transaction_unique',
    });
    await queryInterface.addIndex(table('financial_movements'), ['account_id', 'movement_date']);
    await queryInterface.addIndex(table('financial_movements'), ['user_id', 'movement_date']);
  },
  async down(queryInterface) {
    await queryInterface.dropTable(table('financial_movements'));
  },
};
