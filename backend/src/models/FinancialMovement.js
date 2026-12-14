const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const FinancialMovement = sequelize.define(
  'FinancialMovement',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    account_id: { type: DataTypes.INTEGER, allowNull: false },
    transaction_id: { type: DataTypes.INTEGER },
    transfer_id: { type: DataTypes.INTEGER },
    invoice_id: { type: DataTypes.INTEGER },
    type: { type: DataTypes.STRING(3), allowNull: false }, // in | out
    amount: { type: DataTypes.DECIMAL(14, 2), allowNull: false },
    movement_date: { type: DataTypes.DATEONLY, allowNull: false },
    description: { type: DataTypes.STRING(160) },
  },
  { tableName: 'financial_movements', updatedAt: false }
);

module.exports = FinancialMovement;
