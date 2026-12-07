const EmprestimoRepository = require('../../domain/repositories/EmprestimoRepository');
const Emprestimo = require('../../domain/entities/Emprestimo');
const { StatusEmprestimo } = require('../../domain/entities/Emprestimo');
const Database = require('../database/prismaClient');

function paraEntidade(registro) {
  if (!registro) return null;
  return new Emprestimo({
    id: registro.id,
    livroId: registro.livroId,
    usuarioId: registro.usuarioId,
    dataEmprestimo: registro.dataEmprestimo,
    dataDevolucaoPrevista: registro.dataDevolucaoPrevista,
    dataDevolucao: registro.dataDevolucao,
    status: registro.status,
  });
}

/**
 * Traduz o status pedido na API para a consulta no banco.
 * No banco só existem ATIVO e DEVOLVIDO; ATRASADO = ATIVO com prazo vencido.
 */
function filtroDeStatus(status, hoje) {
  switch (status) {
    case StatusEmprestimo.DEVOLVIDO:
      return { status: StatusEmprestimo.DEVOLVIDO };
    case StatusEmprestimo.ATRASADO:
      return { status: StatusEmprestimo.ATIVO, dataDevolucaoPrevista: { lt: hoje } };
    case StatusEmprestimo.ATIVO:
      return { status: StatusEmprestimo.ATIVO, dataDevolucaoPrevista: { gte: hoje } };
    default:
      return {};
  }
}

/** Padrão: Repository (GRASP/DDD) — implementação concreta com Prisma. */
class PrismaEmprestimoRepository extends EmprestimoRepository {
  constructor(prisma = Database.getInstance()) {
    super();
    this.prisma = prisma;
  }

  async findAll({ status, usuarioId, livroId } = {}, hoje = new Date()) {
    const where = { ...filtroDeStatus(status, hoje) };
    if (usuarioId) where.usuarioId = usuarioId;
    if (livroId) where.livroId = livroId;

    const registros = await this.prisma.emprestimo.findMany({ where, orderBy: { id: 'asc' } });
    return registros.map(paraEntidade);
  }

  async findById(id) {
    return paraEntidade(await this.prisma.emprestimo.findUnique({ where: { id } }));
  }

  async contarAtivosPorUsuario(usuarioId) {
    return this.prisma.emprestimo.count({
      where: { usuarioId, status: StatusEmprestimo.ATIVO },
    });
  }

  async existeAtrasadoPorUsuario(usuarioId, hoje = new Date()) {
    const total = await this.prisma.emprestimo.count({
      where: { usuarioId, ...filtroDeStatus(StatusEmprestimo.ATRASADO, hoje) },
    });
    return total > 0;
  }

  async existeAtivoPorLivro(livroId) {
    const total = await this.prisma.emprestimo.count({
      where: { livroId, status: StatusEmprestimo.ATIVO },
    });
    return total > 0;
  }

  async existePorLivro(livroId) {
    return (await this.prisma.emprestimo.count({ where: { livroId } })) > 0;
  }

  async existePorUsuario(usuarioId) {
    return (await this.prisma.emprestimo.count({ where: { usuarioId } })) > 0;
  }

  /** Grava o empréstimo e o novo estoque do livro de forma atômica (transação). */
  async registrarEmprestimo(emprestimo, livro) {
    const [registro] = await this.prisma.$transaction([
      this.prisma.emprestimo.create({
        data: {
          livroId: emprestimo.livroId,
          usuarioId: emprestimo.usuarioId,
          dataEmprestimo: emprestimo.dataEmprestimo,
          dataDevolucaoPrevista: emprestimo.dataDevolucaoPrevista,
          status: StatusEmprestimo.ATIVO,
        },
      }),
      this.prisma.livro.update({
        where: { id: livro.id },
        data: { quantidadeDisponivel: livro.quantidadeDisponivel },
      }),
    ]);
    return paraEntidade(registro);
  }

  /** Grava a devolução e o novo estoque do livro de forma atômica (transação). */
  async registrarDevolucao(emprestimo, livro) {
    const [registro] = await this.prisma.$transaction([
      this.prisma.emprestimo.update({
        where: { id: emprestimo.id },
        data: { status: StatusEmprestimo.DEVOLVIDO, dataDevolucao: emprestimo.dataDevolucao },
      }),
      this.prisma.livro.update({
        where: { id: livro.id },
        data: { quantidadeDisponivel: livro.quantidadeDisponivel },
      }),
    ]);
    return paraEntidade(registro);
  }
}

module.exports = PrismaEmprestimoRepository;
