const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const FinancialGoal = sequelize.define(
  'FinancialGoal',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    name: { type: DataTypes.STRING(80), allowNull: false },
    description: { type: DataTypes.STRING(255) },
    target_amount: { type: DataTypes.DECIMAL(14, 2), allowNull: false },
    start_date: { type: DataTypes.DATEONLY, allowNull: false },
    deadline: { type: DataTypes.DATEONLY },
    color: { type: DataTypes.STRING(9), allowNull: false, defaultValue: '#16A34A' },
    status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'active' },
  },
  { tableName: 'financial_goals' }
);

module.exports = FinancialGoal;
