const { Router } = require('express');
const validate = require('../middlewares/validate');
const { idParam } = require('../validators/comuns');
const {
  criarEmprestimoSchema,
  filtrosEmprestimoSchema,
} = require('../validators/emprestimoSchemas');

/**
 * Rotas de /emprestimos. Recebe o controller pronto (injeção de dependência).
 * Os comentários #swagger documentam cada endpoint (npm run swagger gera o swagger.json).
 */
function criarEmprestimoRoutes(controller) {
  const router = Router();

  router.get(
    '/',
    /* #swagger.tags = ['Empréstimos']
       #swagger.path = '/emprestimos'
       #swagger.summary = 'Lista os empréstimos'
       #swagger.description = 'Filtros opcionais por status, usuário e livro. ATRASADO = não devolvido com a data prevista vencida.'
       #swagger.parameters['status'] = { in: 'query', description: 'Filtra pelo status', '@schema': { type: 'string', enum: ['ATIVO', 'ATRASADO', 'DEVOLVIDO'] } }
       #swagger.parameters['usuarioId'] = { in: 'query', description: 'Filtra pelo usuário', '@schema': { type: 'integer', minimum: 1 } }
       #swagger.parameters['livroId'] = { in: 'query', description: 'Filtra pelo livro', '@schema': { type: 'integer', minimum: 1 } }
       #swagger.responses[200] = { description: 'Lista de empréstimos', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Emprestimo' } } } } }
       #swagger.responses[400] = { $ref: '#/components/responses/ErroValidacao' }
       #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' } */
    validate({ query: filtrosEmprestimoSchema }),
    controller.listar,
  );

  router.get(
    '/:id',
    /* #swagger.tags = ['Empréstimos']
       #swagger.path = '/emprestimos/{id}'
       #swagger.summary = 'Busca um empréstimo pelo id'
       #swagger.parameters['id'] = { in: 'path', required: true, description: 'Id do empréstimo', '@schema': { type: 'integer', minimum: 1, example: 1 } }
       #swagger.responses[200] = { description: 'Empréstimo encontrado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Emprestimo' } } } }
       #swagger.responses[400] = { $ref: '#/components/responses/ErroValidacao' }
       #swagger.responses[404] = { $ref: '#/components/responses/NaoEncontrado' }
       #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' } */
    validate({ params: idParam }),
    controller.buscar,
  );

  router.post(
    '/',
    /* #swagger.tags = ['Empréstimos']
       #swagger.path = '/emprestimos'
       #swagger.summary = 'Realiza um empréstimo'
       #swagger.description = 'Regras: máximo de 3 empréstimos em aberto por usuário; usuário com devolução atrasada é bloqueado; o livro precisa ter exemplar disponível. O prazo é calculado pelo tipo do usuário (ALUNO 7 dias, PROFESSOR 14 dias) e o estoque do livro diminui em 1.'
       #swagger.requestBody = { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/NovoEmprestimo' } } } }
       #swagger.responses[201] = { description: 'Empréstimo realizado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Emprestimo' } } } }
       #swagger.responses[400] = { $ref: '#/components/responses/ErroValidacao' }
       #swagger.responses[404] = { $ref: '#/components/responses/NaoEncontrado' }
       #swagger.responses[422] = { $ref: '#/components/responses/RegraDeNegocio' }
       #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' } */
    validate({ body: criarEmprestimoSchema }),
    controller.criar,
  );

  router.patch(
    '/:id/devolucao',
    /* #swagger.tags = ['Empréstimos']
       #swagger.path = '/emprestimos/{id}/devolucao'
       #swagger.summary = 'Registra a devolução'
       #swagger.description = 'Marca o empréstimo como DEVOLVIDO e devolve o exemplar ao estoque do livro. Um empréstimo não pode ser devolvido duas vezes.'
       #swagger.parameters['id'] = { in: 'path', required: true, description: 'Id do empréstimo', '@schema': { type: 'integer', minimum: 1, example: 1 } }
       #swagger.responses[200] = { description: 'Devolução registrada', content: { 'application/json': { schema: { $ref: '#/components/schemas/Emprestimo' } } } }
       #swagger.responses[400] = { $ref: '#/components/responses/ErroValidacao' }
       #swagger.responses[404] = { $ref: '#/components/responses/NaoEncontrado' }
       #swagger.responses[422] = { $ref: '#/components/responses/RegraDeNegocio' }
       #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' } */
    validate({ params: idParam }),
    controller.devolver,
  );

  return router;
}

module.exports = criarEmprestimoRoutes;
