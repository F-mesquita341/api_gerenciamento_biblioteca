const { NotFoundError } = require('../../../domain/errors');

/** Caso de uso: buscar um empréstimo pelo id. */
class BuscarEmprestimoUseCase {
  constructor({ emprestimoRepository }) {
    this.emprestimoRepository = emprestimoRepository;
  }

  async execute(id) {
    const emprestimo = await this.emprestimoRepository.findById(id);
    if (!emprestimo) throw new NotFoundError(`Empréstimo ${id} não encontrado`);
    return emprestimo;
  }
}

module.exports = BuscarEmprestimoUseCase;
