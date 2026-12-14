const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const User = sequelize.define(
  'User',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    email: { type: DataTypes.STRING(160), allowNull: false, unique: true },
    password_hash: { type: DataTypes.STRING(100), allowNull: false },
    phone: { type: DataTypes.STRING(20) },
    birth_date: { type: DataTypes.DATEONLY },
    role: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'user' },
    status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'active' },
    last_login_at: { type: DataTypes.DATE },
  },
  {
    tableName: 'users',
    // Nunca devolve o hash da senha nas consultas padrão
    defaultScope: { attributes: { exclude: ['password_hash'] } },
    scopes: { withPassword: { attributes: { include: ['password_hash'] } } },
  }
);

module.exports = User;
