const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Invoice = sequelize.define(
  'Invoice',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    credit_card_id: { type: DataTypes.INTEGER, allowNull: false },
    reference_month: { type: DataTypes.SMALLINT, allowNull: false },
    reference_year: { type: DataTypes.SMALLINT, allowNull: false },
    closing_date: { type: DataTypes.DATEONLY, allowNull: false },
    due_date: { type: DataTypes.DATEONLY, allowNull: false },
    status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'open' },
    paid_at: { type: DataTypes.DATEONLY },
    paid_amount: { type: DataTypes.DECIMAL(14, 2) },
  },
  { tableName: 'invoices' }
);

module.exports = Invoice;
