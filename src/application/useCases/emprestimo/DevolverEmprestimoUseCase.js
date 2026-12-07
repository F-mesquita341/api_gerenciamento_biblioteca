const { NotFoundError } = require('../../../domain/errors');

/**
 * Caso de uso: registrar a devolução de um empréstimo.
 * Regras:
 * - um empréstimo não pode ser devolvido duas vezes (validado pela entidade Emprestimo);
 * - ao devolver, o livro volta a ter um exemplar disponível (entidade Livro).
 * O repositório grava as duas alterações na mesma transação.
 */
class DevolverEmprestimoUseCase {
  constructor({ emprestimoRepository, livroRepository, obterDataAtual = () => new Date() }) {
    this.emprestimoRepository = emprestimoRepository;
    this.livroRepository = livroRepository;
    this.obterDataAtual = obterDataAtual;
  }

  async execute(id) {
    const emprestimo = await this.emprestimoRepository.findById(id);
    if (!emprestimo) throw new NotFoundError(`Empréstimo ${id} não encontrado`);

    const livro = await this.livroRepository.findById(emprestimo.livroId);
    if (!livro) throw new NotFoundError(`Livro ${emprestimo.livroId} não encontrado`);

    emprestimo.registrarDevolucao(this.obterDataAtual());
    livro.devolver();

    return this.emprestimoRepository.registrarDevolucao(emprestimo, livro);
  }
}

module.exports = DevolverEmprestimoUseCase;
