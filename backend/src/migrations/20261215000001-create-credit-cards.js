const { schema, table, timestamps, id, fk, money } = require('../utils/migration');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(table('credit_cards'), {
      ...id(Sequelize),
      user_id: fk(Sequelize, 'users'),
      account_id: fk(Sequelize, 'accounts', { onDelete: 'RESTRICT' }), // conta que paga a fatura
      name: { type: Sequelize.STRING(80), allowNull: false },
      institution: { type: Sequelize.STRING(80) },
      credit_limit: money(Sequelize),
      closing_day: { type: Sequelize.SMALLINT, allowNull: false },
      due_day: { type: Sequelize.SMALLINT, allowNull: false },
      color: { type: Sequelize.STRING(9), allowNull: false, defaultValue: '#FF2D95' },
      status: { type: Sequelize.STRING(10), allowNull: false, defaultValue: 'active' },
      ...timestamps(Sequelize),
    });
    await queryInterface.sequelize.query(
      `ALTER TABLE "${schema}"."credit_cards"
         ADD CONSTRAINT cards_limit_check CHECK (credit_limit > 0),
         ADD CONSTRAINT cards_closing_check CHECK (closing_day BETWEEN 1 AND 28),
         ADD CONSTRAINT cards_due_check CHECK (due_day BETWEEN 1 AND 28),
         ADD CONSTRAINT cards_status_check CHECK (status IN ('active','inactive'))`
    );
    await queryInterface.addIndex(table('credit_cards'), ['user_id']);

    await queryInterface.createTable(table('invoices'), {
      ...id(Sequelize),
      user_id: fk(Sequelize, 'users'),
      credit_card_id: fk(Sequelize, 'credit_cards'),
      reference_month: { type: Sequelize.SMALLINT, allowNull: false },
      reference_year: { type: Sequelize.SMALLINT, allowNull: false },
      closing_date: { type: Sequelize.DATEONLY, allowNull: false },
      due_date: { type: Sequelize.DATEONLY, allowNull: false },
      status: { type: Sequelize.STRING(10), allowNull: false, defaultValue: 'open' },
      paid_at: { type: Sequelize.DATEONLY },
      paid_amount: money(Sequelize, true),
      ...timestamps(Sequelize),
    });
    await queryInterface.sequelize.query(
      `ALTER TABLE "${schema}"."invoices" ADD CONSTRAINT invoices_status_check CHECK (status IN ('open','paid'))`
    );
    await queryInterface.addIndex(table('invoices'), ['credit_card_id', 'reference_year', 'reference_month'], { unique: true });

    await queryInterface.createTable(table('purchases'), {
      ...id(Sequelize),
      user_id: fk(Sequelize, 'users'),
      credit_card_id: fk(Sequelize, 'credit_cards'),
      category_id: fk(Sequelize, 'categories', { onDelete: 'RESTRICT' }),
      description: { type: Sequelize.STRING(160), allowNull: false },
      total_amount: money(Sequelize),
      purchase_date: { type: Sequelize.DATEONLY, allowNull: false },
      installments_count: { type: Sequelize.SMALLINT, allowNull: false },
      status: { type: Sequelize.STRING(10), allowNull: false, defaultValue: 'active' },
      ...timestamps(Sequelize),
    });
    await queryInterface.sequelize.query(
      `ALTER TABLE "${schema}"."purchases"
         ADD CONSTRAINT purchases_total_check CHECK (total_amount > 0),
         ADD CONSTRAINT purchases_count_check CHECK (installments_count BETWEEN 1 AND 48),
         ADD CONSTRAINT purchases_status_check CHECK (status IN ('active','canceled'))`
    );
    await queryInterface.addIndex(table('purchases'), ['user_id', 'purchase_date']);

    await queryInterface.createTable(table('installments'), {
      ...id(Sequelize),
      purchase_id: fk(Sequelize, 'purchases'),
      invoice_id: fk(Sequelize, 'invoices', { onDelete: 'RESTRICT' }),
      installment_number: { type: Sequelize.SMALLINT, allowNull: false },
      amount: money(Sequelize),
      due_date: { type: Sequelize.DATEONLY, allowNull: false },
      status: { type: Sequelize.STRING(10), allowNull: false, defaultValue: 'pending' },
      ...timestamps(Sequelize),
    });
    await queryInterface.sequelize.query(
      `ALTER TABLE "${schema}"."installments"
         ADD CONSTRAINT installments_amount_check CHECK (amount > 0),
         ADD CONSTRAINT installments_status_check CHECK (status IN ('pending','paid','canceled'))`
    );
    await queryInterface.addIndex(table('installments'), ['purchase_id', 'installment_number'], { unique: true });
    await queryInterface.addIndex(table('installments'), ['invoice_id']);

    // Pagamento de fatura também é uma movimentação (saída da conta)
    await queryInterface.addColumn(table('financial_movements'), 'invoice_id', fk(Sequelize, 'invoices', { allowNull: true }));
    await queryInterface.sequelize.query(
      `ALTER TABLE "${schema}"."financial_movements"
         DROP CONSTRAINT movements_origin_check,
         ADD CONSTRAINT movements_origin_check CHECK (num_nonnulls(transaction_id, transfer_id, invoice_id) = 1)`
    );
    await queryInterface.addIndex(table('financial_movements'), ['invoice_id'], {
      unique: true,
      where: { invoice_id: { [Sequelize.Op.ne]: null } },
      name: 'movements_invoice_unique',
    });
  },
  async down(queryInterface) {
    await queryInterface.sequelize.query(`DELETE FROM "${schema}"."financial_movements" WHERE invoice_id IS NOT NULL`);
    await queryInterface.removeColumn(table('financial_movements'), 'invoice_id');
    await queryInterface.dropTable(table('installments'));
    await queryInterface.dropTable(table('purchases'));
    await queryInterface.dropTable(table('invoices'));
    await queryInterface.dropTable(table('credit_cards'));
  },
};
