const LivroRepository = require('../../domain/repositories/LivroRepository');
const Livro = require('../../domain/entities/Livro');
const Database = require('../database/prismaClient');

/** Converte o registro do banco na entidade de domínio. */
function paraEntidade(registro) {
  if (!registro) return null;
  return new Livro({
    id: registro.id,
    titulo: registro.titulo,
    autor: registro.autor,
    isbn: registro.isbn,
    categoria: registro.categoria,
    quantidadeDisponivel: registro.quantidadeDisponivel,
  });
}

/** Converte a entidade de domínio nos dados que o Prisma grava. */
function paraDados(livro) {
  return {
    titulo: livro.titulo,
    autor: livro.autor,
    isbn: livro.isbn,
    categoria: livro.categoria,
    quantidadeDisponivel: livro.quantidadeDisponivel,
  };
}

/**
 * Padrão: Repository (GRASP/DDD) — implementação concreta com Prisma.
 * Único ponto da aplicação que sabe como livros são salvos no banco.
 */
class PrismaLivroRepository extends LivroRepository {
  constructor(prisma = Database.getInstance()) {
    super();
    this.prisma = prisma;
  }

  async findAll({ categoria, autor, titulo } = {}) {
    const where = {};
    if (categoria) where.categoria = { contains: categoria };
    if (autor) where.autor = { contains: autor };
    if (titulo) where.titulo = { contains: titulo };

    const registros = await this.prisma.livro.findMany({ where, orderBy: { id: 'asc' } });
    return registros.map(paraEntidade);
  }

  async findById(id) {
    return paraEntidade(await this.prisma.livro.findUnique({ where: { id } }));
  }

  async findByIsbn(isbn) {
    return paraEntidade(await this.prisma.livro.findUnique({ where: { isbn } }));
  }

  async create(livro) {
    return paraEntidade(await this.prisma.livro.create({ data: paraDados(livro) }));
  }

  async update(livro) {
    return paraEntidade(
      await this.prisma.livro.update({ where: { id: livro.id }, data: paraDados(livro) }),
    );
  }

  async delete(id) {
    await this.prisma.livro.delete({ where: { id } });
  }
}

module.exports = PrismaLivroRepository;
