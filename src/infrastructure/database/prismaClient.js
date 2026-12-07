const { PrismaClient } = require('@prisma/client');

/**
 * Padrão: Singleton (GoF).
 *
 * Problema: cada `new PrismaClient()` abre seu próprio pool de conexões. Se cada
 * repositório criasse o seu, a aplicação desperdiçaria conexões e poderia esgotar
 * o limite do banco.
 * Solução: a classe guarda uma única instância e sempre a devolve em `getInstance()`.
 * Todos os repositórios compartilham a mesma conexão.
 */
class Database {
  /** @type {PrismaClient | null} */
  static #instance = null;

  constructor() {
    throw new Error('Use Database.getInstance() em vez de new Database()');
  }

  /** @returns {PrismaClient} */
  static getInstance() {
    if (!Database.#instance) {
      Database.#instance = new PrismaClient();
    }
    return Database.#instance;
  }

  /** Encerra a conexão (usado ao desligar o servidor e ao fim dos testes). */
  static async disconnect() {
    if (Database.#instance) {
      await Database.#instance.$disconnect();
      Database.#instance = null;
    }
  }
}

module.exports = Database;
