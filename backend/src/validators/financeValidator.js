const { z, money, date, optionalDate, optionalText, color, id } = require('./common');
const { toCents } = require('../utils/money');

const accountTypes = ['checking', 'savings', 'wallet', 'digital', 'cash', 'investment'];

const account = z.object({
  name: z.string({ error: 'O nome da conta é obrigatório.' }).trim().min(1, 'O nome da conta é obrigatório.').max(80),
  type: z.enum(accountTypes, { error: 'Tipo de conta inválido.' }),
  institution: optionalText(80),
  // RN014: saldo inicial obrigatório (pode ser zero ou negativo)
  initial_balance: z
    .union([z.number(), z.string().regex(/^-?\d+(\.\d{1,2})?$/, 'Saldo inicial inválido.')], {
      error: 'Informe o saldo inicial.',
    })
    .transform((v) => toCents(v)),
  color: color.optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

const category = z.object({
  name: z.string({ error: 'O nome é obrigatório.' }).trim().min(1, 'O nome é obrigatório.').max(60),
  type: z.enum(['income', 'expense'], { error: 'Escolha receita ou despesa.' }),
  color: color.optional(),
  icon: z.string().trim().max(40).optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

const transaction = z.object({
  type: z.enum(['income', 'expense'], { error: 'Escolha receita ou despesa.' }),
  description: z.string({ error: 'A descrição é obrigatória.' }).trim().min(1, 'A descrição é obrigatória.').max(160),
  amount: money(),
  account_id: id('A conta'),
  category_id: id('A categoria'),
  competence_date: date('A data de competência'),
  due_date: optionalDate('A data de vencimento').optional(),
  // Se vier preenchida, o lançamento já nasce pago/recebido
  payment_date: optionalDate('A data de pagamento').optional(),
  notes: optionalText(1000),
});

const settle = z.object({
  payment_date: date('A data de pagamento').optional(),
});

const transactionFilters = z.object({
  start: date('A data inicial').optional(),
  end: date('A data final').optional(),
  type: z.enum(['income', 'expense']).optional(),
  status: z.enum(['pending', 'completed', 'canceled', 'overdue']).optional(),
  category_id: z.coerce.number().int().positive().optional(),
  account_id: z.coerce.number().int().positive().optional(),
  search: z.string().trim().max(100).optional(),
  date_field: z.enum(['competence_date', 'payment_date', 'due_date']).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(500).optional(),
});

const transfer = z
  .object({
    source_account_id: id('A conta de origem'),
    destination_account_id: id('A conta de destino'),
    amount: money(),
    transfer_date: date('A data da transferência'),
    description: optionalText(160),
  })
  .refine((t) => t.source_account_id !== t.destination_account_id, {
    message: 'A conta de origem deve ser diferente da conta de destino.', // RN058
    path: ['destination_account_id'],
  });

const goal = z.object({
  name: z.string({ error: 'O nome da meta é obrigatório.' }).trim().min(1, 'O nome da meta é obrigatório.').max(80),
  description: optionalText(255),
  target_amount: money('O valor desejado'),
  start_date: date('A data inicial').optional(),
  deadline: optionalDate('A data limite').optional(),
  color: color.optional(),
});

const contribution = z.object({
  type: z.enum(['deposit', 'withdraw'], { error: 'Escolha aporte ou retirada.' }),
  amount: money(),
  movement_date: date('A data').optional(),
  description: optionalText(160),
});

const budget = z.object({
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2000).max(2100),
  items: z
    .array(z.object({ category_id: id('A categoria'), limit_amount: money('O limite') }))
    .max(100),
});

module.exports = {
  accountTypes,
  account,
  category,
  transaction,
  settle,
  transactionFilters,
  transfer,
  goal,
  contribution,
  budget,
};

const day = (label) => z.coerce.number({ error: `${label} é obrigatório.` }).int().min(1, `${label} deve ser entre 1 e 28.`).max(28, `${label} deve ser entre 1 e 28.`);

const card = z.object({
  name: z.string({ error: 'O nome do cartão é obrigatório.' }).trim().min(1, 'O nome do cartão é obrigatório.').max(80),
  institution: optionalText(80),
  credit_limit: money('O limite'), // RN045
  closing_day: day('O dia de fechamento'), // RN046
  due_day: day('O dia de vencimento'),
  account_id: id('A conta de pagamento'),
  color: color.optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

const purchase = z.object({
  credit_card_id: id('O cartão'),
  category_id: id('A categoria'),
  description: z.string({ error: 'A descrição é obrigatória.' }).trim().min(1, 'A descrição é obrigatória.').max(160),
  total_amount: money('O valor total'), // RN052
  purchase_date: date('A data da compra'),
  installments_count: z.coerce.number().int('Parcelas deve ser um número inteiro.').min(1, 'Mínimo de 1 parcela.').max(48, 'Máximo de 48 parcelas.'), // RN053
});

const payInvoice = z.object({
  account_id: z.coerce.number().int().positive().optional(),
  payment_date: date('A data do pagamento').optional(),
});

const recurrence = z.object({
  description: z.string({ error: 'A descrição é obrigatória.' }).trim().min(1, 'A descrição é obrigatória.').max(160),
  amount: money(),
  account_id: id('A conta'),
  category_id: id('A categoria'),
  frequency: z.enum(['weekly', 'monthly', 'bimonthly', 'quarterly', 'semiannual', 'annual'], { error: 'Frequência inválida.' }),
  start_date: date('A data inicial'),
  end_date: optionalDate('A data final').optional(), // RN042
  apply_to_pending: z.boolean().optional(), // RN044
});

module.exports.card = card;
module.exports.purchase = purchase;
module.exports.payInvoice = payInvoice;
module.exports.recurrence = recurrence;
