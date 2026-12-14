const AppError = require('../utils/AppError');

// Autorização: só administradores acessam /api/admin
module.exports = function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return next(new AppError('Acesso restrito a administradores.', 403));
  return next();
};
