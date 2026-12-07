const ListarEmprestimosUseCase = require('../../../../src/application/useCases/emprestimo/ListarEmprestimosUseCase');
const BuscarEmprestimoUseCase = require('../../../../src/application/useCases/emprestimo/BuscarEmprestimoUseCase');
const DevolverEmprestimoUseCase = require('../../../../src/application/useCases/emprestimo/DevolverEmprestimoUseCase');
const Emprestimo = require('../../../../src/domain/entities/Emprestimo');
const Livro = require('../../../../src/domain/entities/Livro');
const { NotFoundError, BusinessRuleError } = require('../../../../src/domain/errors');

const HOJE = new Date('2026-03-05T12:00:00Z');

const novoEmprestimo = (extra = {}) =>
  new Emprestimo({
    id: 7,
    livroId: 10,
    usuarioId: 20,
    dataEmprestimo: new Date('2026-03-01T12:00:00Z'),
    dataDevolucaoPrevista: new Date('2026-03-08T12:00:00Z'),
    ...extra,
  });

const novoLivro = () =>
  new Livro({ id: 10, titulo: 'Livro', autor: 'Autor', isbn: '1', quantidadeDisponivel: 0 });

describe('ListarEmprestimosUseCase', () => {
  it('repassa os filtros ao repositório', async () => {
    const emprestimoRepository = { findAll: jest.fn().mockResolvedValue([novoEmprestimo()]) };
    const lista = await new ListarEmprestimosUseCase({ emprestimoRepository }).execute({
      status: 'ATRASADO',
    });
    expect(lista).toHaveLength(1);
    expect(emprestimoRepository.findAll).toHaveBeenCalledWith({ status: 'ATRASADO' });
  });
});

describe('BuscarEmprestimoUseCase', () => {
  it('retorna o empréstimo encontrado', async () => {
    const emprestimoRepository = { findById: jest.fn().mockResolvedValue(novoEmprestimo()) };
    await expect(
      new BuscarEmprestimoUseCase({ emprestimoRepository }).execute(7),
    ).resolves.toMatchObject({ id: 7 });
  });

  it('lança NotFoundError quando não existe', async () => {
    const emprestimoRepository = { findById: jest.fn().mockResolvedValue(null) };
    await expect(new BuscarEmprestimoUseCase({ emprestimoRepository }).execute(9)).rejects.toThrow(
      NotFoundError,
    );
  });
});

describe('DevolverEmprestimoUseCase', () => {
  function cenario({ emprestimo = novoEmprestimo(), livro = novoLivro() } = {}) {
    const emprestimoRepository = {
      findById: jest.fn().mockResolvedValue(emprestimo),
      registrarDevolucao: jest.fn(async (e) => e),
    };
    const livroRepository = { findById: jest.fn().mockResolvedValue(livro) };
    const useCase = new DevolverEmprestimoUseCase({
      emprestimoRepository,
      livroRepository,
      obterDataAtual: () => HOJE,
    });
    return { useCase, emprestimoRepository, livro };
  }

  it('marca como devolvido e devolve o exemplar ao estoque', async () => {
    const { useCase, emprestimoRepository, livro } = cenario();

    const emprestimo = await useCase.execute(7);

    expect(emprestimo.foiDevolvido()).toBe(true);
    expect(emprestimo.dataDevolucao).toEqual(HOJE);
    expect(livro.quantidadeDisponivel).toBe(1);
    expect(emprestimoRepository.registrarDevolucao).toHaveBeenCalledWith(emprestimo, livro);
  });

  it('não permite devolver duas vezes', async () => {
    const { useCase, emprestimoRepository } = cenario({
      emprestimo: novoEmprestimo({ status: 'DEVOLVIDO' }),
    });
    await expect(useCase.execute(7)).rejects.toThrow(BusinessRuleError);
    expect(emprestimoRepository.registrarDevolucao).not.toHaveBeenCalled();
  });

  it('lança NotFoundError quando o empréstimo não existe', async () => {
    const { useCase } = cenario({ emprestimo: null });
    await expect(useCase.execute(9)).rejects.toThrow(NotFoundError);
  });

  it('lança NotFoundError quando o livro do empréstimo não existe', async () => {
    const { useCase } = cenario({ livro: null });
    await expect(useCase.execute(7)).rejects.toThrow(/Livro 10/);
  });

  it('usa a data atual real quando nenhum relógio é injetado', async () => {
    const useCase = new DevolverEmprestimoUseCase({
      emprestimoRepository: {
        findById: jest.fn().mockResolvedValue(novoEmprestimo()),
        registrarDevolucao: jest.fn(async (e) => e),
      },
      livroRepository: { findById: jest.fn().mockResolvedValue(novoLivro()) },
    });
    const emprestimo = await useCase.execute(7);
    expect(emprestimo.dataDevolucao).toBeInstanceOf(Date);
  });
});
