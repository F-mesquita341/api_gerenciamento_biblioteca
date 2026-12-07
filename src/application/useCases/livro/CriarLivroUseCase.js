const Livro = require('../../../domain/entities/Livro');
const { ConflictError } = require('../../../domain/errors');

/** Caso de uso: cadastrar um livro. Regra: o ISBN não pode se repetir. */
class CriarLivroUseCase {
  constructor({ livroRepository }) {
    this.livroRepository = livroRepository;
  }

  async execute(dados) {
    const livro = new Livro(dados);

    if (await this.livroRepository.findByIsbn(livro.isbn)) {
      throw new ConflictError(`Já existe um livro com o ISBN ${livro.isbn}`);
    }

    return this.livroRepository.create(livro);
  }
}

module.exports = CriarLivroUseCase;
