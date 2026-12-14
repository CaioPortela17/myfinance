const authService = require('../services/authService');

async function profile(req, res) {
  res.json({ user: authService.publicUser(req.user) });
}

async function updateProfile(req, res) {
  res.json({ user: await authService.updateProfile(req.userId, req.body), mensagem: 'Perfil atualizado.' });
}

async function changePassword(req, res) {
  await authService.changePassword(req.userId, req.body);
  res.json({ mensagem: 'Senha alterada com sucesso.' });
}

async function deleteAccount(req, res) {
  await authService.deleteAccount(req.userId, req.body);
  res.json({ mensagem: 'Sua conta e seus dados foram excluídos.' });
}

module.exports = { profile, updateProfile, changePassword, deleteAccount };
