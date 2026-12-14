require('dotenv').config({ quiet: true });

// Centraliza as variáveis de ambiente usadas pela API.
const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT) || 3000,
  DATABASE_URL: process.env.DATABASE_URL,
  DB_SCHEMA: process.env.DB_SCHEMA || 'myfinance',
  DB_SSL: process.env.DB_SSL !== 'false',
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CORS_ORIGIN: process.env.CORS_ORIGIN || '*',
};

if (!/^[a-z_][a-z0-9_]*$/.test(env.DB_SCHEMA)) {
  throw new Error('DB_SCHEMA inválido.');
}
if (!env.DATABASE_URL) {
  throw new Error('Variável DATABASE_URL não configurada (veja o .env.example).');
}
if (!env.JWT_SECRET) {
  throw new Error('Variável JWT_SECRET não configurada (veja o .env.example).');
}

module.exports = env;
