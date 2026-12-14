const { rateLimit } = require('express-rate-limit');

// Limita tentativas nos endpoints sensíveis (login/cadastro) para dificultar força bruta.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { mensagem: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.' },
});

module.exports = { authLimiter };
