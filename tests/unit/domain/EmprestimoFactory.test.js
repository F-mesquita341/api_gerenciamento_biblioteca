const EmprestimoFactory = require('../../../src/domain/factories/EmprestimoFactory');
const Emprestimo = require('../../../src/domain/entities/Emprestimo');
const { ValidationError } = require('../../../src/domain/errors');

describe('EmprestimoFactory (Factory Method)', () => {
  const livro = { id: 5 };
  const dataEmprestimo = new Date('2026-03-01T12:00:00Z');
  const factory = new EmprestimoFactory();

  it('cria empréstimo de aluno com prazo de 7 dias', () => {
    const emprestimo = factory.criar({
      usuario: { id: 1, tipo: 'ALUNO' },
      livro,
      dataEmprestimo,
    });
    expect(emprestimo).toBeInstanceOf(Emprestimo);
    expect(emprestimo.livroId).toBe(5);
    expect(emprestimo.usuarioId).toBe(1);
    expect(emprestimo.dataDevolucaoPrevista).toEqual(new Date('2026-03-08T12:00:00Z'));
  });

  it('cria empréstimo de professor com prazo de 14 dias', () => {
    const emprestimo = factory.criar({
      usuario: { id: 2, tipo: 'PROFESSOR' },
      livro,
      dataEmprestimo,
    });
    expect(emprestimo.dataDevolucaoPrevista).toEqual(new Date('2026-03-15T12:00:00Z'));
  });

  it('aceita estratégias injetadas (extensível sem modificação)', () => {
    const estrategiaFake = { calcularDataDevolucao: jest.fn(() => new Date('2026-04-01')) };
    const fabrica = new EmprestimoFactory({ VISITANTE: estrategiaFake });
    const emprestimo = fabrica.criar({
      usuario: { id: 3, tipo: 'VISITANTE' },
      livro,
      dataEmprestimo,
    });
    expect(estrategiaFake.calcularDataDevolucao).toHaveBeenCalledWith(dataEmprestimo);
    expect(emprestimo.dataDevolucaoPrevista).toEqual(new Date('2026-04-01'));
  });

  it('lança erro para tipo de usuário sem estratégia', () => {
    expect(() => factory.criar({ usuario: { id: 1, tipo: 'DESCONHECIDO' }, livro })).toThrow(
      ValidationError,
    );
  });
});
