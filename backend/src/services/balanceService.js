// Cálculo de saldos. RN011/RN015: saldo = saldo inicial + movimentações efetivadas.
const { sequelize } = require('../models');
const env = require('../config/env');
const { toCents } = require('../utils/money');

const S = env.DB_SCHEMA;

// Saldo (em centavos) de cada conta do usuário até uma data (inclusive). Sem data = hoje/tudo.
async function balancesByAccount(userId, untilDate = null) {
  const rows = await sequelize.query(
    `SELECT a.id,
            a.initial_balance
              + COALESCE(SUM(CASE WHEN m.type = 'in' THEN m.amount ELSE -m.amount END), 0) AS balance
       FROM "${S}".accounts a
       LEFT JOIN "${S}".financial_movements m
              ON m.account_id = a.id
             AND (CAST(:untilDate AS date) IS NULL OR m.movement_date <= CAST(:untilDate AS date))
      WHERE a.user_id = :userId
      GROUP BY a.id`,
    { replacements: { userId, untilDate }, type: sequelize.QueryTypes.SELECT }
  );
  const map = new Map();
  for (const r of rows) map.set(r.id, toCents(r.balance));
  return map;
}

// Saldo total (centavos) das contas ativas até uma data
async function totalBalance(userId, untilDate = null) {
  const rows = await sequelize.query(
    `SELECT COALESCE(SUM(a.initial_balance), 0)
            + COALESCE((SELECT SUM(CASE WHEN m.type = 'in' THEN m.amount ELSE -m.amount END)
                          FROM "${S}".financial_movements m
                          JOIN "${S}".accounts a2 ON a2.id = m.account_id AND a2.status = 'active'
                         WHERE m.user_id = :userId
                           AND (CAST(:untilDate AS date) IS NULL OR m.movement_date <= CAST(:untilDate AS date))), 0) AS total
       FROM "${S}".accounts a
      WHERE a.user_id = :userId AND a.status = 'active'`,
    { replacements: { userId, untilDate }, type: sequelize.QueryTypes.SELECT }
  );
  return toCents(rows[0].total);
}

module.exports = { balancesByAccount, totalBalance };
