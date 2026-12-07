const CriarUsuarioUseCase = require('../../../../src/application/useCases/usuario/CriarUsuarioUseCase');
const ListarUsuariosUseCase = require('../../../../src/application/useCases/usuario/ListarUsuariosUseCase');
const BuscarUsuarioUseCase = require('../../../../src/application/useCases/usuario/BuscarUsuarioUseCase');
const AtualizarUsuarioUseCase = require('../../../../src/application/useCases/usuario/AtualizarUsuarioUseCase');
const RemoverUsuarioUseCase = require('../../../../src/application/useCases/usuario/RemoverUsuarioUseCase');
const ListarEmprestimosDoUsuarioUseCase = require('../../../../src/application/useCases/usuario/ListarEmprestimosDoUsuarioUseCase');
const Usuario = require('../../../../src/domain/entities/Usuario');
const { NotFoundError, ConflictError } = require('../../../../src/domain/errors');

const dados = {
  nome: 'Ana Souza',
  matricula: '2024001',
  email: 'ana@escola.com',
  tipo: 'ALUNO',
};

const usuarioExistente = (extra = {}) => new Usuario({ id: 1, ...dados, ...extra });

function mockUsuarioRepository(sobrescritas = {}) {
  return {
    findAll: jest.fn().mockResolvedValue([]),
    findById: jest.fn().mockResolvedValue(null),
    findByMatricula: jest.fn().mockResolvedValue(null),
    findByEmail: jest.fn().mockResolvedValue(null),
    create: jest.fn(async (usuario) => Object.assign(usuario, { id: 1 })),
    update: jest.fn(async (usuario) => usuario),
    delete: jest.fn().mockResolvedValue(undefined),
    ...sobrescritas,
  };
}

describe('CriarUsuarioUseCase', () => {
  it('cria um usuário com matrícula e e-mail inéditos', async () => {
    const usuarioRepository = mockUsuarioRepository();
    const usuario = await new CriarUsuarioUseCase({ usuarioRepository }).execute(dados);

    expect(usuario).toBeInstanceOf(Usuario);
    expect(usuarioRepository.create).toHaveBeenCalledTimes(1);
  });

  it('rejeita matrícula duplicada', async () => {
    const usuarioRepository = mockUsuarioRepository({
      findByMatricula: jest.fn().mockResolvedValue(usuarioExistente()),
    });
    await expect(new CriarUsuarioUseCase({ usuarioRepository }).execute(dados)).rejects.toThrow(
      /matrícula/,
    );
    expect(usuarioRepository.create).not.toHaveBeenCalled();
  });

  it('rejeita e-mail duplicado', async () => {
    const usuarioRepository = mockUsuarioRepository({
      findByEmail: jest.fn().mockResolvedValue(usuarioExistente()),
    });
    await expect(new CriarUsuarioUseCase({ usuarioRepository }).execute(dados)).rejects.toThrow(
      /e-mail/,
    );
  });
});

describe('ListarUsuariosUseCase', () => {
  it('repassa os filtros ao repositório', async () => {
    const usuarioRepository = mockUsuarioRepository();
    await new ListarUsuariosUseCase({ usuarioRepository }).execute({ tipo: 'PROFESSOR' });
    expect(usuarioRepository.findAll).toHaveBeenCalledWith({ tipo: 'PROFESSOR' });
  });
});

describe('BuscarUsuarioUseCase', () => {
  it('retorna o usuário encontrado', async () => {
    const usuarioRepository = mockUsuarioRepository({
      findById: jest.fn().mockResolvedValue(usuarioExistente()),
    });
    await expect(new BuscarUsuarioUseCase({ usuarioRepository }).execute(1)).resolves.toMatchObject(
      { id: 1 },
    );
  });

  it('lança NotFoundError quando não existe', async () => {
    const usuarioRepository = mockUsuarioRepository();
    await expect(new BuscarUsuarioUseCase({ usuarioRepository }).execute(9)).rejects.toThrow(
      NotFoundError,
    );
  });
});

describe('AtualizarUsuarioUseCase', () => {
  it('atualiza os campos informados mantendo os demais', async () => {
    const usuarioRepository = mockUsuarioRepository({
      findById: jest.fn().mockResolvedValue(usuarioExistente()),
    });

    const usuario = await new AtualizarUsuarioUseCase({ usuarioRepository }).execute(1, {
      nome: 'Ana Lima',
      tipo: 'PROFESSOR',
    });

    expect(usuario).toMatchObject({ nome: 'Ana Lima', tipo: 'PROFESSOR', matricula: '2024001' });
    expect(usuarioRepository.findByMatricula).not.toHaveBeenCalled();
    expect(usuarioRepository.findByEmail).not.toHaveBeenCalled();
  });

  it('permite trocar matrícula e e-mail para valores livres', async () => {
    const usuarioRepository = mockUsuarioRepository({
      findById: jest.fn().mockResolvedValue(usuarioExistente()),
    });

    const usuario = await new AtualizarUsuarioUseCase({ usuarioRepository }).execute(1, {
      matricula: '999',
      email: 'novo@escola.com',
    });
    expect(usuario).toMatchObject({ matricula: '999', email: 'novo@escola.com' });
  });

  it('rejeita matrícula de outro usuário', async () => {
    const usuarioRepository = mockUsuarioRepository({
      findById: jest.fn().mockResolvedValue(usuarioExistente()),
      findByMatricula: jest.fn().mockResolvedValue(usuarioExistente({ id: 2 })),
    });
    await expect(
      new AtualizarUsuarioUseCase({ usuarioRepository }).execute(1, { matricula: '999' }),
    ).rejects.toThrow(ConflictError);
  });

  it('rejeita e-mail de outro usuário', async () => {
    const usuarioRepository = mockUsuarioRepository({
      findById: jest.fn().mockResolvedValue(usuarioExistente()),
      findByEmail: jest.fn().mockResolvedValue(usuarioExistente({ id: 2 })),
    });
    await expect(
      new AtualizarUsuarioUseCase({ usuarioRepository }).execute(1, { email: 'x@escola.com' }),
    ).rejects.toThrow(ConflictError);
  });

  it('lança NotFoundError quando o usuário não existe', async () => {
    const usuarioRepository = mockUsuarioRepository();
    await expect(
      new AtualizarUsuarioUseCase({ usuarioRepository }).execute(9, { nome: 'X' }),
    ).rejects.toThrow(NotFoundError);
  });
});

describe('RemoverUsuarioUseCase', () => {
  function cenario({ usuario = usuarioExistente(), ativos = 0, historico = false } = {}) {
    const usuarioRepository = mockUsuarioRepository({
      findById: jest.fn().mockResolvedValue(usuario),
    });
    const emprestimoRepository = {
      contarAtivosPorUsuario: jest.fn().mockResolvedValue(ativos),
      existePorUsuario: jest.fn().mockResolvedValue(historico),
    };
    return {
      useCase: new RemoverUsuarioUseCase({ usuarioRepository, emprestimoRepository }),
      usuarioRepository,
    };
  }

  it('remove usuário sem empréstimos', async () => {
    const { useCase, usuarioRepository } = cenario();
    await useCase.execute(1);
    expect(usuarioRepository.delete).toHaveBeenCalledWith(1);
  });

  it('bloqueia usuário com empréstimo em aberto', async () => {
    const { useCase, usuarioRepository } = cenario({ ativos: 1 });
    await expect(useCase.execute(1)).rejects.toThrow(/em aberto/);
    expect(usuarioRepository.delete).not.toHaveBeenCalled();
  });

  it('bloqueia usuário com histórico de empréstimos', async () => {
    const { useCase } = cenario({ historico: true });
    await expect(useCase.execute(1)).rejects.toThrow(/histórico/);
  });

  it('lança NotFoundError quando o usuário não existe', async () => {
    const { useCase } = cenario({ usuario: null });
    await expect(useCase.execute(9)).rejects.toThrow(NotFoundError);
  });
});

describe('ListarEmprestimosDoUsuarioUseCase', () => {
  it('lista os empréstimos do usuário com o filtro de status', async () => {
    const usuarioRepository = mockUsuarioRepository({
      findById: jest.fn().mockResolvedValue(usuarioExistente()),
    });
    const emprestimoRepository = { findAll: jest.fn().mockResolvedValue([]) };

    await new ListarEmprestimosDoUsuarioUseCase({
      usuarioRepository,
      emprestimoRepository,
    }).execute(1, { status: 'ATIVO' });

    expect(emprestimoRepository.findAll).toHaveBeenCalledWith({ usuarioId: 1, status: 'ATIVO' });
  });

  it('lança NotFoundError quando o usuário não existe', async () => {
    const useCase = new ListarEmprestimosDoUsuarioUseCase({
      usuarioRepository: mockUsuarioRepository(),
      emprestimoRepository: { findAll: jest.fn() },
    });
    await expect(useCase.execute(9)).rejects.toThrow(NotFoundError);
  });
});
