const { NotFoundError } = require('../../../domain/errors');

/** Caso de uso: buscar um usuário pelo id. */
class BuscarUsuarioUseCase {
  constructor({ usuarioRepository }) {
    this.usuarioRepository = usuarioRepository;
  }

  async execute(id) {
    const usuario = await this.usuarioRepository.findById(id);
    if (!usuario) throw new NotFoundError(`Usuário ${id} não encontrado`);
    return usuario;
  }
}

module.exports = BuscarUsuarioUseCase;
