const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Installment = sequelize.define(
  'Installment',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    purchase_id: { type: DataTypes.INTEGER, allowNull: false },
    invoice_id: { type: DataTypes.INTEGER, allowNull: false },
    installment_number: { type: DataTypes.SMALLINT, allowNull: false },
    amount: { type: DataTypes.DECIMAL(14, 2), allowNull: false },
    due_date: { type: DataTypes.DATEONLY, allowNull: false },
    status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'pending' },
  },
  { tableName: 'installments' }
);

module.exports = Installment;
