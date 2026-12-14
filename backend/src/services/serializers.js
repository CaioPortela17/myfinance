// Converte os registros do banco para o formato devolvido pela API
// (valores monetários como número em reais, status "vencida" calculado etc.).
const { toCents, toReais } = require('../utils/money');
const { today } = require('../utils/dates');

const plain = (row) => (row && typeof row.get === 'function' ? row.get({ plain: true }) : row);
const reais = (v) => toReais(toCents(v));

function category(c) {
  if (!c) return null;
  const r = plain(c);
  return { id: r.id, name: r.name, type: r.type, color: r.color, icon: r.icon, is_default: r.is_default, status: r.status };
}

function accountRef(a) {
  if (!a) return null;
  const r = plain(a);
  return { id: r.id, name: r.name, type: r.type, color: r.color, status: r.status };
}

// RN037: despesa pendente com vencimento anterior a hoje é considerada vencida
function displayStatus(t, now = today()) {
  if (t.status === 'pending' && t.type === 'expense' && t.due_date && t.due_date < now) return 'overdue';
  return t.status;
}

function transaction(t) {
  const r = plain(t);
  return {
    id: r.id,
    type: r.type,
    description: r.description,
    amount: reais(r.amount),
    account_id: r.account_id,
    category_id: r.category_id,
    competence_date: r.competence_date,
    due_date: r.due_date,
    payment_date: r.payment_date,
    status: r.status,
    display_status: displayStatus(r),
    notes: r.notes,
    recurrence_id: r.recurrence_id,
    account: accountRef(r.account),
    category: category(r.category),
    created_at: r.created_at,
    updated_at: r.updated_at,
  };
}

function transfer(t) {
  const r = plain(t);
  return {
    id: r.id,
    source_account_id: r.source_account_id,
    destination_account_id: r.destination_account_id,
    amount: reais(r.amount),
    transfer_date: r.transfer_date,
    description: r.description,
    status: r.status,
    source: accountRef(r.source),
    destination: accountRef(r.destination),
    created_at: r.created_at,
  };
}

module.exports = { plain, reais, category, accountRef, transaction, transfer, displayStatus };
