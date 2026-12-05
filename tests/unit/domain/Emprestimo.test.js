const Emprestimo = require('../../../src/domain/entities/Emprestimo');
const { StatusEmprestimo } = require('../../../src/domain/entities/Emprestimo');
const { ValidationError, BusinessRuleError } = require('../../../src/domain/errors');

const base = {
  id: 1,
  livroId: 10,
  usuarioId: 20,
  dataEmprestimo: new Date('2026-03-01T10:00:00Z'),
  dataDevolucaoPrevista: new Date('2026-03-08T10:00:00Z'),
};

describe('Entidade Emprestimo', () => {
  it('nasce com status ATIVO dentro do prazo', () => {
    const emprestimo = new Emprestimo(base);
    expect(emprestimo.statusEm(new Date('2026-03-05'))).toBe(StatusEmprestimo.ATIVO);
    expect(emprestimo.estaAtrasado(new Date('2026-03-05'))).toBe(false);
  });

  it('fica ATRASADO quando a data prevista passa sem devolução', () => {
    const emprestimo = new Emprestimo(base);
    const hoje = new Date('2026-03-10');
    expect(emprestimo.estaAtrasado(hoje)).toBe(true);
    expect(emprestimo.statusEm(hoje)).toBe(StatusEmprestimo.ATRASADO);
  });

  it('registrarDevolucao() marca como DEVOLVIDO e grava a data', () => {
    const emprestimo = new Emprestimo(base);
    const hoje = new Date('2026-03-10');
    emprestimo.registrarDevolucao(hoje);
    expect(emprestimo.foiDevolvido()).toBe(true);
    expect(emprestimo.dataDevolucao).toEqual(hoje);
    expect(emprestimo.statusEm(new Date('2027-01-01'))).toBe(StatusEmprestimo.DEVOLVIDO);
    expect(emprestimo.estaAtrasado(new Date('2027-01-01'))).toBe(false);
  });

  it('não permite devolver duas vezes', () => {
    const emprestimo = new Emprestimo({ ...base, status: StatusEmprestimo.DEVOLVIDO });
    expect(() => emprestimo.registrarDevolucao()).toThrow(BusinessRuleError);
  });

  it('toJSON() expõe o status calculado', () => {
    const emprestimo = new Emprestimo({ ...base, status: StatusEmprestimo.DEVOLVIDO });
    expect(emprestimo.toJSON()).toMatchObject({ id: 1, status: StatusEmprestimo.DEVOLVIDO });
  });

  it.each([
    ['sem livro', { livroId: undefined }],
    ['sem usuário', { usuarioId: undefined }],
    ['sem data prevista', { dataDevolucaoPrevista: undefined }],
    ['data prevista anterior', { dataDevolucaoPrevista: new Date('2026-02-01') }],
  ])('rejeita empréstimo %s', (_caso, alteracao) => {
    expect(() => new Emprestimo({ ...base, ...alteracao })).toThrow(ValidationError);
  });
});
