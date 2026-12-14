// Gastos no cartão entram como despesa REALIZADA quando a fatura é paga (sem contar duas vezes).
const { sequelize } = require('../models');
const env = require('../config/env');
const { toCents } = require('../utils/money');

const S = env.DB_SCHEMA;
const q = (sql, replacements) => sequelize.query(sql, { replacements, type: sequelize.QueryTypes.SELECT });

// Parcelas de faturas pagas no período, agrupadas pela categoria da compra
async function paidByCategory(userId, start, end) {
  const rows = await q(
    `SELECT p.category_id, SUM(i.amount) AS total
       FROM "${S}".installments i
       JOIN "${S}".invoices inv ON inv.id = i.invoice_id
       JOIN "${S}".purchases p ON p.id = i.purchase_id
      WHERE inv.user_id = :userId AND inv.status = 'paid' AND i.status = 'paid'
        AND inv.paid_at BETWEEN :start AND :end
      GROUP BY p.category_id`,
    { userId, start, end }
  );
  return new Map(rows.map((r) => [r.category_id, toCents(r.total)]));
}

// Total de faturas pagas por mês (YYYY-MM)
async function paidByMonth(userId, start, end) {
  const rows = await q(
    `SELECT to_char(paid_at, 'YYYY-MM') AS ym, SUM(paid_amount) AS total
       FROM "${S}".invoices
      WHERE user_id = :userId AND status = 'paid' AND paid_at BETWEEN :start AND :end
      GROUP BY 1`,
    { userId, start, end }
  );
  return new Map(rows.map((r) => [r.ym, toCents(r.total)]));
}

module.exports = { paidByCategory, paidByMonth };
