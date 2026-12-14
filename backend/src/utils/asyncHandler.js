// Express 5 já repassa erros de funções async para o middleware de erros,
// mas mantemos este helper para deixar explícito nos controllers.
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
