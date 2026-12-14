// Gera os handlers padrão de um recurso a partir do seu service.
// Todos usam req.userId (vem do token) — RN006: ninguém acessa dados de outro usuário.
const AppError = require('../utils/AppError');

function parseId(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new AppError('Identificador inválido.', 400);
  return id;
}

function crud(service) {
  return {
    list: async (req, res) => res.json(await service.list(req.userId, req.validatedQuery || req.query)),
    get: async (req, res) => res.json(await service.get(req.userId, parseId(req))),
    create: async (req, res) => res.status(201).json(await service.create(req.userId, req.body)),
    update: async (req, res) => res.json(await service.update(req.userId, parseId(req), req.body)),
    remove: async (req, res) => res.json(await service.remove(req.userId, parseId(req))),
  };
}

module.exports = { crud, parseId };
