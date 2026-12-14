const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const CreditCard = sequelize.define(
  'CreditCard',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    account_id: { type: DataTypes.INTEGER, allowNull: false },
    name: { type: DataTypes.STRING(80), allowNull: false },
    institution: { type: DataTypes.STRING(80) },
    credit_limit: { type: DataTypes.DECIMAL(14, 2), allowNull: false },
    closing_day: { type: DataTypes.SMALLINT, allowNull: false },
    due_day: { type: DataTypes.SMALLINT, allowNull: false },
    color: { type: DataTypes.STRING(9), allowNull: false, defaultValue: '#FF2D95' },
    status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'active' },
  },
  { tableName: 'credit_cards' }
);

module.exports = CreditCard;
