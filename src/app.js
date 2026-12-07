const express = require('express');
const criarContainer = require('./container');
const criarRotas = require('./interfaces/routes');
const notFound = require('./interfaces/middlewares/notFound');
const errorHandler = require('./interfaces/middlewares/errorHandler');

/**
 * Cria e configura a aplicação Express (sem chamar listen).
 * Separado do server.js para que os testes usem o app direto com Supertest.
 * @param {ReturnType<typeof criarContainer>} controllers permite injetar controllers nos testes
 */
function criarApp(controllers = criarContainer()) {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json());

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.use(criarRotas(controllers));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = criarApp;
