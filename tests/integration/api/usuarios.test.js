const request = require('supertest');
const criarApp = require('../../../src/app');
const Database = require('../../../src/infrastructure/database/prismaClient');
const limparBanco = require('../../setup/limparBanco');
const {
  dadosUsuario,
  criarLivro,
  criarUsuario,
  criarEmprestimo,
} = require('../../helpers/fabricas');

const app = criarApp();

beforeEach(limparBanco);
afterAll(() => Database.disconnect());

describe('POST /usuarios', () => {
  it('201: cadastra o usuário normalizando o e-mail', async () => {
    const dados = dadosUsuario({ email: 'Ana@Escola.COM', tipo: 'PROFESSOR' });

    const res = await request(app).post('/usuarios').send(dados).expect(201);

    expect(res.body).toMatchObject({ ...dados, email: 'ana@escola.com', id: expect.any(Number) });
    expect(res.headers.location).toBe(`/usuarios/${res.body.id}`);
  });

  it('400: e-mail inválido e tipo fora da lista', async () => {
    const res = await request(app)
      .post('/usuarios')
      .send(dadosUsuario({ email: 'sem-arroba', tipo: 'DIRETOR' }))
      .expect(400);

    const mensagens = res.body.erro.detalhes.map((d) => d.mensagem);
    expect(mensagens).toEqual(
      expect.arrayContaining(['E-mail inválido', 'Valor inválido. Use: ALUNO, PROFESSOR']),
    );
  });

  it('409: matrícula ou e-mail já cadastrados', async () => {
    await criarUsuario(app, { matricula: 'M1', email: 'm1@escola.com' });

    await request(app)
      .post('/usuarios')
      .send(dadosUsuario({ matricula: 'M1' }))
      .expect(409);
    await request(app)
      .post('/usuarios')
      .send(dadosUsuario({ email: 'm1@escola.com' }))
      .expect(409);
  });
});

describe('GET /usuarios', () => {
  it('200: lista e filtra por tipo e nome', async () => {
    await criarUsuario(app, { nome: 'Ana Souza' });
    await criarUsuario(app, { nome: 'Carla Mendes', tipo: 'PROFESSOR' });

    expect((await request(app).get('/usuarios').expect(200)).body).toHaveLength(2);
    expect((await request(app).get('/usuarios?tipo=PROFESSOR')).body[0].nome).toBe('Carla Mendes');
    expect((await request(app).get('/usuarios?nome=Ana')).body).toHaveLength(1);
  });

  it('400: tipo inválido no filtro', async () => {
    await request(app).get('/usuarios?tipo=DIRETOR').expect(400);
  });
});

describe('GET /usuarios/:id', () => {
  it('200 e 404', async () => {
    const usuario = await criarUsuario(app);
    expect((await request(app).get(`/usuarios/${usuario.id}`).expect(200)).body).toEqual(usuario);
    await request(app).get('/usuarios/999999').expect(404);
  });
});

describe('PUT /usuarios/:id', () => {
  it('200: atualiza parcialmente', async () => {
    const usuario = await criarUsuario(app);
    const res = await request(app)
      .put(`/usuarios/${usuario.id}`)
      .send({ tipo: 'PROFESSOR' })
      .expect(200);
    expect(res.body).toEqual({ ...usuario, tipo: 'PROFESSOR' });
  });

  it('409: e-mail de outro usuário', async () => {
    await criarUsuario(app, { email: 'ocupado@escola.com' });
    const usuario = await criarUsuario(app);
    await request(app)
      .put(`/usuarios/${usuario.id}`)
      .send({ email: 'ocupado@escola.com' })
      .expect(409);
  });

  it('404: usuário inexistente', async () => {
    await request(app).put('/usuarios/999999').send({ nome: 'X' }).expect(404);
  });
});

describe('DELETE /usuarios/:id', () => {
  it('204: remove usuário sem empréstimos', async () => {
    const usuario = await criarUsuario(app);
    await request(app).delete(`/usuarios/${usuario.id}`).expect(204);
    await request(app).get(`/usuarios/${usuario.id}`).expect(404);
  });

  it('409: usuário com empréstimo em aberto ou histórico', async () => {
    const usuario = await criarUsuario(app);
    const livro = await criarLivro(app);
    const emprestimo = await criarEmprestimo(app, livro.id, usuario.id);

    const emAberto = await request(app).delete(`/usuarios/${usuario.id}`).expect(409);
    expect(emAberto.body.erro.mensagem).toMatch(/em aberto/);

    await request(app).patch(`/emprestimos/${emprestimo.id}/devolucao`).expect(200);
    const historico = await request(app).delete(`/usuarios/${usuario.id}`).expect(409);
    expect(historico.body.erro.mensagem).toMatch(/histórico/);
  });
});

describe('GET /usuarios/:id/emprestimos', () => {
  it('200: lista os empréstimos do usuário, com filtro de status', async () => {
    const usuario = await criarUsuario(app);
    const outro = await criarUsuario(app);
    const livro = await criarLivro(app, { quantidadeDisponivel: 5 });
    const devolvido = await criarEmprestimo(app, livro.id, usuario.id);
    await criarEmprestimo(app, livro.id, usuario.id);
    await criarEmprestimo(app, livro.id, outro.id);
    await request(app).patch(`/emprestimos/${devolvido.id}/devolucao`).expect(200);

    const todos = await request(app).get(`/usuarios/${usuario.id}/emprestimos`).expect(200);
    expect(todos.body).toHaveLength(2);
    expect(todos.body.every((e) => e.usuarioId === usuario.id)).toBe(true);

    const ativos = await request(app).get(`/usuarios/${usuario.id}/emprestimos?status=ATIVO`);
    expect(ativos.body).toHaveLength(1);
  });

  it('404: usuário inexistente', async () => {
    await request(app).get('/usuarios/999999/emprestimos').expect(404);
  });
});
