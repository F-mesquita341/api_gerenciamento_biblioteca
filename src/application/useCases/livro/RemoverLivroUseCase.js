const { NotFoundError, ConflictError } = require('../../../domain/errors');

/**
 * Caso de uso: remover um livro.
 * Regras: livro com empréstimo em aberto não pode ser removido; livro com histórico de
 * empréstimos também não, para preservar o histórico da biblioteca.
 */
class RemoverLivroUseCase {
  constructor({ livroRepository, emprestimoRepository }) {
    this.livroRepository = livroRepository;
    this.emprestimoRepository = emprestimoRepository;
  }

  async execute(id) {
    const livro = await this.livroRepository.findById(id);
    if (!livro) throw new NotFoundError(`Livro ${id} não encontrado`);

    if (await this.emprestimoRepository.existeAtivoPorLivro(id)) {
      throw new ConflictError('Livro possui empréstimos em aberto e não pode ser removido');
    }
    if (await this.emprestimoRepository.existePorLivro(id)) {
      throw new ConflictError('Livro possui histórico de empréstimos e não pode ser removido');
    }

    await this.livroRepository.delete(id);
  }
}

module.exports = RemoverLivroUseCase;
