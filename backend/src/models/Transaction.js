const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// Receitas e despesas (lançamentos). Só alteram o saldo quando viram movimentação.
const Transaction = sequelize.define(
  'Transaction',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    account_id: { type: DataTypes.INTEGER, allowNull: false },
    category_id: { type: DataTypes.INTEGER, allowNull: false },
    type: { type: DataTypes.STRING(10), allowNull: false },
    description: { type: DataTypes.STRING(160), allowNull: false },
    amount: { type: DataTypes.DECIMAL(14, 2), allowNull: false },
    competence_date: { type: DataTypes.DATEONLY, allowNull: false },
    due_date: { type: DataTypes.DATEONLY },
    payment_date: { type: DataTypes.DATEONLY },
    status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'pending' },
    notes: { type: DataTypes.TEXT },
    recurrence_id: { type: DataTypes.INTEGER },
  },
  { tableName: 'transactions' }
);

module.exports = Transaction;
