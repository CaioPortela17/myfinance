// Testes de integração: sobem o app e usam o banco configurado no .env.
// Cada execução cria usuários próprios e os exclui no final.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');
const { sequelize } = require('../src/models');

const stamp = Date.now();
const userA = { name: 'Teste A', email: `teste.a.${stamp}@myfinance.test`, password: 'senha-forte-123' };
const userB = { name: 'Teste B', email: `teste.b.${stamp}@myfinance.test`, password: 'senha-forte-456' };
let tokenA;
let tokenB;
const api = (token) => ({
  get: (url) => request(app).get(url).set('Authorization', `Bearer ${token}`),
  post: (url, body) => request(app).post(url).set('Authorization', `Bearer ${token}`).send(body),
  put: (url, body) => request(app).put(url).set('Authorization', `Bearer ${token}`).send(body),
  patch: (url, body = {}) => request(app).patch(url).set('Authorization', `Bearer ${token}`).send(body),
  del: (url, body) => request(app).delete(url).set('Authorization', `Bearer ${token}`).send(body),
});

let A;
let B;
let checking;
let savings;
let foodCategory;
let salaryCategory;

before(async () => {
  const ra = await request(app).post('/api/auth/register').send(userA);
  assert.equal(ra.status, 201, JSON.stringify(ra.body));
  tokenA = ra.body.token;
  const rb = await request(app).post('/api/auth/register').send(userB);
  tokenB = rb.body.token;
  A = api(tokenA);
  B = api(tokenB);

  const cats = (await A.get('/api/categories')).body;
  foodCategory = cats.find((c) => c.name === 'Alimentação' && c.type === 'expense');
  salaryCategory = cats.find((c) => c.name === 'Salário' && c.type === 'income');
});

after(async () => {
  await A?.del('/api/users/account', { password: userA.password });
  await B?.del('/api/users/account', { password: userB.password });
  await sequelize.close();
});

test('RN001/RN002: e-mail duplicado e senha curta são recusados', async () => {
  const dup = await request(app).post('/api/auth/register').send(userA);
  assert.equal(dup.status, 409);
  const short = await request(app).post('/api/auth/register').send({ ...userA, email: `x${stamp}@t.com`, password: '123' });
  assert.equal(short.status, 422);
});

test('login devolve token JWT e senha errada é recusada', async () => {
  const ok = await request(app).post('/api/auth/login').send({ email: userA.email, password: userA.password });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);
  assert.equal(ok.body.user.password_hash, undefined);
  const bad = await request(app).post('/api/auth/login').send({ email: userA.email, password: 'errada-123' });
  assert.equal(bad.status, 401);
});

test('RN005: rotas privadas exigem token', async () => {
  const res = await request(app).get('/api/accounts');
  assert.equal(res.status, 401);
});

test('cria contas com saldo inicial', async () => {
  const r1 = await A.post('/api/accounts', { name: 'Corrente', type: 'checking', initial_balance: 1000 });
  assert.equal(r1.status, 201, JSON.stringify(r1.body));
  checking = r1.body;
  assert.equal(checking.balance, 1000);
  const r2 = await A.post('/api/accounts', { name: 'Poupança', type: 'savings', initial_balance: '0' });
  savings = r2.body;
});

test('RN006: usuário B não enxerga nem altera dados do usuário A', async () => {
  const list = await B.get('/api/accounts');
  assert.equal(list.body.length, 0);
  const get = await B.get(`/api/accounts/${checking.id}`);
  assert.equal(get.status, 404);
  const tx = await B.post('/api/transactions', {
    type: 'expense', description: 'Invasão', amount: 10, account_id: checking.id,
    category_id: foodCategory.id, competence_date: '2026-01-10',
  });
  assert.equal(tx.status, 404);
});

test('RN033: despesa não aceita categoria de receita', async () => {
  const r = await A.post('/api/transactions', {
    type: 'expense', description: 'Errado', amount: 10, account_id: checking.id,
    category_id: salaryCategory.id, competence_date: '2026-01-10',
  });
  assert.equal(r.status, 422);
});

test('RN034/RN035/RN039: despesa pendente não altera saldo; paga altera uma única vez', async () => {
  const r = await A.post('/api/transactions', {
    type: 'expense', description: 'Mercado', amount: '150.35', account_id: checking.id,
    category_id: foodCategory.id, competence_date: '2026-01-10', due_date: '2026-01-15',
  });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.equal(r.body.status, 'pending');
  assert.equal(r.body.display_status, 'overdue'); // RN037

  let acc = await A.get(`/api/accounts/${checking.id}`);
  assert.equal(acc.body.balance, 1000);

  const pay = await A.patch(`/api/transactions/${r.body.id}/pay`, { payment_date: '2026-01-15' });
  assert.equal(pay.status, 200, JSON.stringify(pay.body));
  assert.equal(pay.body.status, 'completed');

  const again = await A.patch(`/api/transactions/${r.body.id}/pay`);
  assert.equal(again.status, 409);

  acc = await A.get(`/api/accounts/${checking.id}`);
  assert.equal(acc.body.balance, 849.65);

  // RN038: cancelar uma despesa paga reverte a movimentação
  const cancel = await A.patch(`/api/transactions/${r.body.id}/cancel`);
  assert.equal(cancel.body.status, 'canceled');
  acc = await A.get(`/api/accounts/${checking.id}`);
  assert.equal(acc.body.balance, 1000);
});

test('RN028: receita lançada já recebida entra no saldo', async () => {
  const r = await A.post('/api/transactions', {
    type: 'income', description: 'Salário', amount: 3000, account_id: checking.id,
    category_id: salaryCategory.id, competence_date: '2026-01-05', payment_date: '2026-01-05',
  });
  assert.equal(r.body.status, 'completed');
  const acc = await A.get(`/api/accounts/${checking.id}`);
  assert.equal(acc.body.balance, 4000);
});

test('RN060/RN062: transferência move saldo sem virar receita ou despesa', async () => {
  const before = await A.get('/api/dashboard/summary?year=2026&month=1');
  const t = await A.post('/api/transfers', {
    source_account_id: checking.id, destination_account_id: savings.id, amount: 500, transfer_date: '2026-01-20',
  });
  assert.equal(t.status, 201, JSON.stringify(t.body));

  const [c, s] = await Promise.all([A.get(`/api/accounts/${checking.id}`), A.get(`/api/accounts/${savings.id}`)]);
  assert.equal(c.body.balance, 3500);
  assert.equal(s.body.balance, 500);

  const after = await A.get('/api/dashboard/summary?year=2026&month=1');
  assert.equal(after.body.income_received, before.body.income_received);
  assert.equal(after.body.expense_paid, before.body.expense_paid);
  assert.equal(after.body.total_balance, before.body.total_balance);

  const same = await A.post('/api/transfers', {
    source_account_id: checking.id, destination_account_id: checking.id, amount: 1, transfer_date: '2026-01-20',
  });
  assert.equal(same.status, 422); // RN058

  const cancel = await A.del(`/api/transfers/${t.body.id}`);
  assert.equal(cancel.body.status, 'canceled');
  const c2 = await A.get(`/api/accounts/${checking.id}`);
  assert.equal(c2.body.balance, 4000);
});

test('RN016: conta com movimentações é desativada em vez de excluída', async () => {
  const r = await A.del(`/api/accounts/${checking.id}`);
  assert.equal(r.body.deactivated, true);
  await A.put(`/api/accounts/${checking.id}`, { name: 'Corrente', type: 'checking', initial_balance: 1000, status: 'active' });
});

test('RN072/RN073: orçamento alerta em 80% e indica estouro', async () => {
  await A.post('/api/transactions', {
    type: 'expense', description: 'Restaurante', amount: 90, account_id: checking.id,
    category_id: foodCategory.id, competence_date: '2026-02-03', payment_date: '2026-02-03',
  });
  const save = await A.put('/api/budgets', { year: 2026, month: 2, items: [{ category_id: foodCategory.id, limit_amount: 100 }] });
  assert.equal(save.status, 200, JSON.stringify(save.body));
  assert.equal(save.body.items[0].alert, 'warning');

  await A.post('/api/transactions', {
    type: 'expense', description: 'Padaria', amount: 20, account_id: checking.id,
    category_id: foodCategory.id, competence_date: '2026-02-04', payment_date: '2026-02-04',
  });
  const p = await A.get('/api/budgets/current?year=2026&month=2');
  assert.equal(p.body.items[0].alert, 'exceeded');
  assert.equal(p.body.items[0].spent, 110);
});

test('RN066/RN067: metas com aportes, retirada limitada e conclusão automática', async () => {
  const g = await A.post('/api/goals', { name: 'Notebook', target_amount: 1000 });
  assert.equal(g.status, 201);
  const w = await A.post(`/api/goals/${g.body.id}/contributions`, { type: 'withdraw', amount: 10 });
  assert.equal(w.status, 422);
  const d = await A.post(`/api/goals/${g.body.id}/contributions`, { type: 'deposit', amount: 1200 });
  assert.equal(d.body.status, 'completed');
  assert.equal(d.body.percent, 100); // RN065
  const h = await A.get(`/api/goals/${g.body.id}/history`);
  assert.equal(h.body.history.length, 1);
});

test('relatório de fluxo de caixa e exportação CSV respeitam filtros', async () => {
  const cf = await A.get('/api/reports/cash-flow?start=2026-01-01&end=2026-01-31');
  assert.equal(cf.status, 200, JSON.stringify(cf.body));
  assert.equal(cf.body.opening_balance, 1000);
  assert.equal(cf.body.entries, 3000);

  const csv = await A.get('/api/reports/export/csv?type=income');
  assert.equal(csv.status, 200);
  assert.match(csv.text, /Salário/);
  assert.doesNotMatch(csv.text, /Restaurante/);
});
