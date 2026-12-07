const errorHandler = require('../../../src/interfaces/middlewares/errorHandler');
const notFound = require('../../../src/interfaces/middlewares/notFound');
const {
  ValidationError,
  NotFoundError,
  ConflictError,
  BusinessRuleError,
} = require('../../../src/domain/errors');

function respostaFake() {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
}

function tratar(erro) {
  const res = respostaFake();
  errorHandler(erro, {}, res, jest.fn());
  return { status: res.status.mock.calls[0][0], corpo: res.json.mock.calls[0][0] };
}

describe('middleware errorHandler', () => {
  it.each([
    [new ValidationError('inválido', [{ campo: 'x', mensagem: 'y' }]), 400, 'ValidationError'],
    [new NotFoundError('não achei'), 404, 'NotFoundError'],
    [new ConflictError('duplicado'), 409, 'ConflictError'],
    [new BusinessRuleError('limite'), 422, 'BusinessRuleError'],
  ])('converte %p em status %i', (erro, status, tipo) => {
    const resposta = tratar(erro);
    expect(resposta.status).toBe(status);
    expect(resposta.corpo.erro).toMatchObject({ tipo, mensagem: erro.message });
  });

  it('inclui os detalhes quando existem', () => {
    const { corpo } = tratar(new ValidationError('inválido', [{ campo: 'body.x' }]));
    expect(corpo.erro.detalhes).toEqual([{ campo: 'body.x' }]);
    expect(tratar(new NotFoundError('x')).corpo.erro).not.toHaveProperty('detalhes');
  });

  it('responde 400 para JSON malformado', () => {
    const erro = Object.assign(new SyntaxError('Unexpected token'), {
      type: 'entity.parse.failed',
    });
    expect(tratar(erro).status).toBe(400);
  });

  it.each([
    ['P2002', 409],
    ['P2003', 409],
    ['P2025', 404],
  ])('traduz erro do Prisma %s para %i', (code, status) => {
    const erro = Object.assign(new Error('prisma'), { code });
    expect(tratar(erro).status).toBe(status);
  });

  it('responde 500 sem expor detalhes internos', () => {
    const { status, corpo } = tratar(new Error('senha do banco: 123'));
    expect(status).toBe(500);
    expect(corpo.erro.tipo).toBe('InternalServerError');
    expect(corpo.erro.mensagem).not.toMatch(/senha/);
  });
});

describe('middleware notFound', () => {
  it('responde 404 com método e rota', () => {
    const res = respostaFake();
    notFound({ method: 'GET', originalUrl: '/xyz' }, res);
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json.mock.calls[0][0].erro.mensagem).toBe('Rota GET /xyz não encontrada');
  });
});
