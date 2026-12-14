const AppError = require('../utils/AppError');

// Valida req.body / req.query / req.params com um schema Zod e substitui pelos dados já tratados.
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((i) => ({ campo: i.path.join('.'), mensagem: i.message }));
      return next(new AppError(details[0]?.mensagem || 'Dados inválidos.', 422, details));
    }
    if (source === 'query') req.validatedQuery = result.data;
    else req[source] = result.data;
    return next();
  };
}

module.exports = validate;
