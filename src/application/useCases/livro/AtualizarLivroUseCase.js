const Livro = require('../../../domain/entities/Livro');
const { NotFoundError, ConflictError } = require('../../../domain/errors');
const { semIndefinidos } = require('../../../utils/objetos');

/**
 * Caso de uso: atualizar um livro.
 * Os campos informados substituem os atuais; a entidade é recriada para que todas as
 * validações de domínio sejam aplicadas de novo. O novo ISBN não pode pertencer a outro livro.
 */
class AtualizarLivroUseCase {
  constructor({ livroRepository }) {
    this.livroRepository = livroRepository;
  }

  async execute(id, dados) {
    const atual = await this.livroRepository.findById(id);
    if (!atual) throw new NotFoundError(`Livro ${id} não encontrado`);

    const atualizado = new Livro({ ...atual, ...semIndefinidos(dados), id });

    if (atualizado.isbn !== atual.isbn) {
      const outro = await this.livroRepository.findByIsbn(atualizado.isbn);
      if (outro && outro.id !== id) {
        throw new ConflictError(`Já existe um livro com o ISBN ${atualizado.isbn}`);
      }
    }

    return this.livroRepository.update(atualizado);
  }
}

module.exports = AtualizarLivroUseCase;
