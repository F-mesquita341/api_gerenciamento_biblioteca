const { NotFoundError, ConflictError } = require('../../../domain/errors');

/**
 * Caso de uso: remover um usuário.
 * Regras: usuário com empréstimo em aberto não pode ser removido; usuário com histórico
 * de empréstimos também não, para preservar o histórico da biblioteca.
 */
class RemoverUsuarioUseCase {
  constructor({ usuarioRepository, emprestimoRepository }) {
    this.usuarioRepository = usuarioRepository;
    this.emprestimoRepository = emprestimoRepository;
  }

  async execute(id) {
    const usuario = await this.usuarioRepository.findById(id);
    if (!usuario) throw new NotFoundError(`Usuário ${id} não encontrado`);

    if ((await this.emprestimoRepository.contarAtivosPorUsuario(id)) > 0) {
      throw new ConflictError('Usuário possui empréstimos em aberto e não pode ser removido');
    }
    if (await this.emprestimoRepository.existePorUsuario(id)) {
      throw new ConflictError('Usuário possui histórico de empréstimos e não pode ser removido');
    }

    await this.usuarioRepository.delete(id);
  }
}

module.exports = RemoverUsuarioUseCase;
