const { Sequelize } = require('sequelize');
const pg = require('pg');
const env = require('./env');

// O PostgreSQL devolve NUMERIC/DECIMAL como texto para não perder precisão.
// Mantemos assim e convertemos para centavos em utils/money.js.

const sequelize = new Sequelize(env.DATABASE_URL, {
  dialect: 'postgres',
  dialectModule: pg, // necessário para o bundle da Vercel encontrar o driver
  logging: false,
  dialectOptions: env.DB_SSL ? { ssl: { require: true, rejectUnauthorized: false } } : {},
  define: {
    schema: env.DB_SCHEMA,
    underscored: true, // created_at, user_id...
  },
  pool: { max: 5, min: 0, idle: 10000, acquire: 20000 },
});

module.exports = sequelize;
