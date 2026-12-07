const { Router } = require('express');
const criarLivroRoutes = require('./livroRoutes');
const criarUsuarioRoutes = require('./usuarioRoutes');
const criarEmprestimoRoutes = require('./emprestimoRoutes');

/** Agrupa todas as rotas da API. */
function criarRotas({ livroController, usuarioController, emprestimoController }) {
  const router = Router();

  router.use('/livros', criarLivroRoutes(livroController));
  router.use('/usuarios', criarUsuarioRoutes(usuarioController));
  router.use('/emprestimos', criarEmprestimoRoutes(emprestimoController));

  return router;
}

module.exports = criarRotas;
