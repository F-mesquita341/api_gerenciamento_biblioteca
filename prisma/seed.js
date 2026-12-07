/**
 * Popula o banco com dados de exemplo para testar a API manualmente.
 * Uso: npm run db:seed   (apaga os dados existentes antes de inserir)
 */
require('dotenv').config({ quiet: true });
const Database = require('../src/infrastructure/database/prismaClient');
const { adicionarDias } = require('../src/utils/datas');

const prisma = Database.getInstance();

async function main() {
  await prisma.emprestimo.deleteMany();
  await prisma.livro.deleteMany();
  await prisma.usuario.deleteMany();

  const livros = await Promise.all(
    [
      {
        titulo: 'Dom Casmurro',
        autor: 'Machado de Assis',
        isbn: '9788535910663',
        categoria: 'Romance',
        quantidadeDisponivel: 3,
      },
      {
        titulo: 'O Cortiço',
        autor: 'Aluísio Azevedo',
        isbn: '9788508133037',
        categoria: 'Romance',
        quantidadeDisponivel: 2,
      },
      {
        titulo: 'Clean Code',
        autor: 'Robert C. Martin',
        isbn: '9780132350884',
        categoria: 'Tecnologia',
        quantidadeDisponivel: 1,
      },
      {
        titulo: 'Design Patterns',
        autor: 'Erich Gamma et al.',
        isbn: '9780201633610',
        categoria: 'Tecnologia',
        quantidadeDisponivel: 2,
      },
      {
        titulo: 'Vidas Secas',
        autor: 'Graciliano Ramos',
        isbn: '9788501061218',
        categoria: 'Romance',
        quantidadeDisponivel: 0,
      },
    ].map((data) => prisma.livro.create({ data })),
  );

  const [ana, bruno, carla] = await Promise.all(
    [
      { nome: 'Ana Souza', matricula: '2024001', email: 'ana@escola.com', tipo: 'ALUNO' },
      { nome: 'Bruno Lima', matricula: '2024002', email: 'bruno@escola.com', tipo: 'ALUNO' },
      { nome: 'Carla Mendes', matricula: 'P1001', email: 'carla@escola.com', tipo: 'PROFESSOR' },
    ].map((data) => prisma.usuario.create({ data })),
  );

  const hoje = new Date();

  // Empréstimo ativo e dentro do prazo (Ana).
  await prisma.emprestimo.create({
    data: {
      livroId: livros[0].id,
      usuarioId: ana.id,
      dataEmprestimo: hoje,
      dataDevolucaoPrevista: adicionarDias(hoje, 7),
    },
  });
  await prisma.livro.update({
    where: { id: livros[0].id },
    data: { quantidadeDisponivel: { decrement: 1 } },
  });

  // Empréstimo atrasado (Bruno) — ele fica bloqueado para novos empréstimos.
  await prisma.emprestimo.create({
    data: {
      livroId: livros[1].id,
      usuarioId: bruno.id,
      dataEmprestimo: adicionarDias(hoje, -10),
      dataDevolucaoPrevista: adicionarDias(hoje, -3),
    },
  });
  await prisma.livro.update({
    where: { id: livros[1].id },
    data: { quantidadeDisponivel: { decrement: 1 } },
  });

  // Empréstimo já devolvido (Carla).
  await prisma.emprestimo.create({
    data: {
      livroId: livros[2].id,
      usuarioId: carla.id,
      dataEmprestimo: adicionarDias(hoje, -20),
      dataDevolucaoPrevista: adicionarDias(hoje, -6),
      dataDevolucao: adicionarDias(hoje, -8),
      status: 'DEVOLVIDO',
    },
  });

  console.log(`Seed concluído: ${livros.length} livros, 3 usuários, 3 empréstimos.`);
}

main()
  .catch((erro) => {
    console.error(erro);
    process.exitCode = 1;
  })
  .finally(() => Database.disconnect());
