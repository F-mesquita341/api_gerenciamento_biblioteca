/**
 * Testes de integração dos repositórios Prisma contra um banco SQLite real (prisma/test.db).
 */
const Database = require('../../../src/infrastructure/database/prismaClient');
const PrismaLivroRepository = require('../../../src/infrastructure/repositories/PrismaLivroRepository');
const PrismaUsuarioRepository = require('../../../src/infrastructure/repositories/PrismaUsuarioRepository');
const PrismaEmprestimoRepository = require('../../../src/infrastructure/repositories/PrismaEmprestimoRepository');
const Livro = require('../../../src/domain/entities/Livro');
const Usuario = require('../../../src/domain/entities/Usuario');
const Emprestimo = require('../../../src/domain/entities/Emprestimo');
const { adicionarDias } = require('../../../src/utils/datas');
const limparBanco = require('../../setup/limparBanco');

const livroRepository = new PrismaLivroRepository();
const usuarioRepository = new PrismaUsuarioRepository();
const emprestimoRepository = new PrismaEmprestimoRepository();

function novoLivro(dados = {}) {
  return new Livro({
    titulo: 'Dom Casmurro',
    autor: 'Machado de Assis',
    isbn: '9788535910663',
    categoria: 'Romance',
    quantidadeDisponivel: 2,
    ...dados,
  });
}

function novoUsuario(dados = {}) {
  return new Usuario({
    nome: 'Ana Souza',
    matricula: '2024001',
    email: 'ana@escola.com',
    tipo: 'ALUNO',
    ...dados,
  });
}

beforeEach(limparBanco);
afterAll(() => Database.disconnect());

describe('Database (Singleton)', () => {
  it('sempre devolve a mesma instância', () => {
    expect(Database.getInstance()).toBe(Database.getInstance());
  });

  it('não pode ser instanciado com new', () => {
    expect(() => new Database()).toThrow();
  });
});

describe('PrismaLivroRepository', () => {
  it('cria, busca, filtra, atualiza e remove livros', async () => {
    const criado = await livroRepository.create(novoLivro());
    expect(criado).toBeInstanceOf(Livro);
    expect(criado.id).toEqual(expect.any(Number));

    await livroRepository.create(
      novoLivro({ titulo: 'Clean Code', autor: 'Robert Martin', isbn: '111', categoria: 'TI' }),
    );

    expect(await livroRepository.findById(criado.id)).toMatchObject({ titulo: 'Dom Casmurro' });
    expect(await livroRepository.findByIsbn('9788535910663')).toMatchObject({ id: criado.id });
    expect(await livroRepository.findAll()).toHaveLength(2);
    expect(await livroRepository.findAll({ categoria: 'TI' })).toHaveLength(1);
    expect(await livroRepository.findAll({ autor: 'Machado' })).toHaveLength(1);

    criado.titulo = 'Dom Casmurro (edição revisada)';
    const atualizado = await livroRepository.update(criado);
    expect(atualizado.titulo).toBe('Dom Casmurro (edição revisada)');

    await livroRepository.delete(criado.id);
    expect(await livroRepository.findById(criado.id)).toBeNull();
  });
});

describe('PrismaUsuarioRepository', () => {
  it('cria, busca, filtra, atualiza e remove usuários', async () => {
    const ana = await usuarioRepository.create(novoUsuario());
    await usuarioRepository.create(
      novoUsuario({ nome: 'Carla', matricula: 'P1', email: 'carla@escola.com', tipo: 'PROFESSOR' }),
    );

    expect(ana).toBeInstanceOf(Usuario);
    expect(await usuarioRepository.findByMatricula('2024001')).toMatchObject({ id: ana.id });
    expect(await usuarioRepository.findByEmail('ana@escola.com')).toMatchObject({ id: ana.id });
    expect(await usuarioRepository.findAll({ tipo: 'PROFESSOR' })).toHaveLength(1);
    expect(await usuarioRepository.findAll({ nome: 'Ana' })).toHaveLength(1);

    ana.nome = 'Ana Souza Lima';
    expect((await usuarioRepository.update(ana)).nome).toBe('Ana Souza Lima');

    await usuarioRepository.delete(ana.id);
    expect(await usuarioRepository.findById(ana.id)).toBeNull();
  });
});

describe('PrismaEmprestimoRepository', () => {
  const hoje = new Date('2026-03-10T12:00:00Z');
  let livro;
  let usuario;

  beforeEach(async () => {
    livro = await livroRepository.create(novoLivro());
    usuario = await usuarioRepository.create(novoUsuario());
  });

  function novoEmprestimo(dataEmprestimo, dias) {
    return new Emprestimo({
      livroId: livro.id,
      usuarioId: usuario.id,
      dataEmprestimo,
      dataDevolucaoPrevista: adicionarDias(dataEmprestimo, dias),
    });
  }

  it('registra empréstimo e atualiza o estoque na mesma transação', async () => {
    livro.emprestar();
    const emprestimo = await emprestimoRepository.registrarEmprestimo(
      novoEmprestimo(hoje, 7),
      livro,
    );

    expect(emprestimo.id).toEqual(expect.any(Number));
    expect((await livroRepository.findById(livro.id)).quantidadeDisponivel).toBe(1);
    expect(await emprestimoRepository.contarAtivosPorUsuario(usuario.id)).toBe(1);
    expect(await emprestimoRepository.existeAtivoPorLivro(livro.id)).toBe(true);
    expect(await emprestimoRepository.existeAtrasadoPorUsuario(usuario.id, hoje)).toBe(false);
  });

  it('identifica empréstimos atrasados e filtra por status', async () => {
    livro.emprestar();
    await emprestimoRepository.registrarEmprestimo(
      novoEmprestimo(adicionarDias(hoje, -10), 7),
      livro,
    );
    livro.emprestar();
    await emprestimoRepository.registrarEmprestimo(novoEmprestimo(hoje, 7), livro);

    expect(await emprestimoRepository.existeAtrasadoPorUsuario(usuario.id, hoje)).toBe(true);
    expect(await emprestimoRepository.findAll({ status: 'ATRASADO' }, hoje)).toHaveLength(1);
    expect(await emprestimoRepository.findAll({ status: 'ATIVO' }, hoje)).toHaveLength(1);
    expect(await emprestimoRepository.findAll({ usuarioId: usuario.id }, hoje)).toHaveLength(2);
    expect(await emprestimoRepository.findAll({ livroId: livro.id }, hoje)).toHaveLength(2);
  });

  it('registra devolução e devolve o exemplar ao estoque', async () => {
    livro.emprestar();
    const emprestimo = await emprestimoRepository.registrarEmprestimo(
      novoEmprestimo(hoje, 7),
      livro,
    );

    emprestimo.registrarDevolucao(adicionarDias(hoje, 2));
    livro.devolver();
    const devolvido = await emprestimoRepository.registrarDevolucao(emprestimo, livro);

    expect(devolvido.foiDevolvido()).toBe(true);
    expect((await emprestimoRepository.findById(emprestimo.id)).status).toBe('DEVOLVIDO');
    expect((await livroRepository.findById(livro.id)).quantidadeDisponivel).toBe(2);
    expect(await emprestimoRepository.contarAtivosPorUsuario(usuario.id)).toBe(0);
    expect(await emprestimoRepository.findAll({ status: 'DEVOLVIDO' })).toHaveLength(1);
    expect(await emprestimoRepository.existeAtivoPorLivro(livro.id)).toBe(false);
    expect(await emprestimoRepository.existePorLivro(livro.id)).toBe(true);
    expect(await emprestimoRepository.existePorUsuario(usuario.id)).toBe(true);
  });

  it('existePorLivro/existePorUsuario retornam false sem empréstimos', async () => {
    expect(await emprestimoRepository.existePorLivro(livro.id)).toBe(false);
    expect(await emprestimoRepository.existePorUsuario(usuario.id)).toBe(false);
  });

  it('o banco impede apagar livro que possui empréstimos (onDelete: Restrict)', async () => {
    livro.emprestar();
    await emprestimoRepository.registrarEmprestimo(novoEmprestimo(hoje, 7), livro);
    await expect(livroRepository.delete(livro.id)).rejects.toThrow();
  });
});
