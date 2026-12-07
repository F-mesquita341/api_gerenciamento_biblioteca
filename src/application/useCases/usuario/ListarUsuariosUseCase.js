/** Caso de uso: listar usuários, com filtros opcionais (tipo, nome). */
class ListarUsuariosUseCase {
  constructor({ usuarioRepository }) {
    this.usuarioRepository = usuarioRepository;
  }

  async execute(filtros = {}) {
    return this.usuarioRepository.findAll(filtros);
  }
}

module.exports = ListarUsuariosUseCase;
