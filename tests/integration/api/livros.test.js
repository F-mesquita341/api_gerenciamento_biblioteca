const request = require('supertest');
const criarApp = require('../../../src/app');
const Database = require('../../../src/infrastructure/database/prismaClient');
const limparBanco = require('../../setup/limparBanco');
const { dadosLivro, criarLivro, criarUsuario, criarEmprestimo } = require('../../helpers/fabricas');

const app = criarApp();

beforeEach(limparBanco);
afterAll(() => Database.disconnect());

describe('POST /livros', () => {
  it('201: cadastra o livro e informa o Location', async () => {
    const dados = dadosLivro({ titulo: 'Dom Casmurro', quantidadeDisponivel: 3 });

    const res = await request(app).post('/livros').send(dados).expect(201);

    expect(res.body).toMatchObject({ ...dados, id: expect.any(Number) });
    expect(res.headers.location).toBe(`/livros/${res.body.id}`);
  });

  it('201: quantidade disponível é 0 quando não informada', async () => {
    const dados = dadosLivro();
    delete dados.quantidadeDisponivel;
    const res = await request(app).post('/livros').send(dados).expect(201);
    expect(res.body.quantidadeDisponivel).toBe(0);
  });

  it('400: lista os campos inválidos', async () => {
    const res = await request(app)
      .post('/livros')
      .send({ titulo: '', isbn: 123, quantidadeDisponivel: -1 })
      .expect(400);

    expect(res.body.erro.tipo).toBe('ValidationError');
    expect(res.body.erro.detalhes.map((d) => d.campo)).toEqual(
      expect.arrayContaining([
        'body.titulo',
        'body.autor',
        'body.isbn',
        'body.quantidadeDisponivel',
      ]),
    );
  });

  it('409: ISBN já cadastrado', async () => {
    await criarLivro(app, { isbn: '978-111' });
    const res = await request(app)
      .post('/livros')
      .send(dadosLivro({ isbn: '978-111' }))
      .expect(409);
    expect(res.body.erro.mensagem).toMatch(/ISBN 978-111/);
  });
});

describe('GET /livros', () => {
  it('200: lista todos e aplica os filtros', async () => {
    await criarLivro(app, { titulo: 'Clean Code', autor: 'Robert Martin', categoria: 'TI' });
    await criarLivro(app, { titulo: 'Dom Casmurro', autor: 'Machado de Assis' });

    expect((await request(app).get('/livros').expect(200)).body).toHaveLength(2);
    expect((await request(app).get('/livros?categoria=TI')).body).toHaveLength(1);
    expect((await request(app).get('/livros?autor=Machado')).body[0].titulo).toBe('Dom Casmurro');
    expect((await request(app).get('/livros?titulo=Clean')).body).toHaveLength(1);
    expect((await request(app).get('/livros?titulo=Inexistente')).body).toEqual([]);
  });
});

describe('GET /livros/:id', () => {
  it('200: retorna o livro', async () => {
    const livro = await criarLivro(app);
    const res = await request(app).get(`/livros/${livro.id}`).expect(200);
    expect(res.body).toEqual(livro);
  });

  it('404: livro inexistente', async () => {
    const res = await request(app).get('/livros/999999').expect(404);
    expect(res.body.erro.mensagem).toBe('Livro 999999 não encontrado');
  });

  it('400: id que não é número', async () => {
    const res = await request(app).get('/livros/abc').expect(400);
    expect(res.body.erro.detalhes[0].campo).toBe('params.id');
  });
});

describe('PUT /livros/:id', () => {
  it('200: atualiza só os campos enviados', async () => {
    const livro = await criarLivro(app, { titulo: 'Antigo' });

    const res = await request(app)
      .put(`/livros/${livro.id}`)
      .send({ titulo: 'Novo', quantidadeDisponivel: 5 })
      .expect(200);

    expect(res.body).toEqual({ ...livro, titulo: 'Novo', quantidadeDisponivel: 5 });
  });

  it('400: body vazio', async () => {
    const livro = await criarLivro(app);
    const res = await request(app).put(`/livros/${livro.id}`).send({}).expect(400);
    expect(res.body.erro.detalhes[0].mensagem).toMatch(/ao menos um campo/);
  });

  it('404: livro inexistente', async () => {
    await request(app).put('/livros/999999').send({ titulo: 'X' }).expect(404);
  });

  it('409: ISBN de outro livro', async () => {
    await criarLivro(app, { isbn: 'OCUPADO' });
    const livro = await criarLivro(app);
    await request(app).put(`/livros/${livro.id}`).send({ isbn: 'OCUPADO' }).expect(409);
  });
});

describe('DELETE /livros/:id', () => {
  it('204: remove o livro', async () => {
    const livro = await criarLivro(app);
    await request(app).delete(`/livros/${livro.id}`).expect(204);
    await request(app).get(`/livros/${livro.id}`).expect(404);
  });

  it('404: livro inexistente', async () => {
    await request(app).delete('/livros/999999').expect(404);
  });

  it('409: livro com empréstimo em aberto ou com histórico', async () => {
    const livro = await criarLivro(app);
    const usuario = await criarUsuario(app);
    const emprestimo = await criarEmprestimo(app, livro.id, usuario.id);

    const emAberto = await request(app).delete(`/livros/${livro.id}`).expect(409);
    expect(emAberto.body.erro.mensagem).toMatch(/em aberto/);

    await request(app).patch(`/emprestimos/${emprestimo.id}/devolucao`).expect(200);

    const historico = await request(app).delete(`/livros/${livro.id}`).expect(409);
    expect(historico.body.erro.mensagem).toMatch(/histórico/);
  });
});
