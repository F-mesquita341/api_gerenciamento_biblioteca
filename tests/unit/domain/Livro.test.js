const Livro = require('../../../src/domain/entities/Livro');
const { ValidationError, BusinessRuleError } = require('../../../src/domain/errors');

const dadosValidos = {
  id: 1,
  titulo: 'Dom Casmurro',
  autor: 'Machado de Assis',
  isbn: '9788535910663',
  categoria: 'Romance',
  quantidadeDisponivel: 2,
};

describe('Entidade Livro', () => {
  it('cria um livro válido', () => {
    const livro = new Livro(dadosValidos);
    expect(livro.titulo).toBe('Dom Casmurro');
    expect(livro.temExemplarDisponivel()).toBe(true);
  });

  it.each([
    ['titulo', { titulo: '' }],
    ['autor', { autor: '  ' }],
    ['isbn', { isbn: undefined }],
    ['quantidade negativa', { quantidadeDisponivel: -1 }],
    ['quantidade fracionada', { quantidadeDisponivel: 1.5 }],
  ])('rejeita dados inválidos (%s)', (_caso, alteracao) => {
    expect(() => new Livro({ ...dadosValidos, ...alteracao })).toThrow(ValidationError);
  });

  it('emprestar() decrementa a quantidade disponível', () => {
    const livro = new Livro(dadosValidos);
    livro.emprestar();
    expect(livro.quantidadeDisponivel).toBe(1);
  });

  it('emprestar() lança erro de regra de negócio quando não há exemplares', () => {
    const livro = new Livro({ ...dadosValidos, quantidadeDisponivel: 0 });
    expect(() => livro.emprestar()).toThrow(BusinessRuleError);
  });

  it('devolver() incrementa a quantidade disponível', () => {
    const livro = new Livro({ ...dadosValidos, quantidadeDisponivel: 0 });
    livro.devolver();
    expect(livro.quantidadeDisponivel).toBe(1);
  });
});
