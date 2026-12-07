/**
 * Funções auxiliares para montar cenários nos testes de integração da API.
 */
const request = require('supertest');
const Database = require('../../src/infrastructure/database/prismaClient');
const { adicionarDias } = require('../../src/utils/datas');

let sequencia = 0;
const proximo = () => {
  sequencia += 1;
  return sequencia;
};

function dadosLivro(extra = {}) {
  const n = proximo();
  return {
    titulo: `Livro ${n}`,
    autor: `Autor ${n}`,
    isbn: `ISBN-${n}`,
    categoria: 'Romance',
    quantidadeDisponivel: 2,
    ...extra,
  };
}

function dadosUsuario(extra = {}) {
  const n = proximo();
  return {
    nome: `Usuário ${n}`,
    matricula: `MAT-${n}`,
    email: `usuario${n}@escola.com`,
    tipo: 'ALUNO',
    ...extra,
  };
}

async function criarLivro(app, extra) {
  const res = await request(app).post('/livros').send(dadosLivro(extra)).expect(201);
  return res.body;
}

async function criarUsuario(app, extra) {
  const res = await request(app).post('/usuarios').send(dadosUsuario(extra)).expect(201);
  return res.body;
}

async function criarEmprestimo(app, livroId, usuarioId) {
  const res = await request(app).post('/emprestimos').send({ livroId, usuarioId }).expect(201);
  return res.body;
}

/**
 * Pela API não é possível criar um empréstimo no passado, então o empréstimo
 * atrasado é inserido direto no banco (vencido há 3 dias) e o estoque é ajustado.
 */
async function criarEmprestimoAtrasado(livroId, usuarioId) {
  const prisma = Database.getInstance();
  const hoje = new Date();
  const registro = await prisma.emprestimo.create({
    data: {
      livroId,
      usuarioId,
      dataEmprestimo: adicionarDias(hoje, -10),
      dataDevolucaoPrevista: adicionarDias(hoje, -3),
    },
  });
  await prisma.livro.update({
    where: { id: livroId },
    data: { quantidadeDisponivel: { decrement: 1 } },
  });
  return registro;
}

module.exports = {
  dadosLivro,
  dadosUsuario,
  criarLivro,
  criarUsuario,
  criarEmprestimo,
  criarEmprestimoAtrasado,
};
