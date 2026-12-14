// Erro de regra de negócio com status HTTP. O middleware de erros transforma em resposta JSON.
class AppError extends Error {
  constructor(message, status = 400, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

module.exports = AppError;
