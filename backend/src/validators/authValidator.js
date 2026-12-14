const { z, optionalDate, optionalText } = require('./common');

const password = z
  .string({ error: 'A senha é obrigatória.' })
  .min(8, 'A senha deve ter no mínimo 8 caracteres.') // RN002
  .max(72, 'A senha deve ter no máximo 72 caracteres.');

const email = z
  .string({ error: 'O e-mail é obrigatório.' })
  .trim()
  .toLowerCase()
  .pipe(z.email('E-mail inválido.'));

const name = z.string({ error: 'O nome é obrigatório.' }).trim().min(2, 'Informe seu nome completo.').max(120);

const register = z.object({ name, email, password });

const login = z.object({
  email,
  password: z.string({ error: 'A senha é obrigatória.' }).min(1, 'A senha é obrigatória.'),
});

const updateProfile = z.object({
  name,
  email,
  phone: optionalText(20),
  birth_date: optionalDate('A data de nascimento').optional(),
});

const changePassword = z.object({
  current_password: z.string({ error: 'Informe a senha atual.' }).min(1, 'Informe a senha atual.'),
  new_password: password,
});

const deleteAccount = z.object({
  password: z.string({ error: 'Confirme com sua senha.' }).min(1, 'Confirme com sua senha.'),
});

module.exports = { register, login, updateProfile, changePassword, deleteAccount };

module.exports.forgot = z.object({ email });
module.exports.reset = z.object({
  token: z.string({ error: 'Link inválido.' }).min(20, 'Link inválido.').max(200),
  password,
});
