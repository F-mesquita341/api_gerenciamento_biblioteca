const express = require('express');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('../swagger.json');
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

  // Documentação: interface interativa em /api-docs e o OpenAPI puro em /api-docs.json.
  app.get(
    '/api-docs.json',
    // #swagger.ignore = true
    (_req, res) => res.json(swaggerDocument),
  );
  app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerDocument, { customSiteTitle: 'Biblioteca Escolar API' }),
  );

  app.get(
    '/health',
    /* #swagger.tags = ['Sistema']
       #swagger.summary = 'Verifica se a API está no ar'
       #swagger.responses[200] = { description: 'API funcionando', content: { 'application/json': { example: { status: 'ok' } } } } */
    (_req, res) => res.json({ status: 'ok' }),
  );

  app.use(criarRotas(controllers));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = criarApp;
