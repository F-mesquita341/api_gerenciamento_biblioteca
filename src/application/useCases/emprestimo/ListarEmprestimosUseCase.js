/** Caso de uso: listar empréstimos (filtros opcionais: status, usuarioId, livroId). */
class ListarEmprestimosUseCase {
  constructor({ emprestimoRepository }) {
    this.emprestimoRepository = emprestimoRepository;
  }

  async execute(filtros = {}) {
    return this.emprestimoRepository.findAll(filtros);
  }
}

module.exports = ListarEmprestimosUseCase;
