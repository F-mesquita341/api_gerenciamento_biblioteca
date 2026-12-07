const request = require('supertest');
const criarApp = require('../../../src/app');
const Database = require('../../../src/infrastructure/database/prismaClient');

const app = criarApp();

afterAll(() => Database.disconnect());

describe('Aplicação', () => {
  it('GET /health responde 200', async () => {
    const res = await request(app).get('/health').expect(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('não expõe o cabeçalho X-Powered-By', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('rota inexistente responde 404 no formato padrão de erro', async () => {
    const res = await request(app).get('/nao-existe').expect(404);
    expect(res.body.erro).toEqual({
      tipo: 'NotFoundError',
      mensagem: 'Rota GET /nao-existe não encontrada',
    });
  });

  it('JSON malformado responde 400', async () => {
    const res = await request(app)
      .post('/livros')
      .set('Content-Type', 'application/json')
      .send('{"titulo": "x",')
      .expect(400);
    expect(res.body.erro.mensagem).toBe('JSON inválido no corpo da requisição');
  });

  it('erro inesperado responde 500 sem vazar detalhes internos', async () => {
    // Graças à injeção de dependências, dá para montar o app com um controller falso.
    const quebrado = async () => {
      throw new Error('falha de conexão com credenciais secretas');
    };
    // Proxy: qualquer método pedido pelo router (listar, criar, remover...) devolve `quebrado`.
    const controllerFalso = new Proxy({}, { get: () => quebrado });
    const appComFalha = criarApp({
      livroController: controllerFalso,
      usuarioController: controllerFalso,
      emprestimoController: controllerFalso,
    });

    const res = await request(appComFalha).get('/livros').expect(500);

    expect(res.body.erro.tipo).toBe('InternalServerError');
    expect(JSON.stringify(res.body)).not.toMatch(/credenciais/);
  });
});
