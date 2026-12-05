const Usuario = require('../../../src/domain/entities/Usuario');
const { TipoUsuario } = require('../../../src/domain/entities/Usuario');
const { ValidationError } = require('../../../src/domain/errors');

const dadosValidos = {
  id: 1,
  nome: 'Ana Souza',
  matricula: '2024001',
  email: 'Ana@Escola.com',
  tipo: TipoUsuario.ALUNO,
};

describe('Entidade Usuario', () => {
  it('cria um usuário válido e normaliza o e-mail', () => {
    const usuario = new Usuario(dadosValidos);
    expect(usuario.email).toBe('ana@escola.com');
    expect(usuario.isProfessor()).toBe(false);
  });

  it('identifica professores', () => {
    const usuario = new Usuario({ ...dadosValidos, tipo: TipoUsuario.PROFESSOR });
    expect(usuario.isProfessor()).toBe(true);
  });

  it.each([
    ['nome vazio', { nome: '' }],
    ['matrícula vazia', { matricula: '' }],
    ['e-mail inválido', { email: 'ana-escola.com' }],
    ['tipo inválido', { tipo: 'DIRETOR' }],
  ])('rejeita %s', (_caso, alteracao) => {
    expect(() => new Usuario({ ...dadosValidos, ...alteracao })).toThrow(ValidationError);
  });
});
