// Helpers compartilhados pelas migrations (todas as tabelas ficam no schema DB_SCHEMA).
require('dotenv').config({ quiet: true });

const schema = process.env.DB_SCHEMA || 'myfinance';
const table = (tableName) => ({ tableName, schema });

const timestamps = (Sequelize) => ({
  created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('now') },
  updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('now') },
});

const id = (Sequelize) => ({
  id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
});

const fk = (Sequelize, tableName, { allowNull = false, onDelete = 'CASCADE' } = {}) => ({
  type: Sequelize.INTEGER,
  allowNull,
  references: { model: table(tableName), key: 'id' },
  onUpdate: 'CASCADE',
  onDelete,
});

const money = (Sequelize, allowNull = false) => ({ type: Sequelize.DECIMAL(14, 2), allowNull });

module.exports = { schema, table, timestamps, id, fk, money };
