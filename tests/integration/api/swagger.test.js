const request = require('supertest');
const criarApp = require('../../../src/app');
const Database = require('../../../src/infrastructure/database/prismaClient');
const swagger = require('../../../swagger.json');

const app = criarApp();

afterAll(() => Database.disconnect());

/** Todos os endpoints da API. Se uma rota nova for criada, ela precisa entrar aqui e no Swagger. */
const ENDPOINTS = [
  ['get', '/health'],
  ['get', '/livros'],
  ['post', '/livros'],
  ['get', '/livros/{id}'],
  ['put', '/livros/{id}'],
  ['delete', '/livros/{id}'],
  ['get', '/usuarios'],
  ['post', '/usuarios'],
  ['get', '/usuarios/{id}'],
  ['put', '/usuarios/{id}'],
  ['delete', '/usuarios/{id}'],
  ['get', '/usuarios/{id}/emprestimos'],
  ['get', '/emprestimos'],
  ['post', '/emprestimos'],
  ['get', '/emprestimos/{id}'],
  ['patch', '/emprestimos/{id}/devolucao'],
];

const operacao = (metodo, caminho) => swagger.paths[caminho]?.[metodo];

/** Resolve um $ref local ("#/components/...") dentro do swagger.json. */
const resolver = (ref) =>
  ref
    .replace('#/', '')
    .split('/')
    .reduce((obj, chave) => obj?.[chave], swagger);

describe('Swagger / OpenAPI', () => {
  it('GET /api-docs/ serve a interface do Swagger UI', async () => {
    const res = await request(app).get('/api-docs/').expect(200);
    expect(res.headers['content-type']).toMatch(/html/);
    expect(res.text).toMatch(/swagger-ui/i);
  });

  it('GET /api-docs.json devolve o documento OpenAPI', async () => {
    const res = await request(app).get('/api-docs.json').expect(200);
    expect(res.body.openapi).toBe('3.0.0');
    expect(res.body.info.title).toBe('Biblioteca Escolar API');
  });

  it('documenta exatamente os endpoints da API', () => {
    const documentados = Object.entries(swagger.paths).flatMap(([caminho, ops]) =>
      Object.keys(ops).map((metodo) => [metodo, caminho]),
    );
    expect(documentados).toHaveLength(ENDPOINTS.length);
    expect(documentados).toEqual(expect.arrayContaining(ENDPOINTS));
  });

  describe.each(ENDPOINTS)('%s %s', (metodo, caminho) => {
    const op = operacao(metodo, caminho);

    it('tem tag e resumo', () => {
      expect(op.tags).toHaveLength(1);
      expect(op.summary).toEqual(expect.any(String));
    });

    it('documenta a resposta de sucesso com exemplo ou schema', () => {
      const [codigo, resposta] = Object.entries(op.responses).find(([c]) => c.startsWith('2'));
      if (codigo === '204') return;
      const conteudo = resposta.content['application/json'];
      expect(conteudo.schema || conteudo.example).toBeDefined();
    });

    it('documenta os erros possíveis', () => {
      if (caminho === '/health') return;
      expect(Object.keys(op.responses)).toEqual(expect.arrayContaining(['400', '500']));
      if (caminho.includes('{id}')) expect(op.responses).toHaveProperty('404');
    });

    it('o parâmetro {id} é um inteiro obrigatório', () => {
      if (!caminho.includes('{id}')) return;
      const id = op.parameters.find((p) => p.name === 'id');
      expect(id).toMatchObject({ in: 'path', required: true, schema: { type: 'integer' } });
    });

    it('POST/PUT documentam o corpo da requisição', () => {
      if (!['post', 'put'].includes(metodo)) return;
      const schema = op.requestBody.content['application/json'].schema;
      expect(resolver(schema.$ref)).toBeDefined();
    });

    it('todas as referências ($ref) apontam para componentes existentes', () => {
      const refs = JSON.stringify(op).match(/#\/components\/[\w/]+/g) || [];
      for (const ref of refs) {
        expect(resolver(ref)).toBeDefined();
      }
    });
  });

  it('os schemas trazem exemplos de payload', () => {
    const { Livro, NovoLivro, Usuario, Emprestimo } = swagger.components.schemas;
    expect(NovoLivro.properties.titulo.example).toBe('Dom Casmurro');
    expect(Livro.properties.quantidadeDisponivel.example).toEqual(expect.any(Number));
    expect(Usuario.properties.tipo.enum).toEqual(['ALUNO', 'PROFESSOR']);
    expect(Emprestimo.properties.status.enum).toEqual(['ATIVO', 'ATRASADO', 'DEVOLVIDO']);
  });
});
