const { table, id, fk } = require('../utils/migration');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(table('password_resets'), {
      ...id(Sequelize),
      user_id: fk(Sequelize, 'users'),
      token_hash: { type: Sequelize.STRING(64), allowNull: false, unique: true },
      expires_at: { type: Sequelize.DATE, allowNull: false },
      used_at: { type: Sequelize.DATE },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('now') },
    });
    await queryInterface.addColumn(table('users'), 'last_login_at', { type: Sequelize.DATE });
  },
  async down(queryInterface) {
    await queryInterface.removeColumn(table('users'), 'last_login_at');
    await queryInterface.dropTable(table('password_resets'));
  },
};
