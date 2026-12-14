const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models');
const AppError = require('../utils/AppError');

// RN004/RN005: toda rota privada exige um token JWT válido no header Authorization.
async function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new AppError('Faça login para continuar.', 401));
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch {
    return next(new AppError('Sessão expirada. Faça login novamente.', 401));
  }

  const user = await User.findByPk(payload.sub);
  if (!user || user.status !== 'active') {
    return next(new AppError('Usuário não encontrado ou desativado.', 401));
  }

  req.user = user;
  req.userId = user.id;
  return next();
}

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
}

module.exports = { auth, signToken };
