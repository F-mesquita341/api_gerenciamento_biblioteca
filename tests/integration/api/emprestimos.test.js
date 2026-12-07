const request = require('supertest');
const criarApp = require('../../../src/app');
const Database = require('../../../src/infrastructure/database/prismaClient');
const limparBanco = require('../../setup/limparBanco');
const {
  criarLivro,
  criarUsuario,
  criarEmprestimo,
  criarEmprestimoAtrasado,
} = require('../../helpers/fabricas');

const app = criarApp();
const DIA_MS = 24 * 60 * 60 * 1000;

const diasDePrazo = (emprestimo) =>
  Math.round(
    (new Date(emprestimo.dataDevolucaoPrevista) - new Date(emprestimo.dataEmprestimo)) / DIA_MS,
  );

const estoque = async (livroId) =>
  (await request(app).get(`/livros/${livroId}`)).body.quantidadeDisponivel;

beforeEach(limparBanco);
afterAll(() => Database.disconnect());

describe('POST /emprestimos — regras de negócio', () => {
  it('201: aluno recebe 7 dias de prazo e o estoque diminui', async () => {
    const livro = await criarLivro(app, { quantidadeDisponivel: 2 });
    const aluno = await criarUsuario(app, { tipo: 'ALUNO' });

    const res = await request(app)
      .post('/emprestimos')
      .send({ livroId: livro.id, usuarioId: aluno.id })
      .expect(201);

    expect(res.body).toMatchObject({
      id: expect.any(Number),
      livroId: livro.id,
      usuarioId: aluno.id,
      dataDevolucao: null,
      status: 'ATIVO',
    });
    expect(res.headers.location).toBe(`/emprestimos/${res.body.id}`);
    expect(diasDePrazo(res.body)).toBe(7);
    expect(await estoque(livro.id)).toBe(1);
  });

  it('201: professor recebe 14 dias de prazo', async () => {
    const livro = await criarLivro(app);
    const professor = await criarUsuario(app, { tipo: 'PROFESSOR' });

    const emprestimo = await criarEmprestimo(app, livro.id, professor.id);

    expect(diasDePrazo(emprestimo)).toBe(14);
  });

  it('422: no máximo 3 empréstimos simultâneos', async () => {
    const livro = await criarLivro(app, { quantidadeDisponivel: 10 });
    const aluno = await criarUsuario(app);
    for (let i = 0; i < 3; i += 1) {
      await criarEmprestimo(app, livro.id, aluno.id);
    }

    const res = await request(app)
      .post('/emprestimos')
      .send({ livroId: livro.id, usuarioId: aluno.id })
      .expect(422);

    expect(res.body.erro).toMatchObject({ tipo: 'BusinessRuleError' });
    expect(res.body.erro.mensagem).toMatch(/3 empréstimos ativos/);
    expect(await estoque(livro.id)).toBe(7);
  });

  it('422: usuário com devolução atrasada é bloqueado', async () => {
    const livro = await criarLivro(app, { quantidadeDisponivel: 5 });
    const aluno = await criarUsuario(app);
    await criarEmprestimoAtrasado(livro.id, aluno.id);

    const res = await request(app)
      .post('/emprestimos')
      .send({ livroId: livro.id, usuarioId: aluno.id })
      .expect(422);

    expect(res.body.erro.mensagem).toMatch(/atrasada/);
  });

  it('422: livro sem exemplares disponíveis', async () => {
    const livro = await criarLivro(app, { quantidadeDisponivel: 0 });
    const aluno = await criarUsuario(app);

    const res = await request(app)
      .post('/emprestimos')
      .send({ livroId: livro.id, usuarioId: aluno.id })
      .expect(422);

    expect(res.body.erro.mensagem).toMatch(/Não há exemplares disponíveis/);
  });

  it('404: livro ou usuário inexistente', async () => {
    const livro = await criarLivro(app);
    const aluno = await criarUsuario(app);

    await request(app)
      .post('/emprestimos')
      .send({ livroId: 999999, usuarioId: aluno.id })
      .expect(404);
    await request(app)
      .post('/emprestimos')
      .send({ livroId: livro.id, usuarioId: 999999 })
      .expect(404);
  });

  it('400: body sem os ids', async () => {
    const res = await request(app).post('/emprestimos').send({}).expect(400);
    expect(res.body.erro.detalhes.map((d) => d.campo)).toEqual(['body.livroId', 'body.usuarioId']);
  });
});

describe('PATCH /emprestimos/:id/devolucao', () => {
  it('200: registra a devolução e devolve o exemplar ao estoque', async () => {
    const livro = await criarLivro(app, { quantidadeDisponivel: 1 });
    const aluno = await criarUsuario(app);
    const emprestimo = await criarEmprestimo(app, livro.id, aluno.id);
    expect(await estoque(livro.id)).toBe(0);

    const res = await request(app).patch(`/emprestimos/${emprestimo.id}/devolucao`).expect(200);

    expect(res.body.status).toBe('DEVOLVIDO');
    expect(res.body.dataDevolucao).not.toBeNull();
    expect(await estoque(livro.id)).toBe(1);
  });

  it('422: empréstimo já devolvido', async () => {
    const livro = await criarLivro(app);
    const aluno = await criarUsuario(app);
    const emprestimo = await criarEmprestimo(app, livro.id, aluno.id);
    await request(app).patch(`/emprestimos/${emprestimo.id}/devolucao`).expect(200);

    const res = await request(app).patch(`/emprestimos/${emprestimo.id}/devolucao`).expect(422);

    expect(res.body.erro.mensagem).toBe('Este empréstimo já foi devolvido');
    expect(await estoque(livro.id)).toBe(2);
  });

  it('404: empréstimo inexistente', async () => {
    await request(app).patch('/emprestimos/999999/devolucao').expect(404);
  });
});

describe('GET /emprestimos', () => {
  it('200: filtra por status ATIVO, ATRASADO e DEVOLVIDO', async () => {
    const livro = await criarLivro(app, { quantidadeDisponivel: 5 });
    const ana = await criarUsuario(app);
    const bruno = await criarUsuario(app);
    const ativo = await criarEmprestimo(app, livro.id, ana.id);
    const devolvido = await criarEmprestimo(app, livro.id, ana.id);
    await request(app).patch(`/emprestimos/${devolvido.id}/devolucao`).expect(200);
    const atrasado = await criarEmprestimoAtrasado(livro.id, bruno.id);

    const ids = async (query) =>
      (await request(app).get(`/emprestimos${query}`).expect(200)).body.map((e) => e.id);

    expect(await ids('')).toHaveLength(3);
    expect(await ids('?status=ATIVO')).toEqual([ativo.id]);
    expect(await ids('?status=DEVOLVIDO')).toEqual([devolvido.id]);
    expect(await ids('?status=ATRASADO')).toEqual([atrasado.id]);
    expect(await ids(`?usuarioId=${bruno.id}`)).toEqual([atrasado.id]);
    expect(await ids(`?livroId=${livro.id}`)).toHaveLength(3);
  });

  it('o status ATRASADO aparece também no GET por id', async () => {
    const livro = await criarLivro(app);
    const aluno = await criarUsuario(app);
    const atrasado = await criarEmprestimoAtrasado(livro.id, aluno.id);

    const res = await request(app).get(`/emprestimos/${atrasado.id}`).expect(200);
    expect(res.body.status).toBe('ATRASADO');
  });

  it('400: status inválido', async () => {
    const res = await request(app).get('/emprestimos?status=PERDIDO').expect(400);
    expect(res.body.erro.detalhes[0].mensagem).toBe(
      'Valor inválido. Use: ATIVO, DEVOLVIDO, ATRASADO',
    );
  });

  it('404: empréstimo inexistente no GET por id', async () => {
    await request(app).get('/emprestimos/999999').expect(404);
  });
});

describe('Cenário completo pela API', () => {
  it('cadastro → empréstimo → devolução → histórico', async () => {
    // 1. Cadastros
    const livro = await criarLivro(app, { titulo: 'O Cortiço', quantidadeDisponivel: 1 });
    const aluna = await criarUsuario(app, { nome: 'Ana' });
    const professor = await criarUsuario(app, { nome: 'Carla', tipo: 'PROFESSOR' });

    // 2. Ana pega o único exemplar
    const emprestimo = await criarEmprestimo(app, livro.id, aluna.id);
    expect(await estoque(livro.id)).toBe(0);

    // 3. Carla tenta pegar o mesmo livro: sem exemplares
    await request(app)
      .post('/emprestimos')
      .send({ livroId: livro.id, usuarioId: professor.id })
      .expect(422);

    // 4. Ana devolve; agora Carla consegue, com prazo de professor
    await request(app).patch(`/emprestimos/${emprestimo.id}/devolucao`).expect(200);
    const daCarla = await criarEmprestimo(app, livro.id, professor.id);
    expect(diasDePrazo(daCarla)).toBe(14);

    // 5. Histórico da Ana mostra o empréstimo devolvido
    const historico = await request(app).get(`/usuarios/${aluna.id}/emprestimos`).expect(200);
    expect(historico.body).toEqual([expect.objectContaining({ status: 'DEVOLVIDO' })]);

    // 6. O livro não pode ser removido enquanto está emprestado
    await request(app).delete(`/livros/${livro.id}`).expect(409);
  });
});
