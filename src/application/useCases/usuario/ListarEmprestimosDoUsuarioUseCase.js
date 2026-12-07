const { NotFoundError } = require('../../../domain/errors');

/** Caso de uso: listar os empréstimos de um usuário (filtro opcional por status). */
class ListarEmprestimosDoUsuarioUseCase {
  constructor({ usuarioRepository, emprestimoRepository }) {
    this.usuarioRepository = usuarioRepository;
    this.emprestimoRepository = emprestimoRepository;
  }

  async execute(usuarioId, { status } = {}) {
    const usuario = await this.usuarioRepository.findById(usuarioId);
    if (!usuario) throw new NotFoundError(`Usuário ${usuarioId} não encontrado`);

    return this.emprestimoRepository.findAll({ usuarioId, status });
  }
}

module.exports = ListarEmprestimosDoUsuarioUseCase;
