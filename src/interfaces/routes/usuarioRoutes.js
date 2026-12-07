const { Router } = require('express');
const validate = require('../middlewares/validate');
const { idParam } = require('../validators/comuns');
const {
  criarUsuarioSchema,
  atualizarUsuarioSchema,
  filtrosUsuarioSchema,
  filtrosEmprestimosDoUsuarioSchema,
} = require('../validators/usuarioSchemas');

/**
 * Rotas de /usuarios. Recebe o controller pronto (injeção de dependência).
 * Os comentários #swagger documentam cada endpoint (npm run swagger gera o swagger.json).
 */
function criarUsuarioRoutes(controller) {
  const router = Router();

  router.get(
    '/',
    /* #swagger.tags = ['Usuários']
       #swagger.path = '/usuarios'
       #swagger.summary = 'Lista os usuários'
       #swagger.description = 'Retorna alunos e professores. Os filtros são opcionais.'
       #swagger.parameters['tipo'] = { in: 'query', description: 'Filtra pelo tipo de usuário', '@schema': { type: 'string', enum: ['ALUNO', 'PROFESSOR'] } }
       #swagger.parameters['nome'] = { in: 'query', description: 'Filtra por parte do nome', '@schema': { type: 'string', example: 'Ana' } }
       #swagger.responses[200] = { description: 'Lista de usuários', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Usuario' } } } } }
       #swagger.responses[400] = { $ref: '#/components/responses/ErroValidacao' }
       #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' } */
    validate({ query: filtrosUsuarioSchema }),
    controller.listar,
  );

  router.get(
    '/:id',
    /* #swagger.tags = ['Usuários']
       #swagger.path = '/usuarios/{id}'
       #swagger.summary = 'Busca um usuário pelo id'
       #swagger.parameters['id'] = { in: 'path', required: true, description: 'Id do usuário', '@schema': { type: 'integer', minimum: 1, example: 1 } }
       #swagger.responses[200] = { description: 'Usuário encontrado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Usuario' } } } }
       #swagger.responses[400] = { $ref: '#/components/responses/ErroValidacao' }
       #swagger.responses[404] = { $ref: '#/components/responses/NaoEncontrado' }
       #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' } */
    validate({ params: idParam }),
    controller.buscar,
  );

  router.get(
    '/:id/emprestimos',
    /* #swagger.tags = ['Usuários']
       #swagger.path = '/usuarios/{id}/emprestimos'
       #swagger.summary = 'Lista os empréstimos de um usuário'
       #swagger.description = 'Histórico de empréstimos do usuário, com filtro opcional por status.'
       #swagger.parameters['id'] = { in: 'path', required: true, description: 'Id do usuário', '@schema': { type: 'integer', minimum: 1, example: 1 } }
       #swagger.parameters['status'] = { in: 'query', description: 'Filtra pelo status do empréstimo', '@schema': { type: 'string', enum: ['ATIVO', 'ATRASADO', 'DEVOLVIDO'] } }
       #swagger.responses[200] = { description: 'Empréstimos do usuário', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Emprestimo' } } } } }
       #swagger.responses[400] = { $ref: '#/components/responses/ErroValidacao' }
       #swagger.responses[404] = { $ref: '#/components/responses/NaoEncontrado' }
       #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' } */
    validate({ params: idParam, query: filtrosEmprestimosDoUsuarioSchema }),
    controller.listarEmprestimos,
  );

  router.post(
    '/',
    /* #swagger.tags = ['Usuários']
       #swagger.path = '/usuarios'
       #swagger.summary = 'Cadastra um usuário'
       #swagger.description = 'Matrícula e e-mail devem ser únicos. O tipo define o prazo de devolução (ALUNO 7 dias, PROFESSOR 14 dias).'
       #swagger.requestBody = { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/NovoUsuario' } } } }
       #swagger.responses[201] = { description: 'Usuário cadastrado (cabeçalho Location aponta para o novo recurso)', content: { 'application/json': { schema: { $ref: '#/components/schemas/Usuario' } } } }
       #swagger.responses[400] = { $ref: '#/components/responses/ErroValidacao' }
       #swagger.responses[409] = { $ref: '#/components/responses/Conflito' }
       #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' } */
    validate({ body: criarUsuarioSchema }),
    controller.criar,
  );

  router.put(
    '/:id',
    /* #swagger.tags = ['Usuários']
       #swagger.path = '/usuarios/{id}'
       #swagger.summary = 'Atualiza um usuário'
       #swagger.description = 'Atualização parcial: envie apenas os campos que deseja alterar.'
       #swagger.parameters['id'] = { in: 'path', required: true, description: 'Id do usuário', '@schema': { type: 'integer', minimum: 1, example: 1 } }
       #swagger.requestBody = { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/AtualizarUsuario' } } } }
       #swagger.responses[200] = { description: 'Usuário atualizado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Usuario' } } } }
       #swagger.responses[400] = { $ref: '#/components/responses/ErroValidacao' }
       #swagger.responses[404] = { $ref: '#/components/responses/NaoEncontrado' }
       #swagger.responses[409] = { $ref: '#/components/responses/Conflito' }
       #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' } */
    validate({ params: idParam, body: atualizarUsuarioSchema }),
    controller.atualizar,
  );

  router.delete(
    '/:id',
    /* #swagger.tags = ['Usuários']
       #swagger.path = '/usuarios/{id}'
       #swagger.summary = 'Remove um usuário'
       #swagger.description = 'Usuários com empréstimos (em aberto ou no histórico) não podem ser removidos.'
       #swagger.parameters['id'] = { in: 'path', required: true, description: 'Id do usuário', '@schema': { type: 'integer', minimum: 1, example: 1 } }
       #swagger.responses[204] = { description: 'Usuário removido (sem corpo)' }
       #swagger.responses[400] = { $ref: '#/components/responses/ErroValidacao' }
       #swagger.responses[404] = { $ref: '#/components/responses/NaoEncontrado' }
       #swagger.responses[409] = { $ref: '#/components/responses/Conflito' }
       #swagger.responses[500] = { $ref: '#/components/responses/ErroInterno' } */
    validate({ params: idParam }),
    controller.remover,
  );

  return router;
}

module.exports = criarUsuarioRoutes;
