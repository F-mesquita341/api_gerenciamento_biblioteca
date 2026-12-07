const CriarLivroUseCase = require('../../../../src/application/useCases/livro/CriarLivroUseCase');
const ListarLivrosUseCase = require('../../../../src/application/useCases/livro/ListarLivrosUseCase');
const BuscarLivroUseCase = require('../../../../src/application/useCases/livro/BuscarLivroUseCase');
const AtualizarLivroUseCase = require('../../../../src/application/useCases/livro/AtualizarLivroUseCase');
const RemoverLivroUseCase = require('../../../../src/application/useCases/livro/RemoverLivroUseCase');
const Livro = require('../../../../src/domain/entities/Livro');
const { NotFoundError, ConflictError, ValidationError } = require('../../../../src/domain/errors');

const dados = {
  titulo: 'Dom Casmurro',
  autor: 'Machado de Assis',
  isbn: '9788535910663',
  categoria: 'Romance',
  quantidadeDisponivel: 2,
};

const livroExistente = () => new Livro({ id: 1, ...dados });

function mockLivroRepository(sobrescritas = {}) {
  return {
    findAll: jest.fn().mockResolvedValue([]),
    findById: jest.fn().mockResolvedValue(null),
    findByIsbn: jest.fn().mockResolvedValue(null),
    create: jest.fn(async (livro) => Object.assign(livro, { id: 1 })),
    update: jest.fn(async (livro) => livro),
    delete: jest.fn().mockResolvedValue(undefined),
    ...sobrescritas,
  };
}

describe('CriarLivroUseCase', () => {
  it('cria um livro quando o ISBN é inédito', async () => {
    const livroRepository = mockLivroRepository();
    const livro = await new CriarLivroUseCase({ livroRepository }).execute(dados);

    expect(livro).toBeInstanceOf(Livro);
    expect(livro.id).toBe(1);
    expect(livroRepository.create).toHaveBeenCalledWith(expect.any(Livro));
  });

  it('rejeita ISBN duplicado com ConflictError', async () => {
    const livroRepository = mockLivroRepository({
      findByIsbn: jest.fn().mockResolvedValue(livroExistente()),
    });

    await expect(new CriarLivroUseCase({ livroRepository }).execute(dados)).rejects.toThrow(
      ConflictError,
    );
    expect(livroRepository.create).not.toHaveBeenCalled();
  });

  it('rejeita dados inválidos antes de acessar o repositório', async () => {
    const livroRepository = mockLivroRepository();

    await expect(
      new CriarLivroUseCase({ livroRepository }).execute({ ...dados, titulo: '' }),
    ).rejects.toThrow(ValidationError);
    expect(livroRepository.findByIsbn).not.toHaveBeenCalled();
  });
});

describe('ListarLivrosUseCase', () => {
  it('repassa os filtros ao repositório', async () => {
    const livroRepository = mockLivroRepository({
      findAll: jest.fn().mockResolvedValue([livroExistente()]),
    });

    const livros = await new ListarLivrosUseCase({ livroRepository }).execute({ categoria: 'X' });

    expect(livros).toHaveLength(1);
    expect(livroRepository.findAll).toHaveBeenCalledWith({ categoria: 'X' });
  });
});

describe('BuscarLivroUseCase', () => {
  it('retorna o livro encontrado', async () => {
    const livroRepository = mockLivroRepository({
      findById: jest.fn().mockResolvedValue(livroExistente()),
    });
    await expect(new BuscarLivroUseCase({ livroRepository }).execute(1)).resolves.toMatchObject({
      id: 1,
    });
  });

  it('lança NotFoundError quando não existe', async () => {
    const livroRepository = mockLivroRepository();
    await expect(new BuscarLivroUseCase({ livroRepository }).execute(9)).rejects.toThrow(
      NotFoundError,
    );
  });
});

describe('AtualizarLivroUseCase', () => {
  it('atualiza apenas os campos informados', async () => {
    const livroRepository = mockLivroRepository({
      findById: jest.fn().mockResolvedValue(livroExistente()),
    });

    const livro = await new AtualizarLivroUseCase({ livroRepository }).execute(1, {
      titulo: 'Novo título',
      categoria: undefined,
    });

    expect(livro.titulo).toBe('Novo título');
    expect(livro.autor).toBe('Machado de Assis');
    expect(livro.categoria).toBe('Romance');
    expect(livroRepository.findByIsbn).not.toHaveBeenCalled();
  });

  it('permite trocar para um ISBN livre', async () => {
    const livroRepository = mockLivroRepository({
      findById: jest.fn().mockResolvedValue(livroExistente()),
    });

    const livro = await new AtualizarLivroUseCase({ livroRepository }).execute(1, {
      isbn: '000',
    });
    expect(livro.isbn).toBe('000');
  });

  it('rejeita ISBN que pertence a outro livro', async () => {
    const livroRepository = mockLivroRepository({
      findById: jest.fn().mockResolvedValue(livroExistente()),
      findByIsbn: jest.fn().mockResolvedValue(new Livro({ ...dados, id: 2, isbn: '000' })),
    });

    await expect(
      new AtualizarLivroUseCase({ livroRepository }).execute(1, { isbn: '000' }),
    ).rejects.toThrow(ConflictError);
    expect(livroRepository.update).not.toHaveBeenCalled();
  });

  it('lança NotFoundError quando o livro não existe', async () => {
    const livroRepository = mockLivroRepository();
    await expect(
      new AtualizarLivroUseCase({ livroRepository }).execute(9, { titulo: 'X' }),
    ).rejects.toThrow(NotFoundError);
  });
});

describe('RemoverLivroUseCase', () => {
  function cenario({ livro = livroExistente(), ativo = false, historico = false } = {}) {
    const livroRepository = mockLivroRepository({ findById: jest.fn().mockResolvedValue(livro) });
    const emprestimoRepository = {
      existeAtivoPorLivro: jest.fn().mockResolvedValue(ativo),
      existePorLivro: jest.fn().mockResolvedValue(historico),
    };
    const useCase = new RemoverLivroUseCase({ livroRepository, emprestimoRepository });
    return { useCase, livroRepository };
  }

  it('remove livro sem empréstimos', async () => {
    const { useCase, livroRepository } = cenario();
    await useCase.execute(1);
    expect(livroRepository.delete).toHaveBeenCalledWith(1);
  });

  it('bloqueia livro com empréstimo em aberto', async () => {
    const { useCase, livroRepository } = cenario({ ativo: true, historico: true });
    await expect(useCase.execute(1)).rejects.toThrow(/em aberto/);
    expect(livroRepository.delete).not.toHaveBeenCalled();
  });

  it('bloqueia livro com histórico de empréstimos', async () => {
    const { useCase } = cenario({ historico: true });
    await expect(useCase.execute(1)).rejects.toThrow(/histórico/);
  });

  it('lança NotFoundError quando o livro não existe', async () => {
    const { useCase } = cenario({ livro: null });
    await expect(useCase.execute(9)).rejects.toThrow(NotFoundError);
  });
});
