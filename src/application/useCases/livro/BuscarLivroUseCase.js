const { NotFoundError } = require('../../../domain/errors');

/** Caso de uso: buscar um livro pelo id. */
class BuscarLivroUseCase {
  constructor({ livroRepository }) {
    this.livroRepository = livroRepository;
  }

  async execute(id) {
    const livro = await this.livroRepository.findById(id);
    if (!livro) throw new NotFoundError(`Livro ${id} não encontrado`);
    return livro;
  }
}

module.exports = BuscarLivroUseCase;
