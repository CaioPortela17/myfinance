const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Purchase = sequelize.define(
  'Purchase',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false },
    credit_card_id: { type: DataTypes.INTEGER, allowNull: false },
    category_id: { type: DataTypes.INTEGER, allowNull: false },
    description: { type: DataTypes.STRING(160), allowNull: false },
    total_amount: { type: DataTypes.DECIMAL(14, 2), allowNull: false },
    purchase_date: { type: DataTypes.DATEONLY, allowNull: false },
    installments_count: { type: DataTypes.SMALLINT, allowNull: false },
    status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'active' },
  },
  { tableName: 'purchases' }
);

module.exports = Purchase;
