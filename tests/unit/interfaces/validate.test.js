const validate = require('../../../src/interfaces/middlewares/validate');
const { idParam } = require('../../../src/interfaces/validators/comuns');
const {
  criarLivroSchema,
  atualizarLivroSchema,
} = require('../../../src/interfaces/validators/livroSchemas');
const { criarUsuarioSchema } = require('../../../src/interfaces/validators/usuarioSchemas');
const { filtrosEmprestimoSchema } = require('../../../src/interfaces/validators/emprestimoSchemas');
const { ValidationError } = require('../../../src/domain/errors');

function executar(schemas, req) {
  const next = jest.fn();
  validate(schemas)(req, {}, next);
  return next;
}

describe('middleware validate', () => {
  it('converte e guarda os dados válidos em req.validated', () => {
    const req = {
      params: { id: '5' },
      body: { titulo: 'Livro', autor: 'Autor', isbn: '123' },
    };

    const next = executar({ params: idParam, body: criarLivroSchema }, req);

    expect(next).toHaveBeenCalledWith();
    expect(req.validated.params.id).toBe(5);
    expect(req.validated.body.quantidadeDisponivel).toBe(0);
  });

  it('encaminha ValidationError com os campos inválidos', () => {
    const req = { params: { id: 'abc' }, body: { titulo: '', isbn: '1' } };

    const next = executar({ params: idParam, body: criarLivroSchema }, req);
    const erro = next.mock.calls[0][0];

    expect(erro).toBeInstanceOf(ValidationError);
    const campos = erro.details.map((d) => d.campo);
    expect(campos).toEqual(expect.arrayContaining(['params.id', 'body.titulo', 'body.autor']));
    expect(erro.details.find((d) => d.campo === 'body.autor').mensagem).toBe('Campo obrigatório');
    expect(req.validated).toBeUndefined();
  });

  it('trata body ausente como objeto vazio', () => {
    const next = executar({ body: criarLivroSchema }, {});
    expect(next.mock.calls[0][0]).toBeInstanceOf(ValidationError);
  });

  it('exige ao menos um campo na atualização', () => {
    const next = executar({ body: atualizarLivroSchema }, { body: {} });
    expect(next.mock.calls[0][0].details[0].mensagem).toMatch(/ao menos um campo/);
  });

  it('mensagens em português para e-mail, enum e número negativo', () => {
    const next = executar(
      { body: criarUsuarioSchema },
      { body: { nome: 'A', matricula: '1', email: 'x', tipo: 'DIRETOR' } },
    );
    const mensagens = next.mock.calls[0][0].details.map((d) => d.mensagem);
    expect(mensagens).toEqual(
      expect.arrayContaining(['E-mail inválido', 'Valor inválido. Use: ALUNO, PROFESSOR']),
    );

    const next2 = executar(
      { body: criarLivroSchema },
      { body: { titulo: 'A', autor: 'B', isbn: '1', quantidadeDisponivel: -1 } },
    );
    expect(next2.mock.calls[0][0].details[0].mensagem).toBe('Deve ser maior ou igual a 0');
  });

  it('valida a query de empréstimos', () => {
    const req = { query: { status: 'ATRASADO', usuarioId: '3' } };
    const next = executar({ query: filtrosEmprestimoSchema }, req);
    expect(next).toHaveBeenCalledWith();
    expect(req.validated.query).toEqual({ status: 'ATRASADO', usuarioId: 3 });

    const next2 = executar({ query: filtrosEmprestimoSchema }, { query: { status: 'PERDIDO' } });
    expect(next2.mock.calls[0][0]).toBeInstanceOf(ValidationError);
  });
});
