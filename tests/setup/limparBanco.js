const Database = require('../../src/infrastructure/database/prismaClient');

/** Apaga todos os registros do banco de testes (ordem respeita as chaves estrangeiras). */
async function limparBanco() {
  const prisma = Database.getInstance();
  await prisma.emprestimo.deleteMany();
  await prisma.livro.deleteMany();
  await prisma.usuario.deleteMany();
}

module.exports = limparBanco;
