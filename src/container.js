/**
 * Composition Root — GRASP Pure Fabrication.
 *
 * Único lugar da aplicação que conhece as implementações concretas e as conecta:
 * repositórios Prisma → casos de uso → controllers. Nenhuma outra classe faz `new`
 * das suas dependências; todas as recebem pelo construtor (Dependency Inversion).
 * Para trocar o banco, por exemplo, só este arquivo muda.
 */
const Database = require('./infrastructure/database/prismaClient');
const PrismaLivroRepository = require('./infrastructure/repositories/PrismaLivroRepository');
const PrismaUsuarioRepository = require('./infrastructure/repositories/PrismaUsuarioRepository');
const PrismaEmprestimoRepository = require('./infrastructure/repositories/PrismaEmprestimoRepository');
const EmprestimoFactory = require('./domain/factories/EmprestimoFactory');

const CriarLivroUseCase = require('./application/useCases/livro/CriarLivroUseCase');
const ListarLivrosUseCase = require('./application/useCases/livro/ListarLivrosUseCase');
const BuscarLivroUseCase = require('./application/useCases/livro/BuscarLivroUseCase');
const AtualizarLivroUseCase = require('./application/useCases/livro/AtualizarLivroUseCase');
const RemoverLivroUseCase = require('./application/useCases/livro/RemoverLivroUseCase');

const CriarUsuarioUseCase = require('./application/useCases/usuario/CriarUsuarioUseCase');
const ListarUsuariosUseCase = require('./application/useCases/usuario/ListarUsuariosUseCase');
const BuscarUsuarioUseCase = require('./application/useCases/usuario/BuscarUsuarioUseCase');
const AtualizarUsuarioUseCase = require('./application/useCases/usuario/AtualizarUsuarioUseCase');
const RemoverUsuarioUseCase = require('./application/useCases/usuario/RemoverUsuarioUseCase');
const ListarEmprestimosDoUsuarioUseCase = require('./application/useCases/usuario/ListarEmprestimosDoUsuarioUseCase');

const CriarEmprestimoUseCase = require('./application/useCases/emprestimo/CriarEmprestimoUseCase');
const ListarEmprestimosUseCase = require('./application/useCases/emprestimo/ListarEmprestimosUseCase');
const BuscarEmprestimoUseCase = require('./application/useCases/emprestimo/BuscarEmprestimoUseCase');
const DevolverEmprestimoUseCase = require('./application/useCases/emprestimo/DevolverEmprestimoUseCase');

const LivroController = require('./interfaces/controllers/LivroController');
const UsuarioController = require('./interfaces/controllers/UsuarioController');
const EmprestimoController = require('./interfaces/controllers/EmprestimoController');

function criarContainer({ prisma = Database.getInstance() } = {}) {
  const livroRepository = new PrismaLivroRepository(prisma);
  const usuarioRepository = new PrismaUsuarioRepository(prisma);
  const emprestimoRepository = new PrismaEmprestimoRepository(prisma);
  const emprestimoFactory = new EmprestimoFactory();

  const livroController = new LivroController({
    criarLivro: new CriarLivroUseCase({ livroRepository }),
    listarLivros: new ListarLivrosUseCase({ livroRepository }),
    buscarLivro: new BuscarLivroUseCase({ livroRepository }),
    atualizarLivro: new AtualizarLivroUseCase({ livroRepository }),
    removerLivro: new RemoverLivroUseCase({ livroRepository, emprestimoRepository }),
  });

  const usuarioController = new UsuarioController({
    criarUsuario: new CriarUsuarioUseCase({ usuarioRepository }),
    listarUsuarios: new ListarUsuariosUseCase({ usuarioRepository }),
    buscarUsuario: new BuscarUsuarioUseCase({ usuarioRepository }),
    atualizarUsuario: new AtualizarUsuarioUseCase({ usuarioRepository }),
    removerUsuario: new RemoverUsuarioUseCase({ usuarioRepository, emprestimoRepository }),
    listarEmprestimosDoUsuario: new ListarEmprestimosDoUsuarioUseCase({
      usuarioRepository,
      emprestimoRepository,
    }),
  });

  const emprestimoController = new EmprestimoController({
    criarEmprestimo: new CriarEmprestimoUseCase({
      livroRepository,
      usuarioRepository,
      emprestimoRepository,
      emprestimoFactory,
    }),
    listarEmprestimos: new ListarEmprestimosUseCase({ emprestimoRepository }),
    buscarEmprestimo: new BuscarEmprestimoUseCase({ emprestimoRepository }),
    devolverEmprestimo: new DevolverEmprestimoUseCase({ emprestimoRepository, livroRepository }),
  });

  return { livroController, usuarioController, emprestimoController };
}

module.exports = criarContainer;
