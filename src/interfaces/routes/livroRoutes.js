const { Router } = require('express');
const validate = require('../middlewares/validate');
const { idParam } = require('../validators/comuns');
const {
  criarLivroSchema,
  atualizarLivroSchema,
  filtrosLivroSchema,
} = require('../validators/livroSchemas');

/**
 * Rotas de /livros. Recebe o controller pronto (injeção de dependência).
 * Os comentários #swagger documentam cada endpoint (npm run swagger gera o swagger.json).
 */
function criarLivroRoutes(controller) {
  const router = Router();

  router.get(
    '/',
    /* #swagger.tags = ['Livros']
       #swagger.path = '/livros'
       #swagger.summary = 'Lista os livros'
       #swagger.description = 'Retorna todos os livros do acervo. Os filtros são opcionais e buscam por parte do texto.'
       #swagger.parameters['categoria'] = { in: 'query', description: 'Filtra pela categoria', '@schema': { type: 'string', example: 'Romance' } }
       #swagger.parameters['autor'] = { in: 'query', description: 'Filtra pelo autor', '@schema': { type: 'string', example: 'Machado' } }
       #swagger.parameters['titulo'] = { in: 'query', description: 'Filtra pelo título', '@schema': { type: 'string' } }
       #swagger.responses[200] = { description: 'Lista de livros', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Livro' } } } } }
       #swagger.responses[400] = { $ref: '#/components/responses/ErroValidacao' }
       #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' } */
    validate({ query: filtrosLivroSchema }),
    controller.listar,
  );

  router.get(
    '/:id',
    /* #swagger.tags = ['Livros']
       #swagger.path = '/livros/{id}'
       #swagger.summary = 'Busca um livro pelo id'
       #swagger.parameters['id'] = { in: 'path', required: true, description: 'Id do livro', '@schema': { type: 'integer', minimum: 1, example: 1 } }
       #swagger.responses[200] = { description: 'Livro encontrado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Livro' } } } }
       #swagger.responses[400] = { $ref: '#/components/responses/ErroValidacao' }
       #swagger.responses[404] = { $ref: '#/components/responses/NaoEncontrado' }
       #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' } */
    validate({ params: idParam }),
    controller.buscar,
  );

  router.post(
    '/',
    /* #swagger.tags = ['Livros']
       #swagger.path = '/livros'
       #swagger.summary = 'Cadastra um livro'
       #swagger.description = 'O ISBN deve ser único. Se a quantidade disponível não for informada, será 0.'
       #swagger.requestBody = { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/NovoLivro' } } } }
       #swagger.responses[201] = { description: 'Livro cadastrado (cabeçalho Location aponta para o novo recurso)', content: { 'application/json': { schema: { $ref: '#/components/schemas/Livro' } } } }
       #swagger.responses[400] = { $ref: '#/components/responses/ErroValidacao' }
       #swagger.responses[409] = { $ref: '#/components/responses/Conflito' }
       #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' } */
    validate({ body: criarLivroSchema }),
    controller.criar,
  );

  router.put(
    '/:id',
    /* #swagger.tags = ['Livros']
       #swagger.path = '/livros/{id}'
       #swagger.summary = 'Atualiza um livro'
       #swagger.description = 'Atualização parcial: envie apenas os campos que deseja alterar. O novo ISBN não pode pertencer a outro livro.'
       #swagger.parameters['id'] = { in: 'path', required: true, description: 'Id do livro', '@schema': { type: 'integer', minimum: 1, example: 1 } }
       #swagger.requestBody = { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/AtualizarLivro' } } } }
       #swagger.responses[200] = { description: 'Livro atualizado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Livro' } } } }
       #swagger.responses[400] = { $ref: '#/components/responses/ErroValidacao' }
       #swagger.responses[404] = { $ref: '#/components/responses/NaoEncontrado' }
       #swagger.responses[409] = { $ref: '#/components/responses/Conflito' }
       #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' } */
    validate({ params: idParam, body: atualizarLivroSchema }),
    controller.atualizar,
  );

  router.delete(
    '/:id',
    /* #swagger.tags = ['Livros']
       #swagger.path = '/livros/{id}'
       #swagger.summary = 'Remove um livro'
       #swagger.description = 'Livros com empréstimos (em aberto ou no histórico) não podem ser removidos.'
       #swagger.parameters['id'] = { in: 'path', required: true, description: 'Id do livro', '@schema': { type: 'integer', minimum: 1, example: 1 } }
       #swagger.responses[204] = { description: 'Livro removido (sem corpo)' }
       #swagger.responses[400] = { $ref: '#/components/responses/ErroValidacao' }
       #swagger.responses[404] = { $ref: '#/components/responses/NaoEncontrado' }
       #swagger.responses[409] = { $ref: '#/components/responses/Conflito' }
       #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' } */
    validate({ params: idParam }),
    controller.remover,
  );

  return router;
}

module.exports = criarLivroRoutes;
