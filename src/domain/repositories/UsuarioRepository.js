/**
 * Padrão: Repository (GRASP/DDD) — contrato (abstração) para Usuário.
 * Implementação concreta: infrastructure/repositories/PrismaUsuarioRepository.js
 */
/* eslint-disable no-unused-vars */
class UsuarioRepository {
  async findAll(filtros = {}) {
    throw new Error('Método não implementado');
  }

  async findById(id) {
    throw new Error('Método não implementado');
  }

  async findByMatricula(matricula) {
    throw new Error('Método não implementado');
  }

  async findByEmail(email) {
    throw new Error('Método não implementado');
  }

  async create(usuario) {
    throw new Error('Método não implementado');
  }

  async update(usuario) {
    throw new Error('Método não implementado');
  }

  async delete(id) {
    throw new Error('Método não implementado');
  }
}

module.exports = UsuarioRepository;
