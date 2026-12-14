const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const BudgetCategory = sequelize.define(
  'BudgetCategory',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    budget_id: { type: DataTypes.INTEGER, allowNull: false },
    category_id: { type: DataTypes.INTEGER, allowNull: false },
    limit_amount: { type: DataTypes.DECIMAL(14, 2), allowNull: false },
  },
  { tableName: 'budget_categories' }
);

module.exports = BudgetCategory;
