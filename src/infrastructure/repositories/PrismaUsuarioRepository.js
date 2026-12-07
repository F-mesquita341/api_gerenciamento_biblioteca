const UsuarioRepository = require('../../domain/repositories/UsuarioRepository');
const Usuario = require('../../domain/entities/Usuario');
const Database = require('../database/prismaClient');

function paraEntidade(registro) {
  if (!registro) return null;
  return new Usuario({
    id: registro.id,
    nome: registro.nome,
    matricula: registro.matricula,
    email: registro.email,
    tipo: registro.tipo,
  });
}

function paraDados(usuario) {
  return {
    nome: usuario.nome,
    matricula: usuario.matricula,
    email: usuario.email,
    tipo: usuario.tipo,
  };
}

/** Padrão: Repository (GRASP/DDD) — implementação concreta com Prisma. */
class PrismaUsuarioRepository extends UsuarioRepository {
  constructor(prisma = Database.getInstance()) {
    super();
    this.prisma = prisma;
  }

  async findAll({ tipo, nome } = {}) {
    const where = {};
    if (tipo) where.tipo = tipo;
    if (nome) where.nome = { contains: nome };

    const registros = await this.prisma.usuario.findMany({ where, orderBy: { id: 'asc' } });
    return registros.map(paraEntidade);
  }

  async findById(id) {
    return paraEntidade(await this.prisma.usuario.findUnique({ where: { id } }));
  }

  async findByMatricula(matricula) {
    return paraEntidade(await this.prisma.usuario.findUnique({ where: { matricula } }));
  }

  async findByEmail(email) {
    return paraEntidade(await this.prisma.usuario.findUnique({ where: { email } }));
  }

  async create(usuario) {
    return paraEntidade(await this.prisma.usuario.create({ data: paraDados(usuario) }));
  }

  async update(usuario) {
    return paraEntidade(
      await this.prisma.usuario.update({ where: { id: usuario.id }, data: paraDados(usuario) }),
    );
  }

  async delete(id) {
    await this.prisma.usuario.delete({ where: { id } });
  }
}

module.exports = PrismaUsuarioRepository;
