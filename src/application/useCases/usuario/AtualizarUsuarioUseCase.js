const Usuario = require('../../../domain/entities/Usuario');
const { NotFoundError, ConflictError } = require('../../../domain/errors');
const { semIndefinidos } = require('../../../utils/objetos');

/**
 * Caso de uso: atualizar um usuário.
 * A entidade é recriada para revalidar os dados. Matrícula e e-mail novos não podem
 * pertencer a outro usuário.
 */
class AtualizarUsuarioUseCase {
  constructor({ usuarioRepository }) {
    this.usuarioRepository = usuarioRepository;
  }

  async execute(id, dados) {
    const atual = await this.usuarioRepository.findById(id);
    if (!atual) throw new NotFoundError(`Usuário ${id} não encontrado`);

    const atualizado = new Usuario({ ...atual, ...semIndefinidos(dados), id });

    if (atualizado.matricula !== atual.matricula) {
      const outro = await this.usuarioRepository.findByMatricula(atualizado.matricula);
      if (outro && outro.id !== id) {
        throw new ConflictError(`Já existe um usuário com a matrícula ${atualizado.matricula}`);
      }
    }
    if (atualizado.email !== atual.email) {
      const outro = await this.usuarioRepository.findByEmail(atualizado.email);
      if (outro && outro.id !== id) {
        throw new ConflictError(`Já existe um usuário com o e-mail ${atualizado.email}`);
      }
    }

    return this.usuarioRepository.update(atualizado);
  }
}

module.exports = AtualizarUsuarioUseCase;
