const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { User, PasswordReset, sequelize } = require('../models');
const env = require('../config/env');
const AppError = require('../utils/AppError');

const hash = (token) => crypto.createHash('sha256').update(token).digest('hex');

async function sendEmail(to, subject, html) {
  if (!process.env.RESEND_API_KEY) return false;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM || 'MyFinance <onboarding@resend.dev>', to, subject, html }),
  });
  if (!res.ok) console.error('Falha ao enviar e-mail:', res.status, await res.text());
  return res.ok;
}

// Sempre responde igual (não revela se o e-mail existe). O token só é guardado como hash.
async function forgot(email) {
  const user = await User.findOne({ where: { email } });
  const result = { mensagem: 'Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha.' };
  if (!user || user.status !== 'active') return result;

  const token = crypto.randomBytes(32).toString('base64url');
  await PasswordReset.create({ user_id: user.id, token_hash: hash(token), expires_at: new Date(Date.now() + 60 * 60 * 1000) });
  const link = `${process.env.APP_URL || 'http://localhost:5173'}/redefinir-senha?token=${token}`;

  const sent = await sendEmail(
    user.email,
    'Redefinir sua senha do MyFinance',
    `<div style="font-family:sans-serif;max-width:480px">
       <h2>Olá, ${user.name.split(' ')[0].replace(/[<>&"]/g, '')}!</h2>
       <p>Recebemos um pedido para redefinir a senha da sua conta no MyFinance.</p>
       <p><a href="${link}" style="display:inline-block;background:#FF2D95;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold">Criar nova senha</a></p>
       <p style="color:#666;font-size:13px">O link vale por 1 hora. Se não foi você, ignore este e-mail.</p>
     </div>`
  );
  // Em desenvolvimento (sem serviço de e-mail) devolve o link para facilitar os testes
  if (!sent && env.NODE_ENV !== 'production') result.dev_link = link;
  if (!sent) console.log(`[recuperação de senha] link para ${user.email}: ${link}`);
  return result;
}

async function reset({ token, password }) {
  const record = await PasswordReset.findOne({
    where: { token_hash: hash(token), used_at: null, expires_at: { [Op.gt]: new Date() } },
  });
  if (!record) throw new AppError('Link inválido ou expirado. Peça um novo.', 400);
  await sequelize.transaction(async (t) => {
    await User.update({ password_hash: await bcrypt.hash(password, 10) }, { where: { id: record.user_id }, transaction: t });
    // Invalida este e qualquer outro link pendente do usuário
    await PasswordReset.update({ used_at: new Date() }, { where: { user_id: record.user_id, used_at: null }, transaction: t });
  });
  return { mensagem: 'Senha redefinida! Faça login com a nova senha.' };
}

module.exports = { forgot, reset };
