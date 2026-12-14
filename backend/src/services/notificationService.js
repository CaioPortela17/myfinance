// Notificações calculadas na hora (não precisam de tabela): contas vencendo, faturas, orçamento e metas.
const { Op } = require('sequelize');
const { Transaction, Invoice, CreditCard } = require('../models');
const { today, addDays } = require('../utils/dates');
const { money } = require('../utils/format');
const budgetService = require('./budgetService');
const goalService = require('./goalService');

async function list(userId) {
  const now = today();
  const items = [];

  const bills = await Transaction.findAll({
    where: { user_id: userId, type: 'expense', status: 'pending', due_date: { [Op.ne]: null, [Op.lte]: addDays(now, 3) } },
    order: [['due_date', 'ASC']],
    limit: 20,
  });
  for (const b of bills) {
    const overdue = b.due_date < now;
    items.push({
      id: `tx-${b.id}`,
      type: 'bill',
      severity: overdue ? 'danger' : 'warning',
      title: overdue ? 'Conta vencida' : b.due_date === now ? 'Vence hoje' : 'Vence em breve',
      message: `${b.description} · ${money(b.amount)}`,
      date: b.due_date,
      link: `/app/despesas?status=${overdue ? 'overdue' : 'pending'}`,
    });
  }

  const invoices = await Invoice.findAll({
    where: { user_id: userId, status: 'open', due_date: { [Op.lte]: addDays(now, 5) } },
    include: [{ model: CreditCard, as: 'card' }],
  });
  for (const inv of invoices) {
    if (inv.closing_date > now) continue; // ainda aberta para compras
    items.push({
      id: `inv-${inv.id}`,
      type: 'invoice',
      severity: inv.due_date < now ? 'danger' : 'warning',
      title: inv.due_date < now ? 'Fatura vencida' : 'Fatura para pagar',
      message: `${inv.card.name} · vence ${inv.due_date.split('-').reverse().join('/')}`,
      date: inv.due_date,
      link: '/app/cartoes',
    });
  }

  const [y, m] = now.split('-').map(Number);
  const budget = await budgetService.progress(userId, y, m);
  for (const i of budget.items.filter((x) => x.alert !== 'ok')) {
    items.push({
      id: `budget-${i.id}`,
      type: 'budget',
      severity: i.alert === 'exceeded' ? 'danger' : 'warning',
      title: i.alert === 'exceeded' ? 'Orçamento estourado' : 'Orçamento em 80%',
      message: `${i.category.name}: ${i.percent}% do limite`,
      date: now,
      link: '/app/orcamentos',
    });
  }

  const goals = await goalService.list(userId, { status: 'active' });
  for (const g of goals.filter((x) => x.deadline && x.deadline <= addDays(now, 30))) {
    items.push({
      id: `goal-${g.id}`,
      type: 'goal',
      severity: g.deadline < now ? 'danger' : 'info',
      title: g.deadline < now ? 'Prazo da meta passou' : 'Prazo da meta chegando',
      message: `${g.name}: ${g.percent}% concluída`,
      date: g.deadline,
      link: '/app/metas',
    });
  }

  const order = { danger: 0, warning: 1, info: 2 };
  return items.sort((a, b) => order[a.severity] - order[b.severity] || (a.date < b.date ? -1 : 1));
}

module.exports = { list };
