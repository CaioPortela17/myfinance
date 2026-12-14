const { schema, table, timestamps, id } = require('../utils/migration');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createSchema(schema).catch(() => {});
    await queryInterface.createTable(table('users'), {
      ...id(Sequelize),
      name: { type: Sequelize.STRING(120), allowNull: false },
      email: { type: Sequelize.STRING(160), allowNull: false, unique: true },
      password_hash: { type: Sequelize.STRING(100), allowNull: false },
      phone: { type: Sequelize.STRING(20) },
      birth_date: { type: Sequelize.DATEONLY },
      role: { type: Sequelize.STRING(10), allowNull: false, defaultValue: 'user' },
      status: { type: Sequelize.STRING(10), allowNull: false, defaultValue: 'active' },
      ...timestamps(Sequelize),
    });
    await queryInterface.sequelize.query(
      `ALTER TABLE "${schema}"."users"
         ADD CONSTRAINT users_role_check CHECK (role IN ('user','admin')),
         ADD CONSTRAINT users_status_check CHECK (status IN ('active','inactive'))`
    );
  },
  async down(queryInterface) {
    await queryInterface.dropTable(table('users'));
  },
};
