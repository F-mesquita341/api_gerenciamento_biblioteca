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
 */
function criarUsuarioRoutes(controller) {
  const router = Router();

  router.get('/', validate({ query: filtrosUsuarioSchema }), controller.listar);

  router.get('/:id', validate({ params: idParam }), controller.buscar);

  router.get(
    '/:id/emprestimos',
    validate({ params: idParam, query: filtrosEmprestimosDoUsuarioSchema }),
    controller.listarEmprestimos,
  );

  router.post('/', validate({ body: criarUsuarioSchema }), controller.criar);

  router.put(
    '/:id',
    validate({ params: idParam, body: atualizarUsuarioSchema }),
    controller.atualizar,
  );

  router.delete('/:id', validate({ params: idParam }), controller.remover);

  return router;
}

module.exports = criarUsuarioRoutes;
