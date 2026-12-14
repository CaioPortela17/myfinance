const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();

app.set('trust proxy', 1); // necessário atrás do proxy da Vercel (rate limit por IP)
app.disable('x-powered-by');
app.use(helmet());

// CORS: só as origens configuradas podem chamar a API pelo navegador
const origins = env.CORS_ORIGIN.split(',').map((o) => o.trim());
app.use(
  cors({
    origin: origins.includes('*') ? true : origins,
    exposedHeaders: ['Content-Disposition'],
  })
);

app.use(express.json({ limit: '100kb' }));

app.get('/', (req, res) => res.json({ mensagem: 'API do MyFinance funcionando!', docs: '/api/health' }));
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
