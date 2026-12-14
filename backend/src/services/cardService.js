const { Op } = require('sequelize');
const { CreditCard, Invoice, Purchase, Installment, FinancialMovement, Account, Category, sequelize } = require('../models');
const AppError = require('../utils/AppError');
const { fromCents, toCents, toReais } = require('../utils/money');
const { today, pad } = require('../utils/dates');
const { plain, reais, category: serializeCategory } = require('./serializers');
const { findUsable } = require('./categoryService');

// ---------- Regras de calendário da fatura ----------

// RN047/RN048: compra feita DEPOIS do dia de fechamento vai para a fatura do mês seguinte
function referenceFor(card, purchaseDate) {
  const [y, m, d] = purchaseDate.split('-').map(Number);
  const ref = new Date(Date.UTC(y, m - 1 + (d > card.closing_day ? 1 : 0), 1));
  return { year: ref.getUTCFullYear(), month: ref.getUTCMonth() + 1 };
}

function shiftRef({ year, month }, n) {
  const d = new Date(Date.UTC(year, month - 1 + n, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
}

// Fechamento no mês de referência; vencimento no mesmo mês (se depois do fechamento) ou no seguinte
function invoiceDates(card, { year, month }) {
  const closing = `${year}-${pad(month)}-${pad(card.closing_day)}`;
  const dueRef = card.due_day > card.closing_day ? { year, month } : shiftRef({ year, month }, 1);
  return { closing_date: closing, due_date: `${dueRef.year}-${pad(dueRef.month)}-${pad(card.due_day)}` };
}

async function invoiceFor(card, ref, t) {
  const [invoice] = await Invoice.findOrCreate({
    where: { credit_card_id: card.id, reference_year: ref.year, reference_month: ref.month },
    defaults: { user_id: card.user_id, credit_card_id: card.id, reference_year: ref.year, reference_month: ref.month, ...invoiceDates(card, ref) },
    transaction: t,
  });
  return invoice;
}

// RN054: a soma das parcelas é exatamente o total (o centavo que sobra vai na 1ª parcela)
function splitInstallments(totalCents, count) {
  const base = Math.floor(totalCents / count);
  const rest = totalCents - base * count;
  return Array.from({ length: count }, (_, i) => base + (i === 0 ? rest : 0));
}

// ---------- Serialização ----------

function invoiceStatus(inv, now = today()) {
  if (inv.status === 'paid') return 'paid';
  if (now > inv.due_date) return 'overdue';
  if (now > inv.closing_date) return 'closed';
  return 'open';
}

async function invoiceTotals(invoiceIds) {
  if (!invoiceIds.length) return new Map();
  const rows = await Installment.findAll({
    attributes: ['invoice_id', [sequelize.fn('SUM', sequelize.col('amount')), 'total'], [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
    where: { invoice_id: invoiceIds, status: { [Op.ne]: 'canceled' } },
    group: ['invoice_id'],
    raw: true,
  });
  return new Map(rows.map((r) => [r.invoice_id, { total: toCents(r.total), count: Number(r.count) }]));
}

function serializeInvoice(inv, totals) {
  const i = plain(inv);
  const t = totals.get(i.id) || { total: 0, count: 0 };
  return {
    id: i.id,
    credit_card_id: i.credit_card_id,
    reference_month: i.reference_month,
    reference_year: i.reference_year,
    closing_date: i.closing_date,
    due_date: i.due_date,
    status: i.status,
    display_status: invoiceStatus(i),
    paid_at: i.paid_at,
    paid_amount: i.paid_amount === null ? null : reais(i.paid_amount),
    total: toReais(t.total),
    installments_count: t.count,
  };
}

// RN049: limite disponível = limite - parcelas ainda não pagas de compras ativas
async function usedLimit(cardIds) {
  if (!cardIds.length) return new Map();
  const S = CreditCard.getTableName().schema;
  const rows = await sequelize.query(
    `SELECT p.credit_card_id, SUM(i.amount) AS used
       FROM "${S}".installments i JOIN "${S}".purchases p ON p.id = i.purchase_id
      WHERE p.credit_card_id IN (:cardIds) AND i.status = 'pending'
      GROUP BY p.credit_card_id`,
    { replacements: { cardIds }, type: sequelize.QueryTypes.SELECT }
  );
  return new Map(rows.map((r) => [r.credit_card_id, toCents(r.used)]));
}

async function serializeCards(cards) {
  const ids = cards.map((c) => c.id);
  const used = await usedLimit(ids);
  // Fatura "atual" = a primeira ainda não paga com fechamento a partir de hoje (ou a última aberta)
  const invoices = ids.length
    ? await Invoice.findAll({ where: { credit_card_id: ids, status: 'open' }, order: [['reference_year', 'ASC'], ['reference_month', 'ASC']] })
    : [];
  const totals = await invoiceTotals(invoices.map((i) => i.id));
  const now = today();
  return cards.map((card) => {
    const c = plain(card);
    const limit = toCents(c.credit_limit);
    const u = used.get(c.id) || 0;
    const open = invoices.filter((i) => i.credit_card_id === c.id);
    const current = open.find((i) => i.closing_date >= now) || open[open.length - 1] || null;
    return {
      id: c.id,
      name: c.name,
      institution: c.institution,
      account_id: c.account_id,
      account: c.account ? { id: c.account.id, name: c.account.name } : null,
      credit_limit: toReais(limit),
      used_limit: toReais(u),
      available_limit: toReais(limit - u),
      used_percent: limit ? Math.round((u / limit) * 1000) / 10 : 0,
      closing_day: c.closing_day,
      due_day: c.due_day,
      color: c.color,
      status: c.status,
      current_invoice: current ? serializeInvoice(current, totals) : null,
      overdue_invoices: open.filter((i) => i.due_date < now && (totals.get(i.id)?.total || 0) > 0).length,
    };
  });
}

// ---------- Cartões ----------

async function findCard(userId, id, options = {}) {
  const card = await CreditCard.findOne({ where: { id, user_id: userId }, include: [{ model: Account, as: 'account' }], ...options });
  if (!card) throw new AppError('Cartão não encontrado.', 404);
  return card;
}

async function checkAccount(userId, accountId) {
  const account = await Account.findOne({ where: { id: accountId, user_id: userId } });
  if (!account) throw new AppError('Conta de pagamento não encontrada.', 404);
  if (account.status !== 'active') throw new AppError('A conta de pagamento está desativada.', 422);
}

async function list(userId) {
  const cards = await CreditCard.findAll({
    where: { user_id: userId },
    include: [{ model: Account, as: 'account' }],
    order: [['status', 'ASC'], ['name', 'ASC']],
  });
  return serializeCards(cards);
}

async function get(userId, id) {
  const [card] = await serializeCards([await findCard(userId, id)]);
  return card;
}

async function create(userId, data) {
  await checkAccount(userId, data.account_id);
  const card = await CreditCard.create({
    user_id: userId,
    account_id: data.account_id,
    name: data.name,
    institution: data.institution ?? null,
    credit_limit: fromCents(data.credit_limit),
    closing_day: data.closing_day,
    due_day: data.due_day,
    color: data.color || '#FF2D95',
  });
  return get(userId, card.id);
}

async function update(userId, id, data) {
  const card = await findCard(userId, id);
  if (data.account_id !== card.account_id) await checkAccount(userId, data.account_id);
  await card.update({
    account_id: data.account_id,
    name: data.name,
    institution: data.institution ?? null,
    credit_limit: fromCents(data.credit_limit),
    closing_day: data.closing_day,
    due_day: data.due_day,
    color: data.color || card.color,
    status: data.status || card.status,
  });
  return get(userId, id);
}

async function remove(userId, id) {
  const card = await findCard(userId, id);
  const purchases = await Purchase.count({ where: { credit_card_id: id } });
  if (purchases > 0) {
    await card.update({ status: 'inactive' });
    return { deactivated: true, mensagem: 'O cartão possui compras e foi desativado.' };
  }
  await sequelize.transaction(async (t) => {
    await Invoice.destroy({ where: { credit_card_id: id }, transaction: t });
    await card.destroy({ transaction: t });
  });
  return { deleted: true, mensagem: 'Cartão excluído.' };
}

// ---------- Faturas ----------

async function listInvoices(userId, cardId) {
  await findCard(userId, cardId);
  const invoices = await Invoice.findAll({
    where: { credit_card_id: cardId },
    order: [['reference_year', 'DESC'], ['reference_month', 'DESC']],
  });
  const totals = await invoiceTotals(invoices.map((i) => i.id));
  return invoices.map((i) => serializeInvoice(i, totals)).filter((i) => i.installments_count > 0 || i.status === 'paid');
}

async function getInvoice(userId, id) {
  const invoice = await Invoice.findOne({ where: { id, user_id: userId }, include: [{ model: CreditCard, as: 'card' }] });
  if (!invoice) throw new AppError('Fatura não encontrada.', 404);
  const installments = await Installment.findAll({
    where: { invoice_id: id },
    include: [{ model: Purchase, as: 'purchase', include: [{ model: Category, as: 'category' }] }],
    order: [[{ model: Purchase, as: 'purchase' }, 'purchase_date', 'ASC'], ['id', 'ASC']],
  });
  const totals = await invoiceTotals([id]);
  return {
    ...serializeInvoice(invoice, totals),
    card: { id: invoice.card.id, name: invoice.card.name, color: invoice.card.color },
    items: installments.map((i) => ({
      id: i.id,
      purchase_id: i.purchase_id,
      description: i.purchase.description,
      purchase_date: i.purchase.purchase_date,
      installment_number: i.installment_number,
      installments_count: i.purchase.installments_count,
      amount: reais(i.amount),
      status: i.status,
      category: serializeCategory(i.purchase.category),
    })),
  };
}

// RN050/RN051: pagar a fatura gera UMA saída na conta; as compras não viram despesas de novo
async function payInvoice(userId, id, { account_id, payment_date } = {}) {
  await sequelize.transaction(async (t) => {
    const invoice = await Invoice.findOne({ where: { id, user_id: userId }, transaction: t, lock: t.LOCK.UPDATE });
    if (!invoice) throw new AppError('Fatura não encontrada.', 404);
    if (invoice.status === 'paid') throw new AppError('Esta fatura já foi paga.', 409);
    const card = await CreditCard.findByPk(invoice.credit_card_id, { transaction: t });
    const accountId = account_id || card.account_id;
    await checkAccount(userId, accountId);

    const totals = await invoiceTotals([invoice.id]);
    const total = totals.get(invoice.id)?.total || 0;
    if (total <= 0) throw new AppError('A fatura está vazia.', 422);
    const date = payment_date || today();

    await FinancialMovement.create(
      {
        user_id: userId,
        account_id: accountId,
        invoice_id: invoice.id,
        type: 'out',
        amount: fromCents(total),
        movement_date: date,
        description: `Fatura ${card.name} ${pad(invoice.reference_month)}/${invoice.reference_year}`,
      },
      { transaction: t }
    );
    await invoice.update({ status: 'paid', paid_at: date, paid_amount: fromCents(total) }, { transaction: t });
    await Installment.update({ status: 'paid' }, { where: { invoice_id: invoice.id, status: 'pending' }, transaction: t });
  });
  return getInvoice(userId, id);
}

async function unpayInvoice(userId, id) {
  await sequelize.transaction(async (t) => {
    const invoice = await Invoice.findOne({ where: { id, user_id: userId }, transaction: t, lock: t.LOCK.UPDATE });
    if (!invoice) throw new AppError('Fatura não encontrada.', 404);
    if (invoice.status !== 'paid') throw new AppError('Esta fatura não está paga.', 409);
    await FinancialMovement.destroy({ where: { invoice_id: invoice.id }, transaction: t });
    await invoice.update({ status: 'open', paid_at: null, paid_amount: null }, { transaction: t });
    await Installment.update({ status: 'pending' }, { where: { invoice_id: invoice.id, status: 'paid' }, transaction: t });
  });
  return getInvoice(userId, id);
}

// ---------- Compras parceladas ----------

function serializePurchase(p) {
  const r = plain(p);
  const installments = (r.installments || []).sort((a, b) => a.installment_number - b.installment_number);
  return {
    id: r.id,
    credit_card_id: r.credit_card_id,
    card: r.card ? { id: r.card.id, name: r.card.name, color: r.card.color } : null,
    category: serializeCategory(r.category),
    description: r.description,
    total_amount: reais(r.total_amount),
    purchase_date: r.purchase_date,
    installments_count: r.installments_count,
    status: r.status,
    paid_installments: installments.filter((i) => i.status === 'paid').length,
    installments: installments.map((i) => ({
      id: i.id,
      installment_number: i.installment_number,
      amount: reais(i.amount),
      due_date: i.due_date,
      status: i.status,
      invoice_id: i.invoice_id,
    })),
  };
}

const purchaseInclude = [
  { model: CreditCard, as: 'card' },
  { model: Category, as: 'category' },
  { model: Installment, as: 'installments' },
];

async function listPurchases(userId, { credit_card_id, start, end } = {}) {
  const where = { user_id: userId };
  if (credit_card_id) where.credit_card_id = credit_card_id;
  if (start || end) {
    where.purchase_date = {};
    if (start) where.purchase_date[Op.gte] = start;
    if (end) where.purchase_date[Op.lte] = end;
  }
  const rows = await Purchase.findAll({ where, include: purchaseInclude, order: [['purchase_date', 'DESC'], ['id', 'DESC']], limit: 300 });
  return rows.map(serializePurchase);
}

async function getPurchase(userId, id) {
  const p = await Purchase.findOne({ where: { id, user_id: userId }, include: purchaseInclude });
  if (!p) throw new AppError('Compra não encontrada.', 404);
  return serializePurchase(p);
}

async function createPurchase(userId, data) {
  const card = await findCard(userId, data.credit_card_id);
  if (card.status !== 'active') throw new AppError('Este cartão está desativado.', 422);
  const category = await findUsable(userId, data.category_id);
  if (category.type !== 'expense') throw new AppError('Escolha uma categoria de despesa.', 422);
  if (category.status !== 'active') throw new AppError('Esta categoria está desativada.', 422);

  // Não deixa estourar o limite disponível
  const [serialized] = await serializeCards([card]);
  if (data.total_amount > toCents(serialized.available_limit)) {
    throw new AppError(`Limite insuficiente. Disponível: R$ ${serialized.available_limit.toFixed(2).replace('.', ',')}.`, 422);
  }

  const parts = splitInstallments(data.total_amount, data.installments_count);
  const purchase = await sequelize.transaction(async (t) => {
    const created = await Purchase.create(
      {
        user_id: userId,
        credit_card_id: card.id,
        category_id: data.category_id,
        description: data.description,
        total_amount: fromCents(data.total_amount),
        purchase_date: data.purchase_date,
        installments_count: data.installments_count,
      },
      { transaction: t }
    );
    let ref = referenceFor(card, data.purchase_date);
    for (let i = 0; i < parts.length; i++) {
      // RN055: cada parcela vai para a sua fatura; pula faturas já pagas
      let invoice = await invoiceFor(card, ref, t);
      while (invoice.status === 'paid') {
        ref = shiftRef(ref, 1);
        invoice = await invoiceFor(card, ref, t);
      }
      await Installment.create(
        { purchase_id: created.id, invoice_id: invoice.id, installment_number: i + 1, amount: fromCents(parts[i]), due_date: invoice.due_date },
        { transaction: t }
      );
      ref = shiftRef(ref, 1);
    }
    return created;
  });
  return getPurchase(userId, purchase.id);
}

// RN057: cancela as parcelas ainda não pagas (as de faturas pagas ficam no histórico)
async function cancelPurchase(userId, id) {
  await sequelize.transaction(async (t) => {
    const purchase = await Purchase.findOne({ where: { id, user_id: userId }, transaction: t, lock: t.LOCK.UPDATE });
    if (!purchase) throw new AppError('Compra não encontrada.', 404);
    if (purchase.status === 'canceled') throw new AppError('Esta compra já foi cancelada.', 409);
    await Installment.update({ status: 'canceled' }, { where: { purchase_id: id, status: 'pending' }, transaction: t });
    await purchase.update({ status: 'canceled' }, { transaction: t });
  });
  return getPurchase(userId, id);
}

module.exports = {
  list, get, create, update, remove,
  listInvoices, getInvoice, payInvoice, unpayInvoice,
  listPurchases, getPurchase, createPurchase, cancelPurchase,
  splitInstallments, referenceFor, invoiceDates,
};
