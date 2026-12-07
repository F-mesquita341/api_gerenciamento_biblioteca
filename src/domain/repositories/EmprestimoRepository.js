/**
 * Padrão: Repository (GRASP/DDD) — contrato (abstração) para Empréstimo.
 * Implementação concreta: infrastructure/repositories/PrismaEmprestimoRepository.js
 */
/* eslint-disable no-unused-vars */
class EmprestimoRepository {
  /** filtros: { status?: 'ATIVO'|'DEVOLVIDO'|'ATRASADO', usuarioId?, livroId? } */
  async findAll(filtros = {}) {
    throw new Error('Método não implementado');
  }

  async findById(id) {
    throw new Error('Método não implementado');
  }

  /** Quantidade de empréstimos não devolvidos (ativos ou atrasados) do usuário. */
  async contarAtivosPorUsuario(usuarioId) {
    throw new Error('Método não implementado');
  }

  /** Indica se o usuário possui algum empréstimo não devolvido com prazo vencido. */
  async existeAtrasadoPorUsuario(usuarioId, hoje) {
    throw new Error('Método não implementado');
  }

  /** Indica se o livro possui algum empréstimo não devolvido. */
  async existeAtivoPorLivro(livroId) {
    throw new Error('Método não implementado');
  }

  /** Indica se o livro possui qualquer empréstimo (em aberto ou devolvido). */
  async existePorLivro(livroId) {
    throw new Error('Método não implementado');
  }

  /** Indica se o usuário possui qualquer empréstimo (em aberto ou devolvido). */
  async existePorUsuario(usuarioId) {
    throw new Error('Método não implementado');
  }

  /**
   * Persiste um novo empréstimo e atualiza o estoque do livro na mesma transação.
   * @param {import('../entities/Emprestimo')} emprestimo
   * @param {import('../entities/Livro')} livro livro já com a quantidade atualizada
   */
  async registrarEmprestimo(emprestimo, livro) {
    throw new Error('Método não implementado');
  }

  /**
   * Persiste a devolução e atualiza o estoque do livro na mesma transação.
   */
  async registrarDevolucao(emprestimo, livro) {
    throw new Error('Método não implementado');
  }
}

module.exports = EmprestimoRepository;
