// Uso: node scripts/make-admin.js email@exemplo.com
const { User, sequelize } = require('../src/models');

(async () => {
  const email = (process.argv[2] || '').toLowerCase();
  const user = await User.findOne({ where: { email } });
  if (!user) {
    console.error('Usuário não encontrado:', email);
    process.exit(1);
  }
  await user.update({ role: 'admin' });
  console.log(`${user.name} agora é administrador.`);
  await sequelize.close();
})();
