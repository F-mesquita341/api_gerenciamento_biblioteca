/**
 * GRASP Controller: recebe as requisições HTTP de livros e delega aos casos de uso.
 * Não contém regra de negócio — só traduz HTTP ⇄ caso de uso.
 * Os casos de uso são injetados pelo construtor (Dependency Inversion).
 * Métodos como arrow functions para manter o `this` ao serem passados ao router.
 */
class LivroController {
  constructor({ criarLivro, listarLivros, buscarLivro, atualizarLivro, removerLivro }) {
    this.criarLivro = criarLivro;
    this.listarLivros = listarLivros;
    this.buscarLivro = buscarLivro;
    this.atualizarLivro = atualizarLivro;
    this.removerLivro = removerLivro;
  }

  listar = async (req, res) => {
    res.status(200).json(await this.listarLivros.execute(req.validated.query));
  };

  buscar = async (req, res) => {
    res.status(200).json(await this.buscarLivro.execute(req.validated.params.id));
  };

  criar = async (req, res) => {
    const livro = await this.criarLivro.execute(req.validated.body);
    res.status(201).location(`/livros/${livro.id}`).json(livro);
  };

  atualizar = async (req, res) => {
    const { params, body } = req.validated;
    res.status(200).json(await this.atualizarLivro.execute(params.id, body));
  };

  remover = async (req, res) => {
    await this.removerLivro.execute(req.validated.params.id);
    res.status(204).end();
  };
}

module.exports = LivroController;
