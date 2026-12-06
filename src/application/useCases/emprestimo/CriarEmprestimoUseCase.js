const { NotFoundError, BusinessRuleError } = require('../../../domain/errors');

/** Regra de negócio: quantidade máxima de empréstimos simultâneos por usuário. */
const LIMITE_EMPRESTIMOS_SIMULTANEOS = 3;

/**
 * Caso de uso: registrar o empréstimo de um livro para um usuário.
 * Funcionalidade desenvolvida com TDD — ver docs/TDD.md.
 *
 * SOLID:
 * - SRP: esta classe só orquestra a criação de um empréstimo.
 * - DIP: recebe repositórios e fábrica por injeção de dependência (construtor),
 *   sem conhecer Prisma ou Express. Nos testes eles são substituídos por mocks.
 *
 * Regras de negócio aplicadas:
 * 1. Usuário e livro precisam existir.
 * 2. Usuário com devolução atrasada não pode pegar novos livros.
 * 3. Usuário pode ter no máximo 3 empréstimos ativos.
 * 4. O livro precisa ter exemplar disponível (validado pela entidade Livro).
 * 5. O prazo depende do tipo de usuário (Factory Method + Strategy).
 */
class CriarEmprestimoUseCase {
  constructor({
    livroRepository,
    usuarioRepository,
    emprestimoRepository,
    emprestimoFactory,
    obterDataAtual = () => new Date(),
  }) {
    this.livroRepository = livroRepository;
    this.usuarioRepository = usuarioRepository;
    this.emprestimoRepository = emprestimoRepository;
    this.emprestimoFactory = emprestimoFactory;
    this.obterDataAtual = obterDataAtual;
  }

  async execute({ livroId, usuarioId }) {
    const hoje = this.obterDataAtual();

    const usuario = await this.buscarUsuario(usuarioId);
    const livro = await this.buscarLivro(livroId);
    await this.validarElegibilidade(usuario, hoje);

    livro.emprestar();
    const emprestimo = this.emprestimoFactory.criar({ usuario, livro, dataEmprestimo: hoje });

    return this.emprestimoRepository.registrarEmprestimo(emprestimo, livro);
  }

  async buscarUsuario(id) {
    const usuario = await this.usuarioRepository.findById(id);
    if (!usuario) throw new NotFoundError(`Usuário ${id} não encontrado`);
    return usuario;
  }

  async buscarLivro(id) {
    const livro = await this.livroRepository.findById(id);
    if (!livro) throw new NotFoundError(`Livro ${id} não encontrado`);
    return livro;
  }

  async validarElegibilidade(usuario, hoje) {
    const temAtraso = await this.emprestimoRepository.existeAtrasadoPorUsuario(usuario.id, hoje);
    if (temAtraso) {
      throw new BusinessRuleError(
        'Usuário possui devolução atrasada e não pode realizar novos empréstimos',
      );
    }

    const ativos = await this.emprestimoRepository.contarAtivosPorUsuario(usuario.id);
    if (ativos >= LIMITE_EMPRESTIMOS_SIMULTANEOS) {
      throw new BusinessRuleError(
        `Usuário já possui ${LIMITE_EMPRESTIMOS_SIMULTANEOS} empréstimos ativos (limite atingido)`,
      );
    }
  }
}

module.exports = CriarEmprestimoUseCase;
module.exports.LIMITE_EMPRESTIMOS_SIMULTANEOS = LIMITE_EMPRESTIMOS_SIMULTANEOS;
