const { Router } = require('express');
const validate = require('../middlewares/validate');
const { idParam } = require('../validators/comuns');
const {
  criarEmprestimoSchema,
  filtrosEmprestimoSchema,
} = require('../validators/emprestimoSchemas');

/**
 * Rotas de /emprestimos. Recebe o controller pronto (injeção de dependência).
 */
function criarEmprestimoRoutes(controller) {
  const router = Router();

  router.get('/', validate({ query: filtrosEmprestimoSchema }), controller.listar);

  router.get('/:id', validate({ params: idParam }), controller.buscar);

  router.post('/', validate({ body: criarEmprestimoSchema }), controller.criar);

  router.patch('/:id/devolucao', validate({ params: idParam }), controller.devolver);

  return router;
}

module.exports = criarEmprestimoRoutes;
