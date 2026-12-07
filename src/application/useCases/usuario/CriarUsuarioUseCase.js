const Usuario = require('../../../domain/entities/Usuario');
const { ConflictError } = require('../../../domain/errors');

/** Caso de uso: cadastrar um usuário. Regras: matrícula e e-mail não podem se repetir. */
class CriarUsuarioUseCase {
  constructor({ usuarioRepository }) {
    this.usuarioRepository = usuarioRepository;
  }

  async execute(dados) {
    const usuario = new Usuario(dados);

    if (await this.usuarioRepository.findByMatricula(usuario.matricula)) {
      throw new ConflictError(`Já existe um usuário com a matrícula ${usuario.matricula}`);
    }
    if (await this.usuarioRepository.findByEmail(usuario.email)) {
      throw new ConflictError(`Já existe um usuário com o e-mail ${usuario.email}`);
    }

    return this.usuarioRepository.create(usuario);
  }
}

module.exports = CriarUsuarioUseCase;
