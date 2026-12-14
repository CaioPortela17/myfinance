const { z } = require('zod');
const { toCents } = require('../utils/money');

// Valor em reais (número ou texto "1234.56") convertido para centavos inteiros
const money = (label = 'O valor') =>
  z
    .union([z.number(), z.string().regex(/^-?\d+(\.\d{1,2})?$/, `${label} é inválido.`)], {
      error: `${label} é obrigatório.`,
    })
    .transform((v) => toCents(v))
    .refine((c) => c > 0, `${label} deve ser maior que zero.`)
    .refine((c) => c < 1e14, `${label} é grande demais.`);

const isValidDate = (s) => {
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

const date = (label = 'A data') =>
  z
    .string({ error: `${label} é obrigatória.` })
    .regex(/^\d{4}-\d{2}-\d{2}$/, `${label} deve estar no formato AAAA-MM-DD.`)
    .refine(isValidDate, `${label} é inválida.`);

const optionalDate = (label) =>
  z.preprocess((v) => (v === '' || v === undefined ? null : v), date(label).nullable());

const optionalText = (max) =>
  z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
    z.string().trim().max(max, `Máximo de ${max} caracteres.`).nullable().optional()
  );

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Cor inválida (use #RRGGBB).');

const id = (label = 'O registro') =>
  z.coerce.number({ error: `${label} é obrigatório.` }).int().positive(`${label} é obrigatório.`);

const monthYear = z.object({
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});

module.exports = { z, money, date, optionalDate, optionalText, color, id, monthYear };
