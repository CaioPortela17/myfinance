const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const RecurringExpense = sequelize.define(
  'RecurringExpense',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    account_id: { type: DataTypes.INTEGER, allowNull: false },
    category_id: { type: DataTypes.INTEGER, allowNull: false },
    description: { type: DataTypes.STRING(160), allowNull: false },
    amount: { type: DataTypes.DECIMAL(14, 2), allowNull: false },
    frequency: { type: DataTypes.STRING(12), allowNull: false },
    start_date: { type: DataTypes.DATEONLY, allowNull: false },
    end_date: { type: DataTypes.DATEONLY },
    next_occurrence: { type: DataTypes.DATEONLY },
    status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'active' },
  },
  { tableName: 'recurring_expenses' }
);

module.exports = RecurringExpense;
