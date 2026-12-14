// Cartões, faturas, parcelas, recorrências, recuperação de senha, notificações e admin.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');
const { sequelize, Transaction } = require('../src/models');
const { today } = require('../src/utils/dates');

const stamp = Date.now();
const user = { name: 'Teste Extras', email: `teste.extras.${stamp}@myfinance.test`, password: 'senha-forte-789' };
let token;
const h = () => ({ Authorization: `Bearer ${token}` });
const get = (u) => request(app).get(u).set(h());
const post = (u, b) => request(app).post(u).set(h()).send(b);
const put = (u, b) => request(app).put(u).set(h()).send(b);
const patch = (u, b = {}) => request(app).patch(u).set(h()).send(b);
const del = (u, b) => request(app).delete(u).set(h()).send(b);

let account;
let food;
let card;

before(async () => {
  token = (await request(app).post('/api/auth/register').send(user)).body.token;
  account = (await post('/api/accounts', { name: 'Corrente', type: 'checking', initial_balance: 5000 })).body;
  food = (await get('/api/categories?type=expense')).body.find((c) => c.name === 'Alimentação');
});

after(async () => {
  await del('/api/users/account', { password: user.password });
  await sequelize.close();
});

test('RN045/RN046: valida limite e dias do cartão', async () => {
  const bad = await post('/api/credit-cards', { name: 'X', credit_limit: 0, closing_day: 31, due_day: 5, account_id: account.id });
  assert.equal(bad.status, 422);
  const ok = await post('/api/credit-cards', { name: 'Roxinho', credit_limit: 2000, closing_day: 10, due_day: 20, account_id: account.id });
  assert.equal(ok.status, 201, JSON.stringify(ok.body));
  card = ok.body;
  assert.equal(card.available_limit, 2000);
});

test('RN052-RN056: compra parcelada divide certinho e vai para faturas seguidas', async () => {
  const r = await post('/api/purchases', {
    credit_card_id: card.id, category_id: food.id, description: 'Notebook', total_amount: '1000.00', purchase_date: '2026-03-15', installments_count: 3,
  });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const amounts = r.body.installments.map((i) => i.amount);
  assert.deepEqual(amounts, [333.34, 333.33, 333.33]);
  // compra no dia 15 (depois do fechamento dia 10) cai na fatura de abril
  const invoices = (await get(`/api/credit-cards/${card.id}/invoices`)).body;
  const refs = invoices.map((i) => `${i.reference_year}-${i.reference_month}`).sort();
  assert.deepEqual(refs, ['2026-4', '2026-5', '2026-6']);

  const c = (await get(`/api/credit-cards/${card.id}`)).body;
  assert.equal(c.available_limit, 1000); // RN049
  const over = await post('/api/purchases', {
    credit_card_id: card.id, category_id: food.id, description: 'Muito caro', total_amount: 1500, purchase_date: '2026-03-16', installments_count: 1,
  });
  assert.equal(over.status, 422);
});

test('RN050/RN051: pagar fatura gera uma saída e conta no orçamento sem duplicar', async () => {
  const invoices = (await get(`/api/credit-cards/${card.id}/invoices`)).body;
  const april = invoices.find((i) => i.reference_month === 4);
  const pay = await patch(`/api/invoices/${april.id}/pay`, { payment_date: '2026-04-20' });
  assert.equal(pay.status, 200, JSON.stringify(pay.body));
  assert.equal(pay.body.status, 'paid');
  assert.equal((await patch(`/api/invoices/${april.id}/pay`)).status, 409);

  const acc = (await get(`/api/accounts/${account.id}`)).body;
  assert.equal(acc.balance, 4666.66);

  const summary = (await get('/api/dashboard/summary?year=2026&month=4')).body;
  assert.equal(summary.expense_paid, 333.34);
  const budget = (await put('/api/budgets', { year: 2026, month: 4, items: [{ category_id: food.id, limit_amount: 400 }] })).body;
  assert.equal(budget.items[0].spent, 333.34);
  assert.equal(budget.items[0].alert, 'warning');
});

test('RN057: cancelar compra cancela só as parcelas não pagas', async () => {
  const purchases = (await get('/api/purchases')).body;
  const r = await del(`/api/purchases/${purchases[0].id}`);
  assert.equal(r.body.status, 'canceled');
  const statuses = r.body.installments.map((i) => i.status);
  assert.deepEqual(statuses, ['paid', 'canceled', 'canceled']);
  const c = (await get(`/api/credit-cards/${card.id}`)).body;
  assert.equal(c.available_limit, 2000);
});

test('RN040/RN041: recorrência gera lançamentos sem duplicar', async () => {
  const start = today();
  const r = await post('/api/recurrences', {
    description: 'Academia', amount: 99.9, account_id: account.id, category_id: food.id, frequency: 'weekly', start_date: start,
  });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  await get('/api/recurrences');
  await get('/api/transactions');
  const count = await Transaction.count({ where: { recurrence_id: r.body.id } });
  assert.ok(count >= 4 && count <= 6, `gerou ${count}`);

  // RN043: pausar não apaga; RN044: alterar valor e aplicar nas pendentes
  await patch(`/api/recurrences/${r.body.id}/pause`);
  const upd = await put(`/api/recurrences/${r.body.id}`, {
    description: 'Academia', amount: 120, account_id: account.id, category_id: food.id, frequency: 'weekly', start_date: start, apply_to_pending: true,
  });
  assert.equal(upd.status, 200, JSON.stringify(upd.body));
  const pending = await Transaction.findAll({ where: { recurrence_id: r.body.id } });
  assert.equal(pending.length, count);
  assert.ok(pending.every((t) => t.amount === '120.00'));
});

test('recuperação de senha com token de uso único', async () => {
  const f = await request(app).post('/api/auth/forgot-password').send({ email: user.email });
  assert.equal(f.status, 200);
  const resetToken = new URL(f.body.dev_link).searchParams.get('token');
  const r = await request(app).post('/api/auth/reset-password').send({ token: resetToken, password: 'nova-senha-123' });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const again = await request(app).post('/api/auth/reset-password').send({ token: resetToken, password: 'outra-senha-123' });
  assert.equal(again.status, 400);
  const login = await request(app).post('/api/auth/login').send({ email: user.email, password: 'nova-senha-123' });
  assert.equal(login.status, 200);
  user.password = 'nova-senha-123';
});

test('notificações e bloqueio do painel admin para usuário comum', async () => {
  const n = await get('/api/notifications');
  assert.equal(n.status, 200);
  assert.ok(Array.isArray(n.body));
  const a = await get('/api/admin/stats');
  assert.equal(a.status, 403);
});
