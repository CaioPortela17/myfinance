const AppError = require('../utils/AppError');

function notFound(req, res) {
  res.status(404).json({ mensagem: 'Rota não encontrada.' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ mensagem: err.message, detalhes: err.details });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ mensagem: 'JSON inválido no corpo da requisição.' });
  }
  if (err.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({ mensagem: 'Registro duplicado.' });
  }
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(409).json({ mensagem: 'Este registro está em uso e não pode ser removido.' });
  }
  console.error(err);
  return res.status(500).json({ mensagem: 'Erro interno no servidor. Tente novamente.' });
}

module.exports = { notFound, errorHandler };
