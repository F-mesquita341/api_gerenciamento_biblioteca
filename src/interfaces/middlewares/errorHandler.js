const {
  DomainError,
  ValidationError,
  NotFoundError,
  ConflictError,
  BusinessRuleError,
} = require('../../domain/errors');

/** Cada tipo de erro de domínio corresponde a um status HTTP. */
const STATUS_POR_ERRO = new Map([
  [ValidationError, 400],
  [NotFoundError, 404],
  [ConflictError, 409],
  [BusinessRuleError, 422],
]);

/** Erros conhecidos do Prisma que podem escapar das validações (ex: corrida entre requisições). */
const ERROS_PRISMA = {
  P2002: { status: 409, tipo: 'ConflictError', mensagem: 'Já existe um registro com esses dados' },
  P2003: {
    status: 409,
    tipo: 'ConflictError',
    mensagem: 'Operação viola um relacionamento entre registros',
  },
  P2025: { status: 404, tipo: 'NotFoundError', mensagem: 'Registro não encontrado' },
};

function corpoDoErro(tipo, mensagem, detalhes) {
  return { erro: { tipo, mensagem, ...(detalhes ? { detalhes } : {}) } };
}

/**
 * Middleware central de tratamento de erros.
 * Os controllers e casos de uso apenas lançam erros; aqui eles viram respostas HTTP
 * padronizadas no formato { erro: { tipo, mensagem, detalhes? } }.
 * Obs: o Express só reconhece um middleware de erro se ele tiver 4 parâmetros,
 * por isso `_next` existe mesmo sem ser usado.
 */
function errorHandler(err, _req, res, _next) {
  if (err instanceof DomainError) {
    const status = [...STATUS_POR_ERRO].find(([Classe]) => err instanceof Classe)?.[1] ?? 400;
    return res.status(status).json(corpoDoErro(err.name, err.message, err.details));
  }

  // Corpo da requisição com JSON malformado (gerado pelo express.json()).
  if (err.type === 'entity.parse.failed') {
    return res
      .status(400)
      .json(corpoDoErro('ValidationError', 'JSON inválido no corpo da requisição'));
  }

  const erroPrisma = ERROS_PRISMA[err.code];
  if (erroPrisma) {
    return res.status(erroPrisma.status).json(corpoDoErro(erroPrisma.tipo, erroPrisma.mensagem));
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error(err);
  }
  return res
    .status(500)
    .json(
      corpoDoErro('InternalServerError', 'Erro interno do servidor. Tente novamente mais tarde.'),
    );
}

module.exports = errorHandler;
