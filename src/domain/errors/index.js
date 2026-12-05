/**
 * Erros de domínio.
 * São independentes de HTTP: o middleware de erros (interfaces/middlewares/errorHandler)
 * é quem traduz cada tipo para o status code adequado.
 */
class DomainError extends Error {
  constructor(message, details) {
    super(message);
    this.name = this.constructor.name;
    this.details = details;
  }
}

/** Dados inválidos para criar/alterar uma entidade (HTTP 400). */
class ValidationError extends DomainError {}

/** Recurso não encontrado (HTTP 404). */
class NotFoundError extends DomainError {}

/** Conflito com o estado atual, ex: ISBN duplicado (HTTP 409). */
class ConflictError extends DomainError {}

/** Violação de regra de negócio, ex: limite de empréstimos (HTTP 422). */
class BusinessRuleError extends DomainError {}

module.exports = {
  DomainError,
  ValidationError,
  NotFoundError,
  ConflictError,
  BusinessRuleError,
};
