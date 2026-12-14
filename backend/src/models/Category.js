const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Category = sequelize.define(
  'Category',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER }, // nulo = categoria padrão
    name: { type: DataTypes.STRING(60), allowNull: false },
    type: { type: DataTypes.STRING(10), allowNull: false },
    color: { type: DataTypes.STRING(9), allowNull: false, defaultValue: '#64748B' },
    icon: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'tag' },
    is_default: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'active' },
  },
  { tableName: 'categories' }
);

module.exports = Category;
