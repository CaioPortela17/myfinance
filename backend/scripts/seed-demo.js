// Cria um usuário de demonstração com 3 meses de dados, usando a própria API.
// Uso: node scripts/seed-demo.js [URL_DA_API]   (senha em DEMO_PASSWORD ou gerada e salva em demo-login.txt)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const API = process.argv[2] || 'http://localhost:3333/api';
const email = 'demo@myfinance.app';
const password = process.env.DEMO_PASSWORD || crypto.randomBytes(9).toString('base64url');
let token;
const call = async (method, url, body) => {
  const r = await fetch(API + url, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  const data = await r.json().catch(() => null);
  if (!r.ok) console.warn('falhou', method, url, data?.erro || data?.message || r.status);
  return data;
};

(async () => {
  const reg = await call('POST', '/auth/register', { name: 'Ana Souza (demo)', email, password });
  if (!reg?.token) return console.error('Não consegui criar o usuário demo (talvez já exista).');
  token = reg.token;
  fs.writeFileSync(path.join(__dirname, '..', '..', 'demo-login.txt'), `E-mail: ${email}\nSenha: ${password}\n`);

  const nubank = await call('POST', '/accounts', { name: 'Nubank', type: 'checking', initial_balance: 2800, color: '#7C3AED' });
  const itau = await call('POST', '/accounts', { name: 'Itaú Poupança', type: 'savings', initial_balance: 9500, color: '#F97316' });
  const carteira = await call('POST', '/accounts', { name: 'Carteira', type: 'cash', initial_balance: 180, color: '#16A34A' });
  const inv = await call('POST', '/accounts', { name: 'XP Investimentos', type: 'investment', initial_balance: 15000, color: '#0F172A' });

  const cats = [...(await call('GET', '/categories?type=expense')), ...(await call('GET', '/categories?type=income'))];
  const cat = (name, type = 'expense') => (cats.find((c) => c.type === type && c.name.toLowerCase().includes(name)) || cats.find((c) => c.type === type)).id;

  const tx = (type, description, amount, date, category, account, paid = true) =>
    call('POST', '/transactions', { type, description, amount, account_id: account.id, category_id: cat(category, type), competence_date: date, due_date: date, ...(paid && { payment_date: date }) });

  for (const [y, m] of [[2026, 10], [2026, 11], [2026, 12]]) {
    const d = (day) => `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const isCurrent = m === 12;
    await tx('income', 'Salário', 6500, d(5), 'sal', nubank);
    if (m !== 11) await tx('income', 'Freelance site', m === 10 ? 1200 : 1850, d(18), 'free', nubank, !isCurrent);
    await tx('expense', 'Aluguel', 1800, d(10), 'mora', nubank);
    await tx('expense', 'Mercado Pão de Açúcar', 640 + m * 7, d(8), 'aliment', nubank);
    await tx('expense', 'Feira e padaria', 95, d(14), 'aliment', carteira);
    await tx('expense', 'iFood', 132.9, d(16), 'aliment', nubank);
    await tx('expense', 'Uber', 87.4, d(12), 'transp', nubank);
    await tx('expense', 'Combustível', 220, d(20), 'transp', nubank, !isCurrent);
    await tx('expense', 'Conta de luz', 168.35 + m, d(15), 'mora', nubank, !isCurrent);
    await tx('expense', 'Academia', 119.9, d(7), 'saú', nubank);
    await tx('expense', 'Cinema', 64, d(22), 'lazer', carteira, !isCurrent);
    if (m === 11) await tx('expense', 'Farmácia', 76.5, d(9), 'saú', nubank);
    await call('POST', '/transfers', { source_account_id: nubank.id, destination_account_id: itau.id, amount: 500, transfer_date: d(6), date: d(6), description: 'Reserva do mês' });
  }

  const card = await call('POST', '/credit-cards', { name: 'Nubank Ultravioleta', institution: 'Nubank', credit_limit: 8000, closing_day: 3, due_day: 10, account_id: nubank.id, color: '#7C3AED' });
  await call('POST', '/purchases', { credit_card_id: card.id, category_id: cat('educ'), description: 'Notebook para estudos', total_amount: 4200, purchase_date: '2026-10-12', installments_count: 10 });
  await call('POST', '/purchases', { credit_card_id: card.id, category_id: cat('lazer'), description: 'Passagem Florianópolis', total_amount: 980, purchase_date: '2026-11-20', installments_count: 4 });
  await call('POST', '/purchases', { credit_card_id: card.id, category_id: cat('aliment'), description: 'Restaurante aniversário', total_amount: 310, purchase_date: '2026-12-06', installments_count: 1 });
  const invoices = await call('GET', `/credit-cards/${card.id}/invoices`);
  for (const i of invoices.filter((x) => x.reference_year === 2026 && x.reference_month === 11)) await call('PATCH', `/invoices/${i.id}/pay`, { payment_date: '2026-11-10' });

  await call('POST', '/recurrences', { description: 'Internet fibra', amount: 109.9, account_id: nubank.id, category_id: cat('mora'), frequency: 'monthly', start_date: '2026-12-25' });
  await call('POST', '/recurrences', { description: 'Spotify', amount: 21.9, account_id: nubank.id, category_id: cat('lazer'), frequency: 'monthly', start_date: '2026-12-18' });

  const viagem = await call('POST', '/goals', { name: 'Viagem para o Chile', target_amount: 8000, deadline: '2027-07-01', color: '#0EA5E9' });
  await call('POST', `/goals/${viagem.id}/contributions`, { type: 'deposit', amount: 2350, movement_date: '2026-11-30' });
  const reserva = await call('POST', '/goals', { name: 'Reserva de emergência', target_amount: 20000, deadline: '2027-12-31', color: '#16A34A' });
  await call('POST', `/goals/${reserva.id}/contributions`, { type: 'deposit', amount: 11200, movement_date: '2026-12-01' });

  await call('PUT', '/budgets', { year: 2026, month: 12, items: [
    { category_id: cat('aliment'), limit_amount: 1000 }, { category_id: cat('transp'), limit_amount: 400 },
    { category_id: cat('lazer'), limit_amount: 250 }, { category_id: cat('mora'), limit_amount: 2200 },
  ] });
  void inv;
  console.log('Demo pronta:', email, '(senha em demo-login.txt)');
})();
