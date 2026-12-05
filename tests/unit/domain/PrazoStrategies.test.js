const PrazoDevolucaoStrategy = require('../../../src/domain/strategies/PrazoDevolucaoStrategy');
const PrazoAlunoStrategy = require('../../../src/domain/strategies/PrazoAlunoStrategy');
const PrazoProfessorStrategy = require('../../../src/domain/strategies/PrazoProfessorStrategy');

describe('Strategy de prazo de devolução', () => {
  const dataEmprestimo = new Date('2026-03-01T12:00:00Z');

  it('aluno tem 7 dias de prazo', () => {
    const data = new PrazoAlunoStrategy().calcularDataDevolucao(dataEmprestimo);
    expect(data).toEqual(new Date('2026-03-08T12:00:00Z'));
  });

  it('professor tem 14 dias de prazo', () => {
    const data = new PrazoProfessorStrategy().calcularDataDevolucao(dataEmprestimo);
    expect(data).toEqual(new Date('2026-03-15T12:00:00Z'));
  });

  it('não altera a data original', () => {
    new PrazoAlunoStrategy().calcularDataDevolucao(dataEmprestimo);
    expect(dataEmprestimo).toEqual(new Date('2026-03-01T12:00:00Z'));
  });

  it('a estratégia base exige que as subclasses definam os dias', () => {
    expect(() => new PrazoDevolucaoStrategy().calcularDataDevolucao(dataEmprestimo)).toThrow();
  });

  it('novas estratégias podem ser criadas sem alterar as existentes (OCP)', () => {
    class PrazoServidorStrategy extends PrazoDevolucaoStrategy {
      get dias() {
        return 10;
      }
    }
    const data = new PrazoServidorStrategy().calcularDataDevolucao(dataEmprestimo);
    expect(data).toEqual(new Date('2026-03-11T12:00:00Z'));
  });
});
