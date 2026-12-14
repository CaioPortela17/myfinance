const { schema, table, timestamps, id, fk } = require('../utils/migration');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(table('categories'), {
      ...id(Sequelize),
      // user_id nulo = categoria padrão (global) do sistema
      user_id: fk(Sequelize, 'users', { allowNull: true }),
      name: { type: Sequelize.STRING(60), allowNull: false },
      type: { type: Sequelize.STRING(10), allowNull: false },
      color: { type: Sequelize.STRING(9), allowNull: false, defaultValue: '#64748B' },
      icon: { type: Sequelize.STRING(40), allowNull: false, defaultValue: 'tag' },
      is_default: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      status: { type: Sequelize.STRING(10), allowNull: false, defaultValue: 'active' },
      ...timestamps(Sequelize),
    });
    await queryInterface.sequelize.query(
      `ALTER TABLE "${schema}"."categories"
         ADD CONSTRAINT categories_type_check CHECK (type IN ('income','expense')),
         ADD CONSTRAINT categories_status_check CHECK (status IN ('active','inactive')),
         ADD CONSTRAINT categories_default_check CHECK (is_default = (user_id IS NULL))`
    );
    await queryInterface.addIndex(table('categories'), ['user_id']);
  },
  async down(queryInterface) {
    await queryInterface.dropTable(table('categories'));
  },
};
