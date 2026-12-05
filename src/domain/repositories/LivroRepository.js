/**
 * Padrão: Repository (GRASP/DDD) — contrato (abstração).
 *
 * Os casos de uso dependem desta abstração, nunca do Prisma diretamente
 * (Dependency Inversion Principle). A implementação concreta fica em
 * infrastructure/repositories/PrismaLivroRepository.js e, nos testes, é substituída
 * por mocks.
 */
/* eslint-disable no-unused-vars */
class LivroRepository {
  /** @returns {Promise<import('../entities/Livro')[]>} */
  async findAll(filtros = {}) {
    throw new Error('Método não implementado');
  }

  async findById(id) {
    throw new Error('Método não implementado');
  }

  async findByIsbn(isbn) {
    throw new Error('Método não implementado');
  }

  async create(livro) {
    throw new Error('Método não implementado');
  }

  async update(livro) {
    throw new Error('Método não implementado');
  }

  async delete(id) {
    throw new Error('Método não implementado');
  }
}

module.exports = LivroRepository;
