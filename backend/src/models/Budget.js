const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Budget = sequelize.define(
  'Budget',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    month: { type: DataTypes.SMALLINT, allowNull: false },
    year: { type: DataTypes.SMALLINT, allowNull: false },
  },
  { tableName: 'budgets' }
);

module.exports = Budget;
