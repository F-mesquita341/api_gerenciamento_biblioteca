/**
 * Funcionalidade desenvolvida com TDD (ver docs/TDD.md).
 * Os repositórios são mocks (jest.fn), então o caso de uso é testado isolado do banco.
 */
const CriarEmprestimoUseCase = require('../../../../src/application/useCases/emprestimo/CriarEmprestimoUseCase');
const EmprestimoFactory = require('../../../../src/domain/factories/EmprestimoFactory');
const Livro = require('../../../../src/domain/entities/Livro');
const Usuario = require('../../../../src/domain/entities/Usuario');
const Emprestimo = require('../../../../src/domain/entities/Emprestimo');
const { NotFoundError, BusinessRuleError } = require('../../../../src/domain/errors');

const HOJE = new Date('2026-03-01T12:00:00Z');

function criarLivro(dados = {}) {
  return new Livro({
    id: 10,
    titulo: 'Dom Casmurro',
    autor: 'Machado de Assis',
    isbn: '9788535910663',
    categoria: 'Romance',
    quantidadeDisponivel: 2,
    ...dados,
  });
}

function criarUsuario(dados = {}) {
  return new Usuario({
    id: 20,
    nome: 'Ana Souza',
    matricula: '2024001',
    email: 'ana@escola.com',
    tipo: 'ALUNO',
    ...dados,
  });
}

function montarCenario({
  livro = criarLivro(),
  usuario = criarUsuario(),
  ativos = 0,
  atrasado = false,
} = {}) {
  const livroRepository = { findById: jest.fn().mockResolvedValue(livro) };
  const usuarioRepository = { findById: jest.fn().mockResolvedValue(usuario) };
  const emprestimoRepository = {
    contarAtivosPorUsuario: jest.fn().mockResolvedValue(ativos),
    existeAtrasadoPorUsuario: jest.fn().mockResolvedValue(atrasado),
    registrarEmprestimo: jest.fn(async (emprestimo) => {
      emprestimo.id = 99;
      return emprestimo;
    }),
  };

  const useCase = new CriarEmprestimoUseCase({
    livroRepository,
    usuarioRepository,
    emprestimoRepository,
    emprestimoFactory: new EmprestimoFactory(),
    obterDataAtual: () => HOJE,
  });

  return { useCase, livroRepository, usuarioRepository, emprestimoRepository, livro };
}

describe('CriarEmprestimoUseCase', () => {
  it('cria o empréstimo de um aluno com prazo de 7 dias', async () => {
    const { useCase, emprestimoRepository } = montarCenario();

    const emprestimo = await useCase.execute({ livroId: 10, usuarioId: 20 });

    expect(emprestimo).toBeInstanceOf(Emprestimo);
    expect(emprestimo.id).toBe(99);
    expect(emprestimo.livroId).toBe(10);
    expect(emprestimo.usuarioId).toBe(20);
    expect(emprestimo.dataEmprestimo).toEqual(HOJE);
    expect(emprestimo.dataDevolucaoPrevista).toEqual(new Date('2026-03-08T12:00:00Z'));
    expect(emprestimoRepository.registrarEmprestimo).toHaveBeenCalledTimes(1);
  });

  it('dá prazo de 14 dias para professores', async () => {
    const { useCase } = montarCenario({ usuario: criarUsuario({ tipo: 'PROFESSOR' }) });

    const emprestimo = await useCase.execute({ livroId: 10, usuarioId: 20 });

    expect(emprestimo.dataDevolucaoPrevista).toEqual(new Date('2026-03-15T12:00:00Z'));
  });

  it('decrementa os exemplares disponíveis do livro e persiste junto com o empréstimo', async () => {
    const { useCase, emprestimoRepository, livro } = montarCenario();

    await useCase.execute({ livroId: 10, usuarioId: 20 });

    expect(livro.quantidadeDisponivel).toBe(1);
    expect(emprestimoRepository.registrarEmprestimo).toHaveBeenCalledWith(
      expect.any(Emprestimo),
      livro,
    );
  });

  it('lança NotFoundError quando o usuário não existe', async () => {
    const { useCase, usuarioRepository, emprestimoRepository } = montarCenario();
    usuarioRepository.findById.mockResolvedValue(null);

    await expect(useCase.execute({ livroId: 10, usuarioId: 999 })).rejects.toThrow(NotFoundError);
    expect(emprestimoRepository.registrarEmprestimo).not.toHaveBeenCalled();
  });

  it('lança NotFoundError quando o livro não existe', async () => {
    const { useCase, livroRepository, emprestimoRepository } = montarCenario();
    livroRepository.findById.mockResolvedValue(null);

    await expect(useCase.execute({ livroId: 999, usuarioId: 20 })).rejects.toThrow(NotFoundError);
    expect(emprestimoRepository.registrarEmprestimo).not.toHaveBeenCalled();
  });

  it('bloqueia quem já tem 3 empréstimos ativos', async () => {
    const { useCase, emprestimoRepository } = montarCenario({ ativos: 3 });

    await expect(useCase.execute({ livroId: 10, usuarioId: 20 })).rejects.toThrow(
      BusinessRuleError,
    );
    expect(emprestimoRepository.registrarEmprestimo).not.toHaveBeenCalled();
  });

  it('permite o terceiro empréstimo (2 ativos)', async () => {
    const { useCase } = montarCenario({ ativos: 2 });

    await expect(useCase.execute({ livroId: 10, usuarioId: 20 })).resolves.toBeInstanceOf(
      Emprestimo,
    );
  });

  it('bloqueia usuário com devolução atrasada', async () => {
    const { useCase, emprestimoRepository } = montarCenario({ atrasado: true });

    await expect(useCase.execute({ livroId: 10, usuarioId: 20 })).rejects.toThrow(/atrasad/i);
    expect(emprestimoRepository.existeAtrasadoPorUsuario).toHaveBeenCalledWith(20, HOJE);
    expect(emprestimoRepository.registrarEmprestimo).not.toHaveBeenCalled();
  });

  it('bloqueia quando o livro não tem exemplares disponíveis', async () => {
    const livro = criarLivro({ quantidadeDisponivel: 0 });
    const { useCase, emprestimoRepository } = montarCenario({ livro });

    await expect(useCase.execute({ livroId: 10, usuarioId: 20 })).rejects.toThrow(
      BusinessRuleError,
    );
    expect(emprestimoRepository.registrarEmprestimo).not.toHaveBeenCalled();
  });
});
