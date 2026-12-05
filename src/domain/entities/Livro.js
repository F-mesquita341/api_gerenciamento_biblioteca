const { ValidationError, BusinessRuleError } = require('../errors');

/**
 * Entidade de domínio Livro (DDD).
 * JavaScript puro: não conhece Express, Prisma nem banco de dados.
 * GRASP Information Expert: o próprio livro sabe controlar seus exemplares disponíveis.
 */
class Livro {
  constructor({ id, titulo, autor, isbn, categoria, quantidadeDisponivel = 0 }) {
    if (!titulo || !titulo.trim()) throw new ValidationError('Título é obrigatório');
    if (!autor || !autor.trim()) throw new ValidationError('Autor é obrigatório');
    if (!isbn || !isbn.trim()) throw new ValidationError('ISBN é obrigatório');
    if (!Number.isInteger(quantidadeDisponivel) || quantidadeDisponivel < 0) {
      throw new ValidationError('Quantidade disponível deve ser um inteiro maior ou igual a zero');
    }

    this.id = id;
    this.titulo = titulo.trim();
    this.autor = autor.trim();
    this.isbn = isbn.trim();
    this.categoria = categoria ? categoria.trim() : null;
    this.quantidadeDisponivel = quantidadeDisponivel;
  }

  temExemplarDisponivel() {
    return this.quantidadeDisponivel > 0;
  }

  /** Retira um exemplar do acervo disponível. */
  emprestar() {
    if (!this.temExemplarDisponivel()) {
      throw new BusinessRuleError(`Não há exemplares disponíveis do livro "${this.titulo}"`);
    }
    this.quantidadeDisponivel -= 1;
  }

  /** Devolve um exemplar ao acervo disponível. */
  devolver() {
    this.quantidadeDisponivel += 1;
  }
}

module.exports = Livro;
