const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Account = sequelize.define(
  'Account',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    name: { type: DataTypes.STRING(80), allowNull: false },
    type: { type: DataTypes.STRING(20), allowNull: false },
    institution: { type: DataTypes.STRING(80) },
    initial_balance: { type: DataTypes.DECIMAL(14, 2), allowNull: false },
    color: { type: DataTypes.STRING(9), allowNull: false, defaultValue: '#2563EB' },
    status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'active' },
  },
  { tableName: 'accounts' }
);

module.exports = Account;
