const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const GoalContribution = sequelize.define(
  'GoalContribution',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    goal_id: { type: DataTypes.INTEGER, allowNull: false },
    type: { type: DataTypes.STRING(10), allowNull: false }, // deposit | withdraw
    amount: { type: DataTypes.DECIMAL(14, 2), allowNull: false },
    movement_date: { type: DataTypes.DATEONLY, allowNull: false },
    description: { type: DataTypes.STRING(160) },
  },
  { tableName: 'goal_contributions', updatedAt: false }
);

module.exports = GoalContribution;
