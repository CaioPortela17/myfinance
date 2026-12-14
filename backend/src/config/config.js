// Configuração usada pelo Sequelize CLI (migrations e seeders).
require('dotenv').config({ quiet: true });

const base = {
  url: process.env.DATABASE_URL,
  dialect: 'postgres',
  dialectOptions:
    process.env.DB_SSL === 'false' ? {} : { ssl: { require: true, rejectUnauthorized: false } },
  migrationStorageTableSchema: process.env.DB_SCHEMA || 'myfinance',
  seederStorage: 'sequelize',
  seederStorageTableName: 'SequelizeData',
  seederStorageTableSchema: process.env.DB_SCHEMA || 'myfinance',
  logging: false,
};

module.exports = { development: base, test: base, production: base };
