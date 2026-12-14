const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Transfer = sequelize.define(
  'Transfer',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    source_account_id: { type: DataTypes.INTEGER, allowNull: false },
    destination_account_id: { type: DataTypes.INTEGER, allowNull: false },
    amount: { type: DataTypes.DECIMAL(14, 2), allowNull: false },
    transfer_date: { type: DataTypes.DATEONLY, allowNull: false },
    description: { type: DataTypes.STRING(160) },
    status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'completed' },
  },
  { tableName: 'transfers' }
);

module.exports = Transfer;
