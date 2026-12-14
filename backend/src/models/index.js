// Carrega os models e define os relacionamentos entre eles.
const sequelize = require('../config/database');
const User = require('./User');
const Account = require('./Account');
const Category = require('./Category');
const Transaction = require('./Transaction');
const FinancialMovement = require('./FinancialMovement');
const Transfer = require('./Transfer');
const FinancialGoal = require('./FinancialGoal');
const GoalContribution = require('./GoalContribution');
const Budget = require('./Budget');
const BudgetCategory = require('./BudgetCategory');

User.hasMany(Account, { foreignKey: 'user_id', as: 'accounts' });
Account.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

User.hasMany(Category, { foreignKey: 'user_id', as: 'categories' });

Transaction.belongsTo(Account, { foreignKey: 'account_id', as: 'account' });
Transaction.belongsTo(Category, { foreignKey: 'category_id', as: 'category' });
Transaction.hasOne(FinancialMovement, { foreignKey: 'transaction_id', as: 'movement' });
Account.hasMany(Transaction, { foreignKey: 'account_id', as: 'transactions' });
Category.hasMany(Transaction, { foreignKey: 'category_id', as: 'transactions' });

Account.hasMany(FinancialMovement, { foreignKey: 'account_id', as: 'movements' });
FinancialMovement.belongsTo(Account, { foreignKey: 'account_id', as: 'account' });
FinancialMovement.belongsTo(Transaction, { foreignKey: 'transaction_id', as: 'transaction' });
FinancialMovement.belongsTo(Transfer, { foreignKey: 'transfer_id', as: 'transfer' });

Transfer.belongsTo(Account, { foreignKey: 'source_account_id', as: 'source' });
Transfer.belongsTo(Account, { foreignKey: 'destination_account_id', as: 'destination' });
Transfer.hasMany(FinancialMovement, { foreignKey: 'transfer_id', as: 'movements' });

FinancialGoal.hasMany(GoalContribution, { foreignKey: 'goal_id', as: 'contributions' });
GoalContribution.belongsTo(FinancialGoal, { foreignKey: 'goal_id', as: 'goal' });

Budget.hasMany(BudgetCategory, { foreignKey: 'budget_id', as: 'items' });
BudgetCategory.belongsTo(Budget, { foreignKey: 'budget_id', as: 'budget' });
BudgetCategory.belongsTo(Category, { foreignKey: 'category_id', as: 'category' });

module.exports = {
  sequelize,
  User,
  Account,
  Category,
  Transaction,
  FinancialMovement,
  Transfer,
  FinancialGoal,
  GoalContribution,
  Budget,
  BudgetCategory,
};
