const app = require('./app');
const env = require('./config/env');
const { sequelize } = require('./models');

// Inicialização do servidor (ambiente local). Na Vercel o app é exportado em api/index.js.
async function iniciarServidor() {
  try {
    await sequelize.authenticate();
    console.log('Conectado ao PostgreSQL com sucesso!');
    // As tabelas são criadas pelas migrations: npm run db:migrate
    app.listen(env.PORT, () => console.log(`Servidor rodando em http://localhost:${env.PORT}`));
  } catch (error) {
    console.error('Erro ao iniciar aplicação:', error);
    process.exit(1);
  }
}

iniciarServidor();
