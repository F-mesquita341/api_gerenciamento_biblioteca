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
 */
function criarLivroRoutes(controller) {
  const router = Router();

  router.get('/', validate({ query: filtrosLivroSchema }), controller.listar);

  router.get('/:id', validate({ params: idParam }), controller.buscar);

  router.post('/', validate({ body: criarLivroSchema }), controller.criar);

  router.put(
    '/:id',
    validate({ params: idParam, body: atualizarLivroSchema }),
    controller.atualizar,
  );

  router.delete('/:id', validate({ params: idParam }), controller.remover);

  return router;
}

module.exports = criarLivroRoutes;
