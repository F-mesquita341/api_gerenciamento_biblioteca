/** Caso de uso: listar livros, com filtros opcionais (categoria, autor, titulo). */
class ListarLivrosUseCase {
  constructor({ livroRepository }) {
    this.livroRepository = livroRepository;
  }

  async execute(filtros = {}) {
    return this.livroRepository.findAll(filtros);
  }
}

module.exports = ListarLivrosUseCase;
